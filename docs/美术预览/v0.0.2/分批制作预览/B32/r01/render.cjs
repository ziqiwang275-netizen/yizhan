// B32 · 沿用 B30 离线校样。复用 B29 顶栏、B28 画幅及既有软陶分件，工程资源只读。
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
 take(5,'large/png','double_0 single_0 shrunk_0')
 take(5,'fragile/png','bare_1 wrapped_1')
 take(5,'crown/png','vip')
 take(6,'goods/png','beauty clothing digital food gift')
 take(6,'night/signs/png','wear tunes play pets','sign_')
 take(6,'mega/signs/png','meal bookpen')
 take(3,'shelf/png','plaque_peach plaque_blue plaque_wheat plaque_lavender plaque_pea plaque_almond')
 take(3,'belt','arrow hood track wheel')
 take(3,'props','breath clear helper stamp hand')
 take(3,'actor','desk_left small_left')
 take(3,'packages','region_0 region_1 region_2')
 take(4,'seal/parts','body tape label flap','seal_')
 take(3,'actor','stamp_imprint stamp_handle stamp_block')
 take(5,'crown/parts','crown')
 take(5,'weigh/parts','dial pan','scale_')
 take(5,'returns/parts','bin lid turn','bin_')
 take(6,'fresh/market/packages','strawberry lobster fish milk_tea cake capsule bouquet ramen')
 take(6,'fresh/market/signs/png','chilled sip kit floral oven hot')
 for(const k of ['apricot','sky','mint','teal','biscuit','cream','oat','coral','brass','vermilion','jade','pin'])files[k]=path.join(root,'review/v0.0.1/specials/b16/parts',k+'.png')
 for (const key of ['fresh','region'])files[key]='assets/resources/clay/'+key+'/'+key+'.png'
 files.common='assets/resources/clay/shared/common.png';files.bookAtlas='assets/resources/clay/collection/book.png'
 take(1,'foundation/icons/png','prev next lock back')
 for(const k of ['promo','mega','night'])files[k]='assets/resources/clay/'+k+'/'+k+'.png'
 for(const name of ['large/parts/straps','large/parts/clasp','fragile/parts/cup','fragile/parts/corners','fragile/parts/sleeve_ready','scan/png/covered','scan/png/scanning','weigh/parts/guard','weigh/parts/badge','weigh/parts/hand','urgent/parts/bolt','returns/png/mail','crew/png/idle','crew/png/tag']){
   files[name]=art(5,name+'.png')
 }
 await Promise.all(Object.entries(files).map(async ([k,file])=>images[k]=await loadImage(file)))
 for(const {id,key,rect:[x,y,w,h]} of catalog){
  assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=images[id].width&&y+h<=images[id].height)
  const c=createCanvas(w,h);c.getContext('2d').drawImage(images[id],x,y,w,h,0,0,w,h)
  images[id+key]=c
 }
 images.paths=files
}
const frames=JSON.parse(fs.readFileSync('assets/resources/clay/frames.json'))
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
 if(th)ctx.strokeText(s,x,top,max);ctx.fillText(s,x,top,max)
 })
}
function soft(s,x,y,size,col=ink,t=.015,max){
 const weight=Math.min(t,size>=22?.021:.012)

 txt(s,x,y+Math.max(.6,size*.035),size,'#ffffff88',weight,max)
 txt(s,x,y,size,col,weight,max)
}
function wood(y,h){draw('counter_top',0,y,W,h)}
function sparkle(x,y,w){local(()=>{ctx.translate(x,y);ctx.scale(w/24,w/24);ctx.fillStyle='#fffbd3';ctx.fill(new Path2D('M12 0 Q13 11 23 12 Q13 13 12 24 Q11 13 1 12 Q11 11 12 0'))})}
function cap(x,y,w,h){shade(()=>slice('cream',x,y,w,h,h*.54),2,3)}
function stud(x,y,d=6){shade(()=>fit('rivet',x,y,d),1,1)}
function led(x,y){shade(()=>fit('dot',x,y,15),1,1)}
function oldDevice(y,h){
 const w=(W-28)/2
 for(let i=0;i<2;i++){
   const x=10+i*(w+8),mx=x+w*.655,ix=x+w*.18
   region(i?'异常箱':'磅秤',x,y,w,h,'station')
   shade(()=>slice(i?'cream':'cream',x,y,w,h,15),2,3)
   fill(x+3,y+3,w*.326,h-9,11,grad(y,h,i?'#b9a3df':'#85c8e0',i?'#e3d4f4':'#cbeef7'))
   const s=Math.min(h*.91,w*.31)
   if(i){
    shade(()=>center('bin_bin',ix,y+h*.52,s*.96,s*.52),1.2,1)
    center('bin_lid',ix,y+h*.253-(current.lid==='open'?9:0),s*.95,s*.16)
    fill(ix-s*.31,y+h*.427,s*.62,s*.27,4,'#fdf3d7')
    fit('bin_turn',ix,y+h*.535,s*.39,s*.23)
   }else{
    shade(()=>fit('scale_dial',ix,y+h*.56,s*.646),1.5,1.7)
    fill(ix-1,y+h*.42,2,s*.16,1,'#bb4d2b')
    circle(ix,y+h*.56,2.5,'#be4d2f')
    center('scale_pan',ix,y+h*.226,s*.84,s*.195)
   }
   soft(i?'异常箱':'磅秤',mx,y+h*.313,short?17:19,ink,.015)
   soft(i?'退货 · 已处理 '+(current.lid==='done'?1:current.returns||0):current.weigh==='wait'?'等待解锁':current.weigh?'称重中':'超重件 · 0.8s',mx,y+h*.695,short?13:14,ink,.007,w*.63)
 }
}
function oldTray(y){
 const h=H-y-cfg.bottom-6,w=(W-50)/3,low=short
 shade(()=>slice('cream',-2,y-7,W+4,h+17,23),2,3)
 for(let i=0;i<3;i++){
  const x=16+(w+9)*i,cx=x+w/2
  region(['喘息','清仓','帮手'][i],x,y,w,h)
  shade(()=>draw(tile(['sky','apricot','mint'][i],w,h,16),x,y,w,h),2.4,2.5)
  const fw=Math.min(w*.64,h*(low?.474:.524))
  shade(()=>fit(['breath','clear','helper'][i],cx-3,y+h*.222,fw*1.24,fw*.936),1.9,1.5)
  const sx=x+w-12,sy=y+10
  shade(()=>fit('count',sx,sy,low?24:28),1,2)
  const b=propBadgeInfo(['breath','clear','helper'][i],current.empty||i===1&&current.clearUsed?0:1,current.stock||0,!current.ad)
  if(b.mode==='ad')fit('video',sx,sy-1,low?18:20)
  else soft(b.text,sx,sy-1,low?13:15,pine,.025)
  soft(['喘息','清仓','帮手'][i],cx,y+h*(low?.556:.59),low?17:20,ink,.019)
  soft(b.mode==='empty'?'本局次数已用完':[current.stock?'有库存':current.ad?'停带 10 秒':'今日免费','指定列打包',current.helper?'自动分拣中 · 余1件':'自动上架 5 件'][i],cx,y+h*(low?.827:.812),low?13:14,ink,.007,w-7)
 }
}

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
 ctx.font='bold '+size+'px "Heiti TC","Microsoft YaHei"';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y)
}
function photo(c,x,y,w,h){
 shade(()=>fill(x,y,w,h,10,'#263733'),2,4,'#492d192b')
 cut(x,y,w,h,9,()=>draw(c,x,y,w,h))
}

