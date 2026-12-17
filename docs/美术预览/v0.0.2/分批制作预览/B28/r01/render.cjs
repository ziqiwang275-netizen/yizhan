// 《驿站不慌》B28 画幅和触点校样，沿用已确认的三屏 R01 构图。离线排版，仅读取仓库内分件，输出至本目录。
// 在仓库根目录用含 @napi-rs/canvas 的 Node 环境运行。请保留已送审版本。
'use strict'
const fs=require('node:fs'), path=require('node:path')
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas')
const {tile}=require(path.resolve('art-review/shared/v0.0.1/clay.cjs'))
const root=path.resolve('art-review'), out=__dirname
const art=(n,p)=>path.join(root,'B0'+n,'v0.0.1',p)
const base=path.resolve(__dirname,'../../B27/r01')
const shots='docs/美术预览/v0.0.2/改版前基线/',history='docs/美术预览/v0.0.1/正式合并/'
const sources={levels:shots+'journey-levels.png',book:shots+'journey-codex.png',upgrade:shots+'real-upgrade.png',pause:history+'journey-pause.png',helper:history+'real-helper.png',revive:history+'after-revive.png'}
const core=['home','l2','l56']
for(const k of core)for(const suffix of ['','-short'])sources[k+suffix]=path.join(base,k+suffix+'.png')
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
 for(let k in sources)files['old'+k]=sources[k]
 await Promise.all(Object.entries(files).map(async ([k,file])=>images[k]=await loadImage(file)))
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
function sky(h){draw('street',0,0,W,h);draw('leaves',-14,-8,105)}
function home(state){
 const tiny=short,L=state==='long',down=state==='press',s=W/390
 const reduce=state==='reduce'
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
 const vals=L?['9999999','999999','297/297']:['0','0','0/297']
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
  shade(()=>draw(tile(tiles[i],tw,th,17),x,cy,tw,th),3,3.3)
  region(['闯关挑战','今日爆单','解压分拣'][i],x,cy,tw,th)
  const k=['clock','flame','cup'][i]
  shade(()=>fit(k,mx,cy+th*.285,th*.66,th*.66),2.5,2.5)
  soft(['闯关挑战','今日爆单','解压分拣'][i],mx,cy+th*.774,tiny?19:21,ink,.016,tw-10)
 }
 const chapterY=cy+th+(tiny?18:23)
 for(let side of [-1,1]){
  fill(W/2+side*123-21,chapterY-.6,42,1.2,.6,'#dda56b')
  stud(W/2+side*91,chapterY,6)
 }
 const left=L?'第10章':'第1章'
 const size=tiny?15:16
 const q=W/2-10
 fill(q-63,chapterY-11,62,22,11,'#145544')
 txt(left,q-32,chapterY,size,white,.009)
 soft(L?'驿站之巅':'开业第一天',q+45,chapterY,size,coffee,.01)
 const by=chapterY+(tiny?47:W===430?69:60),bw=W-(tiny?62:51),bh=tiny?82:107
 shade(()=>center('button',W/2,by+(down?3:0),bw,bh-(down?7:0)),down?1:4,down?2:5)
 if(reduce)local(()=>{shape(W/2-bw*.444,by-bh*.283,bw*.888,bh*.56,bh*.28);ctx.lineWidth=2.4;ctx.strokeStyle='#843c21';ctx.stroke()})
 probe='主键'
 soft(L?'继续第 99 关':'开始第 1 关',W/2-16,by-1+(down?4:0),tiny?29:34,'#321f19',.019)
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
   shade(()=>fit(['upgrade','book','task','calendar'][i],cx,foot+(tiny?7:11),tiny?53:69,tiny?47:61),2,2)
   soft(['驿站升级','包裹图鉴','每日任务','每日签到'][i],cx,foot+(tiny?42:58),tiny?16:17,ink,.009)
   if(i===3||(L&&i===0))led(cx+23,foot-(tiny?8:12))
 }
 soft('已收集 0 种包裹',W/2,H-cfg.bottom-(tiny?13:14),13,'#59351f',.01)
}

