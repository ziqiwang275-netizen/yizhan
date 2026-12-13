'use strict'
// Real B11 gestures, the B12 wind envelope and the same full-resolution painters as the page.
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const assert=require('node:assert/strict'),vm=require('node:vm')
const {data,code,local}=require('./build.cjs'),api={}
vm.runInNewContext(code,api)
const {Station,B11Contact,B11Sort,SortFX}=api
const load=u=>loadImage(u.startsWith('data:')?u:local(u))
const fps=30,W=764,H=898,win='360x640'
async function main(){
 const [home,desk,send]=await Promise.all(['home','play','dispatch'].map(s=>Station.open(data,win,s,load)))
 const c=createCanvas(W*2,H*2),g=c.getContext('2d')
 const phone=createCanvas(720,1280),ctx=phone.getContext('2d')
 g.scale(2,2);ctx.scale(2,2)
 const mint='#a5ecd2',gold='#ffda84'
 const text=(v,x,y,sz=16,color='#f2fcf7',align='left')=>label(g,v,x,y,sz,'heading',color,align)
 function panel(x,part,t,low,args,title,region){
  text(title,x,58,16,mint)
  const r=part.draw(ctx,t,low,args)
  g.drawImage(phone,x,78,360,640)
  const [a,b,w]=region
  g.drawImage(phone,a*2,b*2,2*w,w*.5,x,731,360,90)
  return r
 }
 const press=B11Contact.create(home.home),m=desk.trial
 const a=Station.focus(),b=Station.focus()
 const start=400,lift=1200
 const from=SortFX.belt(m,m.boxes[2],0)
 const [x,y,w,h]=desk.o.layout.cells[0][2]
 function manual(t){
  if(t===start){
   a.press(t);b.press(t)
   assert(press.begin(1,'daily',t,false))
   assert(SortFX.grab(m,2,t,from.x,from.y))
  }
  if(m.drag){
   const u=.5-.5*Math.cos(Math.PI*(t-start)/(lift-start))
   SortFX.move(m,t,from.x+(x+.5*w-from.x)*u,from.y+(y+.8*h-from.y)*u)
  }
  if(t===lift){
   assert(press.end(1,t,false,true));a.release(t,160)
   assert(B11Sort.release(m,t,false,false).packed);b.release(t,620)
  }
  const left=panel(16,home,1500+Math.min(0,t-start)+Math.max(0,t-2120),false,
   {amount:a.sample(t),depths:press.frame(t,false),clock:t},'按下每日无尽',[0,28,142])
  const right=panel(388,desk,3600+Math.min(0,t-start)+Math.max(0,t-2580),false,
   {amount:b.sample(t),clock:t},'东区件入列',[89,8,165])
  if(t>=start+180&&t<lift)assert(!left.air.amount&&!right.air.amount)
  if(t===1500)assert(right.stats.stamps===1&&!right.air.amount)
 }
 const file=local('community.mp4')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',c.width+'x'+c.height,
  '-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15',
  '-pix_fmt','yuv420p','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 const shots=[
  ['一阵风经过店门口',Station.period,t=>{
   const mirror=t>=8200
   panel(16,home,t,false,{},'店门口　·　'+(mirror?'停靠的三轮':'枝梢与雨篷'),mirror?[270,241,90]:[0,28,142])
   panel(388,desk,t,false,{},'分拣台　·　气窗',[65,7,187])
   return t<2650?'枝梢抬起，左侧雨篷接住叶影。':t<5810?'一片叶子翻过木框，光影止于窗沿。':
    t<8200?'风停下来，阿柴低头扶好纸箱。':'车窗泛起一线柔光，街景保持安静。'
  }],
  ['触摸时，先看手下',3200,t=>{
   manual(t)
   return t<1200?'按住卡片、拿起包裹，环境动作在 180 毫秒内收起。':
    t<1850?'先落选中勾和发货章，窗外仍然安静。':'卡片先回稳，发货结束后窗边才重新起风。'
  }],
  ['连续发货',Station.clips.dispatch.length,t=>{
   const left=panel(16,send,t,false,{},'常规动作',[89,8,165])
   const right=panel(388,send,t,true,{},'低动效',[89,8,165])
   assert.equal(left.stats.points,right.stats.points)
   assert.deepEqual(left.stats.counts,right.stats.counts)
   assert(!right.air.amount&&!right.stats.particles)
   if(t>=540&&t<=4030)assert.equal(left.air.amount,0)
   return t<1500?'从有风的一帧拿起东区件，留意气窗。':'西区上架，南区二连包。两侧分数与货架一致。'
  }]
 ]
 let total=0
 try{
  for(const [i,[title,length,render]] of shots.entries()){
   console.log(title,total/fps)
   for(let n=0;n<length*fps/1000;n++){
    const t=n*1000/fps
    g.fillStyle='#10352f';g.fillRect(0,0,W,H)
    text('0'+(i+1)+'   '+title,16,24,21)
    text('驿站不慌    /    B12   社区驿站',W-16,24,16,mint,'right')
    text(render(t),16,851,17,gold)
    text((t/1000).toFixed(2)+' s',W-16,851,16,mint,'right')
    g.fillStyle='#437466';g.fillRect(16,876,W-32,3)
    g.fillStyle=mint;g.fillRect(16,876,(W-32)*t/length,3)
    if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
    total++
   }
  }
 }finally{ff.stdin.end()}
 assert.equal((await done)[0],0)
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,codec_type,width,height,avg_frame_rate,nb_frames,duration','-of','json',file],{windowsHide:true,encoding:'utf8'}))
 assert.equal(meta.streams.length,1)
 const s=meta.streams[0]
 assert.equal(s.codec_name,'h264');assert.equal(s.codec_type,'video')
 assert.equal(Number(s.nb_frames),total);assert.equal(s.avg_frame_rate,fps+'/1')
 assert.equal(s.width,W*2);assert.equal(s.height,H*2)
 assert(Math.abs(Number(s.duration)-total/fps)<.001)
 execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-'],{windowsHide:true})
 console.log(s)
}
main().catch(e=>{console.error(e);process.exitCode=1})
