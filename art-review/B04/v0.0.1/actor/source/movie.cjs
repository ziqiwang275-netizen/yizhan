'use strict'
const path=require('node:path')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {images,root}=require('./measure.cjs')
const {draw}=require('../shift.js')
const {canvas,label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const W=1008,H=408,fps=30,n=144
async function run(){
  const a=await images(),c=canvas(W,H),g=c.getContext('2d')
  const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-crf','15','-threads','2','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',path.join(root,'shift.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const done=once(proc,'close')
  for(let i=0;i<n;i++){
    const t=1000*i/fps,ms=t<1500?-1:t<2200?t-1500:t<3600?t-2200:t-3600
    const second=t>=2200&&t<3600
    rect(g,0,0,W,H,0,'#183831')
    label(g,'阿柴值班  /  三种反馈',22,29,21,'title','#f5fff8','left')
    label(g,t<1500?'待机':t<2200?'单次发货':t<2900?'连续发货':t<3500?'危险解除':t<4330?'边拖边发货':'回稳',W-22,29,19,'heading','#ffdc82','right')
    for(let j=0;j<3;j++){
      const x=20+326*j,cx=x+158
      rect(g,x,60,316,241,0,'#d8eee6')
      rect(g,x,268,316,33,0,'#e7aa74')
      const alarm=j===1&&t>=600&&t<2900
      const release=j===1&&t>=2900?t-2900:-1
      const dragging=t>=3500&&t<4350
      const look=dragging?Math.cos((t-3500)*Math.PI*2/850):1
      draw(g,a,{x:cx,bottom:275,w:232,h:210,ms,t,look,again:second,alarm,release,dragging,reduced:j===2})
      label(g,['常规',alarm?'临界警报':'警报对照','低动效'][j],cx,333,20,'heading',alarm?'#ffb685':'#f6fff8')
      const note=[second?'追加耳尾反应':dragging?'缩小庆祝幅度':'压爪、弯眼、弹尾',alarm?'保持警觉，只压爪':release>=0?'200 ms 松肩':'等待警报','只在触底时轻压双爪'][j]
      label(g,note,cx,368,16,'body','#ccdfd7')
    }
    if(!proc.stdin.write(c.data()))await once(proc.stdin,'drain')
  }
  proc.stdin.end()
  const [code]=await done
  if(code!==0)throw Error('ffmpeg '+code)
}
run().catch(e=>{console.error(e);process.exitCode=1})
