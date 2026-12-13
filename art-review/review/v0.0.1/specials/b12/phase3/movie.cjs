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
  const v=views[id],night=v.theme==='night'
  const result=v.draw(phone.g,ms,opts)
  text(title,x,58,16,mint)
  g.drawImage(phone.c,x,78,360,640)
  const width=night?94:108
  const y=night?6:27
  g.drawImage(phone.c,2*(night?36:149),2*y,2*width,width*2/3,x,731,360,120)
  return result
 }
 const shots=[
  ['灯下开市，云仓取货',10800,t=>{
   panel(16,'open','夜市潮玩　·　左侧两盏灯',t)
   panel(388,'arrival','超级云仓　·　天窗下的夹爪',t)
   return t<2220?'两盏灯错开一点，顺着风往右轻摆。':t<4500?'夹爪把小筐向下送，稍停后收回。':
    t<6650?'窗外恢复静止，看看货架和传送带上的面单。':'夜市又有一点风，灯芯和光晕一起移动。'
  }],
  ['揭面与入列',3600,t=>{
   const a=panel(16,'scan','第 70 关　·　问号扫码',t,{pass:true})
   const b=panel(388,'arrival','第 81 关　·　奶茶上架',Math.min(t,3200),{pass:true})
   assert.equal(a.state.visible,t>=920)
   if(t>=1040&&t<=2120)assert(!a.changed&&!b.changed)
   return t<920?'左侧扫码 600 毫秒后揭开问号。':'盲盒补满潮玩列，奶茶进入美食列。'
  }],
  ['临界警报',3600,t=>{
   const a=panel(16,'rush','第 80 关　·　下带影碟',t,{pass:true})
   const b=panel(388,'finale','第 99 关　·　手柄满列',Math.min(3200,t),{pass:true})
   assert(a.state.danger&&b.state.danger&&!a.changed&&!b.changed)
   return t<1720?'溢出只剩一格，灯串和取货臂保持静止。':'保留倒计时、警示灯和发货反馈。'
  }],
  ['每日营业',3400,t=>{
   const a=panel(16,'scan_mystery','盲盒潮玩夜市　·　扫码',t,{pass:true})
   const b=panel(388,'heavy_express','超级云仓年货潮　·　称重',t,{pass:true})
   assert.equal(b.state.done,t>=2550)
   if(t>=1180&&t<=2500)assert(!a.changed&&!b.changed)
   return t<1650?'右侧有急件，夹爪只走平时的 45% 行程。':'称重 800 毫秒，读数确认后再恢复窗景。'
  }],
  ['轻快模式的同帧对照',3200,t=>{
   const a=panel(16,'brisk','单带三列　·　常规',t,{pass:true})
   const b=panel(388,'brisk','单带三列　·　低动效',t,{pass:true,low:true})
   assert(!b.changed&&!b.state.particles)
   assert.equal(a.state.score,b.state.score)
   return t<970?'右侧的夹爪保持静止。两侧同时拿起汉堡。':'低动效保留落点和得分，两侧结果一致。'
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
    text('驿站不慌    /    B12   03',W-16,24,16,mint,'right')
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
