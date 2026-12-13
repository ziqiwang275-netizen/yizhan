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
const ids=['night_rush','scan_mystery','heavy_express','return_storm','dual_turbo','easy','mild','brisk']
const cues={
 night_rush:'易碎件上架后加固',scan_mystery:'先扫码，再归类',heavy_express:'超重件先过磅',
 return_storm:'退货袋进异常箱',dual_turbo:'下层来件，送到鲜花列',
 easy:'两列分拣',mild:'大件入柜',brisk:'易碎件上架后加固'
}
// At 850 ms the sticker is almost peeled but its contents are not yet visible.
const freeze=id=>id==='scan_mystery'?600:850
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
function pick(id,i){
 const o=layouts[id][i],s=o.sample
 assert.deepEqual([o.W,o.H],phonespec[i].slice(0,2))
 assert.deepEqual([s.id,o.layout.heads.length,o.layout.cells[0].length,o.lanes.length],
  [id,s.cols,s.rows,s.belts])
 assert.equal(!!o.scale,id==='heavy_express')
 assert.equal(!!o.bin,id==='return_storm')
 assert.deepEqual(o.rack.labels,s.labels)
 return o
}
function details(o){
 const s=o.sample
 return s.cols+' 列 × '+s.rows+' 格    ·    '+(s.belts===2?'双带':'单带')
}
function heading(g,left,right,m=22){
 const a=write(g,left,m,31,26,ink)
 const b=write(g,right,g.canvas.width-m,31,17,muted,'right')
 assert(a+b+2*m+20<g.canvas.width)
 line(g,m,57,g.canvas.width-2*m)
}
async function setup(){await load()}
const still=(o,id)=>frame(o,id,freeze(id),false,1,undefined,{stage:'play'}).c
function phones(id){
 const t=freeze(id)
 const a=phonespec.map((_,i)=>pick(id,i)),m=20,y=107
 const {mode,title}=a[0].sample
 const w=m+a.reduce((n,o)=>n+o.W+m,0),h=y+m+Math.max(...a.map(o=>o.H))
 const {c,g}=plate(w,h)
 heading(g,(mode==='daily'?'每日无尽':'解压')+'    /    '+title,details(a[0])+'    /    '+t+' ms    /    手机原大 1×',m)
 g.imageSmoothingEnabled=false
 const screens=[]
 let x=m
 for(const [i,o]of a.entries()){
  const screen=still(o,id)
  assert.deepEqual([screen.width,screen.height],[o.W,o.H])
  const a=write(g,phonespec[i][2],x,82,18,mint)
  const b=write(g,o.W+' × '+o.H,x+o.W,82,16,muted,'right')
  assert(a+b+18<o.W&&x+o.W<=w-m&&y+o.H<=h-m)
  g.drawImage(screen,x,y)
  const raw=screen.getContext('2d').getImageData(0,0,o.W,o.H).data
  assert.equal(Buffer.compare(Buffer.from(raw),Buffer.from(g.getImageData(x,y,o.W,o.H).data)),0,id+' must stay 1:1')
  screens.push({width:o.W,height:o.H,x,y,pixels:o.W*o.H})
  x+=o.W+m
 }
 assert.equal(x,w)
 png('proofs/'+id,c)
 return {width:w,height:h,t,screens}
}
const centers=[453,960,1467],top=140
function makeFilm(){
 const width=1920,height=1080
 const {c,g}=plate(width,height)
 const screens=centers.map(()=>createCanvas(390,845))
 const relax=['easy','mild','brisk'],next=relax.map(id=>pick(id,1).sample.next)
 assert.deepEqual(next,['mild','brisk','easy'])
 const pages=[],checks=[]
 let holdKey=''
 let count=0
 function section(name,ids,entry,pause=0){
  const play=204,frames=entry+play+pause,startFrame=count
  const panels=ids.map(id=>{
   const o=pick(id,1),{title,next,nextTitle}=o.sample
   return {id,title,next,nextTitle}
  })
  pages.push({name,panels,entry,play,pause,frames,startFrame})
  if(entry)checks.push(count+24)
  else checks.push(count)
  checks.push(count+entry+51,count+entry+125)
  if(pause)checks.push(count+frames-3)
  count+=frames
 }
 section('每日无尽    /    来件与归类',['night_rush','scan_mystery','dual_turbo'],120)
 section('每日无尽    /    处理特殊件',['return_storm','heavy_express','scan_mystery'],120)
 section('解压    /    三档对照',relax,120,108)
 section('解压    /    换档重开',next,0)
 return {width,height,count,pages,checks,paint(n){
  const page=pages.find(p=>n<p.startFrame+p.frames)
  const index=n-page.startFrame,entry=index<page.entry,pause=index>=page.entry+page.play
  const stage=entry?'entry':pause?'pause':'play'
  const ms=entry?0:pause?3400:(index-page.entry)*1000/fps
  const left=page.frames-index
  const live={stage}
  const remain=entry?page.entry-index:pause?left:page.pause?page.entry+page.play-index:Infinity
  if(remain<=8){
   live.press=entry?'start':pause?'restart':'pause'
   live.push=Math.min(1,(9-remain)/5)
  }
  const key=stage==='play'||live.press?'':page.startFrame+stage
  if(key&&holdKey===key)return c
  holdKey=key
  if(!index||index===page.entry||index===page.entry+page.play){
   rect(g,0,0,width,height,0,paper)
   heading(g,'驿站不慌    /    '+page.name,'B06e    ·    390 × 845    /    原速    ·    60 fps',64)
   for(const [i,p]of page.panels.entries()){
    const o=pick(p.id,1),cx=centers[i],x=cx-195
    const a=write(g,p.title,x,102,24,gold)
    const b=write(g,details(o),x+390,103,17,muted,'right')
    assert(a+b+22<390)
    const subtitle=entry?'入场卡':pause?'暂停    /    切到'+p.nextTitle:cues[p.id]
    write(g,subtitle,cx,1028,22,mint,'center',390)
   }
  }
  for(const [i,{id}]of page.panels.entries()){
   const o=pick(id,1),x=centers[i]-195
   const snap=frame(o,id,ms,false,1,screens[i],live)
   assert.deepEqual([snap.c.width,snap.c.height,snap.stage,snap.kind,snap.theme],[390,845,stage,o.sample.kind,o.sample.theme])
   if(id==='scan_mystery')assert.equal(snap.visible,ms>=900)
   if(live.press)assert(snap.targets.some(b=>b.act===live.press))
   if(pause)assert.equal(snap.targets.find(b=>b.act==='restart').text,'换到'+o.sample.nextTitle)
   g.drawImage(snap.c,x,top)
   if(!page.entry&&!index){
    // A restarted scene must equal a fresh render of the next tier at time zero.
    const start=frame(o,id,0,false,1,undefined,{stage:'play'}).c
    assert.equal(Buffer.compare(Buffer.from(start.data()),Buffer.from(snap.c.data())),0)
   }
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
   codec:s.codec_name,pixelFormat:s.pix_fmt,pages,decoded,restartedAtZero:pages.at(-1).panels.map(p=>p.id)}
}
async function video(){
 const plan=makeFilm()
 const {width,height,count,paint,checks}=plan
 const file=src('proofs/modes.mp4'),refs=[]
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
 console.log('modes.mp4',result.width,result.height,result.frames,result.fps,result.seconds,result.decoded)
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
   g.drawImage(img,0,0)
   for(const [i,{x,y,width:w,height:h}]of p.screens.entries()){
    const expected=still(pick(id,i),id).getContext('2d').getImageData(0,0,w,h).data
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