function signText(txtValue,x,y,w,h,size){
 shade(()=>slice('mint',x-w/2,y,w,h,h*.43),2,3)
 soft(txtValue,x,y+h*.455,size,pine,.025,w-20)
 stud(x-w/2+10,y+h*.455);stud(x+w/2-10,y+h*.455)
}
function header(dense,teach,high){
 const {nav:y,hud:h}=cfg,m=y+h/2-1,ty=cfg.inset+5
 reserve('关卡与规则',10,ty,226,34);reserve('仪表',4,y,W-8,h)
 const score=high?'12345678':teach||dense?'0':'10'
 const combo=high?'128':'1'
 const clock=high?'9s':dense?'125s':'45s'
 const target=dense?'85300':'8700'
 const label=dense?'第 56 关':'第 2 关'
 signText(label,60,ty,100,34,18)
 if(dense||!teach){
   const word=high?'再漏 1 件就爆仓':dense?'按商品归类':'满列自动打包'
   const x=174
   shade(()=>slice(high?'vermilion':'cream',x-57,ty+2,114,29,12),1.5,2)
   txt(word,x,ty+15,14,high?white:coffee,.012)
 }
 shade(()=>slice('cream',4,y,W-8,h,23),2,5)
 const xs=[W*.278,W*.475,W*.653,W*.849]
 for (const x of xs.slice(0,3)){
   fill(x,y+11,1.4,h-24,1,'#dcac7e')
   fill(x+1.5,y+11,.9,h-24,1,'#fffdf1')
 }
 soft(score,xs[0]/2+3,m-(short?10:11),high?(short?18:20):short?32:34,pine,.018,xs[0]-9)
 soft('目标 '+target,xs[0]/2+3,m+(short?13:15),16,ink,.008,xs[0]-9)
 const cx=(xs[0]+xs[1])/2
 if((!dense&&!teach)||high){
   shade(()=>fit('flame',cx-19,m-8,short?21:25),1.5,1.5)
   soft(combo,cx+10,m-9,high?19:23,ink,.034,39)
   soft('连击',cx,m+(short?9:11),14,ink)
 }else{
   fit('flame',cx-15,m-7,16)
   soft('连击',cx+9,m-7,14,coffee,.012)
 }
 let n=high?.67:dense||teach?0:1/12
 fill(cx-24,m+(short?19:21),48,4,2,'#cdab83')
 if(n)fill(cx-24,m+(short?19:21),48*n,4,2,'#238763')
 const ox=(xs[1]+xs[2])/2
 soft('溢出',ox,m-10,16,high?'#a52924':ink)
 for(let i=0;i<3;i++){
   const x=ox+(i-1)*(short?15:17)
   circle(x,m+10,6.7,'#fffdf4');circle(x,m+9,6.7,'#8f5b37')
   circle(x,m+9.5,5.1,(high&&i<2)?'#c43524':'#ffefd5')
   if(high&&i<2)txt('×',x,m+9,12,white)
 }
 const tx=(xs[2]+xs[3])/2
 if(high)fill(tx-29,m-21,58,43,12,'#a52924')
 fit('clock',tx,m-13,21)
 txt(clock,tx,m+10,short?20:23,high?white:ink,.014,62)
 const b=short?44:48
 region("暂停",W-57,m-25,50,50)
 shade(()=>center('teal',W-32,m,b,b),2,2)
 fit('pause_cream',W-32,m-1,24)
}
function belt(y,h){
 const w=W-10
 shade(()=>draw('track',5,y,w,h),3,3)
 for(let i=0;i<3;i++)fit('arrow',W*(.21+i*.243),y+h*.306,h*.37,h*.256)
 shade(()=>draw('hood',W-h*.79,y-h*.257,h*.84,h*1.03),1.8,2.2)
 // 左端漏口和右端入口的侧视轮廓
 center('wheel',22,y+h*.695,h*.50)
}
function box(i,x,y,w,a=0){
 const p=typeof i==='number'?'region_'+i:i
 const h=w*.892
 center('box_shadow',x,y+h*.47,w*1.2,w*.17)
 local(()=>{ctx.translate(x,y);ctx.rotate(a);shade(()=>center(p,0,0,w,h),1.3,1.6,'#5f270d63')})
}
function shelf(dense,teach,high,y,end){
 const n=dense?6:3,rows=n,trim=dense?6:10,pad=5,inner=pad+trim
 const tab=short?(dense?47:42):(dense?63:54)
 const top=y+tab+trim,bt=end-trim
 const step=(W-2*inner)/n, row=(bt-top)/rows
 const X=Array.from({length:n},(_,i)=>inner+(i+.5)*step)
 const Y=Array.from({length:rows},(_,j)=>bt-(j+.5)*row)
 const sx=im('shelf')
 const srcX=[13,98,507,895,1304,1388],srcY=[18,101,109,412,704,1005,1103]
 const xx=[pad,inner,...X.map(x=>x+step/2),W-pad]
 const yy=[y,y+trim,top,...Y.slice().reverse().map(z=>z+row/2),end]
 const xi=[0,1,...Array(n-2).fill(2),3,4],yi=[0,1,2,...Array(n-2).fill(3),4,5]
 fill(pad+2,y+8,W-10,end-y-4,13,'#985a29')
 xi.forEach((a,i)=>yi.forEach((b,j)=>{
   const x0=srcX[a],y0=srcY[b],w=srcX[a+1]-x0,h=srcY[b+1]-y0
   ctx.drawImage(sx,x0,y0,w,h,xx[i],yy[j],xx[i+1]-xx[i]+.32,yy[j+1]-yy[j]+.32)
 }))
 const cells=dense?[['fish','fish','fish','lobster','strawberry'],[],[],[],[],[]]:[[0,0],teach?[]:[1],[]]
 if(high){cells[1]=['milk_tea','milk_tea'];cells[2]=['capsule']}
 for(let i=0;i<n;i++){
  const x=X[i],cw=step-(dense?3:5),hh=tab-(dense?(short?18:19):(short?17:20))
  const by=y+trim-1
  const title=(dense?['生鲜','饮品','医药','鲜花','烘焙','热食']:['东区','西区','南区'])[i]
  shade(()=>fill(x-cw/2,by,cw,hh,dense?9:12,['#e28465','#5aa0c7','#d79841','#a38acb','#6cba93','#d5804b'][i]),1.5,2)
  fill(x-cw/2,by,cw,hh-3,dense?9:12,grad(by,hh,'#fffdf3',colors[i]))
  fill(x-cw/2+.55,by+1.45,cw-1.1,hh-4.6,dense?8:11,grad(by,hh,colors[i],colors[i]))
  probe='列牌'+(i+1)
  if(dense){
    const k=['chilled','sip','kit','floral','oven','hot'][i]
    if(short){
     soft(title,x,by+hh*.445,18,ink,.018)
    }else{
     fit(k,x,by+11,22,20)
     soft(title,x,by+hh-13,19,ink,.018)
    }
  }else soft(title,x,by+hh*.455,short?20:23,ink,.018)
  probe=""
  const count=cells[i].length
  if(!dense){
    const sp=x-43
    fill(x-49,top-(short?17:20),98,short?16:18,8,count===2?'#ffedac':'#fff1d8')
    for(let j=0;j<3;j++){circle(sp+j*9,top-(short?9:11),3.7,'#835029');circle(sp+j*9,top-(short?9:11),2.9,j<count?'#fff8b7':'#a96a39')}
    soft('还差 '+(rows-count)+' 件',x+14,top-(short?9:11),14,ink,.008)
  }else{
    fill(x-25,top-18,50,17,8,count===5?'#ffd465':'#ffedcf')
    soft('差 '+(rows-count)+' 件',x,top-9.7,14,ink,.009)
    if(count===5){
      fill(x-step/2+4,top+2,step-8,row-6,5,'#ffd34442')
      local(()=>{shape(x-step/2+5,top+4,step-10,row-11,5);ctx.strokeStyle='#ffe282';ctx.lineWidth=1.65;ctx.setLineDash([4,3]);ctx.stroke()})
    }
  }
  const bw=Math.min(row*.925,step*.796)
  cells[i].forEach((v,j)=>box(v,x,Y[j]+(row-bw*.891)/2-3.7,bw))
 }
 return {X,Y,step,row,top,bt,bw:Math.min(row*.925,step*.796)}
}
function device(y,h){
 const w=(W-28)/2
 for(let i=0;i<2;i++){
   const x=10+i*(w+8),mx=x+w*.655,ix=x+w*.18
   region(i?'异常箱':'磅秤',x,y,w,h,'station')
   shade(()=>slice(i?'cream':'cream',x,y,w,h,15),2,3)
   fill(x+3,y+3,w*.326,h-9,11,grad(y,h,i?'#b9a3df':'#85c8e0',i?'#e3d4f4':'#cbeef7'))
   const s=Math.min(h*.91,w*.31)
   if(i){
    shade(()=>center('bin_bin',ix,y+h*.52,s*.96,s*.52),1.2,1)
    center('bin_lid',ix,y+h*.253,s*.95,s*.16)
    fill(ix-s*.31,y+h*.427,s*.62,s*.27,4,'#fdf3d7')
    fit('bin_turn',ix,y+h*.535,s*.39,s*.23)
   }else{
    shade(()=>fit('scale_dial',ix,y+h*.56,s*.646),1.5,1.7)
    fill(ix-1,y+h*.42,2,s*.16,1,'#bb4d2b')
    circle(ix,y+h*.56,2.5,'#be4d2f')
    center('scale_pan',ix,y+h*.226,s*.84,s*.195)
   }
   soft(i?'异常箱':'磅秤',mx,y+h*.313,short?17:19,ink,.015)
   soft(i?'退货 · 已处理 0':'超重件 · 0.8s',mx,y+h*.695,short?13:14,ink,.007,w*.63)
 }
}
function tray(y){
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
  if(i)fit('video',sx,sy-1,low?18:20)
  else soft('免',sx,sy-1,low?13:15,pine,.025)
  soft(['喘息','清仓','帮手'][i],cx,y+h*(low?.556:.59),low?17:20,ink,.019)
  soft(['今日免费','指定列打包','自动上架 5 件'][i],cx,y+h*(low?.827:.812),low?13:14,ink,.007,w-7)
 }
}

