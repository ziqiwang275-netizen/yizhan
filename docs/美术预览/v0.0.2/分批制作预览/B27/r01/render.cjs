// 《驿站不慌》B27 文字与颜色校样，沿用已确认的三屏 R01 构图。离线排版，仅读取仓库内分件，输出至本目录。
// 在仓库根目录用含 @napi-rs/canvas 的 Node 环境运行。请保留已送审版本。
'use strict'
const fs=require('node:fs'), path=require('node:path')
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas')
const {tile}=require(path.resolve('art-review/shared/v0.0.1/clay.cjs'))
const root=path.resolve('art-review'), out=__dirname
const art=(n,p)=>path.join(root,'B0'+n,'v0.0.1',p)
const base=path.resolve(__dirname,'../../三屏/r01')
const sources=Object.fromEntries(['home','l2','l56'].map(k=>[k,path.join(base,k+'.png')]))
const charset=JSON.parse(fs.readFileSync(path.join(__dirname,'typeface.json'))).chars
const readings=[],sizes=[],overflows=[]
let page='',probe='',checking=false
const images={},used=new Set()
const ink='#35251f',coffee='#694838',pine='#124f40',milk='#fff3dd',white='#fffdf2'
const tiles=['gold','sky','mint'], colors=['#ffd4c5','#cbe7fb','#fbe5a8','#e4d6f5','#cdeedc','#f6d6b2']
let ctx,S,W,H,short
async function prepare(){
 GlobalFonts.registerFromPath(path.join(__dirname,'yizhan-round-b27.ttf'),'Round')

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
 if(checking&&probe)local(()=>{
  ctx.font=size+'px Round'
  const ref=ctx.measureText('关')
  measure(probe,s,size,x,y+(ref.actualBoundingBoxAscent-ref.actualBoundingBoxDescent)*.5,col,ctx.measureText(s),weight)
 })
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
 const y=tiny?317:441,t=tiny?.786:1
 const signW=tiny?240:322,shopW=tiny?251:324,signY=tiny?93:124,headerH=tiny?32:39
 const top=tiny?44:60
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
 const bottom=tiny?87:112
 wood(H-bottom,bottom);draw('counter_lip',0,H-15,W,17)
 shade(()=>draw('counter',-5,y-12,W+10,34*t),2,4)
 const dogW=tiny?198:264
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
 const cy=y+(tiny?31:43),tw=(W-68)/3,th=tiny?70:91
 for(let i=0;i<3;i++){
  let x=24+i*(tw+10),mx=x+tw/2
  shade(()=>draw(tile(tiles[i],tw,th,17),x,cy,tw,th),3,3.3)
  const k=['clock','flame','cup'][i]
  shade(()=>fit(k,mx,cy+th*.285,th*.66,th*.66),2.5,2.5)
  soft(['闯关挑战','今日爆单','解压分拣'][i],mx,cy+th*.774,tiny?19:21,ink,.016,tw-10)
 }
 const chapterY=cy+th+(tiny?17:23)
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
 const by=chapterY+(tiny?52:63),bw=W-(tiny?62:51),bh=tiny?82:107
 shade(()=>center('button',W/2,by+(down?3:0),bw,bh-(down?7:0)),down?1:4,down?2:5)
 if(reduce)local(()=>{shape(W/2-bw*.444,by-bh*.283,bw*.888,bh*.56,bh*.28);ctx.lineWidth=2.4;ctx.strokeStyle='#843c21';ctx.stroke()})
 probe='主键'
 soft(L?'继续第 99 关':'开始第 1 关',W/2-16,by-1+(down?4:0),tiny?29:34,'#321f19',.019)
 probe=''
 const playX=W/2+(tiny?95:109),playY=by+(down?4:0)
 circle(playX,playY,tiny?16:18,'#73351e')
 fit('play',playX+1,playY,tiny?21:24)
 const foot=H-bottom
 for(let i=0;i<4;i++){
   const cx=16+(W-32)/4*(i+.5)
   center('box_shadow',cx,foot+(tiny?28:41),67,9)
   shade(()=>fit(['upgrade','book','task','calendar'][i],cx,foot+(tiny?7:11),tiny?53:69,tiny?47:61),2,2)
   soft(['驿站升级','包裹图鉴','每日任务','每日签到'][i],cx,foot+(tiny?42:58),tiny?16:17,ink,.009)
   if(i===3||(L&&i===0))led(cx+23,foot-(tiny?8:12))
 }
 soft('已收集 0 种包裹',W/2,H-(tiny?19:29),13,'#59351f',.01)
}

