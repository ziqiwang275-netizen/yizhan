// B31 独立首页校样。复用 B28 画幅和旧首页绘制函数，引用原分件，输出仅在本目录。
'use strict'
const fs=require('node:fs'), path=require('node:path')
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas')
const {tile}=require(path.resolve('art-review/shared/v0.0.1/clay.cjs'))
const root=path.resolve('art-review'), out=__dirname
const art=(n,p)=>path.join(root,'B0'+n,'v0.0.1',p)
const base=path.resolve(__dirname,'../../B27/r01')
const windows=JSON.parse(fs.readFileSync('art-review/B03/v0.0.1/source/windows.json')).filter(r=>r.level===2)
let cfg,targets=[],protectedAreas=[]
const layouts={
 640:{desk:313,sign:118,shop:236,logo:224,dog:165,nav:74,hud:56,first:139,second:184,ribbon:38,top:229,single:216,end:486,ty:550},
 845:{desk:435,sign:155,shop:307,logo:303,dog:239,nav:95,hud:64,first:171,second:235,ribbon:51,top:296,single:275,end:625,ty:698},
 932:{desk:476,sign:164,shop:342,logo:334,dog:266,nav:101,hud:70,first:186,second:259,ribbon:58,top:328,single:302,end:694,ty:777},
 840:{desk:430,sign:146,shop:297,logo:284,dog:240,nav:84,hud:64,first:160,second:225,ribbon:52,top:290,single:267,end:632,ty:706}
}
function region(name,x,y,w,h,type='tap',off=false){
 const r={name,x,y,w,h,type,off};targets.push(r);return r
}
function reserve(name,x,y,w,h){protectedAreas.push({name,x,y,w,h})}
const charset=JSON.parse(fs.readFileSync(path.join(base,'typeface.json'))).chars
const readings=[],sizes=[],overflows=[]
let page='',probe='',checking=false
const images={},used=new Set()
const ink='#35251f',coffee='#694838',pine='#124f40',milk='#fff3dd',white='#fffdf2'
const tiles=['gold','sky','mint'], colors=['#ffd4c5','#cbe7fb','#fbe5a8','#e4d6f5','#cdeedc','#f6d6b2']
let ctx,S,W,H,short
async function prepare(){
 GlobalFonts.registerFromPath(path.join(base,'yizhan-round-b27.ttf'),'Round')

 const files={}
 function take(n,dir,list,pre=''){
  for(const k of list.split(' '))files[pre+k]=art(n,dir+'/'+k+'.png')
 }
 take(1,'mobile/parts','achai_hold button')
 take(1,'png','shelf')
 take(1,'png/parts','play box_shadow')
 take(1,'foundation/png','rivet pill count dot paw_relief parcel_wings tag')
 take(1,'foundation/icons/png','pause_cream video error check')
 take(1,'foundation/lighting/png','counter counter_top counter_lip')
 take(2,'scene','leaves canopy sign stockroom van vine succulent')
 files.street=art(2,'scene/street.webp')
 take(2,'tokens/png','cash heart star book calendar task upgrade clock flame cup flowers tape')
 for(const k of ['apricot','sky','mint','teal','biscuit','cream','oat','coral','brass','vermilion','jade','pin'])files[k]=path.join(root,'review/v0.0.1/specials/b16/parts',k+'.png')

 take(2,'scene','van_far')
 take(1,'foundation/png','card_shadow badge divider paper')
 const actor=path.resolve('art-review/B02/v0.0.1/actor')
 for(const [k,file] of Object.entries(Idle.files))files['actor_'+k]=path.join(actor,file)
 await Promise.all(Object.entries(files).map(async ([k,file])=>images[k]=await loadImage(file)))
 for(const k in Idle.files)parts[k]=images['actor_'+k]
}
function begin(w,h,r=3){
 W=w;H=h;S=r;short=h===640
 const c=createCanvas(w*r,h*r);ctx=c.getContext('2d');ctx.scale(r,r)
 ctx.imageSmoothingQuality='high'
 return c
}
function shape(x,y,w,h,r=0){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function fill(x,y,w,h,r,color){shape(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()}
function grad(y,h,a,b){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function local(fn){ctx.save();fn();ctx.restore()}
function shade(fn,d=3,blur=4,c='#682d0c55',dx=0){local(()=>{ctx.shadowColor=c;ctx.shadowBlur=blur*S;ctx.shadowOffsetY=d*S;ctx.shadowOffsetX=dx*S;fn()})}
function cut(x,y,w,h,r,fn){local(()=>{shape(x,y,w,h,r);ctx.clip();fn()})}
function im(k){if(typeof k!=='string')return k;used.add(k);return images[k]}
function draw(k,x,y,w,h){const p=im(k);ctx.drawImage(p,x,y,w,h??p.height*w/p.width)}
function center(k,x,y,w,h){let p=im(k);h=h??p.height*w/p.width;draw(p,x-w/2,y-h/2,w,h)}
function fit(k,x,y,w,h=w){let p=im(k);center(p,x,y,Math.min(w,h*p.width/p.height))}
function frame(a,k,x,y,w,h){let [i,j,u,v]=frames[a][k];ctx.drawImage(im(a),i,j,u,v,x,y,w,h??w*v/u)}
function slice(k,x,y,w,h,r=12){
 const p=im(k),a=Math.floor(Math.min(p.width,p.height)*.40)
 const X=[0,a,p.width-a,p.width],Y=[0,a,p.height-a,p.height]
 const b=Math.min(r,w*.48,h*.48),dx=[x,x+b,x+w-b,x+w],dy=[y,y+b,y+h-b,y+h]
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ctx.drawImage(p,X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j],dx[i],dy[j],dx[i+1]-dx[i]+.25,dy[j+1]-dy[j]+.25)
}
function txt(s,x,y,size,col=ink,th=.02,max=1000,align='center',font='Round'){
 local(()=>{
 ctx.font=size+'px '+font;ctx.textAlign=align;ctx.textBaseline='alphabetic'
 const m=ctx.measureText(s),reference=ctx.measureText('关'),top=y+(reference.actualBoundingBoxAscent-reference.actualBoundingBoxDescent)*.5
 if(font==='Round')for(const c of s)if(!charset.includes(c))throw Error('缺字 '+c+' '+s)
 if(checking&&font==='Round'&&col!=='#ffffff88'){
   for(const c of s)if(!charset.includes(c))throw Error(page+' 缺字 '+c+' '+s)
   if(m.width>max+.1)overflows.push([page,s,m.width,max])
   sizes.push([page,s,size,col,Math.round(m.width*10)/10])
 }
 ctx.fillStyle=ctx.strokeStyle=col;ctx.lineJoin='round';ctx.lineWidth=size*th
 if(checking&&sampling&&font==='Round'&&col!=='#ffffff88')measure(s,x,top,size,max,m.width,align,col,th)
 if(th)ctx.strokeText(s,x,top,max);ctx.fillText(s,x,top,max)
 })
}
function soft(s,x,y,size,col=ink,t=.015,max){
 const weight=Math.min(t,size>=22?.021:.012)

if(!checking)txt(s,x,y+Math.max(.6,size*.035),size,'#ffffff88',weight,max)
 txt(s,x,y,size,col,weight,max)
}
function wood(y,h){draw('counter_top',0,y,W,h)}
function sparkle(x,y,w){local(()=>{ctx.translate(x,y);ctx.scale(w/24,w/24);ctx.fillStyle='#fffbd3';ctx.fill(new Path2D('M12 0 Q13 11 23 12 Q13 13 12 24 Q11 13 1 12 Q11 11 12 0'))})}
function cap(x,y,w,h){shade(()=>slice('cream',x,y,w,h,h*.54),2,3)}
function stud(x,y,d=6){shade(()=>fit('rivet',x,y,d),1,1)}
function led(x,y){shade(()=>fit('dot',x,y,15),1,1)}
function sky(h){draw('street',0,0,W,h);draw('leaves',-14,-8,105)}
function setup(win){
 cfg={...win,...layouts[win.H]}
 targets=[];protectedAreas=[]
}
function boundary(mode=2,heat=false){
 local(()=>{
 if(heat){
  for(const r of targets){
   const col=r.off?'#6c6561':r.type==='drop'?'#146db8':r.type==='station'?'#8238a7':r.type==='grab'?'#c1510c':'#006950'
   const {x,y,w,h}=r
   fill(x,y,w,h,0,col+'25')
   shape(x+1,y+1,w-2,h-2,0);ctx.strokeStyle='#fffdf0';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=1.8;ctx.stroke()
  }
 }
 if(!mode)return
 const [x,y,w,h]=mode===1?cfg.wx:cfg.dy
 fill(0,0,W,cfg.inset,0,'#25353537')
 fill(0,H-cfg.bottom,W,cfg.bottom,0,'#25353537')
 fill(W/2-53,H-cfg.bottom*.5-2,106,4,2,'#142920cc')
 fill(x,y,w,h,h/2,'#102b2de3')
 for(let i=-1;i<=1;i++)circle(x+w*.25+i*6,y+h/2,1.75,white)
 fill(x+w*.5,y+7,1,h-14,0,'#ffffff73')
 circle(x+w*.75,y+h/2,8,white);circle(x+w*.75,y+h/2,6,'#243d3e');circle(x+w*.75,y+h/2,2,white)
 if(heat){
   ctx.strokeStyle='#cd4522';ctx.lineWidth=1.6;ctx.setLineDash([6,3]);ctx.beginPath()
   for(let v of [cfg.inset,H-cfg.bottom]){ctx.moveTo(0,v);ctx.lineTo(W,v)}
   ctx.stroke()
 }
 })
}

function save(c,name){fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'))}
function album(w,h,r=1){
 let c=begin(w,h,r);fill(0,0,w,h,0,'#f6f0e2');return c
}
function note(s,x,y,size,color=pine,align='left'){
 ctx.font='bold '+size+'px "Microsoft YaHei"';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y)
}
function photo(c,x,y,w,h){
 shade(()=>fill(x,y,w,h,10,'#263733'),2,4,'#492d192b')
 cut(x,y,w,h,9,()=>draw(c,x,y,w,h))
}

const {examples,byKey,modes,bottom}=require(path.resolve(out,'samples.cjs'))
const Idle=require(path.resolve('art-review/B02/v0.0.1/actor/idle.js')),parts={}
const assert=require('node:assert/strict')
function before(a){
 const state=a.key==='long'?'long':a.press===3?'press':''
 const tiny=short,L=state==='long',down=state==='press',s=W/390
 const reduce=a.reduced
 const {desk:y,sign:signY,shop:shopW,logo:signW,dog:dogW}=cfg,t=tiny?.73:W/390
 const headerH=tiny?30:W===430?42:37
 const top=cfg.nav
 reserve('资源栏',12,top,W-24,headerH)
 fill(0,0,W,H,0,'#fcdbac')
 sky(y+24)
 // 店屋、花藤和柜台保持独立前后景。
 center('box_shadow',W-35,y-(tiny?22:33),95,14)
 draw('van',W-(tiny?77:83),y-(tiny?95:112),tiny?80:87)
 draw('stockroom',-9,y-shopW*.64,shopW)
 const awningY=signY+signW*.217
 shade(()=>draw('canopy',-20,awningY,shopW+35),4,5)
 shade(()=>center('sign',W*.489,signY+signW*.141,signW),3,4)
 draw('vine',W*.489-signW*.51,signY-1,signW*.188)
 shade(()=>fit('parcel_wings',W*.5,signY+3,80*t),2,2)
 sparkle(W*.5+45*t,signY-1,13*t);sparkle(W*.5+54*t,signY+8,7*t)
 // 柜台底和底边木板
 slice('mint',-3,y+4,W+6,H-y,30)
 slice('cream',9,y+15,W-18,H-y,27)
 const bottom=cfg.bottom+(tiny?80:W===430?111:97)
 wood(H-bottom,bottom);draw('counter_lip',0,H-15,W,17)
 shade(()=>draw('counter',-5,y-12,W+10,34*t),2,4)

 const dogY=y+13*t-dogW*.9
 center('box_shadow',W*.495,y+7*t,dogW*.72,13*t)
 shade(()=>draw('achai_hold',W*.495-dogW/2,dogY,dogW),3,4,'#69310b50',1)
 shade(()=>fit('flowers',43*s,y-23*t,63*t,70*t),2,3)
 shade(()=>fit('tape',W-46*s,y-13*t,60*t),2,2)
 // 顶部余额和收集进度
 const vals=a.vals
 let widths=[.34,.29,.33],x=12
 widths.forEach((r,i)=>{
   const w=(W-24)*r
   shade(()=>draw('pill',x,top,w,headerH),2,3)
   shade(()=>fit(['cash','heart','star'][i],x+17,top+headerH*.437,headerH*(L?.77:.84)),1.4,1.5)
   soft(vals[i],x+(w+25)/2,top+headerH*.451,L?(tiny?16:18):(tiny?19:21),ink,.012,w-38)
   x+=w+.02*(W-24)
 })
 const cy=y+(tiny?26:W===430?43:34),tw=(W-68)/3,th=tiny?66:W===430?98:86
 for(let i=0;i<3;i++){
  let x=24+i*(tw+10),mx=x+tw/2
  if(a.press===i){ctx.save();ctx.translate(mx,cy+th/2);ctx.scale(.96,.96);ctx.translate(-mx,-cy-th/2)}
  shade(()=>draw(tile(tiles[i],tw,th,17),x,cy,tw,th),3,3.3)
  region(['闯关挑战','今日爆单','解压分拣'][i],x,cy,tw,th)
  const k=['clock','flame','cup'][i]
  shade(()=>fit(k,mx,cy+th*.285,th*.66,th*.66),2.5,2.5)
  soft(['闯关挑战','今日爆单','解压分拣'][i],mx,cy+th*.774,tiny?19:21,ink,.016,tw-10)
  if(a.press===i)ctx.restore()
 }
 const chapterY=cy+th+(tiny?18:23)
 for(let side of [-1,1]){
  fill(W/2+side*123-21,chapterY-.6,42,1.2,.6,'#dda56b')
  stud(W/2+side*91,chapterY,6)
 }
 const left=a.mode===0?'第'+a.ch+'章':''
 const size=tiny?15:16
 const q=W/2-10
 if(!a.mode)fill(q-63,chapterY-11,62,22,11,'#145544')
 txt(left,q-32,chapterY,size,white,.009)
 soft(a.caption,a.mode?W/2:q+45,chapterY,size,coffee,.01)
 const by=chapterY+(tiny?47:W===430?69:60),bw=W-(tiny?62:51),bh=tiny?82:107
 shade(()=>center('button',W/2,by+(down?3:0),bw,bh-(down?7:0)),down?1:4,down?2:5)
 if(reduce)local(()=>{shape(W/2-bw*.444,by-bh*.283,bw*.888,bh*.56,bh*.28);ctx.lineWidth=2.4;ctx.strokeStyle='#843c21';ctx.stroke()})
 probe='主键'
 soft(a.label,W/2-16,by-1+(down?4:0),tiny?29:34,'#321f19',.019)
 probe=''
 const playX=W/2+(tiny?95:109),playY=by+(down?4:0)
 circle(playX,playY,tiny?16:18,'#73351e')
 fit('play',playX+1,playY,tiny?21:24)
 region('开始第 1 关',(W-bw*.94)/2,by-bh*.36,bw*.94,bh*.72)
 const foot=H-bottom
 for(let i=0;i<4;i++){
   const cx=16+(W-32)/4*(i+.5)
   const hit=(W-32)/4-8
   region(['驿站升级','包裹图鉴','每日任务','每日签到'][i],cx-hit/2,foot-(tiny?17:21),hit,tiny?70:90)
   center('box_shadow',cx,foot+(tiny?28:41),67,9)
   shade(()=>fit(['upgrade','book','task','calendar'][i],cx,foot+(tiny?7:11)+(a.press===i+4?2:0),tiny?53:69,tiny?47:61),2,2)
   soft(['驿站升级','包裹图鉴','每日任务','每日签到'][i],cx,foot+(tiny?42:58),tiny?16:17,ink,.009)
   if(a.dots[i])led(cx+23,foot-(tiny?8:12))
 }
 soft('已收集 '+a.book+' 种包裹',W/2,H-cfg.bottom-(tiny?13:14),13,'#59351f',.01)
}


const info={
 640:{desk:317,sy:118,sw:249,aw:169,top:74,rh:30,cy:339,ch:67,my:426,by:476,bh:64,fy:526,fh:66},
 845:{desk:438,sy:154,sw:311,aw:247,top:95,rh:37,cy:467,ch:90,my:585,by:644,bh:81,fy:708,fh:77},
 840:{desk:428,sy:147,sw:297,aw:248,top:84,rh:37,cy:458,ch:88,my:575,by:638,bh:82,fy:705,fh:78},
 932:{desk:478,sy:170,sw:344,aw:270,top:101,rh:42,cy:514,ch:101,my:646,by:711,bh:90,fy:780,fh:84}
}
function outline(x,y,w,h,r,color,l=1){
 local(()=>{shape(x,y,w,h,r);ctx.lineWidth=l;ctx.strokeStyle=color;ctx.stroke()})
}
function logo(v){
 const {sy:y,sw:w}=v,c=W*.489
 const h=w*.257
 local(()=>{
  ctx.translate(c,y+h*.5);ctx.rotate(-.021)
  shade(()=>center('sign',0,0,w,h),4,4,'#742e1375')
  const ox=w*.459
  for(let x of [-ox,ox])stud(x,0,short?6:7)
 })
 const ax=c+6,ay=y+4,d=short?65:w*.26
 shade(()=>fit('parcel_wings',ax,ay,d),2,2,'#76391379')
 sparkle(ax+d*.53,ay-3,d*.14)
 sparkle(ax+d*.62,ay+5,d*.076)
 shade(()=>draw('vine',c-w*.5-w*.088,y-8,w*.238),1.6,2)
}
function shop(v){
 const {desk:y,sy,sw}=v
 const room=W*.803,roof=sy+sw*.19,van=short?65:W*.191
 fill(0,0,W,H,0,'#fff0d0')
 let side=Math.max(W,y+12)
 draw('street',W-side,y+12-side,side,side)
 draw('leaves',-14,-13,short?111:126)
 center('box_shadow',W-van*.51,y-25,van*1.18,13)
 shade(()=>draw('van',W-van*1.04,y-van*.89-25,van),2,3)
 cut(0,roof+2,room,y-roof+8,0,()=>{
  fill(0,roof+2,room-12,y-roof,0,'#995029')
  draw('stockroom',-4,y+4-room*.646,room)
  fill(0,roof,room-14,y-roof,0,grad(roof,y-roof,'#55201085','#6c2f0808'))
 })
 shade(()=>draw('canopy',-9,roof,room+26,(short?44:W*.146)),4,5,'#73360e6e')
 logo(v)
 slice('mint',-3,y+4,W+6,H-y,28)
 slice('cream',9,y+12,W-18,H-y,24)
 for(let cx of [6,W-6]){stud(cx,y+35,6);stud(cx,v.fy+7,6)}
 wood(v.fy+(short?20:29),H-v.fy+4)
 draw('counter',-2,v.fy+(short?17:24),W+4,short?22:28)
 draw('counter_lip',0,H-15,W,16)
 const h=short?23:32
 shade(()=>draw('counter',-6,y-h*.44,W+12,h),2,3)
}
function actorPos(v){return {x:W*.505-v.aw*.5,y:v.desk+(short?4:6)-v.aw*.85,w:v.aw}}
function mascot(v,time=0,reduced=false){
 let p=actorPos(v);Idle.draw(ctx,parts,p.x,p.y,p.w,time,reduced)
}
function counterProps(v){
 const y=v.desk,k=short?.76:W/390
 center('box_shadow',W*.114,y+4,58*k,9*k)
 shade(()=>fit('flowers',W*.114,y-27*k,68*k,73*k),2.2,2.6)
 center('box_shadow',W*.842,y+5,68*k,9*k)
 shade(()=>fit('tape',W*.842,y-15*k,62*k),2.2,2.4)
}
function resourceBar(a,v){
 const y=v.top,h=v.rh,gap=7,avail=W-24-2*gap
 const wide=a.vals.some(v=>v.length>=6)
 const widths=[Math.round(avail*.355),Math.round(avail*.302)]
 widths.push(avail-widths[0]-widths[1])
 let x=12
 for(let [i,w] of widths.entries()){
  const r=h*.48,d=(W===360?23:Math.min(29,h*.79))
  shade(()=>slice('pill',x,y,w,h,r),1.8,2.6)
  shade(()=>fit(['cash','heart','star'][i],x+17,y+h*.445,d),1,1.3,'#58270863')
  const right=wide?9:12,room=w-right-17-d/2-3
  let val=a.vals[i],size=short?19:W===430?23:21
  local(()=>{while(size>16){ctx.font=size+'px Round';if(ctx.measureText(val).width<=room)break;size--}})
  txt(val,x+w-right,y+h*.44,size,ink,.013,room,'right')
  reserve(['钞票','好评','星章'][i],x,y,w,h);x+=w+gap
 }
}
function modeCards(a,v){
 const {cy:y,ch:h}=v,space=10,w=(W-60)/3
 for(let i=0;i<3;i++){
  const x=20+(w+space)*i,c=x+w/2,sel=i===a.mode,press=i===a.press
  const dip=press&&!a.reduced?3:0
  region(modes[i],x,y,w,h)
  const r=short?15:20
  if(sel){
   shade(()=>fill(x-2,y-2,w+4,h+5,r+2,'#267359'),1.5,2)
   fill(x-.5,y-.5,w+1,h+1,r,'#fff4c8')
  }
  const tone=tiles[i]
  shade(()=>draw(tile(tone,w,h-dip,r),x,y+dip,w,h-dip),press?1:2.6,2.5)
  if(press&&a.reduced)outline(x+1,y+1,w-2,h-2,r,'#6e3a25',2)
  const size=h*.58
  shade(()=>fit(['clock','flame','cup'][i],c,y+h*.317+dip,size),1.9,1.8)
  soft(modes[i],c,y+h*.765+dip,short?18:W===430?22:20,ink,.014,w-8)
  if(sel){
   const xx=x+w-11,yy=y+11,r=short?9:11
   shade(()=>circle(xx,yy,r+1.8,'#fffbe7'),1.5,1.8)
   circle(xx,yy,r,grad(yy-r,r*2,'#38aa76','#147356'))
   local(()=>{ctx.beginPath();ctx.moveTo(xx-r*.48,yy);ctx.lineTo(xx-r*.13,yy+r*.33);ctx.lineTo(xx+r*.52,yy-r*.37);ctx.strokeStyle=white;ctx.lineWidth=r*.25;ctx.lineJoin=ctx.lineCap='round';ctx.stroke()})
  }
 }
}
function subtitle(a,v){
 const y=v.my,mid=W/2
 const left=a.mode===0?'第 '+a.ch+' 章':a.mode===1?'今日榜':'不计时'
 const size=short?15:16
 const tw=a.caption.length*size,bw=a.mode?84:76
 const x=mid-(tw+bw+11)/2
 for(let side of [-1,1]){
  const start=x-16,end=22
  const distance=side===1?W-start:start
  fill(side===1?distance:end,y-1,start-end,1.4,.7,'#dcb480')
  stud(distance,y,6)
 }
 fill(x,y-11,bw,22,11,'#185944')
 txt(left,x+bw/2,y,size,white,.01,bw-8)
 txt(a.caption,x+bw+11,y,size,coffee,.012,tw+2,'left')
}
function mainButton(a,v){
 const {by:cy,bh:h}=v,w=W-(short?52:48),x=(W-w)/2,y=cy-h/2
 const pressed=a.press===3,down=pressed&&!a.reduced?4:0
 region(a.label,x,y,w,h)
 const bw=w/.945,bh=h/.764
 shade(()=>center('button',W/2,cy+down*.5,bw,bh-down),pressed?1:4,pressed?1:4)
 if(pressed&&a.reduced)outline(x+3,y+1,w-6,h-9,(h-9)/2,'#753720',2.6)
 const fs=short?29:W===430?36:34
 const r=short?15:18
 const m=cy-(short?2:3)+down
 let tw
 local(()=>{ctx.font=fs+'px Round';tw=ctx.measureText(a.label).width})
 const gap=short?13:17
 const lx=W/2-(tw+gap+2*r)/2
 soft(a.label,lx+tw/2,m,fs,'#321f19',.021,w-2*r-48)
 const px=lx+tw+gap+r
 circle(px,m,r,'#73351e')
 fit('play',px+1,m,r*1.28)
}
function footer(a,v){
 const {fy:y,fh:h}=v,w=(W-32)/4-8
 const sy=short?44:W===430?59:54
 for(let i=0;i<4;i++){
  const x=16+(W-32)/4*i+4,cx=x+w/2,pressed=a.press===i+4,dip=pressed&&!a.reduced?2.6:0
  region(bottom[i],x,y,w,h)
  const d=Math.min(w*.88,h*.79)
  center('box_shadow',cx,y+sy*.855,w*.99,10)
  shade(()=>fit(['upgrade','book','task','calendar'][i],cx,y+d*.37+dip,d,sy),2.2,2.1)
  soft(bottom[i],cx,y+h-13+dip,short?16:17,ink,.012,w)
  if(pressed&&a.reduced)outline(x,y,w,h,12,'#804222',2)
  if(a.dots[i]){
   const dx=cx+d*.401,dy=y+3
   shade(()=>circle(dx,dy,short?8.5:9.5,'#fff5d6'),1.5,2)
   fit('dot',dx,dy,short?14:16)
  }
 }
 const yy=H-cfg.bottom-12
 for(let i of [-1,1]){const x=W/2+i*78;fill(x-13,yy,26,1.3,.65,'#ad703f');stud(x-i*14,yy,5)}
 txt('已收集 '+a.book+' 种包裹',W/2,yy,14,'#53311f',.01)
}
function render(win,a,old=false,scale=2,mask=2){
 setup(win);page=win.id+' '+a.key
 const c=begin(win.W,win.H,scale)
 if(old)before(a)
 else{
  const v=info[H]
  shop(v);mascot(v,0,a.reduced);counterProps(v)
  checking=true
  resourceBar(a,v);modeCards(a,v);subtitle(a,v);mainButton(a,v);footer(a,v)
  checking=false
 }
 boundary(mask)
 return c
}

let sampling=false
const contrast=[]
function lum(r,g,b){
 const [R,G,B]=[r,g,b].map(x=>x<10.314?x/3294.6:((x/255+.055)/1.055)**2.4)
 return R*.2126+G*.7152+B*.0722
}
function measure(text,x,baseY,pt,max,width,align,fg,th){
 const w=Math.min(width,max),x0=Math.floor((x-(align==='center'?w/2:align==='right'?w:0)-3)*S)
 const y0=Math.floor((baseY-pt*1.3)*S)
 const a=Math.ceil((w+6)*S),b=Math.ceil((pt*1.7+3)*S)
 const p=createCanvas(a,b),g=p.getContext('2d')
 g.scale(S,S);g.font=ctx.font;g.textAlign=align;g.textBaseline='alphabetic'
 g.fillText(text,x-x0/S,baseY-y0/S,max)
 const mask=g.getImageData(0,0,a,b).data,under=ctx.getImageData(x0,y0,a,b).data
 const light=lum(...fg.slice(1).match(/../g).map(v=>parseInt(v,16)))
 let min=99,count=0
 for(let i=0;i<mask.length;i+=4)if(mask[i+3]>246){
   const L=lum(under[i],under[i+1],under[i+2])
   min=Math.min(min,(Math.max(light,L)+.05)/(Math.min(light,L)+.05));count++
 }
 assert(count>0)
 contrast.push([page,text,pt,+width.toFixed(2),count,min])
}

const groups=[
 ['开业与续关','fresh','retry','second','mid','end','long'],
 ['模式返回','daily','easy','mild','brisk','back'],
 ['经营提醒','quiet','upgrade','task','all','maxed'],
 ['按下与复位','down','reduced','release','modeDown','navDown']
]
const shots={},metrics=[],segments=new Set()
function writeRows(c,from,to){
 const p=createCanvas(c.width,(to-from)*2)
 p.getContext('2d').drawImage(c,0,-from*2)
 const id=require('node:crypto').createHash('sha256').update(p.data()).digest('hex').slice(0,16)
 if(!segments.has(id)){save(p,'screens/'+id);segments.add(id)}
 return [id,from,to]
}
function measureFrame(win,a){
 const {W:w,H:h,bottom,inset,id}=win
 assert.equal(targets.length,8)
 let gap=999,minSide=999
 for(const r of targets.concat(protectedAreas)){
  assert(r.x>=0&&r.y>=inset&&r.x+r.w<=w&&r.y+r.h<=h-bottom)
  for(let [x,y,u,v] of [win.wx,win.dy])assert(r.y>=y+v)
 }
 targets.forEach((r,i)=>{
  minSide=Math.min(minSide,r.w,r.h)
  for(let b of targets.slice(i+1))gap=Math.min(gap,Math.max(b.x-r.x-r.w,r.x-b.x-b.w,b.y-r.y-r.h,r.y-b.y-b.h))
 })
 assert(minSide>=44&&gap>=7.99)
 const rows=contrast.filter(c=>c[0]===page)
 assert.equal(rows.length,14)
 const low=Math.min(...rows.map(c=>c[5])),cta=rows.find(c=>c[1]===a.label)[5]
 assert(low>=4.5,page+' '+low)
 metrics.push({id,key:a.key,minSide,gap,low,cta,resources:protectedAreas,targets})
}
async function build(){
 await prepare()
 fs.mkdirSync(path.join(out,'screens'),{recursive:true})
 for(const win of windows){
  const {id,W:w,H:h}=win,v=info[h]
  setup(win)
  const base=begin(w,h,2)
  shop(v);counterProps(v)
  const pose=actorPos(v)
  const split=[0,v.top+v.rh+7,v.cy-9,v.fy-10,h]
  const bg=writeRows(base,split[1],split[2])
  const cases={}
  shots[id]={w,h,bg,pose,cases}
  for(let a of examples){
   const pair=[]
   for(let side=0;side<2;side++){
    sampling=!!side
const c=render(win,a,!side)
    if(side)measureFrame(win,a)
    pair.push(split.slice(1).map((to,i)=>writeRows(c,split[i],to)))
   }
   cases[a.key]={pair,targets}
  }
  console.log(id,segments.size)
 }
 assert.deepEqual(overflows,[])
 sampling=false
 fs.writeFileSync(path.join(out,'data.js'),'window.B31='+JSON.stringify({shots,examples,groups})+';\n')
 fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify({metrics,overflows,segments:segments.size},null,1))
 fs.writeFileSync(path.join(out,'contrast.csv'),'\ufeff画幅与样本,文字,字号,字宽,字芯采样像素,最低对比度\n'+contrast.map(r=>r.join(',')).join('\n')+'\n')
 console.log({low:Math.min(...metrics.map(m=>m.low)),cta:Math.min(...metrics.map(m=>m.cta)),texts:contrast.length})
}
module.exports={prepare,windows,byKey,render,album,note,photo,save,groups,info,begin,draw}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
