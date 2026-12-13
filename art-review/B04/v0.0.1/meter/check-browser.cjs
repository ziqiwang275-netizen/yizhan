'use strict'
// Read the same source as the pressure preview, entirely offline.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const Meter=require('./meter.js')
const windows=require('../source/windows.json')
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const page=await browser.newPage({offline:true})
    const images={}
    for(const [k,p] of Object.entries(Meter.files)){
      images[k]='data:image/png;base64,'+fs.readFileSync(path.resolve(__dirname,p)).toString('base64')
    }
    await page.addScriptTag({path:path.resolve(__dirname,'meter.js')})
    const result=await page.evaluate(async({windows,images})=>{
      const loaded={}
      for(const [key,url] of Object.entries(images)){
        const img=new Image()
        img.src=url;await img.decode();loaded[key]=img
      }
      const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true})
      const out=[]
      for(const o of windows){
        canvas.width=o.W;canvas.height=o.H
        const r=[]
        for(const reduced of [false,true]){
          for(const row of [
            {combo:12,flowLeft:7,flowAge:80},
            {combo:120,flowLeft:3,overflow:4,limit:5,seconds:10,clockAge:70,warningAge:140,leakAge:90},
            {mode:'daily',seconds:180,waveAge:135,overflow:2},
            {level:1,overflow:3},
            {mode:'relax',overflow:3,seconds:5}
          ]){
            g.clearRect(0,0,o.W,o.H)
            const {pause,danger,flow,urgent,wave}=MeterFX.draw(g,loaded,{...o.hud,...row,reduced})
            const pixels=g.getImageData(0,0,o.W,o.H).data
            let n=0
            for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
              const y=Math.floor((i>>2)/o.W)
              if(y<o.hud.y||y>=o.hud.y+o.hud.h)throw Error('outside HUD '+o.id)
              n++
            }
            if(n<o.W*o.hud.h*.5)throw Error('missing HUD '+o.id)
            if(pause[2]!==48||pause[3]!==48)throw Error('wrong pause size')
            r.push([danger,flow,urgent,wave])
          }
        }
        out.push(r)
      }
      return out
    },{windows,images})
    const expected=[[false,true,false,null],[true,true,true,null],[true,false,false,7],[false,false,false,null],[false,false,false,null]]
    for(const r of result)assert.deepEqual(r,[...expected,...expected])
    console.log('Chrome offline: '+result.flat().length+' HUD frames across '+result.length+' sizes.')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
