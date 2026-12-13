'use strict'
// Offline review plates. All screenshots and animations use the same phone renderer.
const {spawn,execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const fs=require('node:fs'),path=require('node:path')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const {load,frame,layouts,fx,src,out,png}=require('./render.cjs')
const {label,rect}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const colors={paper:'#14312c',ink:'#fffdf4',mint:'#9ce7c8',gold:'#ffe294',edge:'#41675c',muted:'#b5d4c8'}
const {paper,ink,mint,gold,edge,muted}=colors
const fps=60
const phonespec=[[360,640,'短屏'],[390,845,'基准屏'],[430,932,'宽屏'],[360,840,'长屏']]
const ids=['four','dense','five']
const specs={
 four:{level:21,z:0,cols:4,rows:4,title:'美妆',before:'口红与粉盒',drag:'送到第一列',after:'美妆列装满，打包发货',t:410},
 dense:{level:33,z:1,cols:4,rows:5,title:'食品急件',before:'看面单和箱顶秒牌',drag:'把食品急件送到第二列',after:'急件送达',t:410},
 five:{level:36,z:4,cols:5,rows:5,title:'礼盒',before:'蝴蝶结礼盒',drag:'送到第五列',after:'礼盒入柜',t:830},
 reveal:{level:36,z:2,cols:5,rows:5,title:'遮挡件',before:'扫码后看面单',drag:'送到第三列',after:'数码入柜'},
 clothes:{level:36,z:3,cols:5,rows:5,title:'服饰',before:'短袖上衣',drag:'送到第四列',after:'服饰入柜'}
}
const pairs=['beauty','food','digital','clothing','gift'].map(key=>({key}))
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
 const o=layouts[fx.family(id)][i],spec=specs[id]
 assert.deepEqual([o.W,o.H],phonespec[i].slice(0,2))
 assert.deepEqual([o.layout.heads.length,o.layout.cells[0].length,o.lanes.length],[spec.cols,spec.rows,1],id)
 assert.deepEqual([fx.rows[id].level,fx.rows[id].z],[spec.level,spec.z],id)
 return o
}
function caption(g,id,x,y,w){
 const {title,level,cols,rows}=specs[id]
 const a=write(g,'第 '+level+' 关',x,y,18,gold)
 const b=write(g,title,x+a+18,y,21,ink)
 const d=write(g,cols+' 列 × '+rows+' 格',x+w,y,16,muted,'right')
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
 for(const p of pairs){
  p.box=await loadImage(src('packages/'+p.key+'.png'))
  p.tag=await loadImage(src('tags/'+p.key+'.png'))
 }
}
function overview(){
 // The labels and parcel faces above the screens are direct, unedited exports.
 const m=22,phoneW=390,phoneH=845,w=m*4+phoneW*3,h=1282,top=h-phoneH-m
 const {c,g}=plate(w,h)
 heading(g,'驿站不慌    /    电商大促','B06a    ·    午后驿站    /    五种面单与挂牌')
 const pitch=(w-2*m)/5,sourcePairs=[]
 for(const [i,{key,box,tag}]of pairs.entries()){
  const x=m+(i+.5)*pitch
  const p=fit(g,box,x,162,182,164),q=fit(g,tag,x,305,218,106)
  assert(p[1]+p[3]<q[1])
  sourcePairs.push({key,box:p,tag:q})
 }
 line(g,m,top-51,w-2*m)
 const shots=[]
 for(const [i,id]of ids.entries()){
  const x=m+(m+phoneW)*i,t=specs[id].t,o=pick(id,1)
  const snap=frame(o,id,t,false,2)
  caption(g,id,x,top-25,phoneW)
  g.drawImage(snap.c,x,top,phoneW,phoneH)
  shots.push({id,t,x,y:top,width:phoneW,height:phoneH})
 }
 png('proofs/overview',c)
 return {width:w,height:h,shots,sourcePairs}
}
function phones(id){
 const a=phonespec.map((_,i)=>pick(id,i)),m=20,y=107
 const {level,cols,rows,t,title}=specs[id]
 const w=m+a.reduce((n,o)=>n+o.W+m,0),h=y+m+Math.max(...a.map(o=>o.H))
 const {c,g}=plate(w,h)
 heading(g,'电商大促    /    第 '+level+' 关    ·    '+title,cols+' 列 × '+rows+' 格    /    '+t+' ms    /    手机原大 1×',m)
 g.imageSmoothingEnabled=false
 const screens=[]
 let x=m
 for(const [i,o]of a.entries()){
  const {c:screen}=frame(o,id,t)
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
function makeFilm(){
 const width=1920,height=1080,top=98,margin=30,stride=460
 const {c,g}=plate(width,height)
 const rows=[ids,['reveal','clothes','five']]
 let count=0
 const pages=rows.map(keys=>{
  const panels=keys.map(id=>({id,...fx.timing(id)}))
  const frames=Math.ceil(Math.max(...panels.map(p=>p.duration))*fps/1000)
  const startFrame=count;count+=frames
  return {panels,frames,startFrame}
 })
 const layers=ids.map(()=>createCanvas(860,1864))
 const right=1424,centers=[right+86,width-margin-115]
 heading(g,'驿站不慌    /    电商大促','B06a    ·    430 × 932    /    原速    ·    60 fps',margin)
 rect(g,1400,68,1,995,0,edge)
 write(g,'包裹面单',centers[0],79,19,mint,'center')
 write(g,'货架挂牌',centers[1],79,19,mint,'center')
 for(const [i,p]of pairs.entries()){
  const y=top+932*(i+.5)/5
  const box=fit(g,p.box,centers[0],y,149,135)
  const tag=fit(g,p.tag,centers[1],y,219,109)
  assert(box[0]+box[2]+26<tag[0])
  if(i>0)line(g,right,Math.round(y-932/10),width-right-margin)
 }
 const checks=pages.flatMap(p=>[p.startFrame+22,p.startFrame+Math.round((p.panels[0].land+185)*fps/1000)])
 return {width,height,count,pages,checks,paint(n){
  const page=n>=pages[1].startFrame?1:0
  const {startFrame,panels}=pages[page],ms=(n-startFrame)*1000/fps
  for(const [i,{id,start,land,duration}]of panels.entries()){
   if(ms>=duration+1000/fps)continue
   const x=margin+stride*i,t=Math.min(ms,duration),o=pick(id,2)
   if(n===startFrame){
    rect(g,x,60,o.W,top-60,0,paper)
    caption(g,id,x,79,o.W)
   }
   const snap=frame(o,id,t,false,2,layers[i])
   g.drawImage(snap.c,x,top,o.W,o.H)
   rect(g,x,top+o.H,o.W,height-top-o.H,0,paper)
   const spec=specs[id]
   write(g,t<start?spec.before:t<land?spec.drag:spec.after,x+o.W/2,1054,21,mint,'center',o.W-12)
  }
  if(n===startFrame){
   rect(g,right,top+932,width-right,height-top-932,0,paper)
   write(g,page?'第 36 关    /    后三列':'第 21、33、36 关    /    三种柜型',(right+width-margin)/2,1054,18,muted,'center')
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
  const errors=[30,490,950,1424].map(x=>{
   let total=0
   for(let y=98;y<1030;y++)for(let col=x;col<x+430;col++){
    const i=(y*width+col)*4
    total+=Math.abs(.2126*(rgba[i]-bytes[i])+.7152*(rgba[i+1]-bytes[i+1])+.0722*(rgba[i+2]-bytes[i+2]))
   }
   const mae=total/(430*932)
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
 const file=src('proofs/promo.mp4'),refs=[]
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
 console.log('promo.mp4',result.width,result.height,result.frames,result.fps,result.seconds,result.decoded)
 return result
}
async function main(){
 fs.mkdirSync(src('proofs'),{recursive:true})
 await setup()
 const args=process.argv.slice(2),log=src('proofs/checks.json')
 const stats=fs.existsSync(log)?JSON.parse(fs.readFileSync(log,'utf8')):{}
 if(!args.includes('--video')){
  for(const name of ['overview',...ids]){
   const plate=name==='overview'?overview():phones(name)
   const img=await loadImage(src('proofs/'+name+'.png'))
   assert.deepEqual([img.width,img.height],[plate.width,plate.height])
   console.log(name+'.png',img.width,img.height)
   stats[name]=plate
  }
 }
 if(!args.includes('--stills'))stats.video=await video()
 out('proofs/checks.json',JSON.stringify(stats,null,2)+'\n')
}
module.exports={setup,overview,phones,makeFilm}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})

