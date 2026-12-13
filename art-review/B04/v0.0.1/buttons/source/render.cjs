'use strict'
const {save,root}=require('./bake.cjs')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,label,rect,fs,path}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const fx=require('./motion.js')
const rows=JSON.parse(fs.readFileSync(path.join(root,'index.html'),'utf8').match(/id="art" type="application\/json">([\s\S]+?)<\/script>/)[1])
const mint='#8ce5c0',paper='#f7fff9',base='#132e29'
const title=(g,t,w)=>{
  label(g,t,20,29,21,'title',paper,'left')
  label(g,'B04   /   FX-01',w-20,29,16,'heading',mint,'right')
}
function sample(s,opt,d=1){
 return canvas(s.W*d,s.H*d,g=>{
   g.scale(d,d);fx.draw(g,s.im,s,opt)
 })
}
function stills(){
 const w=840,h=832
 const grid=canvas(w,h,g=>{
   rect(g,0,0,w,h,0,base)
   g.imageSmoothingEnabled=false
   title(g,'按钮反馈   /   按压与状态',w)
   const s=rows[1],height=s.H-s.items[0].y+s.top+15
   const examples=[
     ['01   待按',{}],['02   压下 70 ms',{push:[0,0,0,1]}],
     ['03   选中 · 每日无尽',{selected:1}],['04   禁用 · 保留原因',{lock:'disabled'}],
     ['05   等待 · 防重复提交',{lock:'pending',time:400}],['06   低动效 · 固定热区',{selected:1,push:[0,0,1,0],low:true,hits:true}]
   ]
   examples.forEach(([name,opt],i)=>{
     const x=20+i%2*410,y=73+Math.floor(i/2)*255
     label(g,name,x,y,16,'heading',mint,'left')
     g.drawImage(sample(s,opt),0,s.H-height,s.W,height,x,y+18,s.W,height)
   })
 })
 save('proof.png',grid.toBuffer('image/png'))
 const W=rows.reduce((v,r)=>v+r.W+16,16),H=Math.max(...rows.map(r=>r.H))+104
 save('sizes.png',canvas(W,H,g=>{
   rect(g,0,0,W,H,0,base)
   g.imageSmoothingEnabled=false
   title(g,'四屏试按   /   热区与画面分离',W)
   let x=16
   for(const s of rows){
    label(g,s.id.replace('x',' × '),x,65,16,'heading',mint,'left')
    g.drawImage(sample(s,{hits:true,selected:1,push:[0,0,0,1]}),x,86)
    x+=s.W+16
   }
 }).toBuffer('image/png'))
}
function script(t){
 // Begin with three short successful taps, then a long drag out, a
 // same-frame primary tap and a rejected duplicate during the wait.
 const attempts=[
  [450,470,1],[580,606,2],[820,858,1],
  [1450,1870,3,'cancel'],[3050,3070,3],[3280,3440,3,'blocked'],
  [4800,4820,2],[5080,5370,0]
 ]
 const pendingAt=3070,low=t>=4620
 const lock=t>=pendingAt&&t<pendingAt+fx.timings.pending?'pending':t>=5690?'disabled':'ready'
 const anim=[0,1,2,3].map(()=>({from:0,to:0,t:0}))
 let checks=[0,1,2].map(i=>({from:+!i,to:+!i,t:0}))
 let pointer=null,selected=0,rim=-1
 for(const [a,b,i,action] of attempts){
   if(t<a)break
   if(t<b)pointer=i
   if(action==='blocked')continue
   anim[i]=fx.retarget(anim[i],true,a)
   if(t<b)continue
   anim[i]=fx.retarget(anim[i],false,b,action!=='cancel')
   if(action==='cancel')continue
   if(low&&t<a+fx.timings.down)rim=i
   if(i!==3){
     checks=checks.map((k,j)=>({t:b,from:fx.selection(k,b),to:+(i===j)}))
     selected=i
   }
 }
 const push=anim.map((k,i)=>low?(i===rim?1:k.to):fx.value(k,t))
 const marks=checks.map(k=>fx.selection(k,t))
 const name=t<450?'待按':t<1450?'短按连选，松手即确认':t<1870?'按住主按钮':t<2550?'拖出取消，未提交':t<3050?'已回位':t<3280?'短按进入等待':t<4150?'等待中，重复操作无效':t<4620?'回到可用':t<5080?'低动效短按，原位描边':t<5370?'低动效按住':t<5690?'选中挑战模式':'禁用，保留原因'
 return {lock,selected,push,marks,pointer,name,time:t-pendingAt,low,hits:t>1310&&t<2510}
}
async function video(){
 const s=rows[1],w=780,h=s.H*2+114,fps=60
 const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',path.join(root,'buttons.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(proc,'close')
 const c=canvas(w,h),g=c.getContext('2d')
 for(let i=0;i<390;i++){
  const t=i*1000/fps,state=script(t)
  g.save();g.scale(2,2)
  fx.draw(g,s.im,s,state)
  if(state.pointer!==null){
    const {x,y,w:b,h:v}=s.items[state.pointer]
    const px=state.hits?x+b*.80+Math.max(0,Math.min(1,(t-1690)/180))*b*.20:x+b*.8
    const py=y+v*.71-s.top
    g.beginPath();g.arc(px,py,11,0,Math.PI*2);g.fillStyle='#0d534665';g.fill()
    g.lineWidth=2;g.strokeStyle='#fff';g.stroke()
  }
  rect(g,0,s.H,w/2,57,0,base)
  label(g,state.name,14,s.H+27,16,'heading',paper,'left')
  label(g,(t/1000).toFixed(2)+' s',375,s.H+27,15,'heading',mint,'right')
  rect(g,0,s.H+54,390*i/389,3,0,mint)
  g.restore()
  if(!proc.stdin.write(Buffer.from(c.data())))await once(proc.stdin,'drain')
 }
 proc.stdin.end()
 const [code]=await done
 if(code!==0)throw Error('ffmpeg '+code)
}
async function run(){
 for(const s of rows)s.im=Object.fromEntries(await Promise.all(Object.entries(s.images).map(async([key,src])=>[key,await loadImage(Buffer.from(src.split(',')[1],'base64'))])))
 stills();if(!process.argv.includes('--stills'))await video()
}
run().catch(e=>{console.error(e);process.exitCode=1})