function game(dense,state){
 const teach=state==='teach',high=state==='peak'
 const tab=dense?cfg.top:cfg.single
 const end=cfg.end-(dense?0:8),ty=cfg.ty
 const start=cfg.nav+cfg.hud
 wood(0,H);draw('street',0,0,W,tab+70)
 cut(0,start-16,W,tab-start+19,0,()=>draw('street',0,start-(short?165:200),W,short?272:322))
 if(dense){
  frame('fresh','window',0,0,W,tab+24)
  frame('fresh','canopy',0,-5,W,short?45:61)
  draw('leaves',-16,-17,79)
 }else{
  draw('leaves',-18,-8,106)
  draw('flowers',-6,start+2,short?47:55)
  center('box_shadow',W-59,start+(short?37:46),66,8);draw('van',W-82,start+2,short?42:49)
 }
 wood(tab-7,H-tab+8)
 draw('counter',0,tab-17,W,26)
 if(dense){
   const h=cfg.ribbon
   belt(cfg.first,h);belt(cfg.second,h)
   reserve('上带',5,cfg.first,W-10,h);reserve('下带',5,cfg.second,W-10,h)
   if(high){
    box('milk_tea',102,short?111:140,short?34:46)
    box('cake',245,short?111:140,short?34:46)
    box('ramen',266,short?161:201,short?36:48)
   }
 }else{
   const h=short?46:62,ey=tab-h-7
   reserve("单带",5,ey,W-10,h)
   belt(ey,h)
   if(!state){const x=W*.662,cy=ey+h*.095,b=h*1.047;box(2,x,cy,b);region('南区件',x-b/2,cy-b/2,b,b,'grab')}
 }
 header(dense,teach,high)
 const a=shelf(dense,teach,high,tab,end)
 const names=dense?['生鲜','饮品','医药','鲜花','烘焙','热食']:['东区','西区','南区']
 a.X.forEach((x,i)=>region(names[i],x-a.step/2+3,tab,a.step-6,end-tab,'drop'))
 if(!dense&&!state){
  const cx=a.X[1],cy=a.Y[1]+3
  fill(cx-28,cy-14,56,28,14,'#145544')
  shade(()=>txt('+10',cx,cy,22,'#fff7c9',.02),1.4,1.8,'#55290caa')
  sparkle(cx+25,cy-8,9);sparkle(cx-24,cy+4,7)
 }
 draw('counter',0,ty-30,W,29)
 if(dense)device(end+8,ty-end-16)
 else{
  let f=short?.66:.92
  draw('desk_left',4,ty-15-75*f,84*f)
  draw('tape',W-94*f,ty-22-41*f,53*f)
  shade(()=>draw('stamp',W-43*f,ty-23-57*f,39*f),2,2)
  let mid=W*.49,sy=end+(ty-end)*.38
  cap(mid-90,sy-21,180,42)
  soft(teach?'打包 0 次   ·   已上架 0 件':'打包 0 次   ·   已上架 1 件',mid,sy-3,14,pine,.01,170)
 }
 tray(ty)
 if(teach||state==='right'||state==='wrong'||state==='neutral')drag(a,state,tab,end)
 if(high)peak(a,tab)
}
function l2(state){game(false,state)}
function l56(state){game(true,state)}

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

