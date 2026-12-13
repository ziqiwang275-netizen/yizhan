'use strict'
const {load,frame,layouts,src,png,createCanvas}=require('./render.cjs')
const {c,fs,json,assert,loadImage}=require('./base.cjs')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const report={stills:[],frames:0}
const mixed={},all={profile:'all'},fresh={profile:'new',page:1,selected:'w_fish',detail:true,reveal:true},china={...all,filter:'special',selected:'s_china',detail:true}
const last={...all,page:2},locked={profile:'none',selected:'s_furniture',detail:true}
const base='#14342f',white='#fff9e7',teal='#a1eacb'
const label=(g,a,x,y,z,color=white,align='left')=>c.label(g,a,x,y,z,'heading',color,align)
async function sheet(name,title,spec){
 const w=spec.reduce((v,r)=>v+r[0].W+20,20),h=Math.max(...spec.map(r=>r[0].H))+120
 const canvas=createCanvas(w,h),g=canvas.getContext('2d')
 c.rect(g,0,0,w,h,0,base)
 label(g,'驿站不慌    /    '+title,20,30,24)
 label(g,'B08   ·   包裹图鉴      /      1×',w-20,30,16,teal,'right')
 c.rect(g,20,58,w-40,1,0,'#4f736b')
 let x=20
 const refs=[]
 for(const [o,word,l]of spec){
  const screen=frame(o,l).c
  label(g,word,x,79,17,teal);label(g,o.W+' × '+o.H,x+o.W,79,14,white,'right')
  g.drawImage(screen,x,100);refs.push({screen,x});x+=o.W+20
 }
 png('proofs/'+name,canvas)
 const img=await loadImage(src('proofs/'+name+'.png'))
 g.drawImage(img,0,0)
 for(const {screen,x}of refs){
  assert(Buffer.from(g.getImageData(x,100,screen.width,screen.height).data).equals(screen.data()))
 }
 report.stills.push({name,views:spec.length,w,h})
}
const events=[
 [0,'查看收藏进度',all],[48,'只看特殊件',{...all,filter:'special',turn:1}],
 [91,'放大插图',china],[157,'保留选中',{...china,detail:false}],
 [192,'另一份样例 · 新收录',fresh],[268,'合上图鉴',{...fresh,reveal:false,detail:false}],
 [304,'翻到末页',{profile:'new',page:2,turn:1}]
]
function state(n){
 const i=events.findLastIndex(e=>n>=e[0]),[start,title,l]=events[i],end=events[i+1]?.[0]||500
 const press=['tab-special','s_china','close','','close','next',''][i]
 return {title,l:{...l,ms:(n-start)*1000/60,press,push:Math.max(0,Math.min(1,(n-end+8)/4))}}
}
async function video(){
 const f=src('proofs/catalog.mp4'),w=1280,h=960
 const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r','60','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',f],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const exit=once(proc,'close')
 const canvas=createCanvas(w,h),g=canvas.getContext('2d'),o=layouts[1]
 const samples=new Map()
 for(let n=0;n<360;n++){
  const {title,l}=state(n)
  c.rect(g,0,0,w,h,0,base)
  label(g,'驿站不慌    /    包裹图鉴',37,44,24)
  label(g,title,w/2,44,20,teal,'center');label(g,'B08    ·    原速 60 fps',w-37,44,16,white,'right')
  for(const [i,live]of [l,{...l,low:true},locked].entries()){
   const x=35+410*i
   g.drawImage(frame(o,live).c,x,87)
   label(g,['常规动效','减弱动效','未收集详情'][i],x,70,14,teal)
  }
  const b=Buffer.from(canvas.data())
  if([12,55,112,201,211,238,324].includes(n))samples.set(n,b)
  if(!proc.stdin.write(b))await once(proc.stdin,'drain')
 }
 proc.stdin.end();assert.equal((await exit)[0],0)
 const run=(cmd,args)=>execFileSync(cmd,['-v','error',...args],{windowsHide:true,maxBuffer:15e6})
 const meta=JSON.parse(run('ffprobe',['-show_streams','-of','json',f])).streams[0]
 assert.deepEqual([meta.width,meta.height,meta.avg_frame_rate,+meta.nb_frames],[w,h,'60/1',360])
 report.frames=360;report.bytes=fs.statSync(f).size;report.samples=[]
 for(const [n,b]of samples){
  const actual=run('ffmpeg',['-ss',String(n/60),'-i',f,'-frames:v','1','-f','rawvideo','-pix_fmt','rgba','pipe:1'])
  assert.equal(actual.length,b.length)
  let error=0
  for(let j=0;j<b.length;j+=4)error+=Math.abs(.299*(actual[j]-b[j])+.587*(actual[j+1]-b[j+1])+.114*(actual[j+2]-b[j+2]))
  error/=w*h;assert(error<5);report.samples.push([n,+error.toFixed(3)])
 }
}
async function main(){
 await load()
 const s=layouts[0],o=layouts[1]
 await sheet('overview','包裹图鉴',[[o,'已收集与锁定',mixed],[o,'插图与特性',china],[o,'末页与空位',last]])
 for(const [key,title,l]of [['phones','四档图鉴',mixed],['detail','新收录插图',fresh],['last','末页翻页',last]])await sheet(key,title,layouts.map(o=>[o,title,l]))
 await sheet('filters','分类与锁定',[[s,'普通 8 件',{...all,filter:'normal'}],[s,'特殊 12 件',{...all,filter:'special'}],[s,'奇葩 10 件',{...all,filter:'weird'}],[s,'未收集',locked]])
 if(!process.argv.includes('--stills'))await video()
 json('checks/exports.json',report);console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
