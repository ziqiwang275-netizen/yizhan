'use strict'
const {load,createCanvas,file,save,assert}=require('./source.cjs')
const {once}=require('node:events')
const {spawn,execFileSync}=require('node:child_process')
function panel(g,v,x,y,low){
 g.save();g.translate(x,y);g.beginPath();g.rect(0,0,360,640);g.clip()
 v.low=low
 UI17.paint(g,v)
 g.restore()
}
async function proof(){
 const c=createCanvas(1096,1288),g=c.getContext('2d')
 g.fillStyle='#113b33';g.fillRect(0,0,c.width,c.height)
 for(const [i,id]of ['home','levels','win','tasks','breath','L1'].entries()){
  const v=await load(id)
  if(id==='L1'){panel(g,v,736,648,false);UI17.perform(v,'pause')}
  v.ui20.cancel();panel(g,v,i%3*368,i<3?0:648,false)
 }
 save('proof.png',c.toBuffer('image/png'))
}
async function film(){
 const movie=file('motion.mp4'),width=756,height=748
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','15','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',movie],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close'),c=createCanvas(width,height),g=c.getContext('2d')
 let count=0,v
 async function scene(id,name,frames,key){
  if(id)v=await load(id)
  if(key){
   assert(v.targets.some(t=>t.id===key&&t.enabled),key)
   UI17.perform(v,key)
  }
  for(let i=0;i<frames;i++){
   g.fillStyle='#113b33';g.fillRect(0,0,width,height)
   UI17.text(g,'驿站不慌   /   B20',12,25,19,309,'#ffda8b','left')
   UI17.text(g,name,width-12,25,20,350,'#fff8df','right')
   for(const low of [false,true]){
    const x=low?384:12
    panel(g,v,x,48,low)
    UI17.text(g,low?'低动效':'普通动效   ·   半速回放',x+180,718,17,310,low?'#a7ebd3':'#ffdf9a')
   }
   v.low=false
   if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
   UI17.advance(v,1000/60);count++
  }
 }
 try{
  await scene('home','驿站首页',36)
  await scene(null,'每日无尽',27,'daily')
  await scene(null,'挑战模式',27,'challenge')
  await scene('levels','第 3 章    ·    第 25 关',42)
  await scene('L1','首件教学',21)
  await scene(null,'分拣暂停',35,'pause')
  await scene(null,'继续分拣',23,'resume')
  await scene('breath','喘息',36)
  await scene(null,'取消',23,'cancel')
  await scene('tasks','每日任务',28)
  await scene(null,'领取',49,'claim0')
  await scene('win','顺利通关',38)
  await scene(null,'分拣明细',36,'stats')
  await scene(null,'收起明细',32,'closeStats')
 }finally{ff.stdin.end()}
 assert.equal((await done)[0],0)
 const stream=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=width,height,nb_read_frames,duration,avg_frame_rate','-of','json',movie])).streams[0]
 assert.equal(+stream.nb_read_frames,count);console.log(stream)
}
;(async()=>{await proof();await film()})().catch(e=>{console.error(e);process.exitCode=1})