const labels={home:'首页',l2:'第 2 关',l56:'第 56 关',levels:'选关翻章',book:'包裹图鉴',upgrade:'设施升级',pause:'暂停',helper:'帮手无人机',revive:'爆仓救场'}
function keycap(label,x,y,w,h,skin='cream',off=false,icon=''){
 region(label,x,y,w,h,'tap',off)
 shade(()=>slice(off?'oat':skin,x,y,w,h,17),2,3)
 if(icon)fit(icon,x+18,y+h/2-2,19)
 soft(label,x+w/2+(icon?9:0),y+h/2-2,icon?16:h>=52?19:16,off?coffee:ink,.015,w-(icon?32:10))
}
function modal(k){
 const pause=k==='pause',help=k==='helper'
 if(pause)l2('')
 else local(()=>{ctx.filter='blur('+4*S+'px)';l56('')})
 targets=[];protectedAreas=[]
 fill(0,0,W,H,0,'#16231ee0')
 const w=Math.min(W-32,362),x=(W-w)/2,c=W/2,h=pause?306:help?286:354,y=cfg.nav+(H-cfg.bottom-cfg.nav-h)*.47
 shade(()=>slice('cream',x,y,w,h,26),6,9,'#17191aac')
 stud(x+19,y+19,10);stud(x+w-19,y+19,10)
 cap(c-37,y-43,74,72)
 fit(pause?'pause_cream':help?'helper':'flame',c,y-10,56)
 soft(pause?'已暂停':help?'帮手无人机':'爆仓啦！紧急救场？',c,y+56,24,pause?pine:'#852f1a')
 if(pause){
  ;['继续分拣','重开本关','返回关卡列表'].forEach((t,i)=>keycap(t,x+25,y+93+i*65,w-50,54,i?'biscuit':'coral'))
  return
 }
 if(help){
  soft('接下来 5 件包裹自动正确上架（计分计连击）',c,y+96,14,ink,.01,w-28)
  soft('本局剩余可用 2 次  ·  当前好评 0',c,y+123,14,pine)
 }else{
  soft('分数已达过关线！再坚持 114 秒就能通关！',c,y+94,15,ink,.015,w-28)
  slice('mint',x+21,y+116,w-42,75,16)
  soft('清空传送带全部积压   ·   溢出归零',c,y+140,15,pine)
  soft('赠送 6 秒喘息暂停（保留当前分数与连击）',c,y+166,14,ink,.015,w-56)
 }
 const by=y+h-135
 keycap(help?'激励视频获取（余 2/2 · 模拟）':'看广告立即复活（每局限 1 次）',x+19,by,w-38,54,'coral',false,'video')
 keycap(help?'取消':'放弃，进入结算',x+19,by+66,w-38,48,'biscuit')
}
function secondary(k){
 if(['pause','helper','revive'].includes(k))return modal(k)
 const c=W/2,nav=cfg.nav,back=H-cfg.bottom-54,isBook=k==='book',isLv=k==='levels'
 slice('jade',-22,-20,W+44,H+40,28);draw('leaves',-15,-28,112)
 wood(back-8,H-back+10)
 const ty=cfg.inset+5
 reserve('页名',12,ty,228,34)
 cap(12,ty,228,34)
 soft(isLv?'第 1 章  ·  开业第一天':isBook?'包裹图鉴   2 / 30':'驿站设施升级',126,ty+15,18,pine)
 keycap('返回主界面',c-93,back,186,48,'cream',false,'back')
 if(isLv){
  keycap('上章',12,nav,85,48,'cream',true,'prev')
  keycap('下章',W-97,nav,85,48,'cream',false,'next')
  soft('片区派送  ·  星章 0',c,nav+23,16,white)
  const w=(W-32)/2,h=(back-nav-96)/5
  for(let i=0;i<10;i++){
   const x=12+i%2*(w+8),y=nav+56+Math.floor(i/2)*(h+8),m=x+w*.354
   region('第 '+(i+1)+' 关',x,y,w,h,'tap',!!i)
   shade(()=>slice(i?'mint':'apricot',x,y,w,h,17),2,2)
   soft('第 '+(i+1)+' 关',m,y+h*.212,18)
   soft((!i?'教学':i===9?'Boss':[3,7].includes(i)?'冲分':'普通')+' · '+[30,45,55,60,65,70,75,80,85,90][i]+'s',m,y+h*.49,14)
   soft('目标 '+[200,8700,15600,20600,22900,26500,30500,36200,37900,36600][i],m,y+h*.744,14,pine)
   fit(i?'lock':'clock',x+w*.802,y+h*.35,Math.min(39,h*.4))
   soft(i?'未解锁':'开始',x+w*.802,y+h*.708,14,ink)
  }
  return
 }
 const width=(W-40)/3
 for(let i=0;i<3;i++){
  const x=12+i*(width+8)
  cap(x,nav,width,29);fit(['cash','heart','star'][i],x+16,nav+13,23)
  soft((isBook?['400','40','3/297']:['200','0','0/297'])[i],x+width*.57,nav+13,15)
 }
 if(isBook){
  const fh=44,top=nav+59,b=back-(short?68:94),pg=b-56,sy=top+fh+8,w=(W-40)/3,h=(pg-sy-32)/4
  soft('已获 40 / 600 好评',c,nav+43,14,white)
  ;['全部 30','普通 8','特殊 12','奇葩 10'].forEach((t,i)=>keycap(t,12+i*((W-48)/4+8),top,(W-48)/4,fh,i?'cream':'coral'))
  for(let i=0;i<12;i++){
   const x=12+i%3*(w+8),y=sy+Math.floor(i/3)*(h+8),cx=x+w*.5
   const name=i<2?['标准纸箱','文件袋'][i]:'未解锁'
   region(i<2?name:'未解锁 '+(i+1),x,y,w,h,'tap',i>=2)
   shade(()=>slice(i===1?'apricot':i?'oat':'cream',x,y,w,h,14),1.4,2)
   const key=Object.keys(frames.book).filter(a=>a.startsWith(i<2?'card_':'lock_'))[i]
   let [u,v,sw,sh]=frames.book[key],s=Math.min((h-(short?8:42))/sh,(short?35:52)/sw)
   ctx.drawImage(im('bookAtlas'),u,v,sw,sh,(short?x+20:cx)-s*sw/2,y+(short?h*.47:(h-37)*.5)-s*sh/2,sw*s,sh*s)
   soft(name,short?x+w*.658:cx,short?y+h*.317:y+h-32,short?13:15)
   soft(i<2?(short?'占 1 格':'普通件 · 占 1 格'):'+20 好评',short?x+w*.658:cx,short?y+h*.658:y+h-15,12,pine)
  }
  keycap('上页',12,pg,95,48,'cream',true,'prev')
  keycap('下页',W-107,pg,95,48,'cream',false,'next')
  soft('1 / 3',c,pg+22,18,white)
  slice('cream',12,b,W-24,back-b-8,17)
  soft('文件袋（普通件 · 占 1 格）',c,b+(back-b-8)*.3,16)
  soft('上面写着「重要合同」，希望别塞进缝里。',c,b+(back-b-8)*.69,13,coffee)
 }else{
  soft('升级成功！已升至 Lv.1（消耗 500 钞票）',c,nav+45,14,white)
  const sy=nav+62,h=(back-sy-48)/6
  ;['货架扩容','传送带改造','扫码枪升级','打包台','雇佣店员','容错篮'].forEach((t,i)=>{
   const y=sy+i*(h+8),cy=y+h*.5,cost=[800,400,600,800,2000,1500][i]
   shade(()=>slice('cream',12,y,W-24,h,16),2,2)
   frame('common',['shelf','conveyor','scanner','packTable','clerk','basket'][i],20,cy-21,42,42)
   soft(t,116,y+h*.211,16)
   soft('Lv.'+(i?0:1)+'/'+[3,5,5,3,3,2][i],W-148,y+h*.211,13,pine)
   const now=['每区格数 +1（上限 6 格）','标准流速','需手动点击扫码','大件占 2 格','暂无店员','溢出上限 3 次（S 级 ≤1）']
   const next=['每区格数 +2（上限 6 格）','到达间隔 +5%','遮挡件自动显形 15%','大件缩为 1 格，每局 2 次','每 4.0s 自动上架 1 件普通件','溢出上限 4 次（S 级 ≤1）']
   ;['当前  '+now[i],'下级  '+next[i]].forEach((s,j)=>txt(s,68,y+h*(.49+j*.26),short?12:14,j?pine:coffee,.01,W-184,'left'))
   region(t,W-104,cy-25,84,50,'tap',true)
   slice('biscuit',W-104,cy-25,84,50,14)
   fit('cash',W-86,cy-11,17);soft(String(cost),W-55,cy-11,15)
   soft('差 '+(cost-200),W-62,cy+8,13,'#912d17')
  })
 }
}

