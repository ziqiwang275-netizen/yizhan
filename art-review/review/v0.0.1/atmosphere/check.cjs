'use strict'
// Read the baked scenes at the target phone width. Compare glass and trim independently.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const sharp=require('sharp')
const {folder,read}=require('../alignment/measure.cjs')
const dispatch=require(path.join(folder('B05'),'dispatch/source/render.cjs'))
const {loadImage}=require('@napi-rs/canvas')
const results={night:[],rescue:[],controls:[],pages:[]}
const round=n=>Number(n.toFixed(3))
const picture=(f,w,h)=>sharp(f).resize(w,h).removeAlpha().raw().toBuffer()
async function windows(){
 const layouts=read('B06','modes/source/layouts')
 for(const key of ['night_rush','dual_turbo'])for(const o of layouts[key]){
  const {W,H,s,hud,sy,plate}=o
  const name=plate+'.webp',promo=key==='night_rush'
  const before=await picture(path.join(__dirname,'before',name),W,H)
  const after=await picture(path.join(folder('B06'),'modes/plates',name),W,H)
  const sample=(img,u,y,w,h)=>{
   const x=Math.round(W*u),top=hud.y+Math.round(s*y),sum=[0,0,0]
   for(let j=top;j<top+h;j++)for(let i=x;i<x+w;i++)for(let k=0;k<3;k++)sum[k]+=img[(j*W+i)*3+k]
   return sum.map(v=>Math.round(v/w/h))
  }
  const post=promo?[.315,-55,4,18]:[.20,-42,3,18]
  const old=sample(before,...post),wood=sample(after,...post)
  assert(wood[0]>wood[1]&&wood[1]>wood[2]+35&&wood[0]>old[0]+45,plate+' warm post')
  const sky=promo?sample(after,.59,-52,12,10):sample(after,.75,-48,10,8)
  assert(sky[2]>sky[0]+24,plate+' cool exterior '+sky)
  const start=3*W*Math.ceil(sy+14)
  let diff=0
  for(let i=start;i<after.length;i++)diff+=Math.abs(after[i]-before[i])
  const cabinet=round(diff/(after.length-start))
  // Lossy WebP may change coefficients far from the repainted upper window.
  assert(cabinet<1.5,plate+' unexpected shelf recolouring '+cabinet)
  results.night.push({plate,old,wood,sky,cabinet})
 }
 assert.equal(results.night.length,8)
}
async function rescue(){
 await dispatch.load()
 const scrim=await loadImage(path.join(folder('B01'),'foundation/png/scrim.png'))
 for(const id of ['rescue','daily'])for(const o of dispatch.layouts[dispatch.fx.family(id)]){
  for(const low of [false,true]){
   const paint=(im,t)=>{const c=dispatch.createCanvas(o.W,o.H),g=c.getContext('2d')
    const f=dispatch.fx.render(g,im,o,id,t,low,{});return {f,g}}
   // At 979 and 1270 ms the scene has different animation ages. Hold the scene
   // at the very same time and omit only the veil for reference pixels above the panel.
   const actual=paint(dispatch.im,1270)
   const clear=dispatch.createCanvas(1,1)
   const ref=paint({...dispatch.im,scrim:clear},1270)
   const W=o.W,H=o.H,h=Math.floor(o.hud.y-5)
   ref.g.drawImage(scrim,0,0,W,H)
   const bytes=g=>Buffer.from(g.getImageData(0,0,W,h).data)
   assert(bytes(ref.g).equals(bytes(actual.g)),id+' one scrim '+o.id)
   assert(actual.f.panel.yes&&actual.f.panel.no)
   results.rescue.push({id,window:o.id,low,match:true})
  }
 }
 assert.equal(results.rescue.length,16)
 const high=read('B04','pressure/source/frame-checks').results.filter(r=>r.breath)
 assert.equal(high.length,8)
 for(const r of high){
  assert.equal(r.breath.bars,2);assert.equal(r.breath.stock,1);assert(r.breath.seconds>0)
  results.controls.push([r.screen,r.reduced,r.breath.seconds])
 }
 const sender=fs.readFileSync(path.join(folder('B03'),'source/breath.js'),'utf8').trim()
 for(const [b,dir]of [['B04','pressure'],['B05','dispatch']]){
  const html=fs.readFileSync(path.join(folder(b),dir,'index.html'),'utf8')
  assert(html.replaceAll('\r','').includes(sender.replaceAll('\r','')))
  results.pages.push(dir)
 }
}
async function main(){
 await windows();await rescue()
 const rooms=read('B08','station/checks/assets').state.windows
 assert.equal(rooms.length,4)
 for(const r of rooms)assert.deepEqual([r.theme,r.daily,r.community],['mega',4,3])
 const dialogs=read('B07','dialogs/checks/scenes').scrimChecks
 const details=read('B08','catalog/checks/checks').singleScrim
 assert.equal(dialogs,32);assert.equal(details.length,8)
 results.station=rooms;results.dialogs=dialogs;results.catalog=details.length
 console.log('window pairs',results.night.length,'max cabinet MAE',Math.max(...results.night.map(n=>n.cabinet)),
   'single scrim',results.rescue.length+dialogs+details.length,'boards',rooms.length)
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(results,null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
