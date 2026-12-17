'use strict'
// B38 远景。按 B12 时钟绘制，活动层只允许出现在上窗。
globalThis.Room38=(()=>{
 const {period,ease}=ShopFocus
 const themes={
  region:['社区驿站','叶影与小三轮',8,3600,'#d9efcb'],
  promo:['电商大促','斜光与胶带卷',33,1780,'#ffddae'],
  fresh:['同城鲜活','冷窗与薄荷篷',56,2590,'#a7f1e6'],
  night:['夜市潮玩','灯串与摩天轮',78,1520,'#d4cffb'],
  mega:['超级云仓','天窗与取货臂',99,2680,'#c1e5fa']
 }
 const keys=Object.keys(themes),short={region:'社区',promo:'大促',fresh:'鲜活',night:'夜市',mega:'云仓'}
 function amount(mode,t){
  if(mode==='lift')return ShopFocus.envelope(t,1400,3900)
  return ShopFocus.level(1,mode==='still',mode==='risk',mode==='urgent')
 }
 function paint(g,im,k,W,inset,t,mode='idle'){
  const A=amount(mode,t),H=inset+7,U=H/57
  const draw=(key,x,y,w,h)=>{const a=im[key];g.drawImage(a,x,y,w,h??w*a.height/a.width)}
  const rect=(x,y,w,h,color,r=0)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
  const gradient=(x,y,u,v,colors)=>{
   const gr=g.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c));return gr
  }
  const stroke=(path,col,w)=>{g.beginPath();path();g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke()}
  const path=(a,b,c,d)=>()=>{g.moveTo(...a);g.bezierCurveTo(...b,...c,...d)}
  const V=W/390
  g.save();g.beginPath();g.rect(0,0,W,Math.ceil(H+3));g.clip()
  // 先画玻璃后方的景物，最后绘制仍受室内光照的窗台。
  if(k==='region'){
   draw('street',0,-H*.76,W,H*2.75)
   rect(0,0,W,H,gradient(0,0,0,H,['#c3edff42','#fff3c929']))
   const s=H*.99
   draw('van',W*.76,H-s*.93,s)
   rect(.315*W,0,7,H,'#b77746');rect(.315*W+1,0,4,H,'#ffdaa1')
   draw('leaves',-6,-8,H*1.9)
   draw('leaves',W-30,-9,H)
   B12Transom.draw(g,{W,inset:0,s:V,hud:{level:2,y:H+20*V},lanes:[0]},{ms:t,amount:A})
  }else if(k==='promo'){
   draw('promoView',0,-H*.9,W,H*3.1)
   rect(0,0,W,H,'#ffb04435')
   for(const x of [W*.35,W*.51,W*.67]){
    g.fillStyle='#a54f262b';g.beginPath();g.moveTo(x,0);g.lineTo(x+31,0);g.lineTo(x+7,H);g.lineTo(x-24,H);g.fill()
   }
   draw('promoShade',-4,-6,W*.426,H*.72)
   draw('stack',W*.57,H*.095,H*1.69)
   const {curl,tip}=MarketWind.sample(k,t,A),r=H*.96,x=W*.81,y=H*.426
   g.save();g.translate(x,y);g.scale(r/50,r/50)
   draw('reels',0,0,50)
   const blade=path([20,26],[30,25],[43,28-3*curl],[52,25-9*tip])
   stroke(blade,'#a45920',4.2);stroke(blade,'#ffde8c',3.4);stroke(blade,'#fff2c1',1)
   g.restore()
  }else if(k==='fresh'){
   draw('freshSky',0,-H*.28,W,H*1.58)
   rect(0,0,W,H,'#c8f7f033')
   const pose=MarketWind.sample(k,t,A),a=im.freshShade
   // 两片相邻棚布各自绕上边收起，搭接边不露缝。
   const section=(l,r,h)=>{
    const x=l*W,b=(r-l)*W
    g.drawImage(a,l*a.width,0,(r-l)*a.width,a.height,x,-4,b+.15,h)
   }
   section(0,.36,H*.55);section(.36,.45,H*(.55-.16*pose.first))
   section(.45,.54,H*(.55-.16*pose.next));section(.54,1,H*.55)
   draw('freshDisplay',W*.66,H*.24,H*1.63)
   draw('flowers',13,H*.39,H*.77)
  }else if(k==='night'){
   draw('nightSky',0,-H*.1,W,H*1.18)
   draw('wheel',W*.744,H*.08,H*1.22)
   draw('nightShade',-3,H*.76,W+6,H*.42)
   const {a,b}=DepotWind.sample(k,t,A)
   const y=x=>H*(.04+.24*Math.sin((x-.11)*Math.PI*1.59))
   stroke(()=>{for(let i=0;i<=80;i++)g.lineTo(W*i/80,y(i/80))},'#231729',1.65)
   for(let i=0;i<8;i++){
    const f=.147+i*.083
    g.save();g.translate(W*f,y(f));g.rotate(i===2?a:i===3?b:0)
    const size=H*.77
    draw('lamp'+i%2,-size/2,-size*.255,size,size);g.restore()
   }
  }else{
   draw('megaSky',0,0,W,H)
   draw('baskets',-4,H*.37,W+8,H*.65)
   const {jaw,load}=DepotWind.sample(k,t,A),s=H/256
   g.save();g.translate(W*.565,0);g.scale(s,s)
   g.save();g.beginPath();g.rect(0,0,256,169);g.rect(0,169,135,87);g.clip();draw('picker',0,0,256,256);g.restore()
   draw('tote',138,168+load,112,74);draw('clamp',138,168+jaw,112,74)
   g.restore()
   rect(0,0,W,H,'#d8f1ff26')
  }
  rect(0,H-3,W,6,gradient(0,H-3,0,H+3,['#ffe6b6','#ca824c','#864e32']))
  g.restore()
 }
 return {paint,amount,keys,themes,short,period}
})()