const {scenes,checks,catalog,computeLayout,propBadgeInfo}=require('./samples.cjs')
const conveyor=require('../../B30/r01/conveyor.js')
const assert=require('node:assert/strict')
const names={region:['东区','西区','南区','北区'],fresh:['生鲜','饮品','医药','鲜花','烘焙','热食'],promo:['美妆','食品','数码','服饰','礼盒'],mega:['美妆','美食','数码','服饰','文创','萌宠'],night:['美妆','数码','潮玩','穿搭','萌宠','影音']}
let current
const red='#971f21',maroon='#73151c',darkBlue='#14455d'
const tag=a=>a.mode==='daily'?'今日爆单':a.mode==='relax'?'解压分拣':'第 '+a.level+' 关'
function chip(x,y,w,h,bg,edge){
 shade(()=>fill(x,y+2,w,h-2,h*.38,edge),1.5,2)
 fill(x,y,w,h-3,h*.38,bg)
 fill(x+6,y+1,w-12,1.6,.8,'#ffffff4c')
}
function clockTag(x,y,w,what,seconds,hot=false){
 const cy=y+15
 chip(x,y,w,34,hot?'#ffc663':'#b2e6f3',hot?'#c67327':'#4685a5')
 if(hot)fit('flame',x+13,cy,20)
 else {for(let k=0;k<2;k++)fill(x+8+5*k,y+10,3.2,11,1.5,darkBlue)}
 txt(what,x+33,cy,hot?16:14,hot?'#693214':darkBlue,.016)
 txt(seconds+'s',x+w-6,cy,16,hot?'#693214':darkBlue,.025,w-48,'right')
}
function after(a){
 const {nav:y,hud:h}=cfg,m=y+h/2-1,ty=cfg.inset+5,t=ty+15
 const daily=a.mode==='daily',relax=a.mode==='relax'
 const busy=a.stop||a.flow,limit=cfg.dy[0]-8
 const lw=busy?65:91
 shade(()=>slice('mint',9,ty,lw,34,14),2,2)
 soft(tag(a),9+lw/2,t,busy?16:18,pine,.018,lw-5)
 if(busy){
  const unit=(limit-lw-19)/2
  if(a.stop)clockTag(14+lw,ty,unit,'停带',a.stop)
  if(a.flow)clockTag(19+lw+unit,ty,unit,'×2',a.flow,true)
  if(!a.flow&&a.stop){
   const x=19+lw+unit
   cap(x,ty,unit,34)
   soft(a.revived?'救场成功':'急件冻结',x+unit/2,t,15,pine,.016,unit-6)
  }
 }else{
  const w=limit-106
  const danger=a.critical||a.failed
  const text=a.failed?'等待救场':a.critical?'再漏 1 件就爆仓':a.noFail?'教学保护':relax?'悠闲':daily?'盲盒潮玩夜市':a.loss?'急件超时':a.urgent.length?'急件优先':a.theme==='region'?'满列自动打包':'按商品归类'
  if(danger||a.loss)chip(106,ty,w,34,red,maroon)
  else shade(()=>slice(a.noFail?'sky':'cream',106,ty,w,34,14),1.5,2)
  txt(text,106+w/2,t,16,danger||a.loss?white:a.noFail?darkBlue:coffee,.016,w-6)
 }
 shade(()=>slice('cream',4,y,W-8,h,21),2,4)
 const left=W-58,scoreEnd=Math.round(left*.358),comboEnd=Math.round(left*.583),timeStart=left-(daily?68:57)
 const xs=[scoreEnd,comboEnd,...(relax?[]:[timeStart])]
 for(const x of xs){
  fill(x,y+9,1.2,h-20,1,'#d1a77c')
  fill(x+1.2,y+9,1,h-20,1,'#fffdf1')
 }
 let score=String(a.score),size=short?32:35
 local(()=>{while(size>16){ctx.font=size+'px Round';if(ctx.measureText(score).width<=scoreEnd-14)break;size--}})
 const bottom=m+(short?12:14)
 const sx=scoreEnd-7
 txt(score,sx,m-(short?10:12),size,pine,.014,scoreEnd-13,'right')
 txt(daily?'第 '+a.wave+' 波':relax?'分拣得分':'目标 '+a.target,sx,bottom,16,ink,.009,scoreEnd-12,'right')
 const cx=(scoreEnd+comboEnd)/2
 if(a.chain>=2){
  txt(String(a.combo),cx-13,m-11,18,ink,.017,36)
  txt('连击',cx+18,m-11,13,ink,.013)
  fill(scoreEnd+4,m+2,comboEnd-scoreEnd-8,20,8,'#1b6351')
  txt(a.chain+' 连包',cx,m+12,15,white,.012,comboEnd-scoreEnd-11)
 }else{
  fit('flame',cx-15,m-10,20)
  txt(String(a.combo),cx+10,m-10,21,ink,.016,40)
  txt('连击',cx,m+8,14,ink,.01)
  fill(cx-22,m+17,44,4,2,'#cbac83')
  const percent=a.flow?a.flow/7:a.combo%12/12
  if(percent)fill(cx-22,m+17,44*percent,4,2,a.flow?'#ac4a07':'#176e54')
 }
 const ox=(comboEnd+timeStart)/2
 if(relax){
  fit('succulent',comboEnd+22,m,34)
  txt('不计时',(left+comboEnd)/2+16,m-10,16,pine)
  txt('不会失败',(left+comboEnd)/2+16,m+10,16,ink)
 }else{
  if(a.noFail){
   txt('已漏 '+a.over+' 件',ox,m-10,16,darkBlue,.014)
   txt('不会爆仓',ox,m+10,14,pine)
  }else if(a.failed){
   chip(comboEnd+3,m-22,timeStart-comboEnd-6,46,red,maroon)
   txt('已爆仓',ox,m-1,16,white,.018)
  }else{
   const warning=a.critical
   if(warning){
    fill(comboEnd+2,m-23,timeStart-comboEnd-4,46,10,'#ffd7bf')
    if(busy){
     txt('再漏 1 件',ox,m-14,14,maroon)
     txt('就爆仓',ox,m+1,14,maroon)
    }else txt('剩 1 格',ox,m-10,16,maroon,.018)
   }else txt('溢出',ox,m-10,16,ink,.013)
   const step=Math.min(16,(timeStart-comboEnd-10)/a.limit),cy=m+(busy&&warning?15:10)
   for(let i=0;i<a.limit;i++){
    const used=i<a.over,x=ox+(i-(a.limit-1)/2)*step,w=step-2
    const radius=Math.min(6,step*.433)
    circle(x,cy,radius,used?red:'#8e613f')
    if(!used)circle(x,cy,radius-1.4,'#fffbf0')
    else {local(()=>{ctx.strokeStyle=white;ctx.lineWidth=1.45;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-1.8,cy-1.8);ctx.lineTo(x+1.8,cy+1.8);ctx.moveTo(x+1.8,cy-1.8);ctx.lineTo(x-1.8,cy+1.8);ctx.stroke()})}
   }
  }
  const tx=(left+timeStart)/2
  if(a.last)chip(timeStart+3,m-23,left-timeStart-6,48,red,maroon)
  if(daily)txt('用时',tx,m-11,14,darkBlue)
  else if(a.last)txt('剩余',tx,m-12,13,white,.012)
  else fit('clock',tx,m-12,21)
  txt(a.clock,tx,m+9,daily?18:a.last?23:20,a.last?white:ink,.017,left-timeStart-6)
 }
 region('暂停',W-57,m-25,50,50)
 const b=short?44:48
 shade(()=>center('teal',W-32,m,b,b),2,2)
 fit('pause_cream',W-32,m-1,24)
}


