// 《驿站不慌》三屏提案 r01。离线排版，仅读取仓库内分件，输出至本目录。
// 在仓库根目录用含 @napi-rs/canvas 的 Node 环境运行。请保留已送审版本。
'use strict'
const fs=require('node:fs'), path=require('node:path')
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas')
const {tile}=require(path.resolve('art-review/shared/v0.0.1/clay.cjs'))
const root=path.resolve('art-review'), out=__dirname
const art=(n,p)=>path.join(root,'B0'+n,'v0.0.1',p)
const base='docs/美术预览/v0.0.2/改版前基线/'
const sources={home:base+'width845.png',l2:base+'placed-2.png',l56:'docs/美术预览/v0.0.1/正式合并/56.png'}
const images={},used=new Set()
const ink='#35251f',coffee='#694838',pine='#124f40',milk='#fff3dd',white='#fffdf2'
const tiles=['gold','sky','mint'], colors=['#ffd4c5','#cbe7fb','#fbe5a8','#e4d6f5','#cdeedc','#f6d6b2']
let ctx,S,W,H,short
async function prepare(){
 GlobalFonts.registerFromPath('assets/resources/clay/round.ttf','Round')
 GlobalFonts.registerFromPath('C:/Windows/Fonts/msyhbd.ttc','BoldCN')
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
function txt(s,x,y,size,col=ink,th=.02,max=1000,align='center',font='Round, BoldCN, Microsoft YaHei'){
 local(()=>{
 ctx.font=size+'px '+font;ctx.textAlign=align;ctx.textBaseline='alphabetic'
 const m=ctx.measureText(s),top=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
 ctx.fillStyle=ctx.strokeStyle=col;ctx.lineJoin='round';ctx.lineWidth=size*th
 if(th)ctx.strokeText(s,x,top,max);ctx.fillText(s,x,top,max)
 })
}
function soft(s,x,y,size,col=ink,t=.027,max){txt(s,x,y+1,size,'#ffffff88',t,max);txt(s,x,y,size,col,t,max)}
function wood(y,h){draw('counter_top',0,y,W,h)}
function sparkle(x,y,w){local(()=>{ctx.translate(x,y);ctx.scale(w/24,w/24);ctx.fillStyle='#fffbd3';ctx.fill(new Path2D('M12 0 Q13 11 23 12 Q13 13 12 24 Q11 13 1 12 Q11 11 12 0'))})}
function cap(x,y,w,h){shade(()=>slice('cream',x,y,w,h,h*.54),2,3)}
function stud(x,y,d=6){shade(()=>fit('rivet',x,y,d),1,1)}
function led(x,y){shade(()=>fit('dot',x,y,15),1,1)}
function sky(h){draw('street',0,0,W,h);draw('leaves',-14,-8,105)}
function home(state){
 const tiny=short,L=state==='long',down=state==='press',s=W/390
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
   soft(vals[i],x+(w+23)/2,top+headerH*.45,L?17:20,ink,.025,w-39)
   x+=w+.02*(W-24)
 })
 const cy=y+(tiny?31:43),tw=(W-68)/3,th=tiny?70:91
 for(let i=0;i<3;i++){
  let x=24+i*(tw+10),mx=x+tw/2
  shade(()=>draw(tile(tiles[i],tw,th,17),x,cy,tw,th),3,3.3)
  const k=['clock','flame','cup'][i]
  shade(()=>fit(k,mx,cy+th*.285,th*.66,th*.66),2.5,2.5)
  soft(['闯关挑战','今日爆单','解压分拣'][i],mx,cy+th*.774,tiny?17:20,ink,.017,tw-10)
 }
 const chapterY=cy+th+(tiny?17:23)
 for(let side of [-1,1]){
  fill(W/2+side*113-29,chapterY-.6,58,1.2,.6,'#dfa66c')
  stud(W/2+side*78,chapterY,6)
 }
 soft(L?'第 10 章 · 驿站之巅':'第 1 章 · 开业第一天',W/2,chapterY,tiny?14:16,pine,.016)
 const by=chapterY+(tiny?52:63),bw=W-(tiny?62:51),bh=tiny?82:107
 shade(()=>center('button',W/2,by+(down?3:0),bw,bh-(down?7:0)),down?1:4,down?2:5)
 soft(L?'继续第 99 关':'开始第 1 关',W/2-13,by-1+(down?4:0),tiny?27:33,ink,.025)
 shade(()=>fit('play',W/2+(tiny?95:109),by+(down?4:0),tiny?27:32),1.4,1.4)
 const foot=H-bottom
 for(let i=0;i<4;i++){
   const cx=16+(W-32)/4*(i+.5)
   center('box_shadow',cx,foot+(tiny?28:41),67,9)
   shade(()=>fit(['upgrade','book','task','calendar'][i],cx,foot+(tiny?7:11),tiny?53:69,tiny?47:61),2,2)
   soft(['驿站升级','包裹图鉴','每日任务','每日签到'][i],cx,foot+(tiny?42:58),tiny?15:17,ink,.016)
   if(i===3||(L&&i===0))led(cx+23,foot-(tiny?8:12))
 }
 soft('已收集 0 种包裹',W/2,H-(tiny?19:29),12,coffee,.017)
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
 signText(label,short?62:71,short?4:12,short?97:108,short?29:34,short?16:18)
 if(dense||!teach){
   const word=high?'再漏 1 件就爆仓':dense?'按商品归类':'满列自动打包'
   const x=short?175:191
   shade(()=>slice(high?'vermilion':'cream',x-(short?57:61),short?6:15,short?114:122,short?25:28,12),1.5,2)
   txt(word,x,short?17:27,short?13:14,high?white:coffee,.012)
 }
 shade(()=>slice('cream',4,y,W-8,h,23),2,5)
 const xs=[W*.278,W*.475,W*.653,W*.849]
 for (const x of xs.slice(0,3)){
   fill(x,y+11,1.4,h-24,1,'#dcac7e')
   fill(x+1.5,y+11,.9,h-24,1,'#fffdf1')
 }
 soft(score,xs[0]/2+3,m-(short?10:10),high?20:short?27:32,ink,.027,xs[0]-14)
 soft('目标 '+target,xs[0]/2+3,m+14,short?13:14,coffee,.018,xs[0]-13)
 const cx=(xs[0]+xs[1])/2
 if((!dense&&!teach)||high){
   shade(()=>fit('flame',cx-19,m-8,short?21:25),1.5,1.5)
   soft(combo,cx+10,m-9,high?19:23,ink,.034,39)
   soft('连击',cx,m+(short?9:11),short?13:14,ink)
 }else{
   fit('flame',cx-15,m-7,16)
   soft('连击',cx+9,m-7,14,coffee,.012)
 }
 let n=high?.67:dense||teach?0:1/12
 fill(cx-24,m+(short?18:20),48,4,2,'#cdab83')
 if(n)fill(cx-24,m+(short?18:20),48*n,4,2,'#238763')
 const ox=(xs[1]+xs[2])/2
 soft('溢出',ox,m-10,short?14:15,high?'#a52924':ink)
 for(let i=0;i<3;i++){
   const x=ox+(i-1)*(short?15:17)
   circle(x,m+10,6.7,'#fffdf4');circle(x,m+9,6.7,'#8f5b37')
   circle(x,m+9.5,5.1,(high&&i<2)?'#c43524':'#ffefd5')
   if(high&&i<2)txt('×',x,m+9,11,white)
 }
 const tx=(xs[2]+xs[3])/2
 if(high)fill(tx-29,m-21,58,43,12,'#a52924')
 fit('clock',tx,m-13,21)
 txt(clock,tx,m+10,short?19:21,high?white:ink,.025,59)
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
  const x=X[i],cw=step-(dense?3:5),hh=tab-(dense?(short?15:16):(short?15:19))
  const by=y+trim-1
  const title=(dense?['生鲜','饮品','医药','鲜花','烘焙','热食']:['东区','西区','南区'])[i]
  shade(()=>fill(x-cw/2,by,cw,hh,dense?9:12,['#e28465','#5aa0c7','#d79841','#a38acb','#6cba93','#d5804b'][i]),1.5,2)
  fill(x-cw/2,by,cw,hh-3,dense?9:12,grad(by,hh,'#fffdf3',colors[i]))
  fill(x-cw/2+.55,by+1.45,cw-1.1,hh-4.6,dense?8:11,grad(by,hh,colors[i],['#ffab95','#94cef0','#ffd56d','#ceb9f2','#a5e0c0','#ffc08a'][i]))
  if(dense){
    const k=['chilled','sip','kit','floral','oven','hot'][i]
    if(short){
     soft(title,x,by+hh*.43,16,ink,.028)
    }else{
     fit(k,x,by+12,24,23)
     soft(title,x,by+hh-13,17,ink,.022)
    }
  }else soft(title,x,by+hh*.455,short?19:22,ink,.034)
  const count=cells[i].length
  if(!dense){
    const sp=x-40
    for(let j=0;j<3;j++){circle(sp+j*9,top-(short?7.7:9.5),3.7,'#835029');circle(sp+j*9,top-(short?7.7:9.5),2.9,j<count?'#fff8b7':'#a96a39')}
    soft('还差 '+(rows-count)+' 件',x+14,top-(short?7.7:9.5),short?12:13,ink,.008)
  }else{
    if(count===5)fill(x-24,top-15,48,14,7,'#fff0a7')
    soft('差 '+(rows-count)+' 件',x,top-8,12,ink,.014)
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
   soft(i?'异常箱':'磅秤',mx,y+h*.313,short?16:18,ink,.02)
   soft(i?'退货 · 已处理 0':'超重件 · 0.8s',mx,y+h*.695,short?12:13,coffee,.017,w*.605)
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
  soft(['喘息','清仓','帮手'][i],cx,y+h*.59,low?16:19,ink,.029)
  soft(['今日免费','指定列打包','自动上架 5 件'][i],cx,y+h*.812,low?12:13,ink,.009,w-7)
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
  fill(cx-28,cy-14,56,28,14,'#673410c9')
  shade(()=>txt('+10',cx,cy,22,'#fff7c9',.045),1.4,1.8,'#55290caa')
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
  soft(teach?'打包 0 次   ·   已上架 0 件':'打包 0 次   ·   已上架 1 件',mid,sy-3,14,ink,.01,170)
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
     txt(wrong?'分类不符':'松手入架',x,cy-3,15,white,.014)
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

const pages=[
 ['home','首页','店招与开局','新档  ·  第 1 章  ·  第 1 关','把阿柴和珊瑚色主键放在中轴，三种模式与四个经营入口分层排列。',home,['press','long']],
 ['l2','第 2 关','社区分拣','三列单带  ·  西区入架  ·  10 分','面单与列牌成对，空格保留木纹和层板阴影，西区得分就近显示。',l2,['teach','right','wrong','neutral']],
 ['l56','第 56 关','同城鲜活','六列双带  ·  开场  ·  生鲜预置五件','色牌配图形，差一件的柜格局部提亮。秤和异常箱各自占用独立位置。',l56,['peak','gray']]
]
function save(name,c){fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'))}
function comparison(i,after){
 const [slug,title,sub,point,line]=pages[i]
 const c=begin(884,1046,2)
 fill(0,0,W,H,0,'#faf5e9')
 fill(0,0,W,6,0,pine)
 const font='BoldCN, Microsoft YaHei'
 txt(title+'    /    '+sub,39,47,26,pine,.019,490,'left',font)
 txt('驿站不慌    ·    v0.0.2    /    0'+(i+1),843,47,16,coffee,.001,280,'right',font)
 fill(39,79,806,1,0,'#decdb2')
 for(let j=0;j<2;j++){
  let x=39+416*j
  fill(x,95,74,29,14.5,j?pine:'#e9ddc8')
  txt(j?'改版后':'改版前',x+37,109,15,j?'#fffde9':coffee,.01,65,'center',font)
  txt(j?'视觉提案  ·  R01':'历史运行截图',x+88,109,15,coffee,.002,203,'left',font)
  shade(()=>fill(x,140,390,845,0,'#fff'),3,8,'#533b2036')
  local(()=>{
    if(!j)ctx.imageSmoothingEnabled=false
    draw(j?after:'old'+slug,x,140,390,845)
  })
 }
 txt(line,39,1014,17,coffee,0,661,'left','Microsoft YaHei')
 txt('390 × 845',845,1014,16,pine,.005,135,'right')
 save(slug+'-compare',c)
}
async function build(){
 await prepare()
 for (let i=0;i<3;i++){
   const [slug,,,,,drawScene,states]=pages[i]
   for(const [w,h,suffix,r] of [[390,845,'',3],[360,640,'-short',2]]){
     let c=begin(w,h,r)
     drawScene('')
     save(slug+suffix,c)
     if(!suffix)comparison(i,c)
     for(const opt of states){
       const st=begin(w,h,2)
       if(opt==='gray'){
         ctx.filter='grayscale(1)'
         draw(c,0,0,w,h)
       }else drawScene(opt)
       save(slug+'-'+opt+suffix,st)
     }
   }
 }
 fs.writeFileSync(path.join(out,'inputs.json'),JSON.stringify({
   baseline:'f7e1aae',revision:'R01',sources,
   assets:[...used].sort().map(k=>images.paths[k].replaceAll('\\','/').replace(process.cwd().replaceAll('\\','/')+'/','')),
   references:['assets/resources/clay/frames.json','assets/resources/clay/round.ttf','art-review/shared/v0.0.1/clay.cjs']
 },null,2)+'\n')
}
build().catch(err=>{console.error(err);process.exitCode=1})
