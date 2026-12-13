'use strict'
;(function(root){
 const one='../../../../B01/v0.0.1/',two='../../../../B02/v0.0.1/tokens/png/'
 const pieces={stPaper:'paper',stPill:'pill',stMint:'secondary_up',stOff:'secondary_disabled',stPlaque:'plaque',stRivet:'rivet'}
 const files={stMain:one+'mobile/parts/button.png',stCash:two+'cash.png',stPraise:two+'heart.png'}
 for(const [key,name]of Object.entries(pieces))files[key]=one+'foundation/png/'+name+'.png'
 for(const d of ['360x640','390x845','430x932','360x840'])files['stRoom'+d]='../plates/'+d+'.webp'
 const ink='#35251f',muted='#694838'
 function round(g,x,y,w,h,r,c){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
 function text(g,s,x,y,size,limit,color=ink,align='center',weight=700){
  g.save();g.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
  g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic'
  const m=g.measureText(String(s)),b=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  g.fillText(String(s),x,b,limit);g.restore()
  return m.width
 }
 const icon=(g,img,x,y,n)=>g.drawImage(img,x-n/2,y-n/2,n,n)
 // B01 foundation insets. Snap shared seams in the current device transform.
 function nine(g,p,x,y,w,h,[l,u,r,b],scale){
  const q=Math.min(scale,h/(u+b),w/(l+r)),t=g.getTransform()
  const axis=(a,n,k,d,m,f)=>[a,a+m*q,a+n-f*q,a+n].map(v=>k?(Math.round(v*k+d)-d)/k:v)
  const dx=axis(x,w,t.a,t.e,l,r),dy=axis(y,h,t.d,t.f,u,b)
  const sx=[0,l,p.width-r,p.width],sy=[0,u,p.height-b,p.height]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(dx[i+1]>dx[i]&&dy[j+1]>dy[j])
   g.drawImage(p,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j])
 }
 function contact(g,x,y,w,h,r){
  const k=Math.min(1.4,r/13)
  round(g,x+.25*k,y+2.6*k,w+1.6*k,h+.5*k,r+.8*k,'#49241220')
  round(g,x+.5*k,y+1.6*k,w+.1*k,h,r,'#4924124a')
 }
 function paper(g,im,x,y,w,h,r=13){
  contact(g,x,y,w,h,r)
  nine(g,im.stPaper,x,y,w,h,[66,62,66,76],r/60)
  // The daylight comes from the shop window above the left end of the desk.
  const glow=g.createLinearGradient(x,y,x+w*.78,y+h*.77)
  glow.addColorStop(0,'#fffdf486');glow.addColorStop(.6,'#fff3dd45');glow.addColorStop(1,'#f5a14c13')
  round(g,x+1,y+1,w-2,h-2-r*.23,r-1,glow)
 }
 function secondary(g,p,x,y,w,h){
  nine(g,p,x,y,w,h,[98,84,98,99],h/192)
 }
 function button(g,im,x,y,w,h,word,style='mint',push=0,s=1){
  g.save();g.translate(x+w/2,y+h/2+1.7*s*push);g.scale(1-.012*push,1-.025*push)
  if(style==='main'){
   const p=im.stMain,cap=Math.round(p.width*365/2172)
   nine(g,p,-w/.969/2,-h/.765*.505,w/.969,h/.765,[cap,0,cap,0],h/.765/p.height)
  }else secondary(g,style==='off'?im.stOff:im.stMint,-w/2,-h/2,w,h)
  const cy=-h*.06
  if(typeof word==='function')word(cy)
  else text(g,word,0,cy,Math.min(19*s,h*.38),w-10*s,ink)
  g.restore()
 }
 function draw(g,im,{W,H,inset,title,cash,praise,bump=0,currency='cash'}){
  const s=W/360,cy=inset+70
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  const hide=im.hide||{}
  if(im.paintRoom)im.paintRoom(g)
  else g.drawImage(im['stRoom'+W+'x'+H],0,0,W,H)
  g.translate(0,cy);g.scale(s,s)
  if(!hide.title){
   contact(g,8,-18,136,36,10)
   nine(g,im.stPlaque,8,-18,136,36,[48,44,48,58],36/158)
   for(const x of [20,132])icon(g,im.stRivet,x,-2,9)
   text(g,title,76,-2,title.length>4?19:21,98,ink,'center',800)
  }
  if(!hide.wallet)for(const [x,n,k,img]of [[198,cash,'cash',im.stCash],[299,praise,'praise',im.stPraise]]){
   g.save();g.translate(x,0)
   if(k===currency)g.scale(1+bump,1+bump)
   nine(g,im.stPill,-47,-16,94,34,[64,0,64,0],34/132)
   icon(g,img,-32,0,26);text(g,n,10,-.5,16,58)
   g.restore()
  }
  g.restore()
 }
 const api={draw,files,paper,round,button,text,icon,ink,muted,nine,secondary,contact}
 root.StationChrome=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
