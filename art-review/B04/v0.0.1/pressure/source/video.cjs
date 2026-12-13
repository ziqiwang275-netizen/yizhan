'use strict'
// Use the same time-indexed scene as the live viewer. Every video frame is
// rendered at its source timestamp, including each half-speed replay frame.
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path')
const assert=require('node:assert/strict')
const {tracks,layouts,load,frame,createCanvas,root}=require('./render.cjs')
const scale=2
const plans={
 peak:{screen:'390x845',index:1,fps:60,clips:[
   {id:'rush'},
   {id:'rush',start:800,end:2500,rate:.5,caption:'三连包  0.5×'},
   {id:'peak'},
   {id:'wave'},
   {id:'rush',low:true,caption:'三连包  低动效'}
 ]},
 clocks:{screen:'360x640',index:0,fps:30,clips:[{id:'stop'},{id:'loss'},{id:'flow'}]}
}
function marker(o,text){
 if(!text)return null
 const width=o.W*scale,height=o.hud.y*scale
 const c=createCanvas(width,height),g=c.getContext('2d')
 g.scale(scale,scale)
 g.font='700 12px "Noto Sans SC","Microsoft YaHei",sans-serif'
 const m=g.measureText(text),w=Math.ceil(m.width)+18,h=20
 const x=Math.round((o.W-w)/2),y=o.inset+2
 assert.ok(y+h<o.hud.y-19&&x+w<Math.min(o.wx[0],o.dy[0]))
 g.fillStyle='#164941f5';g.beginPath();g.roundRect(x,y,w,h,6);g.fill()
 g.fillStyle='#fffff0';g.textAlign='center';g.textBaseline='alphabetic'
 g.fillText(text,o.W/2,y+h/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
 return c
}
async function encode(name){
 const {screen,index,fps,clips}=plans[name]
 const [width,height]=screen.split('x').map(d=>Number(d)*scale)
 const deck=clips.map(({id,start=0,end=tracks[id].duration,rate=1,low=false,caption=tracks[id].title})=>{
   const o=layouts[tracks[id].scene][index]
   assert(o.W*scale===width&&o.H*scale===height,id+' viewport')
   assert(start>=0&&end>start&&end<=tracks[id].duration,id+' section')
   const length=Math.round((end-start)*fps/(rate*1000))
   return {o,id,start,rate,low,caption,length,label:marker(o,caption)}
 })
 const c=createCanvas(width,height)
 const pipe=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba',
   '-s',width+'x'+height,'-r',String(fps),'-i','pipe:0','-an',
   '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
   '-c:v','libx264','-crf','15','-preset','fast','-threads','4','-movflags','+faststart',
   path.join(root,name+'.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(pipe,'close')
 const g=c.getContext('2d')
 let n=0,pipeError=null
 pipe.stdin.on('error',e=>{pipeError=e})
 try{
   for(const {o,id,start,rate,low,caption,length,label} of deck){
     console.log(name,n,id,length,caption||'原速')
     for(let i=0;i<length;i++){
       const sourceMs=start+i*1000*rate/fps
       frame(o,id,sourceMs,low,scale,c)
       if(label)g.drawImage(label,0,0)
       if(pipeError)throw pipeError
       if(!pipe.stdin.write(Buffer.from(c.data())))await once(pipe.stdin,'drain')
       n++
     }
   }
 }finally{pipe.stdin.end()}
 const [code]=await done
 if(pipeError)throw pipeError
 assert.equal(code,0,'ffmpeg '+name+' exit '+code)
 console.log(name+'.mp4',width+'x'+height,fps+' fps',n+' frames',n/fps+'s')
}
async function main(){
 const requested=process.argv.slice(2)
 if(requested.some(id=>!Object.hasOwn(plans,id)))throw Error('node source/video.cjs [peak] [clocks]')
 await load()
 for(const name of requested.length?new Set(requested):Object.keys(plans))await encode(name)
}
main().catch(e=>{console.error(e);process.exitCode=1})
