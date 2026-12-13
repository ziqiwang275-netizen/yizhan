'use strict'
// Use the same time-indexed scene as the live viewer. Every video frame is
// rendered at its source timestamp, including the 240 distinct slow-motion frames.
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path')
const assert=require('node:assert/strict')
const {fx,layouts,load,frame,createCanvas,root}=require('./render.cjs')
const scale=2
const plans={
 dispatch:{screen:'390x845',fps:60,clips:[
   {id:'dispatch'},
   {id:'dispatch',start:900,end:1900,rate:.25,caption:'慢放  0.25×'}
 ]},
 feedback:{screen:'360x640',fps:30,clips:[
   ...['wrong','lock','cancel','teach','refill','many'].map(id=>({id,caption:fx.scenes[id].title})),
   {id:'dispatch',reduced:true,caption:'低动效分拣'}
 ]}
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
 const {screen,fps,clips}=plans[name]
 const o=layouts.find(a=>a.id===screen)
 const width=o.W*scale,height=o.H*scale,c=createCanvas(width,height)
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
   for(const {id,start=0,end=fx.scenes[id].duration,rate=1,reduced=false,caption} of clips){
     const label=marker(o,caption)
     const length=Math.round((end-start)*fps/(rate*1000))
     console.log(name,n,id,length,caption||'原速')
     for(let i=0;i<length;i++){
       const sourceMs=start+i*1000*rate/fps
       frame(o,id,sourceMs,reduced,scale,c)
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
 if(requested.some(id=>!Object.hasOwn(plans,id)))throw Error('node source/video.cjs [dispatch] [feedback]')
 await load()
 for(const name of requested.length?new Set(requested):Object.keys(plans))await encode(name)
}
main().catch(e=>{console.error(e);process.exitCode=1})
