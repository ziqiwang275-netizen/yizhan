'use strict'
// Offline review plates. All screenshots and animations use the same phone renderer.
const {spawn,execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const fs=require('node:fs'),{createHash}=require('node:crypto')
const {loadImage,image,items,signs,labels}=require('./base.cjs')
const {load,frame,layouts,src,out,png,createCanvas,fx}=require('./render.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const colors={paper:'#192039',ink:'#fff8ea',warm:'#ffe6a5',gold:'#ffd578',edge:'#465376',muted:'#d1dcf3'}
const {paper,ink,warm,gold,edge,muted}=colors
const fps=60
const phonespec=[[360,640,'短屏'],[390,845,'基准屏'],[430,932,'宽屏'],[360,840,'长屏']]
const ids=['open','scan','rush']
const specs={
 open:{level:61,cols:6,lanes:2,title:'普通盲盒',order:[10,9]},
 scan:{level:70,cols:6,lanes:2,title:'扫码揭示',order:[10,5]},
 rush:{level:80,cols:6,lanes:2,title:'临界警报',order:[23,17]}
}
const tags=[],icons=[]
const t=300,scan=320,reveal=920,start=1260,land=2160,duration=3600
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
function fit(g,img,x,y,w,h){
 const ratio=Math.min(w/img.width,h/img.height),iw=img.width*ratio,ih=img.height*ratio
 const l=x-iw/2,t=y-ih/2
 assert(l>=0&&t>=0&&l+iw<=g.canvas.width&&t+ih<=g.canvas.height)
 g.drawImage(img,l,t,iw,ih)
 return [l,t,iw,ih]
}
function pick(id,i){
 const o=layouts[id][i],s=specs[id]
 assert.deepEqual(fx.timing(id),{scan,reveal,start,land,duration})
 assert.equal(fx.rows[id].item,s.order[0])
 assert.deepEqual([o.W,o.H],phonespec[i].slice(0,2))
 assert.deepEqual([o.level,o.layout.heads.length,o.layout.cells[0].length,o.lanes.length],
  [s.level,s.cols,s.cols,s.lanes],id)
 assert.deepEqual(o.rack.labels,labels.slice(0,s.cols))
 for(const item of s.order)assert.equal(o.rack.labels[items[item].zone],items[item].label)
 return o
}
function caption(g,id,x,y,w,title){
 const {level,cols}=specs[id]
 const a=write(g,'第 '+level+' 关',x,y,18,gold)
 const b=write(g,title,x+a+18,y,21,ink)
 const d=write(g,cols+' 列 × '+cols+' 格',x+w,y,16,muted,'right')
 assert(a+b+d+36<w)
}
function heading(g,left,right,m=22){
 const a=write(g,left,m,31,26,ink)
 const b=write(g,right,g.canvas.width-m,31,17,muted,'right')
 assert(a+b+2*m+20<g.canvas.width)
 line(g,m,57,g.canvas.width-2*m)
}
async function setup(){
 await load()
 await Promise.all(signs.map(async(key,i)=>{tags[i]=await image('tags/'+key+'.png')}))
 await Promise.all(items.map(async({key,dir},i)=>{icons[i]=await image(dir+'/mobile/'+key+'.png')}))
 for(const img of tags)assert.deepEqual([img.width,img.height],[432,180])
 for(const img of icons)assert.deepEqual([img.width,img.height],[144,144])
}
function phones(id){
 const a=phonespec.map((_,i)=>pick(id,i)),m=20,y=107
 const {level,cols,title}=specs[id]
 const w=m+a.reduce((n,o)=>n+o.W+m,0),h=y+m+Math.max(...a.map(o=>o.H))
 const {c,g}=plate(w,h)
 heading(g,'夜市潮玩    /    第 '+level+' 关    ·    '+title,cols+' 列 × '+cols+' 格    /    '+t+' ms    /    手机原大 1×',m)
 g.imageSmoothingEnabled=false
 const screens=[]
 let x=m
 for(const [i,o]of a.entries()){
  const {c:screen,item,z,step}=frame(o,id,t)
  if(id==='scan')assert.deepEqual([item,z,step],[null,null,'hidden'])
  assert.deepEqual([screen.width,screen.height],[o.W,o.H])
  const a=write(g,phonespec[i][2],x,82,18,warm)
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
function catalog(g){
 // The legend stays outside every phone viewport. Use the six shelf tags and
 // the same standalone phone icons used on the parcel labels.
 const left=1424,width=466,center=left+width/2,top=98,pitch=932/6
 rect(g,1400,68,1,995,0,edge)
 write(g,'货架挂牌',left+70,79,19,warm,'center')
 write(g,'面单上的单品',left+315,79,19,warm,'center')
 for(const [zone,img]of tags.entries()){
  const cy=top+pitch*(zone+.5)
  const box=fit(g,img,left+70,cy,140,62)
  for(let j=0;j<4;j++){
   const k=zone*4+j,x=left+194+j*78
   const icon=fit(g,icons[k],x,cy-14,72,72)
   assert(icon[0]>=box[0]+box[2]+12&&icon[0]+icon[2]<=left+width)
   write(g,items[k].name,x,cy+41,17,ink,'center',74)
  }
  if(zone)line(g,left,Math.round(cy-pitch/2),width)
 }
 line(g,left,top+932,width)
 write(g,'6 个分区    /    24 件商品',center,1054,18,muted,'center')
}
function makeFilm(){
 const width=1920,height=1080,top=98,margin=30,stride=460
 const {c,g}=plate(width,height)
 const frames=duration*fps/1000,count=frames*2
 assert(Number.isInteger(frames))
 const pages=[0,1].map(page=>{
  const panels=ids.map(id=>{
   const item=specs[id].order[page],{name,label,zone}=items[item]
   const o=pick(id,2),row=fx.rows[id],packed=row.stock[zone]+1===specs[id].cols
   assert.equal(Boolean(o.rewards[zone].direct.packed),packed)
   const title=id==='open'?'普通'+name:specs[id].title
   return {id,title,level:specs[id].level,item,name,label,zone,lane:row.lane,...fx.timing(id),packed,steps:[]}
  })
  return {panels,frames,startFrame:frames*page}
 })
 const views=ids.map((id,i)=>{
  const o=pick(id,2),x=margin+stride*i
  return {o,x,screen:createCanvas(o.W,o.H)}
 })
 heading(g,'驿站不慌    /    夜市潮玩','B06c    ·    430 × 932    /    原速    ·    60 fps',margin)
 catalog(g)
 const checks=pages.flatMap(p=>[t,scan+310,reveal+90,(start+land)/2,land+185].map(ms=>p.startFrame+Math.round(ms*fps/1000)))
 // The scan panel and caption must match across both candidate contents until reveal.
 const hiddenFrames=new Map()
 return {width,height,count,pages,checks,hiddenFrames,paint(n){
  const page=pages[Math.floor(n/frames)],ms=(n-page.startFrame)*1000/fps
  for(const [i,panel]of page.panels.entries()){
   const {id,item,name,label,zone,packed,steps}=panel
   const {x,o,screen}=views[i]
   if(n===page.startFrame){
    rect(g,x,60,o.W,top-60,0,paper)
    caption(g,id,x,79,o.W,panel.title)
   }
   const snap=frame(o,id,ms,false,1,screen,{item})
   const concealed=id==='scan'&&ms<reveal
   const step=concealed?(ms<scan?'hidden':'scan'):ms<start?'ready':ms<land?'drag':packed?'pack':'land'
   assert.deepEqual([snap.c.width,snap.c.height,snap.item,snap.z,snap.step,snap.visible],
    [o.W,o.H,concealed?null:item,concealed?null:zone,step,!concealed])
   assert.equal(snap.age,ms-land)
   if(snap.hover>=0)assert.equal(snap.hover,zone)
   if(steps.at(-1)?.step!==step)steps.push({step,frame:n})
   g.drawImage(snap.c,x,top)
   rect(g,x,top+o.H,o.W,height-top-o.H,0,paper)
   const word=concealed?(ms<scan?'问号贴纸    /    待扫码':'正在扫码    /    等待揭开'):
    ms<start?'看面单    /    '+name:ms<land?name+'    →    '+label:packed?name+'入柜    /    '+label+'满列封箱':name+'已入柜    /    '+label
   write(g,word,x+o.W/2,1054,21,warm,'center',o.W-12)
   if(concealed){
    assert.equal(snap.hover,-1)
    const digest=createHash('sha256').update(g.getImageData(x,60,o.W,height-60).data).digest('hex')
    if(!page.startFrame)hiddenFrames.set(n,digest)
    else assert.equal(digest,hiddenFrames.get(n-page.startFrame),'premature reveal at '+ms+' ms')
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
  const errors=[[30,430],[490,430],[950,430],[1424,466]].map(([x,w])=>{
   let total=0
   for(let y=98;y<1030;y++)for(let col=x;col<x+w;col++){
    const i=(y*width+col)*4
    total+=Math.abs(.2126*(rgba[i]-bytes[i])+.7152*(rgba[i+1]-bytes[i+1])+.0722*(rgba[i+2]-bytes[i+2]))
   }
   const mae=total/(w*932)
   assert(mae<4,'decoded luminance mismatch '+mae+' at frame '+n+', x='+x)
   return +mae.toFixed(3)
  })
  return {frame:n,lumaMAE:errors}
 })
 return {width,height,fps,frames:count,seconds:Number(s.duration),bytes:fs.statSync(file).size,
   codec:s.codec_name,pixelFormat:s.pix_fmt,pages,decoded}
}
async function video(){
 const plan=makeFilm()
 const {width,height,count,paint,checks}=plan
 const file=src('proofs/night.mp4'),refs=[]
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
 assert.equal(plan.hiddenFrames.size,Math.ceil(reveal*fps/1000))
 result.identicalPreRevealFrames=plan.hiddenFrames.size
 console.log('night.mp4',result.width,result.height,result.frames,result.fps,result.seconds,result.decoded)
 return result
}
async function main(){
 fs.mkdirSync(src('proofs'),{recursive:true})
 await setup()
 const args=process.argv.slice(2),log=src('proofs/exports.json')
 const stats=fs.existsSync(log)?JSON.parse(fs.readFileSync(log,'utf8')):{}
 if(!args.includes('--video')){
  for(const id of ids){
   const p=phones(id),img=await loadImage(src('proofs/'+id+'.png'))
   assert.deepEqual([img.width,img.height],[p.width,p.height])
   const g=createCanvas(p.width,p.height).getContext('2d')
   g.drawImage(img,0,0)
   for(const [i,{x,y,width:w,height:h}]of p.screens.entries()){
    const expected=frame(pick(id,i),id,t).c.getContext('2d').getImageData(0,0,w,h).data
    assert.equal(Buffer.compare(Buffer.from(expected),Buffer.from(g.getImageData(x,y,w,h).data)),0,id+' PNG must stay 1:1')
   }
   stats[id]={...p,exactPixels:true}
   console.log(id+'.png',img.width,img.height)
  }
 }
 if(!args.includes('--stills'))stats.video=await video()
 out('proofs/exports.json',JSON.stringify(stats,null,2)+'\n')
}
module.exports={setup,phones,makeFilm}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