function signText(txtValue,x,y,w,h,size){
 shade(()=>slice('mint',x-w/2,y,w,h,h*.43),2,3)
 soft(txtValue,x,y+h*.455,size,pine,.025,w-20)
 stud(x-w/2+10,y+h*.455);stud(x+w/2-10,y+h*.455)
}
function header(dense,teach,high){
 const y=short?36:52,h=short?57:65,m=y+h/2-1
 const score=high?'12345678':teach||dense?'0':'10'
 const combo=high?'128':'1'
 const clock=high?'9s':dense?'125s':'45s'
 const target=dense?'85300':'8700'
 const label=dense?'第 56 关':'第 2 关'
 signText(label,short?62:71,short?4:12,short?97:108,short?29:34,short?17:19)
 if(dense||!teach){
   const word=high?'再漏 1 件就爆仓':dense?'按商品归类':'满列自动打包'
   const x=short?175:191
   shade(()=>slice(high?'vermilion':'cream',x-(short?57:61),short?6:15,short?114:122,short?25:28,12),1.5,2)
   txt(word,x,short?17:27,14,high?white:coffee,.012)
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
 const b=short?41:46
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
 const n=dense?6:3,rows=n,trim=dense?6:10,pad=3,inner=pad+trim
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
 const h=H-y-(short?13:28),w=(W-50)/3,low=short
 shade(()=>slice('cream',-2,y-7,W+4,h+17,23),2,3)
 for(let i=0;i<3;i++){
  const x=16+(w+9)*i,cx=x+w/2
  shade(()=>draw(tile(['sky','apricot','mint'][i],w,h,16),x,y,w,h),2.4,2.5)
  const fw=Math.min(w*.64,h*.524)
  shade(()=>fit(['breath','clear','helper'][i],cx-3,y+h*.222,fw*1.24,fw*.936),1.9,1.5)
  const sx=x+w-12,sy=y+10
  shade(()=>fit('count',sx,sy,low?24:28),1,2)
  if(i)fit('video',sx,sy-1,low?18:20)
  else soft('免',sx,sy-1,low?13:15,pine,.025)
  soft(['喘息','清仓','帮手'][i],cx,y+h*.59,low?17:20,ink,.019)
  soft(['今日免费','指定列打包','自动上架 5 件'][i],cx,y+h*.812,low?13:14,ink,.007,w-7)
 }
}

function game(dense,state){
 const teach=state==='teach',high=state==='peak'
 const tab=short?(dense?205:188):(dense?258:242)
 const end=short?(dense?500:491):(dense?626:617)
 const ty=short?555:709
 const start=short?92:116
 wood(0,H);draw('street',0,0,W,tab+70)
 cut(0,start-16,W,tab-start+19,0,()=>draw('street',0,start-(short?165:200),W,short?272:322))
 if(dense){
  frame('fresh','window',0,0,W,tab+24)
  frame('fresh','canopy',0,-5,W,short?37:54)
  draw('leaves',-16,-17,79)
 }else{
  draw('leaves',-18,-8,106)
  draw('flowers',-6,short?102:123,short?47:55)
  center('box_shadow',W-59,short?135:166,66,8);draw('van',W-82,short?99:123,short?42:49)
 }
 wood(tab-7,H-tab+8)
 draw('counter',0,tab-17,W,26)
 if(dense){
   const h=short?41:53
   belt(short?102:128,h);belt(short?156:195,h)
   if(high){
    box('milk_tea',102,short?111:140,short?34:46)
    box('cake',245,short?111:140,short?34:46)
    box('ramen',266,short?161:201,short?36:48)
   }
 }else{
   const h=short?49:62,ey=tab-h-7
   belt(ey,h)
   if(!state)box(2,W*.662,ey+h*.095,h*1.047)
 }
 header(dense,teach,high)
 const a=shelf(dense,teach,high,tab,end)
 if(!dense&&!state){
  const cx=a.X[1],cy=a.Y[1]+3
  fill(cx-28,cy-14,56,28,14,'#145544')
  shade(()=>txt('+10',cx,cy,22,'#fff7c9',.02),1.4,1.8,'#55290caa')
  sparkle(cx+25,cy-8,9);sparkle(cx-24,cy+4,7)
 }
 draw('counter',0,ty-30,W,29)
 if(dense)device(end+(short?3:10),short?43:59)
 else{
  let f=short?.69:1
  draw('desk_left',4,ty-19-75*f,84*f)
  draw('tape',W-97*f,ty-22-41*f,53*f)
  shade(()=>draw('stamp',W-43*f,ty-23-57*f,39*f),2,2)
  let mid=W*.492,sy=end+(ty-end)*.38
  cap(mid-96,sy-21,192,42);stud(mid-86,sy-2,6);stud(mid+86,sy-2,6)
  soft(teach?'打包 0 次   ·   已上架 0 件':'打包 0 次   ·   已上架 1 件',mid,sy-3,14,pine,.01,170)
 }
 tray(ty)
 if(teach||state==='right'||state==='wrong'||state==='neutral')drag(a,state,tab,end)
 if(high)peak(a,tab)
}
function l2(state){game(false,state)}
function l56(state){game(true,state)}
function ring(x,y,w,h,color,solid=false){
 local(()=>{
 shape(x,y,w,h,Math.min(h*.24,10));ctx.lineJoin='round';ctx.lineCap='round'
 if(!solid)ctx.setLineDash([7,7])
 ctx.lineWidth=5;ctx.strokeStyle='#63331688';ctx.stroke()
 ctx.lineWidth=3;ctx.strokeStyle=color;ctx.stroke()
 })
}
function drag(a,state,tab,end){
 const teach=state==='teach',wrong=state==='wrong',neutral=state==='neutral'
 const i=teach?0:wrong||neutral?1:2
 const x=a.X[i],y=a.Y[2-i],t=short?49:62,bY=tab-t-7+t*.095
 const px=teach?W*.342:W*.662,c=wrong?'#ff9382':'#ffed73'
 if(teach){
   shape(0,0,W,H)
   ctx.arc(px,bY,t*.742,0,Math.PI*2)
   ctx.roundRect(x-a.step/2,tab,a.step,end-tab,10)
   ctx.fillStyle='#22172387';ctx.fill('evenodd')
   ring(x-a.step/2+1,tab+1,a.step-2,end-tab-2,c,true)
   circle(px,bY,t*.733,'#ffe663');circle(px,bY,t*.687,'#ffebb0')
   box(0,px,bY,t*1.03)
   local(()=>{ctx.lineWidth=3;ctx.setLineDash([6,5]);ctx.strokeStyle='#ffdc4d';ctx.beginPath()
    ctx.moveTo(px-20,bY+t*.6);ctx.lineTo(x+17,tab-11);ctx.stroke()})
   local(()=>{ctx.translate(x+17,tab-9);ctx.rotate(.74);ctx.fillStyle='#fff391';ctx.fill(new Path2D('M-8 -6 L8 -6 L0 8Z'))})
   cap(W*.5-150,end+14,300,short?85:105)
   soft('拖到「东」区，满列就打包！',W/2,end+(short?43:51),19)
   soft('打包教学 · 时间已暂停',W/2,end+(short?72:84),14,pine)
 }else{
   center('box_shadow',px,bY+21,75,13)
   fill(x-a.step/2,tab,a.step,end-tab,10,wrong?'#d1271530':'#ffdf3426')
   ring(x-a.step/2+2,tab+1,a.step-4,end-tab-3,c,true)
   const cy=y+a.row*.22
   center('box_shadow',x,cy+9,a.step*.72,22)
   box(2,x,cy-(short?50:64),short?65:78,-.061)
   if(!wrong)sparkle(x+38,cy-94,11)
   if(!neutral){
     slice(wrong?'vermilion':'teal',x-41,cy-15,82,27,12)
     txt(wrong?'分类不符':'松手入架',x,cy-3,16,white,.014)
   }
 }
 ring(x-a.step*.415,y-a.row*.044,a.step*.83,a.row*.455,c)
}
function peak(a,tab){
 // 分数为设计占位，连包签按规范示例的净增额绘制。
 const x=a.X[0],y=a.Y[5],cy=y+8
 ring(x-a.step*.41,y-a.row*.39,a.step*.82,a.row*.76,'#ffef80')
 box('fish',x,tab-(short?25:32),short?43:51,-.06)
 const sx=a.X[4],sy=a.Y[1]+10
 for(const [dx,dy] of [[-53,-66],[45,-48],[39,-80],[-33,-87],[60,-16],[-50,-18]])sparkle(sx+dx,sy+dy,10)
 local(()=>{
  ctx.translate(sx,sy)
  const f=short?.163:.197
  ctx.scale(f,f)
  draw('seal_body',-180,-321,360,321)
  draw('seal_flap',-164,-318,166,59)
  local(()=>{ctx.scale(-1,1);draw('seal_flap',-164,-318,166,59)})
  draw('seal_tape',-45,-321,91,110)
  draw('seal_label',-117,-205,234,181)
  center('stamp_imprint',0,-118,164)
  center('stamp_handle',0,-455,101)
  center('stamp_block',0,-356,184,83)
 })
 shade(()=>slice('biscuit',sx-77,sy+1,154,short?41:48,17),2,3)
 soft('3 连包    +8160',sx,sy+(short?12:15),short?16:18,ink,.03)
 soft('危急 ×2',sx+10,sy+(short?28:33),12,'#8d321c')
 center('crown',sx-25,sy+(short?36:41),31)
}

function luminance(arr){
 const q=Array.from(arr).slice(0,3).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return q[0]*.2126+q[1]*.7152+q[2]*.0722
}
function measure(id,s,size,x,baseline,color,m,weight){
 const left=Math.floor((x-m.width/2-size*.18)*S),top=Math.floor((baseline-size)*S)
 const w=Math.ceil((m.width+size*.36)*S),h=Math.ceil(size*1.35*S)
 const g=createCanvas(w,h).getContext('2d')
 g.scale(S,S);g.font=ctx.font;g.textAlign='center';g.textBaseline='alphabetic'
 g.fillText(s,x-left/S,baseline-top/S)
 const mask=g.getImageData(0,0,w,h).data,under=ctx.getImageData(left,top,w,h).data
 const fg=luminance(Buffer.from(color.slice(1),'hex'))
 let worst=100,n=0,bg=''
 for(let i=0;i<mask.length;i+=4)if(mask[i+3]>=245){
  const L=luminance(under.subarray(i,i+3))
  const ratio=(Math.max(L,fg)+.05)/(Math.min(L,fg)+.05)
  if(ratio<worst){worst=ratio;bg='#'+Buffer.from(under.subarray(i,i+3)).toString('hex')}
  n++
 }
 if(!n)throw Error('missing core '+s)
 readings.push([page,id,s,size,color,bg,n,worst.toFixed(3)])
}
function save(name,c){fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'))}
function csv(name,rs){fs.writeFileSync(path.join(out,name+'.csv'),'\ufeff'+rs.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')}
const data=[
 ['home','首页','模式名称、章节与主操作','补齐「闯」字。章节编号改用松绿底，主键和四个经营入口各自分级。',home,['long','press','reduce']],
 ['l2','第 2 关','成绩、目标与三列挂牌','成绩用深松绿，目标升至 16。余量文字落在浅底，和面单分开。',l2,['wrong','teach','right']],
 ['l56','第 56 关','六色挂牌与最小读数','统一浅色牌与深咖字。保留六列、六格和双设备，强化余量与道具说明。',l56,['peak','gray']]
]
const meta='Microsoft YaHei'
function label(s,x,y,z=16,col=ink,align='left',width=800){
 local(()=>{ctx.textAlign=align;ctx.textBaseline='middle';ctx.font='bold '+z+'px '+meta;ctx.fillStyle=col;ctx.fillText(s,x,y,width)})
}
function board(w,h,title,n,sub){
 let c=begin(w,h,2)
 fill(0,0,W,H,0,'#faf6ed')
 fill(0,0,W,6,0,pine)
 label(title,36,45,26,pine)
 label('驿站不慌     /     B27     ·     '+n,W-36,45,16,coffee,'right')
 label(sub,36,83,15,coffee)
 fill(36,110,W-72,1,0,'#ded3bc')
 return c
}
function tag(x,y,s,on){
 fill(x,y,144,31,15,on?pine:'#ecdfc8')
 label(s,x+72,y+15,15,on?white:coffee,'center')
}
function pair(i,after){
 const [slug,t,part,desc]=data[i]
 const c=board(880,1056,t+'    /    '+part,'0'+(i+1),desc)
 for(let j of [0,1]){
  const x=36+j*418
  tag(x,129,j?'精修后   ·   B27':'精修前   ·   R01',j)
  shade(()=>draw(j?after:'old'+slug,x,177,390,845),3,8,'#6238162b')
 }
 save(slug+'-compare',c)
}
function panel(key,x,y,w,h,dy,dh,zoom=1){
 const p=im(key),q=p.width/390
 cut(x,y,w,h,6,()=>ctx.drawImage(p,0,dy*q,390*q,dh*q,x,y,w,h))
}
function closeups(list){
 const c=board(1144,1192,'文字与配色   /   局部对照','04','两侧取自相同位置。保留原有构图，重点看字形、读数大小和余量提示。')
 tag(36,127,'精修前   ·   R01',false);tag(582,127,'精修后   ·   B27',true)
 let y=179
 for(const [k,slug,s,t,h] of [[0,'home','首页   /   模式、章节与主键',479,227],[1,'l2','第 2 关   /   成绩与目标',46,76],[2,'l56','第 56 关   /   六列分类和缺件数',252,85],[2,'l56','第 56 关   /   设备与道具',628,195]]){
   label(s,36,y+10,17,pine)
   y+=31
   for(let i=0;i<2;i++)panel(i?list[k]:'old'+slug,36+546*i,y,526,h*526/390,t,h)
   y+=h*526/390+22
 }
 save('details',c)
}
function states(samples){
 const c=board(904,1070,'小屏与长数字   /   360 × 640','05','第 99 关续玩与第 56 关高压状态使用固定测试数据。主键三态与短屏按同一字号规则排版。')
 for(let i=0;i<2;i++){
  const x=56+430*i
  label(i?'八位成绩、三位连击和剩余 9 秒':'长金额、满星进度与续玩',x,141,17,pine)
  draw(samples[i?'l56-peak-short':'home-long-short'],x,167,360,640)
 }
 for(let i=0;i<3;i++){
  const x=29+285*i
  label(['主键静止','普通按住','低动效按住'][i],x+138,854,17,pine,'center')
  const k=['home','home-press','home-reduce'][i]
  panel(samples[k],x,876,276,79,606,112)
 }
 label('中英混排',55,1005,15,coffee)
 txt('ABC  abc   0123456789    VIP ×1.5    0.8s    125s    +8160',152,1005,23,ink,.01,716,'left')
 save('states',c)
}
function typography(samples){
 const c=board(928,1138,'字形、字号与色样','06','B27 评审圆体    /    以手机逻辑像素标注。示例为放大观察，实际大小请查看单屏稿。')
 for(let [i,t] of ['闯关挑战','分类不符','其他区域','资源加载失败'].entries()){
   const x=36+i*215
   fill(x,136,207,67,14,'#f1e3cb')
   txt(t,x+103,169,26,ink,.008)
 }
 const rows=[['主键 / 常态分数','开始第 1 关      12345',34,'34 / 34'],['类别 / 计时','生鲜    饮品    医药     125s',22,'19 / 23'],['目标 / 操作','目标 85300     清仓     帮手',19,'16 / 20'],['正文与余量','还差 1 件      已处理 0      超重件 · 0.8s',17,'14'],['辅助说明','已收集 0 种包裹     危急 ×2',15,'12–13']]
 rows.forEach(([a,b,z,t],i)=>{
   const y=253+i*57
   label(a,40,y,16,coffee)
   txt(b,215,y,z,ink,.009,530,'left')
   label(t,877,y,17,pine,'right')
   fill(36,y+28,W-72,1,0,'#e7ddca')
 })
 label('六列分区   /   深咖字 #35251F',36,577,18,pine)
 colors.forEach((col,i)=>{
    const x=36+i*144
    fill(x,606,133,89,15,col)
    txt(['生鲜','饮品','医药','鲜花','烘焙','热食'][i],x+66,637,24,ink)
    txt(col.toUpperCase(),x+66,673,17,ink,.003)
 })
 label('等宽数字与拉丁字母   /   0–9 每字 589 字体单位',36,745,17,pine)
 txt('ABCDEFGHIJKLMNOPQRSTUVWXYZ',36,791,27,ink,.008,850,'left')
 txt('abcdefghijklmnopqrstuvwxyz     0123456789',36,836,27,ink,.008,850,'left')
 txt('≤ 10s      125s      VIP ×1.5      297/297      0.8s      +8160',36,886,26,ink,.006,850,'left')
 label('功能符号   /   优先使用现有原创分件，独立于字库',36,948,17,pine)
 ;['pause_cream','video','check','error','clock','flame','heart','star'].forEach((k,i)=>{
   const cx=87+i*107
   fill(cx-39,978,78,65,14,i===0?pine:'#f3e9d5')
   fit(k,cx,1010,43)
   label(['暂停','视频','确认','错误','计时','连击','好评','星章'][i],cx,1072,16,coffee,'center')
 })
 save('type',c)
}
function lessons(){
 const js=fs.readFileSync('assets/scripts/view/GameView.ts','utf8')
 const section=js.slice(js.indexOf('// 1) 第 1 关：基础拖拽'),js.indexOf('private syncTutorial('))
 const groups=[...section.matchAll(/title: (.+?),\s*sub: (.+?),\s*\n/g)]
 if(groups.length!==11)throw Error('步骤数不符 '+groups.length)
 ;[groups[3],groups[4]]=[groups[4],groups[3]]
 ;[groups[5],groups[6]]=[groups[6],groups[5]]
 const ids=[1,2,3,4,4,14,14,24,33,42,51]
 const rows=[['关卡','画幅宽','标题字号','正文字号','标题','正文','最宽行','行宽上限','内容高度','内容高度上限']]
 function wrap(str,px,cap){
   ctx.font=px+'px Round'
   const width=s=>ctx.measureText(s).width
   if(width(str)<=cap)return [str]
   // 优先在完整意群后换行，避免拆分单位、成对括号和图标名。
   const breaks=['区（','打包，','解锁，','分类，','一样，','拖到左下','货架，','「急件」','；','清连击，','开启！','来件，']
   for(const token of breaks){
    const i=str.indexOf(token)
    if(i<0)continue
    const k=i+(token==='区（'?1:token.length)
    const lines=[str.slice(0,k).trim(),str.slice(k).trim()]
    if(lines.every(s=>s&&width(s)<=cap))return lines
   }
   throw Error('请指定分行 '+str)
 }
 for(const w of [360,390]){
  const c=board(830,1115,'九类教学   /   '+w+' 宽','07','11 步文字试排。保留正式静态文案，用示例区域替换变量，设备符号改由名称表达。')
  groups.forEach(([_,a,b],i)=>{
    const clean=t=>t.slice(1,-1).replace(/\$\{[^}]+\}/g,ids[i]<14?'东':ids[i]===51?'生鲜':'美妆').replace(/⚖️ |📦 /gu,'')
    const tw=w-62,lines=wrap(clean(a),16,tw),subs=wrap(clean(b),14,tw)
    const ht=lines.length*22+subs.length*20+7
    const x=214+(i%2)*402,y=131+Math.floor(i/2)*159
    fill(x-(w-20)/2,y,w-20,144,17,'#ffebcc')
    label('第 '+ids[i]+' 关    ·    '+(i+1)+'/11',x,y+18,13,pine,'center')
    let max=0
    function put(line,cy,z,col){ctx.font=z+'px Round';max=Math.max(max,ctx.measureText(line).width);txt(line,x,cy,z,col,.005)}
    lines.forEach((l,j)=>put(l,y+48+j*22,16,ink))
    subs.forEach((l,j)=>put(l,y+54+lines.length*22+j*20,14,coffee))
    rows.push([ids[i],w,16,14,lines.join(' / '),subs.join(' / '),max.toFixed(1),tw,ht,104])
    if(max>tw||ht>104)throw Error('教学溢出 '+i)
  })
  if(w===360)save('lessons',c)
 }
 csv('lessons',rows)
}
function themes(){
 const c=board(930,905,'五套主题   /   列牌试读','08','颜色随列序变化。名称取自正式分类配置，按六列最窄规格检查字宽。')
 const groups=[['社区','东区 西区 南区 北区'],['大促','美妆 食品 数码 服饰 礼盒'],['鲜活','生鲜 饮品 医药 鲜花 烘焙 热食'],['夜市','美妆 数码 潮玩 穿搭 萌宠 影音'],['云仓','美妆 美食 数码 服饰 文创 萌宠']]
 const list=fs.readFileSync('assets/scripts/core/categories.ts','utf8').split(/    title: '/)
 const rows=[['主题','列序','名称','颜色','字号','字宽','文字区宽']]
 groups.forEach(([theme,str],i)=>{
   const names=str.split(' '),cy=184+127*i
   const fromCode=[...list[i+1].matchAll(/^(?:      \{ icon: '[^']*', |        )name: '([^']+)'/gm)].map(m=>m[1]+(i?'':'区'))
   label(theme,38,cy,19,pine)
   names.forEach((s,j)=>{
    if(s!==fromCode[j]||[...s].some(ch=>!charset.includes(ch)))throw Error('分类或字库不一致 '+s)
    const x=177+j*129
    fill(x-60,cy-39,120,81,16,'#b38455')
    fill(x-60,cy-39,120,77,16,colors[j])
    txt(s,x,cy-3,38,ink,.012)
    label('0'+(j+1),x,cy+61,13,coffee,'center')
    for(const size of [18,19]){
      ctx.font=size+'px Round'
      const width=ctx.measureText(s).width
      if(width>48)throw Error(s)
      rows.push([theme,j+1,s,colors[j],size,width,48])
    }
   })
 })
 label('标准屏 19 px    /    短屏 18 px',38,809,19,pine)
 label('每块放大两倍展示。社区四个片区及其他主题的 17 个在用品类均已试排。日百仍为预留。',38,851,15,coffee)
 csv('themes',rows);save('themes',c)
}
async function build(){
 await prepare()
 const samples={},mains=[]
 for(let i=0;i<data.length;i++){
  const [slug,,,,drawScene,opts]=data[i]
  for(let [w,h,suffix] of [[390,845,''],[360,640,'-short']]){
    for(const state of ['',...opts]){
     if(suffix&&['right','teach','gray'].includes(state))continue
     page=slug+(state?'-'+state:'')+suffix
     const c=begin(w,h,state||suffix?2:3)
     checking=true
     if(state==='gray'){ctx.filter='grayscale(1)';draw(samples.l56,0,0,w,h)}
     else drawScene(state)
     checking=false
     samples[page]=c
     if(!state&&!suffix){mains.push(c);pair(i,c)}
     save(page,c)
    }
  }
 }
 closeups(mains)
 states(samples)
 typography(samples)
 themes()
 lessons()
 csv('contrast',[['画面','区域','字样','字号','字色','最不利衬底','字芯采样数','最低比值'],...readings])
 csv('labels',[['画面','内容','字号','字色','自然宽度'],...sizes])
 const bad=readings.filter(r=>+r.at(-1)<4.5)
 console.log(sizes.length,readings.length,{bad,overflows})
 if(overflows.length||bad.length)process.exitCode=1
}
build().catch(e=>{console.error(e);process.exitCode=1})
