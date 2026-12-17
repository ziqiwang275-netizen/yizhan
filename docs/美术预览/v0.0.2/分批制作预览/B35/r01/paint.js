'use strict'
globalThis.Stage=(()=>{
 const {text,rect}=Paint
 const pine='#105344',ink='#442c20',paper='#fff5de'
 const files={...B35.files,west:'../../B33/r01/art/west.png'}
 for(const [k,f] of Object.entries(B34.files))if(!k.includes('mega')&&!/56n|99n/.test(k))files[k]='../../B34/r01/'+f
 async function load(read){
  const im={home:{}}
  await Promise.all(Object.entries(files).map(async([k,v])=>{
   const image=await read(v)
   if(k.startsWith('home_'))im.home[k.slice(5)]=image
   else im[k]=image
  }))
  return im
 }
 // 按正式图集的相对偏移复现原七分件姿态。尺寸和脚线归一，仅供同场对照。
 function baseline(g,im,s,x,b,w){
  const t=s.time/1000,happy=s.age>=0&&s.age<480&&!s.alert
  const beat=Math.sin(t*(s.alert||happy?7:2.6))
  const part=k=>{
   const [u,v,a,d,dx,dy]=B35.atlas['dog_'+k]
   g.drawImage(im.old,u,v,a,d,dx-220,dy-198,a,d)
  }
  g.save();g.translate(x,b);g.scale(w/354,w/354)
  g.translate(0,-184-2*beat);part('body')
  g.save();g.translate(0,-3*beat)
  g.rotate(-(s.alert?Math.sin(t*23)*4:beat*(happy?4:1.2))*Math.PI/180)
  part('head');g.translate(0,-70);g.scale(1,Math.min(1,.08+Math.abs(t%3.6-3.2)*14));g.translate(0,70)
  part('eyes');g.restore()
  g.translate(0,happy?-(beat+1)*7:-beat*1.6)
  for(const k of ['parcel','left','right','cuffs'])part(k)
  g.restore()
 }
 // 共用画布锚点：中央、接触线、每一原稿设计单位的比例。
 function actor(g,im,s,x,b,u,old=false){
  if(!s.visible&&!old)return
  if(old){if(s.bg!=='lesson')baseline(g,im,s,x,b,u*815);return}
  if(s.type==='home')Rig35.home(g,im.home,x-u*627,b-u*1065.9,u*1254,s.pose)
  else if(s.type==='result')Rig35.result(g,im,s.k,s.pose,x-u*580,b-u*925,u*1160)
  else Rig35.desk(g,im,{x,bottom:b,w:u*950,h:u*824,pose:s.pose})
 }
 function work(g,im,id,s,low){
  const {w,h,shelf:z,hud:[hy,hh]}=B35.windows[id]
  if(s.bg==='double'){
   Paint.render(g,im,id,Seal.state('rush',s.time,low))
   return
  }
  g.drawImage(im[id+s.bg],0,0,w,h)
  if(s.bg==='work'){
   const [y,d]=B35.windows[id].belt,follow=s.k==='look'&&!low
   const x=w*(follow?.8-.62*Math.min(1,s.time/1520):.56)
   const dy=follow?Math.min(1,s.drag)*d*.37:0
   g.drawImage(im.west,x-d*.6,y-d*.6-dy,d*1.2,d*1.2)
  }
  const count=s.k==='chain'?3:s.k==='cut'?2:1
  const times=Act.events[s.k]||[]
  const done=times.filter(t=>s.time>=t).length
  for(let i=0;i<count;i++){
   const x=z.x+z.w*i,y=z.y-21,dh=z.end-y+1
   if(i>=done&&s.bg!=='lesson'){
    g.drawImage(im[id+'full'],x*2,y*2,z.w*2,dh*2,x,y,z.w,dh)
   }else if(i<done){
    const t=s.time-times[i]
    if(t<480&&!(s.k==='cut'&&i===0&&s.time>=660)){
     const pose=B34.poses[Math.floor(t)]
     Paint.seal(g,im,{t,lead:s.k!=='chain'||!i,strong:s.k==='chain',pose},x+z.w/2,z.end-14,z.w*.79,low)
    }
   }
  }
  if(done){
   const x=Math.round((w-58)*.358),end=Math.round((w-58)*.583)
   rect(g,10,hy+5,x-14,hh-11,9,paper);text(g,B35.gains[+(s.k==='alarm')][done-1],x/2+3,hy+hh/2-11,29,pine,x-20)
   text(g,'目标 42300',x/2+3,hy+hh*.72,15,ink,x-15)
   rect(g,x+3,hy+4,end-x-6,hh-10,7,paper)
   text(g,done+' 连击',(x+end)/2,hy+hh/2-10,17,ink,end-x-8)
   text(g,done+(done>1?' 连包':' 发货'),(x+end)/2,hy+hh/2+11,15,pine,end-x-8)
  }
 }
 function phone(g,im,id,s,low=false,old=false){
  const a=B35.windows[id],{w,h}=a
  if(s.type==='desk'){
   work(g,im,id,s,low)
   const p=a.desk
   actor(g,im,s,p.x,p.bottom,Math.min(p.w/950,p.h/824),old)
  }else{
   g.drawImage(im[id+s.bg],0,0,w,h)
   const p=s.type==='home'?a.home:a.results[s.k],u=p.w/(s.type==='home'?1254:1160)
   actor(g,im,s,p.x+p.w/2,p.y+u*(s.type==='home'?1065.9:925),u,old)
  }
 }
 function closeup(g,im,s,old=false){
  g.save()
  const bg=g.createLinearGradient(0,0,0,285)
  bg.addColorStop(0,s.alert?'#ffbd87':'#9edac9');bg.addColorStop(.96,'#ffedc5')
  rect(g,0,0,360,300,0,bg)
  for(const [x,y,r] of [[37,37,16],[338,111,30],[310,32,9],[14,176,31],[58,111,7]]){
   g.fillStyle='#ffffe64f';g.beginPath();g.arc(x,y,r,0,7);g.fill()
  }
  rect(g,0,248,360,52,0,'#df9655');rect(g,0,248,360,24,0,'#ffd495')
  rect(g,0,271,360,5,0,'#ffebb9');rect(g,0,284,360,16,0,'#c17645')
  if(s.visible||old&&s.bg!=='lesson'){
   g.fillStyle='#9c541e47';g.beginPath();g.ellipse(180,260,106,7,0,0,7);g.fill()
   actor(g,im,s,180,261,.24,old)
  }else{
   text(g,s.bg==='double'?'双设备使用柜台':'教学优先',180,130,22,pine,300)
   text(g,'阿柴已让位',180,165,15,ink,270)
  }
  g.restore()
 }
 return {load,phone,closeup,actor}
})()
