'use strict'
const assert=require('node:assert/strict')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {local,open,canvas,modes,render,names,focus,json}=require('./source.cjs')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const fps=30,W=1920,H=1024,win='360x640'
const mint='#a5ecd2',gold='#ffda84',file=local('five.mp4')
async function main(){
 const views={}
 for(const id of new Set(Object.values(modes).flatMap(m=>m.ids)))views[id]=await open(win,id)
 const {c,g}=canvas(W,H,1),phone=canvas(360,640,1)
 const text=(v,x,y,sz=22,color='#f2fcf7',align='left')=>label(g,v,x,y,sz,'heading',color,align)
 const shots=[
  ['idle','日常营业',false,t=>t<2540?'夜市的灯芯常亮，大促的胶带从末端掀起。':t<4700?'先看篷布与夹爪，再看社区窗外的一片叶子。':t<6800?'动作间留出静止时间，让视线回到面单和货架。':'后半轮只有轻微的余风与窗边透光。'],
  ['lift','同步拿起',false,t=>t<540?'五景在 0.36 秒同时拿起，0.54 秒前收起环境动作。':t<1650?'留意手中件、目标框和第一次落位。':'社区继续连放，最后一次发货落稳后才恢复窗景。'],
  ['busy','特殊件与发货',false,t=>t<1000?'急件在场时，动作幅度降至 45%。夜市在扫码开始时收静。':'压章、秒牌、扫码和称重各自沿用原有反馈。'],
  ['alarm','临界警报',false,()=> '社区和大促模拟溢出 2/3，后三景沿用原警报。上窗整段静止。'],
  ['busy','低动效',true,()=> '关闭环境动作与粒子，保留面单、勾、计分和称重结果。']
 ].map(([mode,title,low,note])=>[title,modes[mode].duration,ms=>{
  for(const [i,id] of modes[mode].ids.entries()){
   const v=views[id],x=28+i*376
   const state=render(phone.g,v,mode,ms,low)
   if(low||mode==='alarm'||mode==='lift'&&ms>=540&&ms<=1200)assert.equal(state.level,0)
   if(mode==='alarm')assert(state.danger)
   text(names[i],x,101,25,gold)
   text(modes[mode].labels[i],x+360,101,18,mint,'right')
   g.drawImage(phone.c,x,132)
   const [u,y,w,h]=focus(v,i)
   g.drawImage(phone.c,u,y,w,h,x,790,360,126)
  }
  return note(ms)
 }])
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
    g.fillStyle='#427365';g.fillRect(28,69,W-56,1)
    text('0'+(i+1)+'   '+title,28,37,32)
    text('驿站不慌     /     B12     五景横向校对       360 × 640',W-28,37,21,mint,'right')
    text(render(t),28,958,24,gold)
    text((t/1000).toFixed(2)+' s',W-28,958,24,mint,'right')
    g.fillStyle='#437466';g.fillRect(28,995,W-56,4)
    g.fillStyle=mint;g.fillRect(28,995,(W-56)*t/duration,4)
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
 assert.equal(s.width,W);assert.equal(s.height,H)
 assert(Math.abs(Number(s.duration)-total/fps)<.001)
 execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-'],{windowsHide:true})
 json('video.json',{...s,timeline});console.log(s,timeline)
}
main().catch(e=>{console.error(e);process.exitCode=1})
