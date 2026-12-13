'use strict'
// Drawn in device logical pixels. All labels stay live at the selected width.
;(function(root){
 const {min,max,round,ceil,sin,PI}=Math
 function shape(g,x,y,w,h,r,fill,edge,line=1){
  g.beginPath();g.roundRect(x,y,w,h,r)
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=line;g.stroke()}
 }
 function shade(g,y,h,...colors){
  const p=g.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>p.addColorStop(i/(colors.length-1),v))
  return p
 }
 function type(g,word,x,y,size,color,width){
  g.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
  g.fillText(word,x,y,width)
 }
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function action(g,skin,rect,pressed,low,s,primary){
  const [x,y,w,h]=rect,dy=low?0:1.8*s*pressed
  g.save()
  g.translate(x+w/2,y+h/2+dy)
  g.scale(1-(low?0:.02*pressed),1-(low?0:.035*pressed))
  if(primary)g.drawImage(skin,-w*.5225,-h*.675,w*1.045,h*1.35)
  else {
   // Keep the pill ends circular in the short cancel action.
   const cap=skin.height*.6,end=h*.6
   const t=g.getTransform(),X=[0,cap,skin.width-cap,skin.width]
   const T=[-w/2,-w/2+end,w/2-end,w/2].map(v=>(round(v*t.a+t.e)-t.e)/t.a)
   for(let i=0;i<3;i++)g.drawImage(skin,X[i],0,X[i+1]-X[i],skin.height,T[i],-h/2,T[i+1]-T[i],h)
  }
  if(pressed&&low)shape(g,-w*.5+5*s,-h*.5+3*s,w-10*s,h-6*s,h/2,null,'#743619',2.8*s)
  g.restore()
  return dy
 }
 function dock(g,im,o,f,low,live){
  const {s}=o
  for(const {id,name,rect,amount} of o.dock){
   const [x,y,w,h]=rect,pressed=live.push?.[id]??(!live.interactive&&f.id===id&&f.ms>=0&&f.ms<180?(f.ms<70?1-(1-f.ms/70)**3:(1-(f.ms-70)/110)**3):0)
   const hint=f.ms<0&&(f.R&&id==='breath'||f.C&&id==='clear')
   if(hint&&!f.failed){
    const a=low?1:.8+.2*sin(f.t*.008)
    g.save();g.globalAlpha=a
    shape(g,x-2,y-2,w+4,h+4,18*s,null,'#ac5a19',4*s)
    shape(g,x-2,y-2,w+4,h+4,18*s,null,'#ffed82',2.3*s)
    g.restore()
   }
   if(!(pressed||id===f.id&&f.ms>=0&&!live.cancel))continue
   const spent=f.ms>=0&&id===f.id&&!f.selecting&&!live.cancel
   const n=amount-Number(spent),active=spent&&f.stop>0&&f.B||f.selecting||spent&&f.H&&f.hits<5
   if(id==='breath'){
    const snap=spent&&!low?sin(PI*min(1,f.ms/175)):0
    root.BreathFX.draw(g,{icon:im.propbreath,clay:im.breathClay},rect,s,{seconds:active?f.stop:0,amount:n,pressed,low,snap})
   }else{
    const caption=active?f.C?'取消清仓':'帮手余 '+(5-f.hits)+' 件':n?name:name+'用尽'
    const d=low?0:1.8*s*pressed,face=n?im[id+'Clay']:im.spentClay
    const radius=min(18*s,h*.27)
    if(active)shape(g,x-1,y-1,w+2,h+2,radius,null,'#167961',3*s)
    g.drawImage(face,x,y+d,w,h-d)
    if(pressed){
     g.save();g.globalAlpha=pressed
     shape(g,x+1,y+d+1,w-2,h-d-2,radius,'#44271b22',low?'#58402d':null,2*s)
     g.restore()
    }
    const pic=im['prop'+id],size=min(49*s,h*.555)
    g.save();if(!n)g.globalAlpha=.52
    center(g,pic,x+w/2-(active&&f.H?8:1)*s,y+h*.328+d,size*pic.width/pic.height,size);g.restore()
    type(g,caption,x+w/2,y+h*.741+d,active||!n?min(15.5*s,h*.275):min(18*s,h*.287),'#35251f',w-8*s)
    const diameter=min(24*s,h*.38),bw=diameter+(active?12:1)*s,top=y+d-.13*diameter
    shape(g,x+w-bw,top,bw,diameter+1.1*s,diameter/2,'#ad7543')
    shape(g,x+w-bw,top,bw,diameter-1.1*s,diameter/2,shade(g,top,diameter,'#fffef8','#fff3dd','#f2d1a6'))
    type(g,String(n)+(active?'次':''),x+w-bw/2,top+diameter*.456,active?12.5*s:16*s,'#35251f',bw-3*s)
   }
   if(active&&!f.C){
    const pct=f.B?f.stop/10:(5-f.hits)/5
    shape(g,x+9*s,y+h-7*s,w-18*s,4*s,2*s,'#27564d')
    shape(g,x+9*s,y+h-7*s,(w-18*s)*pct,4*s,2*s,'#fff1a1')
   }
  }
 }
 function notice(g,im,o,f,low,live){
  const {W,s}=o,{t,id,ms}=f
  if(o.bin||f.failed)return
  const clerk=id==='clerk',cx=W*(o.scale?.741:clerk?.676:.607),cy=o.shelfEnd+o.deskH*.49
  const w=(o.scale?147:clerk?196:212)*s,h=35*s
  const place=['东区','西区','南区','北区'][f.z]
  const remain=ceil(f.stop)+' 秒'
  let label=f.V?f.taken?f.packed?'贵宾赏金已计入':place+'已收下礼箱':live.refused?'南区锁住了':f.step==='drag'?'放到未锁的空位':live.interactive?'拖动皇冠件到未锁列':'皇冠件可放任一区':
   f.C?live.cancel?'已取消，次数保留':f.packed?place+'已发货':f.selecting?'选一列，点空列取消':'选清仓，再选货架':
   f.R?f.revived?f.stop?'已清带  ·  停带 '+remain:'继续收件':'快满了，试试喘息':
   f.B?ms<0?'喘息可暂停传送带':f.stop?'停带中  '+remain:'恢复走带':
   clerk?ms<0?'店员只接普通件':'店员代收  ·  连击不变':
   id==='urge'?ms<0?'两列等待加固':ms<10000?'西区催件中  '+ceil((10000-ms)/1000)+' 秒':'催件结束':
   id==='stall'?ms<0?'货车进站':f.stop?'抛锚  ·  暂时停带 '+remain:'货车已复驶':
   ms<0?'东区团购即将到站':f.packed?'东区团购已发货':'东区锁住，团购跳过'
  const color=live.refused||f.step==='skip'?'#973f26':f.taken||f.packed||f.revived?'#206651':'#215871'
  shape(g,cx-w/2,cy-h/2+2,w,h,12*s,'#a86132aa')
  shape(g,cx-w/2,cy-h/2,w,h,12*s,color,'#fff4d0',1.7*s)
  type(g,label,cx,cy,15.7*s,'#fffced',w-12*s)
  if(clerk)root.CrewFX.tag(g,im,{x:W*.318,y:cy,w:42*s,ms,reduced:low})
 }
 function rescue(g,im,o,f,low,live){
  if(!f.failed||f.t<980)return null
  const {W,H,s}=o,wait=f.t>=1800&&!live.cancel
  const start=min(1,(f.t-980)/130),w=302*s,h=206*s,x=W/2-w/2,y=(H-h)*.495
  const cx=W/2,b=y+h-73*s
  const no=[x+17*s,b,90*s,50*s],yes=[x+117*s,b,w-134*s,50*s]
  g.save()
  g.globalAlpha*=low?1:start
  g.drawImage(im.scrim,0,0,W,H)
  g.translate(0,low?0:11*(1-start)**2)
  // Reuse the B07 dialog slip. Preserve the clip and the lower paper edge;
  // reposition the perforation just below the title in this compact variant.
  const card=im.slip
  g.save();g.shadowColor='#522d1b78';g.shadowOffsetY=5*s;g.shadowBlur=9*s
  shape(g,x+4*s,y-15*s,w-8*s,h+30*s,24*s,'#925027');g.restore()
  const t=g.getTransform(),Y=[-20,22,62,179,224].map(v=>(round((y+v*s)*t.d+t.f)-t.f)/t.d)
  const strips=[[0,42],[82,122],[122,275],[275,320]]
  for(const [i,[a,z]]of strips.entries()){
   g.drawImage(card,0,card.height*a/320,card.width,card.height*(z-a)/320,x,Y[i],w,Y[i+1]-Y[i])
  }
  type(g,live.cancel?'本次放弃救场':wait?'等待模拟结果':'传送带满了',cx,y+30*s,22*s,'#35251f',210*s)
  type(g,live.cancel?'保留爆仓画面，校样结束':wait?'确认后才清空传送带':'清空传送带，保留货架和分数',cx,y+78*s,16*s,'#35251f',266*s)
  type(g,live.cancel?'可重新试操作':wait?'积压仍在  ·  不播放广告':'复活后停带 6 秒  ·  不播放广告',cx,y+104*s,14*s,'#694838',264*s)
  if(!wait&&!live.cancel){
   const d=action(g,im.quiet,no,live.push?.no||0,low,s,false)
   type(g,'放弃',no[0]+no[2]/2,b+23*s+d,17*s,'#483524',no[2]-10)
   const e=action(g,im.primary,yes,live.push?.yes||0,low,s,true)
   center(g,im.video,yes[0]+31*s,b+21*s+e,28*s)
   type(g,'模拟复活',yes[0]+yes[2]*.601,b+22*s+e,18*s,'#35251f',yes[2]-55*s)
  }else if(wait){
   shape(g,cx-99*s,b+14*s,198*s,12*s,6*s,'#e7bf8b')
   shape(g,cx-99*s,b+14*s,198*s*min(1,(f.t-1800)/600),12*s,6*s,'#307761')
  }else center(g,im.error,cx,b+19*s,35*s)
  g.restore()
  return wait||live.cancel?{}:{yes,no}
 }
 root.CounterFX={files:{},center,shape,type,dock,notice,rescue}
 if(typeof module==='object'&&module.exports)module.exports=root.CounterFX
})(globalThis)
