'use strict'
// Offline review plates. All screenshots and animations use the same phone renderer.
const {spawn,execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {load,frame,layouts,data,src,out,png,createCanvas}=require('./render.cjs')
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
const ids=['route','new','gate','exact','promo','fresh','night','final','perfect']
function pick(i){
 const o=layouts[i]
 assert.deepEqual([o.W,o.H],phonespec[i].slice(0,2))
 return o
}
function phones(id){
 const p=data.profiles[id],chapter=p.start,meta=data.chapters[chapter-1]
 const gap=20,y=107,w=layouts.reduce((n,o)=>n+o.W+gap,gap),h=y+gap+Math.max(...layouts.map(o=>o.H))
 const {c,g}=plate(w,h)
 heading(g,'选关    /    '+p.title,'第 '+chapter+' 章    ·    '+meta.name+'    /    手机原大 1×',gap)
 g.imageSmoothingEnabled=false
 const screens=[]
 let x=gap
 for(let i=0;i<4;i++){
  const o=pick(i),screen=frame(o,id,chapter).c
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
 return {width:w,height:h,chapter,screens}
}
// The three panes show independent, immutable examples. A page turn only
// changes the chapter number of the same profile. No level results are written.
const centers=[453,960,1467],top=136
function panel(id,title,chapter,press,release){
 const p=data.profiles[id],page=p.pages[chapter-1],turn=press==='next'||press==='prev'
 const destination=turn?chapter+(press==='next'?1:-1):chapter
 assert(p.pages[destination-1])
 if(!turn){
  const card=page.cards.find(r=>'lv'+r.id===press)
  assert(card?.enabled&&['current','passed'].includes(card.state),id+' '+press+' unavailable')
  if(id==='perfect')assert(card.grade==='S'&&card.stars===3)
  else assert.equal(card.state,'current')
 }
 return {id,title,chapter,press,release,destination,turn}
}
function interaction(p,localFrame){
 // Hold at full depth for 80 ms before release. Everything else is sampled
 // directly in logical milliseconds so that the phone animation runs at 1×.
 const ms=(localFrame-p.release)*1000/fps,live={}
 if(ms>=-150&&ms<110){
  live.press=p.press
  live.push=ms<0?Math.min(1,(ms+150)/70):Math.pow(1-ms/110,2)
 }
 if(ms>=0&&p.turn&&ms<220)Object.assign(live,{from:p.chapter,pageMs:ms})
 if(ms>=0&&!p.turn&&ms<1400)Object.assign(live,{notice:p.press,noticeMs:ms})
 return {chapter:ms<0?p.chapter:p.destination,live}
}
function makeFilm(){
 const width=1920,height=1080,o=pick(1)
 const {c,g}=plate(width,height)
 const pages=[],checks=[],screens=centers.map(()=>createCanvas(o.W,o.H))
 let count=0,lastSection=null
 const cache=[]
 function section(name,frames,panels){
  pages.push({name,frames,panels,startFrame:count})
  checks.push(count,count+panels[0].release-3,count+panels[1].release+4,
   count+panels[2].release+16,count+frames-1)
  count+=frames
 }
 const {route,gate,exact}=data.profiles
 assert(route.pages[1].open&&route.pages[1].cards.every(v=>v.state==='level'))
 assert(gate.pages[1].gap===1&&gate.pages[1].cards.every(v=>v.state==='chapter'))
 assert(exact.pages[1].gap===0&&exact.current===11)
 section('第二章的两种锁定',294,[
  panel('route','星够了，前关未过',1,'next',84),
  panel('gate','首章已过，还差一星',1,'next',102),
  panel('exact','刚好达标，开放第 11 关',1,'next',120)
 ])
 section('跨主题翻页',258,[
  panel('promo','社区片区  →  电商大促',2,'next',72),
  panel('fresh','电商大促  →  同城鲜活',4,'next',90),
  panel('night','同城鲜活  →  夜市潮玩',6,'next',108)
 ])
 section('关卡按压与回弹',300,[
  panel('route','第 7 关  ·  普通卡',1,'lv7',78),
  panel('final','第 99 关  ·  待挑战',10,'lv99',114),
  panel('perfect','第 99 关  ·  满星重玩',10,'lv99',150)
 ])
 return {width,height,count,pages,checks,paint(n){
  const page=pages.find(p=>n<p.startFrame+p.frames)
  const local=n-page.startFrame
  if(page!==lastSection){
   rect(g,0,0,width,height,0,paper)
   heading(g,'驿站不慌    /    '+page.name,'B07    ·    选关    /    390 × 845    ·    60 fps',64)
   for(const [i,p]of page.panels.entries())write(g,p.title,centers[i],99,22,gold,'center',390)
   lastSection=page
   cache.length=0
  }
  for(const [i,p]of page.panels.entries()){
   const state=interaction(p,local),key=JSON.stringify(state)
   if(cache[i]===key)continue
   const snap=frame(o,p.id,state.chapter,state.live,1,screens[i])
   assert.deepEqual([snap.c.width,snap.c.height,snap.chapter,snap.profile],[390,845,state.chapter,p.id])
   assert.equal(snap.feedback,state.live.notice||null)
   if(state.live.press)assert(snap.targets.some(b=>b.act===state.live.press&&b.enabled))
   g.drawImage(snap.c,centers[i]-195,top)
   cache[i]=key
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
   codec:s.codec_name,pixelFormat:s.pix_fmt,pages,decoded,previewOnly:true,pressMs:70,releaseMs:110,pageMs:220,noticeMs:1400}
}
async function video(){
 const plan=makeFilm()
 const {width,height,count,paint,checks}=plan
 const file=src('proofs/levels.mp4'),refs=[]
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
 console.log('levels.mp4',result.width,result.height,result.frames,result.fps,result.seconds,result.decoded)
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
    const expected=frame(pick(i),id,p.chapter).c.getContext('2d').getImageData(0,0,w,h).data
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