const icons={promo:['beauty','food','digital','clothing','gift'],fresh:['chilled','sip','kit','floral','oven','hot'],night:['beauty','digital','sign_play','sign_wear','sign_pets','sign_tunes'],mega:['beauty','meal','digital','clothing','bookpen','sign_pets']}
const plaques=['peach','blue','wheat','lavender','pea','almond']
function outline(x,y,w,h,r,col,l=1,dash=[]){
 local(()=>{shape(x,y,w,h,r);ctx.strokeStyle=col;ctx.lineWidth=l;ctx.setLineDash(dash);ctx.stroke()})
}
function geometry(a){
 const {n,rows,double}=a,y=double?cfg.top:cfg.single,end=cfg.end-(double?0:8)
 const pad=n===2?22:n===3?14:n===4?11:9
 const z=computeLayout(n,rows,double?2:1),kx=(W-pad*2)/1040
 const head=n<=3?(short?49:59):(short?53:65)
 const top=y+head+4,bt=end-(n<=3?11:8),row=(bt-top)/rows
 const cols=z.zones.map(r=>({x:pad+(r.x-20)*kx,w:r.w*kx,y,h:end-y}))
 return {w:W,h:H,y,end,pad,head,top,bt,row,cols,kx}
}
function woodPiece(x,y,w,h,vertical=false){
 const pic=im('shelf')
 if(vertical)ctx.drawImage(pic,487,118,56,273,x,y,w,h)
 else ctx.drawImage(pic,105,365,365,62,x,y,w,h)
}
function cubby(x,y,w,h){
 const pic=im('shelf')
 ctx.drawImage(pic,115,120,339,232,x,y,w,h)
 const g=ctx.createLinearGradient(x,0,x+w,0)
 g.addColorStop(0,'#73311683');g.addColorStop(.11,'#7a300c15');g.addColorStop(.86,'#83360609');g.addColorStop(1,'#65270b62')
 fill(x,y,w,h,0,g)
 fill(x,y,w,h,0,grad(y,h*.29,'#54220780','#75330e00'))
 fill(x,y+h*.80,w,h*.20,0,grad(y+h*.80,h*.2,'#d8905100','#f8b46094'))
}
function shelf30(a,z){
 const {pad,top,bt,row,cols,y,end}=z
 const sparse=a.n<=3,n=a.n,height=end-y,r=sparse?18:13
 shade(()=>slice('mint',3,y,W-6,height,r+6),3.2,4,'#5b260b70')
 outline(5,y+2,W-10,height-7,r,'#fff1c1af',1.6)
 if(n===2)for(let x of [13,W-13]){
  fill(x-4,y+18,8,height-39,4,'#39735c58')
  for(let k=0;k<4;k++)stud(x,y+23+k*(height-51)/3,7)
 }
 const bar=sparse?8:5
 fill(pad-3,top-5,W-2*pad+6,bt-top+9,6,'#8a4a27')
 for(let [i,c] of cols.entries()){
  for(let j=0;j<a.rows;j++){
   const bottom=bt-j*row
   cubby(c.x,bottom-row,c.w+.2,row+.3)
   woodPiece(c.x,bottom-bar*.82,c.w+.5,bar+.4)
   fill(c.x,bottom-bar*.69,c.w,1,0,'#ffe0a1c2')
  }
 }
 for(let i=0;i<=n;i++){
  let x=i===n?W-pad:cols[i].x-(i?6*z.kx:0)
  woodPiece(x-bar/2,top-4,bar,bt-top+6,true)
  fill(x-bar/2+.5,top-3,1.1,bt-top+5,0,'#ffe6b4ae')
 }
 woodPiece(pad-3,top-4,W-pad*2+6,5)
 woodPiece(pad-3,bt-1,W-pad*2+6,4)
 outline(pad-2,top-3,W-pad*2+4,bt-top+5,4,'#86411799',1.4)
 for(const [i,c] of cols.entries()){
  const {x,w}=c,m=x+w/2,col=a.cols[i],label=col.name
  const capH=z.head-19,small=a.n>=5,icon=icons[a.theme]?.[i],v=y+4
  const active=col.active,ok=col.hint==='松手入架',vip=a.held?.kind==='vip'&&ok,available=!a.guide&&!col.locked&&col.free===1&&!a.critical&&!active
  const warn=col.locked||active&&!ok,accent=warn?'#aa3323':active?'#138162':vip?'#fbc14b':'#ffda70'
  if(active||col.locked||vip){
   outline(x+.4,top-1,w-.8,bt-top+1,4,accent,active?3:2)
   if(active)outline(x+2.3,top+.8,w-4.6,bt-top-3,3,'#fffbe4',1)
  }
  shade(()=>slice('plaque_'+plaques[i],x-.6,v,w+1.2,capH,10),1.6,1.6)
  if(a.theme==='region'){
   stud(x+9,v+capH*.45,6);stud(x+w-9,v+capH*.45,6)
   soft(label,m,v+capH*.45,short?21:24,ink,.014)
  }else if(small&&!short){
   fit(icon,m,v+10,21,18)
   soft(label,m,v+capH-14,18,ink,.015)
  }else{
   const size=small?16:18
   fit(icon,m-size-1,v+capH*.445,small?16:24,small?16:22)
   soft(label,m+(small?8:12),v+capH*.45,size,ink,.013)
  }
  const msg=active?(ok?(col.amount>=col.free?'松手打包':a.held?.kind==='large'?'占 '+col.landing+' 格':'松手入架'):col.hint):col.wrap?'加固中':col.locked?'点此加固':col.ready?'打包！':a.cleared===i?'已打包':'差 '+col.free+' 格'
  const statusY=top-20,sw=Math.min(w+1,Math.max(58,w*.75)),bg=warn?red:active||a.cleared===i?pine:available?'#ffda73':'#fff1d2'
  fill(m-sw/2,statusY,sw,17,6,bg)
  txt(msg,m,statusY+8,small&&msg.length>=4?12:14,warn||active||a.cleared===i?white:ink,.01,sw-1)
  if(vip&&!active){fill(m-13,top+4,26,17,6,'#784821');fit('crown',m,top+15,33,32)}
  if(col.locked){
   const h=row*(a.rows-col.used)
   if(h>0){
    fill(x+2,top+1,w-4,h-4,4,'#55251866')
    const yy=top+h*.5
    fit('lock',m,yy-2,Math.min(h*.78,33))
    if(col.wrap){
     fill(m-w*.34,yy+11,w*.68,5,2,maroon)
     fill(m-w*.34,yy+11,w*.68*(1-col.rem/.4),5,2,'#a1f9cd')
    }
   }
  }
  if((active&&ok)||available){
   const landing=active?col.landing:1,l=bt-(col.used+landing)*row+2,b=bt-col.used*row-bar*.76-2,ww=w-8
   fill(x+4,l,ww,b-l,4,active?'#fff19c66':'#ffe6823f')
   outline(x+4,l,ww,b-l,4,active?'#196b4a':'#aa621c',3.2)
   outline(x+4,l,ww,b-l,4,active?'#fff9cb':'#ffed95',1.9,[5,3])
   if(active){fit('check',m,b-11,18);if(landing===2){for(let k=0;k<2;k++){circle(x+15,b-row*k-13,9,pine);txt(String(k+1),x+15,b-row*k-13,14,white)}}}
   else{
    fill(m-9,b-7,18,3,1.5,'#fff7b0')
    sparkle(x+w-7,l+4,10)
   }
  }
  let j=0
  for(let t of col.items){
   const key=face(a.theme,i,t.variant),im0=im(key),ratio=im0.width/im0.height
   const bottom=bt-j*row-bar*.65
   const ph=Math.min(row*t.size-bar*.74-1.2,(w-6)/ratio),pw=ph*ratio
   assert.ok(bottom-ph>=bt-row*(j+t.size)-.01&&pw<=w-6+.001)
   center('box_shadow',m,bottom-.4,Math.min(w-2,pw*1.19),Math.max(4,pw*.14))
   parcel(a.theme,{...t,zone:i},m,bottom-ph/2,pw,!a.old)
   j+=t.size
  }
  assert.equal(j,col.used)
 }
}

