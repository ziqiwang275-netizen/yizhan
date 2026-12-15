'use strict'
const {load,save,assert,createCanvas,file,render}=require('./source.cjs')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const T=Tour26,{mid}=SortMotion
async function proof(){
 const c=createCanvas(2296,2784),g=c.getContext('2d'),u=T.preset()
 g.fillStyle='#fff3d5';g.fillRect(0,0,c.width,c.height)
 const shot=(v,i,title)=>{
  const x=32+i%3*756,y=20+Math.floor(i/3)*1380
  g.fillStyle='#105344';g.font='700 34px "Microsoft YaHei"'
  g.fillText(title,x,y+41)
  g.drawImage(render(v),x,y+64)
 }
 for(const [i,id]of ['home','levels'].entries()){
  const v=await load(id,0,u);T.advance(v,700);shot(v,i,i?'02   选关 · 首件练习':'01   首页 · 挑战模式')
 }
 for(const {id}of T.steps){
  const v=await load(id,0,u),p=v.practice
  const tick=t=>{T.advance(v,t);render(v,1)}
  tick(0)
  if(id==='L1'){
   p.begin(mid(p.touch));p.move(mid(v.o.layout.targets[0]));tick(210);p.end();tick(64)
   assert(p.begin(mid(p.touch)));p.move(mid(p.goal));tick(132)
   shot(v,2,'03   放偏 · 回带重抓');p.end();tick(30)
  }
  if(id==='L14'){
   p.keyboard();tick(300);T.perform(v,'pause');tick(235)
   shot(v,3,'04   暂停 · 保留扫码进度');T.perform(v,'resume')
  }
  if(id==='L56'){
   p.keyboard();tick(300);shot(v,4,'05   警报 · 三列合签')
  }
  for(let i=0;i<80&&p.s.phase!=='done';i++){
   if(p.touch)p.keyboard()
   tick(100)
  }
  assert.equal(p.s.phase,'done')
  T.perform(v,'nextDrill')
 }
 const v=await load('slip',0,u)
 T.advance(v,520);shot(v,5,'06   收工 · 本轮回执')
 save('proof.png',c.toBuffer('image/png'))
}
async function movie(){
 const c=createCanvas(768,740),g=c.getContext('2d')
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','768x740','-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',file('../b25/motion.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const exit=once(ff,'close'),shots=[]
 let frame=0
 try{
  for(const [id,title,length]of [['L1','放偏后在回带途中重新拿起',111],['L2','连续两件 · 满列封箱',131],['L14','扫码中暂停 · 恢复后显形',139],['L56','警报与三连包 · 先看合签，再接急件',201]]){
   const views=await Promise.all([load(id),load(id)])
   shots.push({id,title,frame})
   for(const [i,v]of views.entries()){v.low=!!i;render(v,1)}
   for(let j=0;j<length;j++){
    g.fillStyle='#123e37';g.fillRect(0,0,c.width,c.height)
    for(const [i,v]of views.entries()){
     const p=v.practice
     function drag(a,b,wrong=false){
      if(j===a){
       v.from=mid(p.touch);v.to=mid(wrong?v.o.layout.targets[0]:p.goal)
       assert(p.begin(v.from),id+' '+j)
      }
      if(j>=a&&j<=b){
       const q=.5-.5*Math.cos(Math.PI*(j-a)/(b-a))
       v.finger=v.from.map((x,n)=>x+(v.to[n]-x)*q)
       p.move(v.finger)
       if(j===b){p.end();v.finger=null}
      }
     }
     if(id==='L1'){drag(10,34,true);drag(36,63)}
     if(id==='L2'){drag(9,33);drag(59,83)}
     if(id==='L14'){
      if(j===9)p.keyboard()
      if(j===16)T.perform(v,'pause')
      if(j===51)T.perform(v,'resume')
      drag(73,97)
     }
     if(id==='L56'){drag(10,37);drag(56,87);drag(123,156)}
     T.advance(v,1000/30)
     const x=16+i*376
     g.drawImage(render(v),x,47,360,640)
     if(v.finger){
      g.beginPath();g.arc(x+v.finger[0],47+v.finger[1],16,0,Math.PI*2)
      g.fillStyle='#fff5cc60';g.fill();g.strokeStyle='#fffce4';g.lineWidth=2;g.stroke()
     }
     g.fillStyle='#fff2d0';g.font='700 20px "Microsoft YaHei"';g.textAlign='center'
     g.fillText(i?'低动效':'普通动效',x+180,31)
    }
    g.fillStyle='#ffda92';g.fillText(title,384,721)
    frame++
    if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
   }
   for(const v of views)assert.equal(v.practice.s.phase,'done')
  }
 }finally{ff.stdin.end()}
 assert.equal((await exit)[0],0)
 save('../b25/movie.json',JSON.stringify({fps:30,frames:frame,shots},null,2)+'\n')
 console.log(frame,shots)
}
;(async()=>{await proof();await movie()})()