function save(c,name){fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'))}
function verify(){
 let gap=Infinity,measure=[]
 const dist=(a,b)=>Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)
 const ordinary=t=>['tap','station'].includes(t.type)
 for(let t of targets.concat(protectedAreas)){
  if(t.x<0||t.y<cfg.inset||t.y+t.h>H-cfg.bottom||t.x+t.w>W+.001)throw Error('越界 '+t.name)
  for(let [x,y,w,h] of [cfg.wx,cfg.dy])if(dist(t,{x,y,w,h})<0)throw Error('遮挡 '+t.name)
 }
 targets.forEach((t,i)=>{
  const min=t.name==='暂停'?48:44
  if(ordinary(t)&&Math.min(t.w,t.h)<min)throw Error('过小 '+t.name)
  for(let b of targets.slice(i+1)){
   const d=dist(t,b)
   if(d<0)throw Error('重叠 '+t.name+' '+b.name)
   if(ordinary(t)&&ordinary(b))gap=Math.min(gap,d)
  }
  const ds=targets.filter(b=>t!==b&&ordinary(b)).map(b=>dist(t,b))
  measure.push([cfg.id,labels[page],t.name,t.type,t.off?'禁用':'校样',t.x,t.y,t.w,t.h,ordinary(t)&&ds.length?Math.min(...ds):''].map(x=>typeof x==='number'?+x.toFixed(2):x).join(','))
 })
 if(gap<7.999)throw Error('间距 '+page+' '+gap)
 return measure
}
function render(win,k,old=false,mode=0,heat=false,scale=2){
 setup(win);page=k
 const c=begin(win.W,win.H,scale)
 if(old){
  const p=im('old'+k+(core.includes(k)&&short?'-short':''))
  const sc=Math.min(W/p.width,H/p.height)
  fill(0,0,W,H,0,'#253835');center(p,W/2,H/2,p.width*sc,p.height*sc)
 }else if(core.includes(k))({home,l2,l56})[k]('')
 else secondary(k)
 boundary(mode,heat)
 return c
}
const data={labels,screens:{}},csv=['画幅,页面,控件,类型,状态,左,上,宽,高,最近独立控件间隔']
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
const ratios={640:'短屏',845:'基准屏',932:'宽屏',840:'细长屏'}
function compare(win,pics){
 const {W:w,H:h,id}=win
 const pw=w*2+12,board=album(3*pw+112,h+143)
 note('驿站不慌   /   B28     画幅和触点',24,34,28)
 note(ratios[h]+'    '+id.replace('x',' × ')+'    /    抖音菜单与手势区模拟',board.width-24,34,22,pine,'right')
 for(let [i,k] of core.entries()){
  const x=24+i*(pw+32)
  for(let j=0;j<2;j++){
   const xx=x+j*(w+12)
   note(labels[k]+'    /    '+(j?'B28  精修后':'B27  改版前'),xx,79,21,j?pine:coffee)
   photo(pics[k][j],xx,103,w,h)
  }
 }
 note((win.short||h===845?'改版前采用 B27 同尺寸校样':'改版前以 B27 基准稿等比居中，深色余边为模拟留空')+'     ·     改版后按画幅独立布局     ·     均为设计校样',24,h+123,17,coffee)
 save(board,id)
}
async function main(){
 await prepare()
 let overview=[],heatRows=[]
 for(let win of windows){
  const {id,W:w,H:h,inset,bottom,wx,dy}=win,rows={},pics={}
  data.screens[id]={w,h,inset,bottom,wx,dy,rows}
  for(const k of Object.keys(labels)){
   const c=render(win,k)
   csv.push(...verify())
   save(c,id+'-'+k)
   const old=path.relative(out,sources[k+(core.includes(k)&&win.short?'-short':'')]).split(path.sep).join('/')
   rows[k]={old,targets,protectedAreas}
   if(core.includes(k))pics[k]=[render(win,k,true,2),render(win,k,false,2)]
   if(win.short)heatRows.push(render(win,k,false,2,true,1))
  }
  compare(win,pics)
  overview.push([win,pics.l56])
 }
 fs.writeFileSync(path.join(out,'data.js'),'window.B28='+JSON.stringify(data,null,1)+'\n')
 fs.writeFileSync(path.join(out,'targets.csv'),'\ufeff'+csv.join('\r\n')+'\r\n')
 let c=album(1540,820)
 note('驿站不慌    /    B28   画幅和触点',32,35,27)
 note('第 56 关    ·    双传送带与六列货架    /    抖音菜单占位模拟',1508,35,20,pine,'right')
 for(let [i,[win,pair]] of overview.entries()){
  const x=30+i%2*752,y=85+Math.floor(i/2)*340
  const h=276,w=win.W/win.H*h
  for(let j=0;j<2;j++){
   const xx=x+j*(w+14)
   photo(pair[j],xx,y+27,w,h)
   note(j?'B28  精修后':'B27  改版前',xx,y+7,16,j?pine:coffee)
  }
  note(ratios[win.H]+'    '+win.id.replace('x',' × '),x+348,y+16,23)
  note('菜单与读数',x+348,y+58,16,coffee)
  note('设备与道具',x+348,y+198,16,coffee)
  for(let j=0;j<2;j++){
   const xx=x+348+j*176,tw=166,th=tw*win.H/win.W
   for(let t of [0,1]){
    const yy=y+(t?218:78),hh=t?82:98
    cut(xx,yy,tw,hh,6,()=>draw(pair[j],xx,t?yy+hh-th:yy,tw,th))
   }
  }
 }
 note('左为 B27，右为 B28   /   宽屏和细长屏的改版前按基准稿等比推演   /   仅供设计评审',32,787,18,coffee)
 save(c,'overview')
 c=album(1152,2112)
 note('B28   /   360 × 640   短屏触点',18,29,24)
 note('绿  按键      蓝  接收列      橙  抓取      紫  设备      灰  禁用',1134,29,18,pine,'right')
 for(let [i,k] of Object.keys(labels).entries()){
  const x=18+i%3*378,y=80+Math.floor(i/3)*683
  note(labels[k],x,y-14,18)
  photo(heatRows[i],x,y,360,640)
 }
 save(c,'heat')
 console.log(csv.length-1,'regions')
}
main().catch(e=>{console.error(e);process.exitCode=1})
