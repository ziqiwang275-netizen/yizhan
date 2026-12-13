'use strict'
// ENV-06. The caller supplies the theme badge and the daily ID. Neither date,
// seed, scores nor any game interaction belongs to this art component.
;(function(root){
 const base='../../../../../B01/v0.0.1/foundation/png/'
 const files={
  dayWood:base+'plaque.png',dayPaper:base+'paper.png',
  dayView:'../mobile/windows.webp',dayProps:'../mobile/props.webp'
 }
 const cards={
  night_rush:['星夜双十一潮','promo',0,'大件常占两格，易碎件上架后点货架加固'],
  scan_mystery:['盲盒潮玩夜市','night',1,'只点带问号的包裹，扫码后按商品归类'],
  heavy_express:['超级云仓年货潮','mega',2,'把超重件拖到磅秤上，急件要尽快送达'],
  return_storm:['电商售后退货潮','promo',3,'看到退货袋，直接拖进异常箱'],
  dual_turbo:['双带鲜活狂飙夜','fresh',4,'看好上下两条传送带，按商品类别入柜']
 }
 // Texture coordinates use the two-pixel guard around each independently baked part.
 const parts={large:[4,4,180,161],fragile:[192,4,180,161],blindbox:[380,4,180,161],question:[568,4,180,161],
  heavy:[4,173,180,161],mail:[192,173,180,161],scale:[380,173,372,124],bin:[4,342,372,124],
  belt:[384,342,360,61],fish:[384,411,90,80],tea:[482,411,90,80],rose:[580,411,90,80],capsule:[678,411,90,80]}
 const slices={windows:Object.values(cards).map(([, ,i])=>[4,i*146+4,556,138]),props:Object.values(parts)}
 function nine(g,p,x,y,w,h,n,r,sourceW,sourceH){
  const tx=g.getTransform(),axis=(q,d,a,t)=>[q,q+r,q+d-r,q+d].map(v=>a?(Math.round(v*a+t)-t)/a:v)
  const px=n*p.width/sourceW,py=n*p.height/sourceH
  const u=[0,px,p.width-px,p.width],v=[0,py,p.height-py,p.height]
  const a=axis(x,w,tx.a,tx.e),b=axis(y,h,tx.d,tx.f)
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   g.drawImage(p,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],a[i],b[j],a[i+1]-a[i],b[j+1]-b[j])
 }
 function type(g,text,x,y,size,limit,bold=false,align='center'){
  g.save()
  g.textAlign=align;g.textBaseline='alphabetic';g.lineJoin='round'
  g.font=(bold?'800 ':'600 ')+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
  g.fillStyle=g.strokeStyle=bold?'#43291e':'#402c21'
  const m=g.measureText(text),dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
  g.lineWidth=(bold?.025:.010)*size
  g.strokeText(text,x,y+dy,limit)
  g.fillText(text,x,y+dy,limit)
  g.restore()
  return m.width
 }
 function draw(g,im,{x=0,y=0,w=312,id,layer}){
  if(!Object.prototype.hasOwnProperty.call(cards,id))throw Error('Unknown daily theme '+id)
  const [title,badge,index,hint]=cards[id]
  const active=n=>!layer||layer===n
  const info={title,badge,id,device:index===2?'scale':index===3?'bin':null,icons:[],x,y,w,h:w*180/312}
  g.save()
  g.translate(x,y);g.scale(w/312,w/312)
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  const s=g.getTransform().a
  function relief(shade,fn){
   g.save()
   g.shadowColor=shade;g.shadowBlur=2.4*s;g.shadowOffsetY=1.6*s;g.shadowOffsetX=.5*s
   fn()
   g.restore()
  }
  function icon(name,cx,bottom,width,angle=0){
   const [sx,sy,sw,sh]=parts[name],height=width*sh/sw
   info.icons.push(name)
   g.save()
   g.translate(cx,bottom-height/2);g.rotate(angle)
   relief('#41211475',()=>g.drawImage(im.dayProps,sx,sy,sw,sh,-width/2,-height/2,width,height))
   g.restore()
  }
  function arrow(){
   g.save()
   g.beginPath();g.moveTo(96,94);g.lineTo(108,94)
   g.moveTo(103,88);g.lineTo(110,94);g.lineTo(103,100)
   g.lineCap=g.lineJoin='round'
   g.strokeStyle='#82432f';g.lineWidth=7;g.stroke()
   g.strokeStyle='#ffedaf';g.lineWidth=3.1;g.stroke()
   g.restore()
  }
  if(active('wood'))nine(g,im.dayWood,0,0,312,180,48,19.2,640,158)
  if(active('paper'))nine(g,im.dayPaper,7,7,298,161,66,14.52,540,390)
  if(active('window')){
   g.save()
   g.beginPath();g.roundRect(17,62,278,69,10)
   g.clip()
   g.drawImage(im.dayView,...slices.windows[index],17,62,278,69)
   g.strokeStyle='#76452566';g.lineWidth=2.2;g.stroke()
   g.restore()
  }
  if(active('props')){
   if(index===0){
    icon('large',113,123,64,-.055)
    icon('fragile',194,122,62,.04)
   }else if(index===1){
    icon('blindbox',112,122,62,-.04)
    icon('question',196,122,62,.04)
   }else if(index===2){
    icon('heavy',58,122,60)
    arrow()
    icon('scale',199,122,150)
   }else if(index===3){
    icon('mail',58,122,60,-.045)
    arrow()
    icon('bin',199,122,150)
   }else{
    icon('belt',175,98,120)
    icon('fish',149,90,29)
    icon('tea',201,90,29)
    icon('belt',137,130,120)
    icon('rose',111,122,29)
    icon('capsule',163,122,29)
   }
  }
  if(active('device')){
   if(index===2)info.deviceWidth=type(g,'磅秤',241.5,94.6,17.7,46,true)
   if(index===3){
    info.deviceWidth=type(g,'异常箱',178,107.1,16.4,64,true)
    info.mailWidth=type(g,'退',58.5,103,24,31,true)
   }
  }
  if(active('badge'))relief('#80401647',()=>g.drawImage(im['badge_'+badge],240,10,49,49))
  if(active('title'))info.titleWidth=type(g,title,24,35,26,208,true,'left')
  if(active('hint'))info.hintWidth=type(g,hint,156,147,14.5,274)
  g.restore()
  return info
 }
 const api={files,draw,slices}
 root.DailyCard=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
