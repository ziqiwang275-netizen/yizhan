'use strict'
// Offline review plates. All screenshots and animations use the same phone renderer.
const {spawn,execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {load,frame,layouts,src,out,png,createCanvas}=require('./render.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const colors={paper:'#162e42',ink:'#fffdf4',mint:'#a5e5e3',gold:'#ffe294',edge:'#426681',muted:'#bdd7ea'}
const {paper,ink,mint,gold,edge,muted}=colors
const fps=60
const phonespec=[[360,640,'短屏'],[390,845,'基准屏'],[430,932,'宽屏'],[360,840,'长屏']]
function write(g,text,x,y,size,col=ink,side='left',max=Infinity){
 return label(g,text,x,y,size,size>17?'heading':'body',col,side,max)
}
function plate(w,h){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 rect(g,0,0,w,h,0,paper)
 return {c,g}
}
function line(g,x,y,w){rect(g,x,y,w,1,0,edge)}
function heading(g,left,right,m=22){
 const a=write(g,left,m,31,26,ink)
 const b=write(g,right,g.canvas.width-m,31,17,muted,'right')
 assert(a+b+2*m+20<g.canvas.width)
 line(g,m,57,g.canvas.width-2*m)
}
async function setup(){await load()}
const stills={
 challenge:['挑战暂停','返回或继续','open'],
 stock:['道具获取','有库存','open'],
 clear:['清仓','先选非空货架','pick'],
 revive:['爆仓复活','处理前','open']
}
const ids=Object.keys(stills)
function pick(i){
 const o=layouts[i]
 assert.deepEqual([o.W,o.H],phonespec[i].slice(0,2))
 return o
}
function phones(id){
 const [name,detail,stage]=stills[id],live={stage,ms:800}
 if(stage==='pick')live.method='video'
 const gap=20,y=107,w=layouts.reduce((n,o)=>n+o.W+gap,gap),h=y+gap+Math.max(...layouts.map(o=>o.H))
 const {c,g}=plate(w,h)
 heading(g,'驿站不慌    /    '+name,detail+'    ·    离线校样    /    手机原大 1×',gap)
 g.imageSmoothingEnabled=false
 const screens=[]
 let x=gap
 for(let i=0;i<4;i++){
  const o=pick(i),screen=frame(o,id,live).c
  assert.deepEqual([screen.width,screen.height],[o.W,o.H])
  write(g,phonespec[i][2],x,82,18,mint)
  write(g,o.W+' × '+o.H,x+o.W,82,16,muted,'right')
  assert(x+o.W<=w-gap&&y+o.H<=h-gap)
  g.drawImage(screen,x,y)
  screens.push({width:o.W,height:o.H,x,y,pixels:o.W*o.H})
  x+=o.W+gap
 }
 assert.equal(x,w)
 png('proofs/'+id,c)
 return {width:w,height:h,live,screens}
}
// Each transition belongs to the same illustrative case. Waiting always
// lasts 72 frames. The chosen shelf is retained until the clear finishes.
const centers=[453,960,1467],top=136
const waitingFrames=1200*fps/1000
const event=(at,stage,press,method,selected)=>({at,stage,press,method,selected})
function panel(id,title,...steps){
 const events=[event(0,'open'),...steps]
 for(let i=1;i<events.length;i++){
  const curr=events[i],prev=events[i-1]
  assert(curr.at>prev.at)
  if(prev.stage==='waiting'){
   assert.equal(curr.at-prev.at,waitingFrames)
   assert(['done','cancelled','failed'].includes(curr.stage))
   assert(!curr.press&&curr.method==='video')
  }
 }
 if(id==='clear'){
  assert.deepEqual(events.map(e=>e.stage),['open','pick','waiting','done'])
  assert.equal(events[2].selected,0)
  assert.equal(events[3].selected,0)
 }
 return {id,title,events}
}
function stateAt(panel,n){
 const index=panel.events.findLastIndex(r=>r.at<=n)
 const active=panel.events[index],next=panel.events[index+1]
 const live={stage:active.stage,ms:(n-active.at)*1000/fps}
 if(active.method)live.method=active.method
 if(Number.isInteger(active.selected))live.selected=active.selected
 if(next?.press){
  const timeToRelease=(next.at-n)*1000/fps
  if(timeToRelease<=150){
   live.press=next.press
   live.push=Math.min(1,(150-timeToRelease)/70)
  }
 }
 return live
}
function makeFilm(){
 const width=1920,height=1080,o=pick(1)
 const {c,g}=plate(width,height),screens=centers.map(()=>createCanvas(o.W,o.H))
 const pages=[],checks=[],effects={}
 let count=0,lastSection=null
 function section(name,frames,panels,refs){
  pages.push({name,frames,panels,startFrame:count})
  checks.push(...refs.map(t=>count+t))
  count+=frames
 }
 section('暂停和道具',276,[
  panel('challenge','继续挑战',event(77,'closed','resume','resume')),
  panel('stock','使用库存',event(105,'done','stock','stock')),
  panel('clear','清仓前选择货架',event(55,'pick','video','video'),event(125,'waiting','rack0','video',0),
   event(125+waitingFrames,'done',null,'video',0))
 ],[24,52,74,102,122,158,196,198,240])
 const revive=(title,result)=>panel('revive',title,event(76,'waiting','video','video'),event(76+waitingFrames,result,null,'video'))
 section('复活视频的三种结果',234,[
  revive('确认成功','done'),revive('中途取消','cancelled'),revive('视频失败','failed')
 ],[5,26,73,109,147,149,186,231])
 assert.equal(count,510)
 return {width,height,count,pages,checks,effects,paint(n){
  const page=pages.find(p=>n<p.startFrame+p.frames)
  const local=n-page.startFrame
  if(page!==lastSection){
   rect(g,0,0,width,height,0,paper)
   heading(g,'驿站不慌    /    '+page.name,'B07    ·    离线模拟    /    390 × 845    ·    60 fps',64)
   for(const [i,p]of page.panels.entries())write(g,p.title,centers[i],99,22,gold,'center',390)
   lastSection=page
  }
  for(const [i,p]of page.panels.entries()){
   screens[i].getContext('2d').clearRect(0,0,o.W,o.H)
   const live=stateAt(p,local),snap=frame(o,p.id,live,1,screens[i])
   assert.deepEqual([snap.c.width,snap.c.height],[390,845])
   assert.equal(snap.stage,live.stage)
   assert.equal(snap.granted,live.stage==='done')
   if(live.press)assert(snap.targets.some(t=>t.enabled&&t.act===live.press))
   if(live.press==='rack0')assert(snap.b.counts[0]>0)
   if(live.stage==='waiting')assert(live.ms<1200&&!live.press&&snap.progress)
   if(p.id==='clear'||p.id==='stock'){
    const {board,b}=snap,done=snap.granted
    const left=b.dock.find(d=>d.id===(p.id==='clear'?'clear':'breath')).amount
    if(p.id==='clear'){
     assert.equal(b.labels[0],'美妆')
     assert.deepEqual([board,b.score,b.packed,b.counts,left],done?
      ['clearUsed0',1393,3,[0,0,2,1],0]:['challenge',1260,2,[3,0,2,1],1])
     if(done)assert(snap.line.includes('已打包 3 件'))
    }else assert.deepEqual([board,left],done?['breathUsed',1]:['challenge',2])
    const key=p.id+'_'+live.stage
    effects[key]??={frame:n,board,score:b.score,packed:b.packed,counts:b.counts,left,granted:snap.granted}
   }
   if(p.id==='revive'){
    assert.equal(snap.board,live.stage==='done'?'saved':'burst')
    if(live.stage==='done')assert.equal(snap.b.stallLeft,6)
    if(['cancelled','failed'].includes(live.stage))assert(snap.line.includes('未生效'))
   }
   g.drawImage(snap.c,centers[i]-195,top)
  }
  return c
 }}
}
function verify(file,plan,refs){
 const {width,height,count,pages}=plan
 const exec=(cmd,args)=>execFileSync(cmd,args,{windowsHide:true,maxBuffer:width*height*5})
 const data=JSON.parse(exec('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file]))
 assert.equal(data.streams.length,1)
 const [s]=data.streams
 assert.deepEqual([s.width,s.height,s.codec_name,s.pix_fmt,s.avg_frame_rate,Number(s.nb_read_frames)],
   [width,height,'h264','yuv420p',fps+'/1',count])
 assert(Math.abs(Number(s.duration)-count/fps)<.0001)
 const decoded=refs.map(({n,bytes})=>{
  const rgba=exec('ffmpeg',['-v','error','-i',file,'-vf','select=eq(n\\,'+n+')','-frames:v','1',
    '-pix_fmt','rgba','-f','rawvideo','pipe:1'])
  assert.equal(rgba.length,width*height*4)
  // Evaluate each viewport separately so a static label strip cannot hide frame drift.
  const errors=centers.map(cx=>{
   const x=cx-195,w=390
   let total=0
   for(let y=top;y<top+845;y++)for(let col=x;col<x+w;col++){
    const i=(y*width+col)*4
    total+=Math.abs(.2126*(rgba[i]-bytes[i])+.7152*(rgba[i+1]-bytes[i+1])+.0722*(rgba[i+2]-bytes[i+2]))
   }
   const mae=total/(w*845)
   assert(mae<4,'decoded luminance mismatch '+mae+' at frame '+n+', x='+x)
   return +mae.toFixed(3)
  })
  return {frame:n,lumaMAE:errors}
 })
 return {width,height,fps,frames:count,seconds:Number(s.duration),bytes:fs.statSync(file).size,
   codec:s.codec_name,pixelFormat:s.pix_fmt,pages,decoded,effects:plan.effects,previewOnly:true,pressMs:70,entryMs:220,ruptureMs:180,waitingMs:1200}
}
async function video(){
 const plan=makeFilm()
 const {width,height,count,paint,checks}=plan
 const file=src('proofs/dialogs.mp4'),refs=[]
 const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba',
   '-s',width+'x'+height,'-r',String(fps),'-i','pipe:0','-an',
   '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
   '-c:v','libx264','-crf','15','-preset','fast','-threads','4',
   '-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(proc,'close')
 let pipeError
 proc.stdin.on('error',e=>{pipeError=e})
 try{
  for(let n=0;n<count;n++){
   const bytes=Buffer.from(paint(n).data())
   if(checks.includes(n))refs.push({n,bytes})
   if(pipeError)throw pipeError
   if(!proc.stdin.write(bytes))await once(proc.stdin,'drain')
  }
 }finally{proc.stdin.end()}
 const [code]=await done
 if(pipeError)throw pipeError
 assert.equal(code,0)
 assert.equal(refs.length,checks.length)
 const result=verify(file,plan,refs)
 console.log('dialogs.mp4',result.width,result.height,result.frames,result.fps,result.seconds,result.decoded)
 return result
}
async function main(){
 fs.mkdirSync(src('proofs'),{recursive:true})
 await setup()
 const args=process.argv.slice(2),log=src('checks/video.json')
 const stats=fs.existsSync(log)?JSON.parse(fs.readFileSync(log,'utf8')):{}
 if(!args.includes('--video')){
  for(const id of ids){
   const p=phones(id),img=await loadImage(src('proofs/'+id+'.png'))
   assert.deepEqual([img.width,img.height],[p.width,p.height])
   const g=createCanvas(p.width,p.height).getContext('2d')
   g.imageSmoothingEnabled=false;g.drawImage(img,0,0)
   for(const [i,{x,y,width:w,height:h}]of p.screens.entries()){
    const expected=frame(pick(i),id,p.live).c.getContext('2d').getImageData(0,0,w,h).data
    assert.equal(Buffer.compare(Buffer.from(expected),Buffer.from(g.getImageData(x,y,w,h).data)),0,id+' PNG must stay 1:1')
   }
   stats[id]={...p,exactPixels:true}
   console.log(id+'.png',img.width,img.height)
  }
 }
 if(!args.includes('--stills'))stats.video=await video()
 out('checks/video.json',JSON.stringify(stats,null,2)+'\n')
}
module.exports={setup,phones,makeFilm}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
