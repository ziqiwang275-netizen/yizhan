'use strict'
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {src,png,json,c,items,note,load,layouts,locations,cell,frame,packagePics,mobileIcons,hi,monochrome,round,geom}=require('./render.cjs')
const {canvas,scaled,center,rect,label,ver}=c
const bg='#14312c',ink='#fffcf4',gold='#ffe293',light='#9ce7c8',pale='#b5d4c8',rule='#41675c'
const title=(g,t,x,y,size,col=ink,align='left',bound=Infinity)=>label(g,t,x,y,size,size>=20?'heading':'body',col,align,bound)
const board=(w,h,fn)=>canvas(w,h,g=>{rect(g,0,0,w,h,0,bg);fn(g)})
const line=(g,x,y,w)=>rect(g,x,y,w,1,0,rule)
function shadeCheck(pic){
 const g=pic.getContext('2d'),a=g.getImageData(0,0,pic.width,pic.height).data
 for(let i=0;i<a.length;i+=4)if(a[i+3]>0&&Math.max(a[i],a[i+1],a[i+2])-Math.min(a[i],a[i+1],a[i+2])>1)
  throw Error('grayscale leak at '+i/4%pic.width+' '+Math.floor(i/4/pic.width))
}
function stills(){
 const shots=[],grays=[]
 for(const l of layouts){
  const {W,H,id}=l.o,shot=frame(l),mono=frame(l,0,true)
  assert.deepEqual([shot.width,shot.height],[W,H])
  shadeCheck(mono)
  shots.push(shot);grays.push(mono)
  png('proofs/screens/'+id,shot)
  png('proofs/gray/'+id,mono)
 }
 const margin=20,width=shots.reduce((sum,s)=>sum+s.width+margin,margin)
 png('proofs/phones',board(width,1094,g=>{
  title(g,'鲜活单品试读    /    六列双带',margin,40,30)
  title(g,'B06b    ·    第 56 关    /    手机原大',width-margin,40,19,light,'right')
  line(g,margin,72,width-margin*2)
  let x=margin
  for(const [i,pic]of shots.entries()){
   const {width:w,height:h}=pic,m=note.sizes[i]
   title(g,ver[i]+'   '+w+' × '+h,x,104,19,gold)
   title(g,'柜内宽 '+m.cabinetW.toFixed(2),x+w,104,16,pale,'right')
   g.drawImage(pic,x,136)
   assert(x+w<=width&&136+h<=1094)
   x+=w+margin
  }
 }))
 png('proofs/short',canvas(720,640,g=>{g.drawImage(shots[0],0,0);g.drawImage(grays[0],360,0)}))
 png('proofs/overview',board(1500,1168,g=>{
  title(g,'驿站不慌    /    鲜活单品试读',32,42,32)
  title(g,'B06b     ·     先导四件     /     轮廓与归类',1468,42,20,light,'right')
  line(g,32,87,1436)
  const shot=shots[0],mono=grays[0],rackTop=layouts[0].o.sy
  const top=145,low=top+Math.round((rackTop+34-top)*706/360)
  for(const [i,m]of items.entries()){
   const x=32+i*367,cx=x+164
   title(g,m.word+'    →    '+m.label,cx,133,25,light,'center')
   center(g,packagePics[i],cx,288,248)
   title(g,m.id,cx,435,18,pale,'center')
  }
  line(g,32,473,1436)
  title(g,'短屏双带   ·   彩色',32,513,23,gold)
  title(g,'同一时刻   ·   灰阶',762,513,23,gold)
  for(const [i,pic]of [shot,mono].entries())g.drawImage(pic,0,top,360,rackTop+34-top,32+i*730,549,706,low-top)
  const y=549+low-top
  title(g,'第 56 关局部放大，柜顶只写类名。烘焙和热食沿用原样。',32,y+32,18,pale)
  line(g,32,y+68,1436)
  title(g,'最窄柜格',32,y+111,24,gold)
  title(g,'360 × 640   /   35.67 逻辑像素宽',1468,y+111,18,pale,'right')
  const o=layouts[0].o
  for(const [i,m]of items.entries()){
   const x=32+i*367
   const [v,z,w,h]=o.layout.cells[i][0]
   const hh=118,ww=hh*w/h
   g.drawImage(shot,v,z,w,h,x,y+148,ww,hh)
   rect(g,x+ww+12,y+148,325-ww-12,hh,9,ink)
   center(g,monochrome(mobileIcons[i],true),x+(ww+337)/2,y+207,94)
  }
  assert(y+266<1168)
 }))
 png('proofs/scale',board(1220,978,g=>{
  title(g,'鲜活单品试读    /    移动和入柜',26,40,27)
  title(g,'按原图 100% 查看',1194,40,18,light,'right')
  const cols=[130,306,470,640,790,934,1100]
  const labels=['名称和去处','移动 120 px','入柜 107 px','手机移动','手机入柜','去色入柜','主图剪影']
  const details=['第 56 关','1080 宽稿','1080 宽稿','40.00','35.67','35.67','18.23']
  for(const [i,x]of cols.entries()){
   title(g,labels[i],x,112,19,light,'center')
   title(g,details[i],x,146,16,pale,'center')
  }
  const l=layouts[0].o,boxW=l.layout.boxW
  for(const [i,m]of items.entries()){
   const y=258+181*i
   line(g,24,y-84,1172)
   title(g,m.word,cols[0],y-18,25,ink,'center')
   title(g,m.label,cols[0],y+20,18,pale,'center')
   for(const [col,w]of [[1,120],[2,107],[3,40],[4,boxW],[5,boxW]]){
    const p=col===5?monochrome(packagePics[i]):packagePics[i]
    center(g,p,cols[col],y,w,w*geom.aspect)
   }
   rect(g,cols[6]-51,y-49,102,98,9,ink)
   center(g,monochrome(mobileIcons[i],true),cols[6],y,boxW*geom.symbol[2]/geom.w)
  }
  title(g,'右侧四列以短屏逻辑像素排版，主图尺寸指透明插片的完整方框。',30,930,18,pale)
 }))
 note.stills={width,height:1094,phonePixels:shots.map(p=>[p.width,p.height]),grayValidated:grays.length,receipt:'1x, no scaling of phone panels'}
}
function movement(){
 let frames=0,itemsSeen=0,minGap=Infinity,minClearance=Infinity
 for(const l of layouts){
  const {o}=l,seen=[new Set(),new Set()]
  for(let n=0;n<485;n++){
   const {rows}=locations(o,n/60)
   for(const [i,row]of rows.entries()){
    const sorted=[...row].sort((a,b)=>a.x-b.x)
    for(const [j,p]of sorted.entries()){
     const {x,y,w,h,z,opacity}=p
     assert(x>=w/2&&x+w/2<=o.W&&y-h/2>=o.work&&y+h/2<=o.sy)
     minClearance=Math.min(minClearance,y-h/2-o.work,o.sy-y-h/2)
     if(j>0)minGap=Math.min(minGap,x-sorted[j-1].x-w)
     if(opacity>.99)seen[i].add(z)
     itemsSeen++
    }
   }
   frames++
  }
  assert(seen.every(a=>a.size===4))
  const {rows}=locations(o,0)
  assert(rows[0][0].y+rows[0][0].h/2<rows[1][0].y-rows[1][0].h/2)
 }
 assert(minGap>0&&minClearance>=0)
 note.motion={frames,itemsSeen,minGap:round(minGap),minClearance:round(minClearance),period:4.04,mode:'two passes, each lane shows all four item types'}
}
const fps=60,frames=485,W=1920,H=1080,top=110
const starts=[48,498,976,1504]
function sampleVideo(){
 const c0=board(W,H,g=>{
  title(g,'鲜活单品试读    /    四档双带',48,36,27)
  title(g,'第 56 关    ·    两轮来件    /    每轮 4.04 秒',W-48,36,19,light,'right')
  for(const [i,{o}]of layouts.entries()){
   const x=starts[i]
   title(g,ver[i]+'   '+o.W+' × '+o.H,x,80,20,gold)
   title(g,'1×',x+o.W,80,17,pale,'right')
   assert(x+o.W<W&&top+o.H<H)
  }
 })
 const buffers=layouts.map(({o})=>canvas(o.W,o.H)),g=c0.getContext('2d')
 return n=>{
  const gray=n>=243
  for(const [i,l]of layouts.entries()){
   g.drawImage(frame(l,n/fps,gray,buffers[i]),starts[i],top)
   if(n===0||n===243){
    const x=starts[i],y=top+l.o.H,w=l.o.W
    rect(g,x,y,w,H-y,0,bg)
    title(g,gray?'灰阶   ·   看箱上轮廓':'彩色   ·   看单品归类',x+w/2,y+18,16,light,'center')
   }
  }
  return c0
 }
}
function verify(file,refs){
 const exec=(name,args)=>execFileSync(name,args,{windowsHide:true,maxBuffer:W*H*5})
 const movie=JSON.parse(exec('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file])).streams
 const [s]=movie
 assert.equal(movie.length,1)
 assert.deepEqual([s.width,s.height,s.codec_name,s.avg_frame_rate,Number(s.nb_read_frames)],[W,H,'h264','60/1',frames])
 const decoded=refs.map(({n,bytes})=>{
  const frame=exec('ffmpeg',['-v','error','-i',file,'-vf','select=eq(n\\,'+n+')','-frames:v','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'])
  assert.equal(frame.length,W*H*4)
  const error=layouts.map(({o},i)=>{
   let total=0
   for(let y=o.work;y<o.sy;y++)for(let x=0;x<o.W;x++){
    const j=4*((y+top)*W+x+starts[i])
    total+=Math.abs(.2126*(frame[j]-bytes[j])+.7152*(frame[j+1]-bytes[j+1])+.0722*(frame[j+2]-bytes[j+2]))
   }
   const mae=total/((o.sy-o.work)*o.W)
   assert(mae<4,'belt mismatch '+n+' '+i+' '+mae)
   return round(mae)
  })
  return {n,beltLumaMAE:error}
 })
 return {W,H,fps,frames,seconds:+s.duration,bytes:fs.statSync(file).size,decoded}
}
async function movie(){
 const file=src('proofs/double.mp4')
 const pipe=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','60','-i','pipe:0','-an',
 '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
 '-c:v','libx264','-crf','14','-preset','fast','-threads','4','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(pipe,'close'),render=sampleVideo(),refs=[]
 for(let i=0;i<frames;i++){
  const bytes=render(i).data()
  if(i===110||i===312)refs.push({n:i,bytes:Buffer.from(bytes)})
  if(!pipe.stdin.write(bytes))await once(pipe.stdin,'drain')
 }
 pipe.stdin.end()
 const [code]=await done;assert.equal(code,0)
 return verify(file,refs)
}
async function main(){
 await load();stills();movement()
 json('checks/layout',note)
 console.log(note.motion)
 if(!process.argv.includes('--stills')){
  const result=await movie()
  json('checks/video',result);console.log(result)
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
