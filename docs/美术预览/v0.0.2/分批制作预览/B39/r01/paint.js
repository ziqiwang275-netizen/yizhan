'use strict'
globalThis.Day39=(()=>{
 const {min,max,round,PI}=Math,ink='#38251d',pine='#104b3d',blue='#154860',wine='#85241c',cream='#fff6de',white='#fffdf4'
 function render(g,im,id,s,low=false,audit,prior){
  const a=B39.samples[s.key],cfg=B38.screens[id],{W,H,nav,hud,inset,ty}=cfg,C=W/2,short=H===640
  const {t,wave,danger,boost,stop,flow,urge,van,step,hit}=s,daily=a.mode==='daily',relax=a.mode==='relax',z=B39.geo[id+step.plate]
  const rect=(x,y,w,h,r,color,line=0)=>Paint.rect(g,x,y,w,h,r,color,line)
  function tile(k,x,y,w,h,r=14){
   const p=im[k],d=Math.floor(min(p.width,p.height)*.4),e=min(r,w*.48,h*.48)
   const X=[0,d,p.width-d,p.width],Y=[0,d,p.height-d,p.height],dx=[x,x+e,x+w-e,x+w],dy=[y,y+e,y+h-e,y+h]
   for(let i=0;i<3;i++)for(let j=0;j<3;j++)g.drawImage(p,X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j],dx[i],dy[j],dx[i+1]-dx[i]+.23,dy[j+1]-dy[j]+.23)
  }
  function icon(k,x,y,w,h=w){
   const p=im[k],f=min(w/p.width,h/p.height)
   g.drawImage(p,x-p.width*f/2,y-p.height*f/2,p.width*f,p.height*f)
  }
  function txt(v,x,y,pt,c=ink,width=900){
   const str=String(v)
   g.font=pt+'px Round,sans-serif'
   while(g.measureText(str).width>width+.1&&pt>13){pt--;g.font=pt+'px Round,sans-serif'}
   if(audit)audit(str,g.measureText(str).width,width,pt)
   const ref=g.measureText('关')
   g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic'
   g.fillText(str,x,y+(ref.actualBoundingBoxAscent-ref.actualBoundingBoxDescent)*.5,width)
  }
  const urgent=s.items.some(i=>i.ttl>0),stopped=low||danger||!!stop
  const night=a.key==='night_rush'||a.key==='dual_turbo'||a.key==='wave'
  g.clearRect(0,0,W,H)
  Room38.paint(g,night?im.evening:im,a.theme,W,inset,t,stopped?'still':urgent?'urgent':'idle')
  g.drawImage(im[id+step.plate],0,0,W,H)
  const double=a.belts===2,h=double?cfg.ribbon:short?46:62,showRush=boost&&!danger
  for(let i=0;i<a.belts;i++){
   const y=double?(i?cfg.second:cfg.first):cfg.single-h-7
   conveyor(g,W,y,h,s.travel*(W-48),{stop,boost:showRush,critical:danger},()=>{
    for(const p of s.items){
     if(p.belt!==i||p.pos<0)continue
     const bw=h*(double?.91:1.015),x=W-48-p.pos*(W-96),cy=y+h*(double?.355:.284)
     icon('shadow',x+1,cy+bw*.37,bw*1.15,bw*.19)
     icon(p.name,x,cy,bw*1.32)
     if(p.ttl){
      const tx=x-bw*.5-20>h*.75+25?x-bw*.5-20:x+bw*.5+20,yy=cy-7
      rect(tx-17,yy-13,34,26,8,cream);rect(tx-15,yy-11,30,22,7,wine)
      txt(p.ttl+'s',tx,yy,15,white)
     }
    }
   })
  }
  if(prior){g.drawImage(prior,0,0,W,H);return}
  // 关号、强度与状态只使用胶囊左侧。停带时保留波次和独立的加倍读秒。
  const top=inset+5,limit=cfg.dy[0]-7,sw=daily?96:relax?102:94
  tile('mint',8,top,sw,34)
  icon('badge'+a.theme,25,top+15,25)
  txt(daily?'今日爆单':relax?'解压分拣':a.name,8+sw/2+13,top+15,16,pine,sw-30)
  const X=sw+13,B=limit-X
  if(stop){
   const second=flow?min(62,B*.4):0
   tile('sky',X,top,B-second,34)
   if(van)CrownFX.van(g,im,{x:X+19,y:top+15,w:38,ms:t-600,reduced:low})
   txt((van?(flow?'':'抛锚 '):'停带 ')+stop+'s',X+(B-second)/2+(van?16:0),top+15,16,blue,B-second-(van?33:6))
   if(flow){tile('cream',limit-second+2,top,second-2,34);txt('×2 '+flow+'s',limit-second/2,top+15,15,wine,second-7)}
  }else{
   const name=danger?'再漏 1 件就爆仓':urge?'西区催件 '+urge+'s':daily?a.name:relax?a.name+'档':hit?'团购发货':showRush?'爆单高峰':urgent?'急件优先':'正常分拣'
   if(danger)rect(X,top,B,32,12,wine);else tile(showRush&&!daily?'coral':'cream',X,top,B,34)
   txt(name,X+B/2,top+15,16,danger?white:ink,B-9)
  }
  const y=nav,m=y+hud/2-1,u=W-58,x1=round(u*.358),x2=round(u*.583),x3=u-(daily?68:57)
  tile('cream',4,y,W-8,hud,21)
  for(const x of relax?[x1,x2]:[x1,x2,x3])rect(x,y+8,1,hud-19,0,'#d3a477')
  txt(s.score,x1/2+2,m-11,short?30:34,pine,x1-15)
  txt(daily?'第 '+wave+' 波':relax?'分拣得分':'目标 '+a.target,x1/2+2,m+13,16,ink,x1-14)
  const mid=(x1+x2)/2
  if(relax){
   icon('clock',mid,m-9,20)
   txt('不计时',mid,m+11,14,pine)
   txt('不会失败',(x2+u)/2,m,18,pine)
  }else{
   const active=stop?'停带':showRush?'加速':flow?'加倍':'连击'
   if(stop||showRush){
    tile(stop?'sky':'coral',x1+3,m-19,x2-x1-6,38)
    txt(stop?'停带':'加速',mid,m-1,16,stop?blue:ink,x2-x1-10)
   }else{icon('flame',mid-13,m-10,18);txt('0',mid+10,m-10,19);txt(active,mid,m+10,14)}
   const ox=(x2+x3)/2
   if(danger)rect(x2+3,m-22,x3-x2-6,44,10,'#ffd3b4')
   txt(danger?'剩 1 格':'溢出',ox,m-10,16,danger?wine:ink)
   for(let j=0;j<3;j++){
    const cx=ox+(j-1)*16
    rect(cx-6,m+5,12,12,6,j<s.over?wine:'#8e613f')
    if(j<s.over)txt('×',cx,m+10,13,white);else rect(cx-4.5,m+6.5,9,9,5,cream)
   }
   if(daily)txt('用时',(x3+u)/2,m-10,14,blue)
   else icon('clock',(x3+u)/2,m-10,20)
   txt(s.clock,(x3+u)/2,m+10,daily?18:20,ink,u-x3-5)
  }
  tile('teal',W-54,m-22,44,44,19);icon('pause_cream',W-32,m-1,24)
  if(daily){
   const cy=(z.end+ty)/2
   const x=a.scale?W*.75:a.bin?W*.25:C,b=a.scale||a.bin?W*.47:W*.56
   tile('cream',x-b/2,cy-22,b,44,17)
   txt(a.name,x,cy-10,15,pine,b-8);txt('种子 '+a.tag,x,cy+8,14,ink,b-8)
  }
  if(relax){
   const cy=(z.end+H-cfg.bottom)/2,h=short?98:125
   tile('cream',13,cy-h/2,W-26,h,23)
   icon('badge'+a.theme,60,cy-2,short?54:66)
   const mx=(W+67)/2
   txt('解压分拣  ·  '+a.name,mx,cy-21,21,pine)
   txt(({easy:'慢慢来，轻松整理',mild:'留心大件包裹',brisk:'遇到易碎件，点列加固'})[a.key],mx,cy+5,16,ink,W-130)
   txt('已上架 0 件    ·    打包 0 次',mx,cy+29,14,pine)
  }
  if(urge){
   const [x,w]=z.cols[1],locked=step.locks[1],cy=z.top+20
   rect(x+3,z.top+1,w-6,z.bt-z.top-2,6,'#f9db8c',2)
   CrownFX.bell(g,im,{x:x+w/2,y:cy,w:34,locked,ms:t-600,reduced:low})
   if(locked){
    const p=a.branch==='manual'&&t>=810?(t-810)/400:t/1590
    const bar=z.top+((a.rows-2)*z.row)*.5+19
    rect(x+7,bar,w-14,5,2,'#412717');rect(x+7,bar,(w-14)*min(1,p),5,2,'#9dfcc5')
    if(a.branch==='manual'&&t>=810){
     rect(x,z.top-20,w,17,6,pine);txt('加固中',x+w/2,z.top-12,14,white)
    }
   }
  }
  if(hit){
   const ms=t-hit.ms,[x,w]=z.cols[hit.zone],cx=x+w/2,cy=z.bt-15
   if(ms<480)Paint.seal(g,im,{t:ms,pose:B34.poses[Math.floor(ms)],strong:false,lead:true},cx,cy,w*.85,low)
   if(low&&ms<430)rect(x+1,z.top+2,w-2,z.bt-z.top-4,6,'#fff3ab',2.3)
   if(ms>=200){
    const py=z.top+44+(low?0:6*(1-min(1,(ms-200)/90)))
    tile('cream',x+1,py-37,w-2,70,12)
    txt('团购',cx,py-20,15,pine);txt('发货',cx,py-3,15,pine);txt('+'+hit.gain,cx,py+17,19,wine,w-5)
    if(!low&&ms<520)for(let i=0;i<8;i++){
     const q=(ms-200)/320,angle=(i+.55)*PI/8
     Paint.particle(g,i%3,cx+Math.cos(angle)*w*.43*q,cy-w*(.4+Math.sin(angle)*q*1.15),4*(1-q),i+q*2)
    }
   }
  }
 }
 // 两个夜间题目先压暗玻璃后的远景，棚布和配送箱仍用 B38 的原件。
 function evening(im,make){
  const night={...im}
  for(const k of ['promoView','freshSky']){
   const a=im[k],c=make(a.width,a.height),g=c.getContext('2d')
   g.drawImage(a,0,0)
   const f=g.createLinearGradient(0,0,0,c.height)
   f.addColorStop(0,'#181f54f7');f.addColorStop(.6,'#483378d5');f.addColorStop(1,'#9a517ac9')
   g.fillStyle=f;g.fillRect(0,0,c.width,c.height);night[k]=c
  }
  return night
 }
 return {render,evening}
})()
