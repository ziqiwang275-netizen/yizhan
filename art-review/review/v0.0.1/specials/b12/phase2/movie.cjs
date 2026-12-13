'use strict'
const assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {local,open,canvas,api}=require('./offline.cjs')
const {json}=require('./source.cjs')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const fps=30,W=764,H=926,win='360x640'
const mint='#a5ecd2',gold='#ffda84',file=local('windows.mp4')
async function main(){
 const views={}
 for(const id of Object.keys(api.ShopReview.scenes))views[id]=await open(win,id)
 const {c,g}=canvas(W,H),phone=canvas(360,640)
 const text=(v,x,y,sz=16,color='#f2fcf7',align='left')=>label(g,v,x,y,sz,'heading',color,align)
 function panel(x,id,title,ms,opts={}){
  const v=views[id],fresh=v.theme==='fresh'
  const result=v.draw(phone.g,ms,opts)
  text(title,x,58,16,mint)
  g.drawImage(phone.c,x,78,360,640)
  const [a,,w]=v.layer.box,width=fresh?108:78
  const y=fresh?0:34
  g.drawImage(phone.c,2*a+w-width,2*y,2*width,width*2/3,x,731,360,120)
  return result
 }
 const shots=[
  ['窗边的一阵风',10800,t=>{
   panel(16,'five','电商大促　·　胶带末端',t)
   panel(388,'twin','同城鲜活　·　右侧篷边',t)
   return t<2230?'带头轻轻掀起，卷芯始终停在木面上。':t<4400?'两片薄荷篷先后抬起，篷顶和接缝保持相连。':
    t<6700?'风停了，复看柜顶挂牌和面单。':'第二阵风更轻，胶带和雨篷各自回稳。'
  }],
  ['急件与双带来件',3200,t=>{
   const a=panel(16,'dense','第 33 关　·　食品急件',t,{pass:true})
   const b=panel(388,'lower','第 51 关　·　下带果汁',t,{pass:true})
   if(t>=1040&&t<=2100)assert(!a.changed&&!b.changed)
   return t<1040?'急件在场，胶带动作减弱。拿起包裹后，两边都收静。':'左侧留出读秒，右侧看果汁对准饮品列。'
  }],
  ['满列发货',3200,t=>{
   const a=panel(16,'four','第 21 关　·　美妆发货',t,{pass:true})
   const b=panel(388,'single','第 42 关　·　生鲜发货',t,{pass:true})
   if(t>=1760&&t<=2370)assert(a.state.packed&&b.state.packed&&!a.changed&&!b.changed)
   return t<1700?'看最后一件入列。':'两侧窗景都已停住，留意落章和重新腾出的空位。'
  }],
  ['每日夜景',3400,t=>{
   panel(16,'night_rush','星夜双十一潮　·　急件在场',t,{pass:true})
   const b=panel(388,'dual_turbo','双带鲜活狂飙夜　·　临界警报',t,{pass:true})
   assert(b.state.danger&&!b.changed)
   return t<1170?'远景转入夜色，卷带和软篷仍然接住店内的暖光。':'右侧沿用每日警报样例，篷边整段静止。'
  }],
  ['同一时刻，常规与低动效',3200,t=>{
   const a=panel(16,'twin','第 56 关　·　常规',t,{pass:true})
   const b=panel(388,'twin','第 56 关　·　低动效',t,{pass:true,low:true})
   assert(!b.changed&&!b.state.particles)
   assert.equal(a.state.score,b.state.score)
   return t<970?'右侧篷边保持静止。两边都从上带拿起便当。':'低动效保留落点、勾和分值，结果相同。'
  }]
 ]
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',c.width+'x'+c.height,
  '-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15',
  '-pix_fmt','yuv420p','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close'),timeline=[]
 let total=0
 try{
  for(const [i,[title,duration,render]] of shots.entries()){
   timeline.push({title,start:total/fps,duration:duration/1000})
   for(let n=0;n<duration*fps/1000;n++){
    const t=n*1000/fps
    g.fillStyle='#10352f';g.fillRect(0,0,W,H)
    text('0'+(i+1)+'   '+title,16,24,21)
    text('驿站不慌    /    B12   营业氛围',W-16,24,16,mint,'right')
    text(render(t),16,879,17,gold)
    text((t/1000).toFixed(2)+' s',W-16,879,16,mint,'right')
    g.fillStyle='#437466';g.fillRect(16,905,W-32,3)
    g.fillStyle=mint;g.fillRect(16,905,(W-32)*t/duration,3)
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
 json('video.json',{...s,timeline});console.log(s,timeline)
}
main().catch(e=>{console.error(e);process.exitCode=1})