const face=(theme,i,j=0)=>theme+'box_'+i+'_'+(['promo','region'].includes(theme)?0:j)
function parcel(theme,p,x,y,w,fine,opts={}){
 const {kind:k,zone:i,variant:j}=p
 local(()=>{
  ctx.translate(x,y);ctx.scale(w/100,w/100)
  const superpose=(key,n=100)=>fit(key,0,0,n)
  if(k==='obscured'){
   superpose(opts.beam?'scan/png/scanning':'scan/png/covered')
   if(fine)outline(-37,-21,74,60,10,'#fff5cf',2)
   return
  }
  if(k==='return'||k==='vip'){
   superpose(k==='return'?'returns/png/mail':'vip')
   if(fine&&k==='vip'){sparkle(-43,-37,20);sparkle(42,-31,15)}
   if(fine&&k==='return')outline(-48,-43,96,86,15,'#582e69',2.4)
   return
  }
  const h=89
  center(face(theme,i,j),0,0,100,h)
  if(fine&&k!=='large'&&!(k==='overweight'&&opts.mask)){
   fill(-34,-10,5,38,2,colors[i]);fill(29,-10,5,38,2,colors[i])
  }
  if(k==='large'){
   if(fine)center('large/parts/straps',0,0,87,h)
   center('large/parts/clasp',0,-31,98,25)
  }
  if(k==='fragile'){
   center('fragile/parts/corners',0,0,100,h)
   if(fine)fit('fragile/parts/cup',32,-29,34)
   if(fine&&p.wrapped){
    center('fragile/parts/sleeve_ready',0,0,100,h)
    fit('check',-34,-26,27)
   }
  }
  if(k==='overweight'){
   if(fine){
    center('weigh/parts/guard',0,0,100,90)
    if(opts.mask){fill(-42,-27,84,62,9,'#284e64');fit('weigh/parts/badge',0,4,66)}
    else fit('weigh/parts/badge',-29,-24,47)
   }else fit('weigh/parts/badge',-29,-26,52)
  }
  if(k==='urgent'){
   fit('urgent/parts/bolt',32,-25,42)
   if(!fine){fill(-44,-52,88,8,4,ink);fill(-44,-52,opts.hot?24:63,8,4,opts.hot?red:'#ffca49')}
  }
 })
 if(k==='urgent'&&fine){
  const seconds=opts.hot?1.35:3.5,hot=seconds/5<.35
  const bx=x-w*.5-19,by=y-Math.min(9,w*.19)
  fill(bx-16,by-11,33,23,7,hot?red:'#ffdc78');outline(bx-16,by-11,33,23,7,hot?'#ffe9c5':'#76421c',1.4)
  txt(Math.ceil(seconds)+'s',bx,by-1,15,hot?white:ink)
  if(hot)for(let l=-1;l<=1;l++)fill(bx+5*l-1,by+7,2,3,1,white)
 }
}
function station(a,z){
 const y=z.end+7,h=cfg.ty-y-7,space=a.clerk&&!a.old?48:0,w=(W-28-space)/2
 if(!a.scale){
  draw('desk_left',6,y-2,short?52:65);fit('tape',W-38,y+h/2,42)
  cap(W/2-82,y+h/2-21,164,42);soft('第 '+a.level+' 关   ·   片区派送',W/2,y+h/2-2,15,pine)
  return
 }
 if(a.old){
  cut(0,y-5,a.bin?W:W/2,h+12,0,()=>oldDevice(y,h))
  if(!a.bin){cap(W*.75-70,y+h/2-21,140,42);soft('第 '+a.level+' 关   ·   大促',W*.75,y+h/2-2,15,pine)}
  return
 }
 for(const i of [0,1]){
  const x=10+i*(w+8+space),cx=x+w*.18,cy=y+h*.48,s=Math.min(h*.84,w*.29)
  if(i&&!a.bin){cap(W*.75-70,y+h/2-21,140,42);soft('第 '+a.level+' 关   ·   大促',W*.75,y+h/2-2,15,pine);continue}
  const accent=i?'#65437b':'#144b65',tint=i?'#e5d7f4':'#c3ebf6'
  shade(()=>slice('cream',x,y,w,h,14),2,2)
  fill(x+3,y+3,w*.33,h-9,10,grad(y,h,tint,i?'#bb9adc':'#7abadb'))
  const active=i?a.lid:a.weigh
  if(active)outline(x+1,y+1,w-2,h-5,13,active==='open'?'#f29b34':active==='done'?pine:accent,2)
  if(i){
   shade(()=>center('bin_bin',cx,cy+s*.12,s,s*.55),1,2)
   local(()=>{ctx.translate(cx-s*.48,cy-s*.15);ctx.rotate(a.lid==='open'?-.36:0);center('bin_lid',s*.48,0,s,.17*s)})
   fill(cx-s*.31,cy-.04*s,.62*s,s*.32,4,'#fff6e1')
   fit(a.lid==='done'?'check':'bin_turn',cx,cy+s*.12,.45*s,.29*s)
   if(a.lid==='open')fit('returns/png/mail',cx+s*.18,y-s*.06,s*.5)
  }else{
   const dip=a.weigh?4:0
   shade(()=>fit('scale_dial',cx,cy+s*.12,s*.69),1,1)
   local(()=>{ctx.translate(cx,cy+s*.12);ctx.rotate(a.weigh?1:-.8);center('weigh/parts/hand',0,-s*.087,s*.096,s*.32)})
   center('scale_pan',cx,cy-s*.25+dip,s*.94,s*.17)
   if(a.weigh)parcel(a.theme,objHeavy,cx,cy-s*.48+dip,s*.39,true)
  }
  const mx=x+w*.668
  txt(i?'异常箱':'磅秤',mx,y+h*.29,short?16:18,accent)
  const sub=i?(a.lid==='open'?'松手收件':a.lid==='done'?'已收 1 件':'退货 · '+(a.returns||0)+' 件'):a.weigh==='wait'?'等待饮品解锁':a.weigh?'称重中 0.4s':'超重件 · 0.8s'
  txt(sub,mx,y+h*.676,w<150||short?13:14,a.weigh==='wait'&&!i?red:ink,.012,w*.625)
  if(!i&&a.weigh==='busy'){fill(mx-35,y+h-8,70,3,1,'#b0b7ab');fill(mx-35,y+h-8,35,3,1,pine)}
 }
}
const objHeavy={kind:'overweight',zone:1,variant:0}
function props(a){
 const y=cfg.ty,h=H-y-cfg.bottom-6,w=(W-50)/3
 shade(()=>slice('cream',-2,y-7,W+4,h+17,23),2,3)
 for(let [i,key] of ['breath','clear','helper'].entries()){
  const x=16+(w+9)*i,cx=x+w/2
  const badge=propBadgeInfo(key,a.empty||i===1&&a.clearUsed?0:1,a.stock||0,!a.ad)
  const off=badge.mode==='empty'
  shade(()=>draw(tile(off?'grey':['sky','apricot','mint'][i],w,h,16),x,y,w,h),2,3)
  const s=Math.min(w*.6,h*.46)
  local(()=>{if(off)ctx.globalAlpha=.62;shade(()=>fit(i===2?'crew/png/idle':key,cx-3,y+h*.232,s*1.25,s),1.8,1.5)})
  const bx=x+w-13,by=y+11,bw=badge.text.length>1&&badge.mode!=='ad'?35:24
  fill(bx-bw/2,by-11,bw,22,11,off?'#534858':badge.mode==='ad'?'#8e3928':pine)
  if(badge.mode==='ad')fit('video',bx,by,18)
  else txt(badge.text,bx,by,14,white)
  txt(['喘息','清仓','帮手'][i],cx,y+h*.555,short?16:18,ink)
  const desc=off?'本局已用尽':i===2&&a.helper?'还剩 1 件':i===1&&a.clear?'点货架外取消':['今日免费','指定列打包','自动处理 5 件'][i]
  txt(i===0&&!off?(a.stock?'点击使用':a.ad?'停带 10 秒':desc):desc,cx,y+h*.81,short?12:14,ink,.01,w-6)
 }
 if(a.clerk){
  const cy=cfg.ty-(short?32:H===932?42:37)
  shade(()=>fill(W/2-21,cy-21,42,43,10,pine),2,2)
  fit('crew/png/tag',W/2,cy-10,30,28)
  txt('店员',W/2,cy+12,13,white)
 }
}
function scene(sample,win,changed,scale=2){
 const a={...sample,old:!changed};assert(Number.isFinite(a.target))
 setup(win);current=a;page=win.id+'/'+a.key
 const c=begin(win.W,win.H,scale),z=geometry(a)
 wood(0,H)
 const start=cfg.nav+cfg.hud,tab=a.double?cfg.top:cfg.single
 const h=short?46:62,ey=tab-h-7
 draw('street',0,0,W,tab+70)
 cut(0,start-16,W,tab-start+19,0,()=>draw('street',0,start-(short?165:200),W,short?272:322))
 if(a.theme!=='region'){
  frame(a.theme,'window',0,0,W,tab+24)
  if(frames[a.theme].canopy)frame(a.theme,'canopy',0,-5,W,short?45:61)
 }else{
  draw('flowers',-6,start+2,short?47:55)
  draw('van',W-82,start+2,short?42:49)
 }
 draw('leaves',-16,-17,79)
 wood(tab-7,H-tab+8)
 draw('counter',0,tab-17,W,26)

 const focus=[]
 for(const [i,lane] of a.lanes.entries()){
  const d=a.double?cfg.ribbon:h, y=a.double?(i?cfg.second:cfg.first):ey
  conveyor(ctx,W,y,d,0,a,()=>{
   for(const [j,p] of lane.entries()){
    const x=W*(lane.length>1?(j?.686:.284):a.beam?.45:.56),cy=y+d*(a.double?.355:.284),w=d*(a.double?.91:1.015)
    focus.push({x,y:cy,w,i})
    center('box_shadow',x,cy+w*.37,w*1.15,w*.18)
    parcel(a.theme,p,x,cy,w,changed,a)
   }
  })
 }
 checking=changed
 after(a);shelf30(a,z)
 draw('counter',0,cfg.ty-30,W,29)
 station(a,z)
 const events=[]
 if(a.action){
  teaching(a,z,focus.at(-1),events)
 }else{
  if(changed)props(a);else oldTray(cfg.ty)
  if(a.clear){
   for(const [i,c] of z.cols.entries())if(a.cols[i].used)outline(c.x,z.top,c.w,z.bt-z.top,6,'#ffdf61',4)
   cap(W/2-112,z.top+7,224,36)
   txt('选一列打包，点货架外取消',W/2,z.top+23,15,pine)
  }
  if(a.paused){fill(0,0,W,H,0,'#1b203575');cap(W/2-86,H/2-30,172,60);txt('已暂停',W/2,H/2-2,23,pine)}
 }
 checking=false;boundary(2)
 return {c,events}
}
function teaching(a,z,p,events){
 const {guide:t,zone:i,old}=a,where=t==='scale'||t==='bin'
 const y=cfg.ty+1,h=H-y-cfg.bottom-5
 const sy=z.end+7,sh=cfg.ty-sy-7
 assert(y>=sy+sh+7&&h>=58)
 let to
 if(p){
  const r=p.w*.52
  if(!old)outline(p.x-r-2,p.y-r,p.w*1.04+4,2*r,9,'#704113',4)
  outline(p.x-r-2,p.y-r,p.w*1.04+4,2*r,9,'#ffe667',2.4)
  events.push('package')
 }
 if(t==='column'||t==='shelf'){
  const col=z.cols[i],count=a.cols[i].used,n=a.key==='t3'?2:1
  const row=t==='shelf'?count:count+n,top=z.bt-row*z.row
  outline(col.x+1,z.y+1,col.w-2,z.bt-z.y,8,old?'#ffdf51':'#0b654e',4)
  outline(col.x+2,z.y+2,col.w-4,z.bt-z.y-2,7,'#fff3af',1.7)
  if(!old){
   fill(col.x+4,top+2,col.w-8,z.row*n-6,6,'#ffde682e')
   outline(col.x+4,top+2,col.w-8,z.row*n-6,5,'#774b26',4)
   outline(col.x+4,top+2,col.w-8,z.row*n-6,5,'#ffe36d',2.4,[7,4])
   events.push('slot')
  }
  to={x:col.x+col.w/2,y:old?z.top+22:top+z.row*n*.5};events.push('column')
 }else if(where){
  const w=(W-28)/2,x=10+(t==='bin'?w+8:0)
  outline(x-1,sy-1,w+2,sh,14,'#89451b',5);outline(x-1,sy-1,w+2,sh,14,'#ffdf66',3)
  to={x:x+w*.45,y:sy-3};events.push(t)
 }
 if(p&&to){
  const start=p.y+p.w*.56,X=to.x,Y=to.y-(where?1:4)
  local(()=>{
   ctx.lineCap='round'
   for(const [width,col] of [[6,'#643817'],[3,'#ffe67c']]){
    ctx.lineWidth=width;ctx.strokeStyle=col;ctx.beginPath()
    if(old){ctx.moveTo(p.x,start);ctx.bezierCurveTo(p.x,z.top+12,X,z.top-8,X,Y)}
    else{
     const x0=Y-z.top<38?X:p.x
     ctx.moveTo(x0,z.top+2)
     ctx.bezierCurveTo(x0,z.top+(Y-z.top)*.35,X,z.top+(Y-z.top)*.47,X,Y)
    }
    ctx.stroke();ctx.beginPath();ctx.moveTo(X-7,Y-7);ctx.lineTo(X,Y);ctx.lineTo(X+7,Y-7);ctx.stroke()
   }
  })
  events.push('arrow')
 }
 const point=p||to
 shade(()=>fit('hand',point.x+(p?p.w*.62:17),point.y+(p?p.w*.28:18),short?32:40),1,2)
 const mid=W/2
 if(old){
  cap(9,y,W-18,h)
  txt(a.action,mid,y+h*.29,short?16:18,ink)
  txt('时间已暂停  ·  '+a.hint,mid,y+h*.68,12,coffee,.01,W-40)
 }else{
  shade(()=>slice('cream',8,y,W-16,h,17),2,2)
  const cx=mid+32
  fill(16,y+6,58,h-15,12,grad(y,h,'#247c65','#105141'))
  for(let j=-1;j<=1;j+=2)fill(43+j*5,y+h*.33-8,4,14,2,'#fff1bb')
  txt('已暂停',45,y+h*.655,13,white)
  txt(a.action,cx,y+h*.294,short?16:18,ink,.018,W-101)
  txt(a.hint,cx,y+h*.675,short?13:14,coffee,.01,W-100)
 }
 events.push('card')
}
module.exports={scene,windows,scenes,prepare,catalog,checks,album,note,photo,save,parcel,fill,draw,fit,txt,layouts,sizes,overflows}
