'use strict'
const {once}=require('node:events'),{spawn,execFileSync}=require('node:child_process')
const {frame,load,data,screens,createCanvas,json,src,assert,fs,fx}=require('./render.cjs')
const {type}=require('./proofs.cjs')
const fps=60,W=1920,H=1080,o=screens[1],cx=[402,960,1518],y=145
const pages=[
 {ids:['win','burst','relax'],title:'发货清单',note:'付出有回音',captions:['通关 · 举起签收单','爆仓 · 扶箱正帽','收工 · 舒展身体'],seconds:3},
 {ids:['daily','top','timeout'],title:'双倍奖励',note:'模拟视频',captions:['今日与历史新高 · 模拟到账','登顶 · 模拟取消','时间到未达线 · 模拟失败'],seconds:4},
 {ids:['gate','finale','again'],title:'收起与转场',note:'无重复入账',captions:['缺一星 · 重玩','第 99 关 · 前往今日榜','两星 · 低动效进入下一关'],seconds:3}
]
const frameCount=pages.reduce((n,p)=>n+p.seconds*fps,0)
const sampleFrames=[15,41,85,196,271,349,406,442,517,555]
const ease=t=>1-(1-Math.max(0,Math.min(1,t)))**3
function live(page,k,t,id){
 const props={t,flipMs:page===0?220:t}
 if(page===1){
  const ms=t-1290
  if(ms>=0&&ms<190){
   props.press='double';props.push=ms<80?ease(ms/70):1-ease((ms-80)/110)
  }
  if(ms>=80)props.claim=ms<1160?'pending':['claimed','cancelled','error'][k]
  if(ms>=1160&&k===0)props.creditAge=ms-1160
  if(ms>=0)props.skip=true
 }
 if(page===2){
  props.low=k===2
  const [act,caption]=fx.buttons(data[id])[0]
  const ms=t-1350
  if(ms>=0&&ms<85){props.press=act;props.push=ease(ms/70)}
  if(ms>=85&&ms<1030){props.destination=caption;props.closeMs=ms-85}
  if(ms>=0)props.skip=true
  if(ms>=1030)props.revisit=true
 }
 return props
}
function film(){
 const canvas=createCanvas(W,H),g=canvas.getContext('2d')
 const phones=cx.map(()=>createCanvas(o.W,o.H))
 let page=-1
 return n=>{
  let index=0,left=n
  while(left>=pages[index].seconds*fps)left-=pages[index++].seconds*fps
  const p=pages[index],t=left*1000/fps
  if(page!==index){
   page=index
   g.fillStyle='#122d28';g.fillRect(0,0,W,H)
   type(g,'驿站不慌    /    '+p.title,104,51,34)
   type(g,'B07    ·    FLOW-08–14      /      60 fps',W-104,51,23,'#a6e4c0','right')
   for(const [k,x]of cx.entries()){
    type(g,p.captions[k],x,111,24,'#ffcf80','center')
    g.fillStyle='#22493f';g.fillRect(x-198,y-3,396,o.H+6)
   }
   type(g,'390 × 845    ·    原速    ·    离线美术校样',W/2,1030,20,'#c7e9d3','center')
  }
  for(const [k,id]of p.ids.entries()){
   const state=live(index,k,t,id)
   const snap=frame(o,id,state,1,phones[k])
   if(state.press)assert(snap.targets.some(b=>b.act===state.press))
   if(state.claim==='claimed')assert.equal(snap.reward.extra,data[id].cash)
   if(state.claim==='error'||state.claim==='cancelled')assert.equal(snap.reward.extra,0)
   if(state.low)assert.equal(snap.stars,data[id].s.stars)
   g.drawImage(snap.c,cx[k]-195,y)
  }
  return Buffer.from(canvas.data())
 }
}
function readback(file,refs){
 const exec=(bin,args)=>execFileSync(bin,args,{windowsHide:true,maxBuffer:W*H*5})
 const probe=JSON.parse(exec('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file]))
 const stream=probe.streams[0]
 assert.equal(probe.streams.length,1)
 assert.deepEqual([stream.width,stream.height,stream.codec_name,stream.pix_fmt,stream.avg_frame_rate,+stream.nb_read_frames],
  [W,H,'h264','yuv420p',fps+'/1',frameCount])
 const checks=refs.map(({n,bytes})=>{
  const read=exec('ffmpeg',['-v','error','-i',file,'-vf','select=eq(n\\,'+n+')','-frames:v','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'])
  assert.equal(read.length,W*H*4)
  const errors=cx.map(x=>{
   let diff=0
   for(let row=y;row<y+o.H;row++)for(let j=x-195;j<x+195;j++){
    const i=(row*W+j)*4
    diff+=Math.abs(.2126*(read[i]-bytes[i])+.7152*(read[i+1]-bytes[i+1])+.0722*(read[i+2]-bytes[i+2]))
   }
   const mae=diff/(o.W*o.H)
   assert(mae<4,'decode '+n+' '+mae)
   return +mae.toFixed(3)
  })
  return {frame:n,meanLumaError:errors}
 })
 return {format:'H.264 / yuv420p / bt709',W,H,fps,frameCount,seconds:+stream.duration,bytes:fs.statSync(file).size,checks,pages}
}
async function main(){
 await load()
 const file=src('proofs/results.mp4'),refs=[],draw=film()
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','pipe:0','-an',
 '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
 '-c:v','libx264','-crf','14','-preset','fast','-threads','4','-movflags','+faststart',file],
 {windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 let error
 ff.stdin.on('error',e=>{error=e})
 try{
  for(let n=0;n<frameCount;n++){
   const bytes=draw(n)
   if(sampleFrames.includes(n))refs.push({n,bytes})
   if(error)throw error
   if(!ff.stdin.write(bytes))await once(ff.stdin,'drain')
  }
 }finally{ff.stdin.end()}
 const [code]=await done
 if(error)throw error
 assert.equal(code,0)
 const audit=readback(file,refs)
 json('checks/video.json',audit)
 console.log(audit.W,audit.H,audit.fps,audit.frameCount,audit.seconds,audit.bytes,audit.checks)
}
main().catch(e=>{console.error(e);process.exitCode=1})
