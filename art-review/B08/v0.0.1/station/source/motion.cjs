'use strict'
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {createCanvas}=require('@napi-rs/canvas'),{src,out}=require('./build.cjs')
const {A,D,im,layouts,load}=require('./render.cjs'),assert=require('node:assert/strict')
const fxPath='../../../../B04/v0.0.1/buttons/source/motion.js'
const {value,retarget,timings}=require(fxPath)
const events=[['upgrades','shelf',550],['tasks','claim0',1766.667],['seventh','sign',2983.333]]
const fps=60,N=270,w=1080,h=640,duration=520
function tracks(){
 return events.map(([id,act,t])=>{
  const before=A.init(D,id),after=structuredClone(before),fx=A.apply(D,after,act)
  const a=retarget({t:0,to:0,from:0},true,t-100)
  const b=retarget(a,false,t,true)
  const thumb=createCanvas(360,640),g=thumb.getContext('2d')
  const paint=(state,v)=>{A.draw(g,im,layouts[0],D,state,v);return thumb}
  let status=''
  return function(ms){
   const dt=ms-t
   const next=dt<-100?'before':dt>=duration?'after':'moving'
   if(status===next&&status!=='moving')return thumb
   status=next
   if(next==='before')return paint(before)
   if(next==='after')return paint(after)
   const depth={[act]:value(dt<0?a:b,ms)}
   return dt<0?paint(before,{depth}):paint(after,{ms:dt,fx,depth})
  }
 })
}
async function run(){
 await load()
 const c=createCanvas(w,h),g=c.getContext('2d'),scenes=tracks()
 const file=src('proofs/feedback.mp4')
 const enc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','fast','-threads','3','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']})
 const complete=once(enc,'close')
 for(let i=0;i<N;i++){
  scenes.forEach((paint,j)=>g.drawImage(paint(i*1000/fps),360*j,0))
  if(!enc.stdin.write(Buffer.from(g.getImageData(0,0,w,h).data)))await once(enc.stdin,'drain')
 }
 enc.stdin.end()
 assert.equal((await complete)[0],0)
 const result=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=duration,codec_name,width,height,avg_frame_rate,nb_frames','-of','json',file])).streams[0]
 assert.equal(result.avg_frame_rate,'60/1');assert.equal(+result.nb_frames,N)
 out('checks/motion.json',JSON.stringify({events,timings,duration,result},null,2)+'\n')
 console.log(result)
}
run().catch(e=>{console.error(e);process.exitCode=1})

