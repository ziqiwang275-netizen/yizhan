// B29 顶栏校样。复用 B28 R01 的画幅、材质、部件及排版函数，独立出图。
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
function signText(txtValue,x,y,w,h,size){
 shade(()=>slice('mint',x-w/2,y,w,h,h*.43),2,3)
 soft(txtValue,x,y+h*.455,size,pine,.025,w-20)
 stud(x-w/2+10,y+h*.455);stud(x+w/2-10,y+h*.455)
}
function before(a){
 const {nav:y,hud:h}=cfg,m=y+h/2-1,ty=cfg.inset+5
 const high=String(a.score).length>5,dense=!a.combo,teach=false
 const {score,combo,clock,target}=a
 const label=tag(a)
 signText(label,60,ty,100,34,18)
 {
   const word=a.alert&&a.mode!=='relax'?'爆仓警报 · 打包 ×2':a.flow?'顺手 ×2 · '+a.flow+'秒':a.mode==='daily'?'无尽 · 第 '+a.wave+' 波':a.mode==='relax'?'不会失败':a.level===2?'满列自动打包':a.level===1?'拖动包裹':'按商品归类'
   const warn=a.alert&&a.mode!=='relax'
   shade(()=>slice(warn?'vermilion':'cream',117,ty+2,114,29,12),1.5,2)
   txt(word,174,ty+15,14,warn?white:coffee,.012,106)
 }
 shade(()=>slice('cream',4,y,W-8,h,23),2,5)
 const xs=[W*.278,W*.475,W*.653,W*.849]
 for (const x of xs.slice(0,3)){
   fill(x,y+11,1.4,h-24,1,'#dcac7e')
   fill(x+1.5,y+11,.9,h-24,1,'#fffdf1')
 }
 soft(String(score),xs[0]/2+3,m-(short?10:11),high?(short?18:20):short?32:34,pine,.018,xs[0]-9)
 soft(a.mode==='daily'?'第 '+a.wave+' 波':a.mode==='relax'?'不计时':'目标 '+target,xs[0]/2+3,m+(short?13:15),16,ink,.008,xs[0]-9)
 const cx=(xs[0]+xs[1])/2
 if((!dense&&!teach)||high){
   shade(()=>fit('flame',cx-19,m-8,short?21:25),1.5,1.5)
   soft(String(combo),cx+10,m-9,high?19:23,ink,.034,39)
   soft('连击',cx,m+(short?9:11),14,ink)
 }else{
   fit('flame',cx-15,m-7,16)
   soft('连击',cx+9,m-7,14,coffee,.012)
 }
 let n=a.flow?Math.min(1,a.flow/7):(combo%12)/12
 fill(cx-24,m+(short?19:21),48,4,2,'#cdab83')
 if(n)fill(cx-24,m+(short?19:21),48*n,4,2,'#238763')
 if(a.mode==='relax')soft('不会失败',W*.66,m,17,pine)
 else{
 const ox=(xs[1]+xs[2])/2
 soft('溢出',ox,m-10,16,a.alert?'#a52924':ink)
 for(let i=0;i<a.limit;i++){
   const x=ox+(i-(a.limit-1)/2)*Math.min(16,54/a.limit)
   circle(x,m+10,Math.min(6.7,25/a.limit),'#fffdf4');circle(x,m+9,Math.min(6.7,25/a.limit),'#8f5b37')
   circle(x,m+9.5,Math.min(5.1,20/a.limit),i<a.over?'#c43524':'#ffefd5')
   if(i<a.over)txt('×',x,m+9,a.limit===5?8:11,white)
 }
 const tx=(xs[2]+xs[3])/2
 if(a.last)fill(tx-29,m-21,58,43,12,'#a52924')
 fit('clock',tx,m-13,21)
 txt(clock,tx,m+10,short?20:23,a.last?white:ink,.014,62)
 }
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
 const n=current.n,rows=current.rows,trim=dense?6:10,pad=5,inner=pad+trim
 const tab=short?(dense?47:42):(dense?63:54)
 const top=y+tab+trim,bt=end-trim
 const step=(W-2*inner)/n, row=(bt-top)/rows
 const X=Array.from({length:n},(_,i)=>inner+(i+.5)*step)
 const Y=Array.from({length:rows},(_,j)=>bt-(j+.5)*row)
 const sx=im('shelf')
 const srcX=[13,98,507,895,1304,1388],srcY=[18,101,109,412,704,1005,1103]
 const xx=[pad,inner,...X.map(x=>x+step/2),W-pad]
 const yy=[y,y+trim,top,...Y.slice().reverse().map(z=>z+row/2),end]
 const xi=[0,1,...Array(n-2).fill(2),3,4],yi=[0,1,2,...Array(rows-2).fill(3),4,5]
 fill(pad+2,y+8,W-10,end-y-4,13,'#985a29')
 xi.forEach((a,i)=>yi.forEach((b,j)=>{
   const x0=srcX[a],y0=srcY[b],w=srcX[a+1]-x0,h=srcY[b+1]-y0
   ctx.drawImage(sx,x0,y0,w,h,xx[i],yy[j],xx[i+1]-xx[i]+.32,yy[j+1]-yy[j]+.32)
 }))
 const cells=Array.from({length:n},(_,i)=>Array.from({length:counts(current)[i]},(_,j)=>parcel(current,i,j)))
 for(let i=0;i<n;i++){
  const x=X[i],cw=step-(dense?3:5),hh=tab-(dense?(short?18:19):(short?17:20))
  const by=y+trim-1
  const title=names[current.theme][i]
  shade(()=>fill(x-cw/2,by,cw,hh,dense?9:12,['#e28465','#5aa0c7','#d79841','#a38acb','#6cba93','#d5804b'][i]),1.5,2)
  fill(x-cw/2,by,cw,hh-3,dense?9:12,grad(by,hh,'#fffdf3',colors[i]))
  fill(x-cw/2+.55,by+1.45,cw-1.1,hh-4.6,dense?8:11,grad(by,hh,colors[i],colors[i]))
  probe='列牌'+(i+1)
  if(dense&&current.theme==='fresh'){
    const k=['chilled','sip','kit','floral','oven','hot'][i]
    if(short){
     soft(title,x,by+hh*.445,18,ink,.018)
    }else{
     fit(k,x,by+11,22,20)
     soft(title,x,by+hh-13,19,ink,.018)
    }
  }else soft(title,x,by+hh*.455,dense?18:short?20:23,ink,.018)
  probe=""
  const count=cells[i].length
  if(n<=3){
    const sp=x-43
    fill(x-49,top-(short?17:20),98,short?16:18,8,count===2?'#ffedac':'#fff1d8')
    for(let j=0;j<3;j++){circle(sp+j*9,top-(short?9:11),3.7,'#835029');circle(sp+j*9,top-(short?9:11),2.9,j<count?'#fff8b7':'#a96a39')}
    soft('还差 '+(rows-count)+' 件',x+14,top-(short?9:11),14,ink,.008)
  }else{
    fill(x-25,top-18,50,17,8,count===rows-1?'#ffd465':'#ffedcf')
    soft('差 '+(rows-count)+' 件',x,top-9.7,14,ink,.009)
    if(count===rows-1){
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
  if(i||current.stop&&!current.revived)fit('video',sx,sy-1,low?18:20)
  else soft('免',sx,sy-1,low?13:15,pine,.025)
  soft(['喘息','清仓','帮手'][i],cx,y+h*(low?.556:.59),low?17:20,ink,.019)
  soft([current.stop&&!current.revived?'停带中':'今日免费','指定列打包','自动上架 5 件'][i],cx,y+h*(low?.827:.812),low?13:14,ink,.007,w-7)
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
 ctx.font='bold '+size+'px "Microsoft YaHei"';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y)
}
function photo(c,x,y,w,h){
 shade(()=>fill(x,y,w,h,10,'#263733'),2,4,'#492d192b')
 cut(x,y,w,h,9,()=>draw(c,x,y,w,h))
}

const scenes=require('./samples.cjs')
const names={region:['东区','西区','南区'],fresh:['生鲜','饮品','医药','鲜花','烘焙','热食'],promo:['美妆','食品','数码','服饰'],mega:['美妆','美食','数码','服饰','文创','萌宠'],night:['美妆','数码','潮玩','穿搭']}
let current
const red='#971f21',maroon='#73151c',darkBlue='#14455d'
const tag=a=>a.mode==='daily'?'今日爆单':a.mode==='relax'?'解压分拣':'第 '+a.level+' 关'
function counts(a){
 return ({1:[2,0],2:[2,1,0],33:[3,0,0,0],56:[5,2,1,0,0,0],99:[5,3,4,1,2,2],900:[1,2,1,0],0:[1,2]})[a.level]
}
function parcel(a,i,j=0){return a.theme==='region'?i:a.theme==='fresh'&&i===0?['fish','fish','fish','lobster','strawberry'][j]:'pkg_'+a.theme+i}
function initParcels(){
 for(let theme of ['fresh','promo','night','mega'])for(let i=0;i<names[theme].length;i++){
  let [x,y,w,h]=frames[theme]['box_'+i+'_0'],c=createCanvas(w,h)
  c.getContext('2d').drawImage(images[theme],x,y,w,h,0,0,w,h);images['pkg_'+theme+i]=c
 }
}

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
  const text=a.failed?'等待救场':a.critical?'再漏 1 件就爆仓':a.noFail?'教学保护':relax?'悠闲':daily?'盲盒潮玩夜市':a.loss?'急件超时':a.urgent.length?'急件优先':a.level===2?'满列自动打包':'按商品归类'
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
function urgentBox(x,cy,b,u,a,changed){
 const stalled=a.stop>0
 const r=u.left/u.total
 const w=stalled?65:54,y=cy-b*.43-22
 box('pkg_promo1',x,cy,b)
 if(!changed){
  frame('common','rushBolt',x+b*.06,cy-b*.5,b*.45,b*.45)
  fill(x-b*.43,y+11,b*.86,6,3,ink)
  fill(x-b*.43+1,y+12,(b*.86-2)*r,4,2,u.late?'#c5302b':'#ffbd20')
  return
 }
 chip(x-w/2,y,w,25,u.late?red:'#ffdc7e',u.late?maroon:'#a95419')
 frame('common','rushBolt',x-w/2+1,y+1,20,20)
 txt(u.seconds+'s',x+(stalled?0:8),y+10,16,u.late?white:ink,.02)
 if(stalled)for(let k=0;k<2;k++)fill(x+16+k*5,y+5,3,10,1,white)
 fill(x-w/2+5,y+19,w-10,4,2,'#522a1f')
 fill(x-w/2+5,y+19,Math.max(2,(w-10)*r),4,2,u.late?'#ffdf85':'#fff8cc')
 if(u.late)for(let k=0;k<3;k++)fill(x+w/2-9-k*5,y+18,2,6,1,white)
}

function top(a,changed){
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
 if(a.double){
  belt(cfg.first,cfg.ribbon);belt(cfg.second,cfg.ribbon)
  if(!a.revived){
   const b=cfg.ribbon*.85
   box(parcel(a,1),W*.27,cfg.first+cfg.ribbon*.31,b)
   box(parcel(a,4),W*.69,cfg.first+cfg.ribbon*.31,b)
   box(parcel(a,5),W*.54,cfg.second+cfg.ribbon*.28,b)
  }
 }else{
  belt(ey,h)
  if(a.level===2)box(2,W*.662,ey+h*.095,h*1.047)
  else if(a.level===33){
   const u=a.urgent[0]
   if(u&&!u.drag){
    const x=a.key==='spawn'?W*.788:a.stop||a.key==='moving'?W*.545:W*.57
    urgentBox(x,ey+h*.324,h*.88,u,a,changed)
   }
   box('pkg_promo2',W*.27,ey+h*.26,h*.83)
  }else box(parcel(a,0),W*.596,ey+h*.14,h)
 }
 if(a.stop){
  if(changed){
   for(const y of a.double?[cfg.first,cfg.second]:[ey]){
    const hh=a.double?cfg.ribbon:h
    chip(8,y+hh*.22,28,28,'#194b63','#113543')
    for(let i=0;i<2;i++)fill(16+i*7,y+hh*.22+6,4,13,2,white)
   }
  }else {
   fill(12,tab-26,128,23,9,'#704022')
   txt('传送带停顿中…',76,tab-15,14,white)
  }
 }
 if(changed){checking=true;after(a);checking=false}
 else before(a)
 if(a.loss){
  const w=changed?W-82:136
  chip((W-w)/2,start+2,w,26,red,maroon)
  txt(changed?'扣 '+a.loss+' 分   ·   连击清零   ·   溢出 +1':'急件超时！-50 分',W/2,start+13,15,white)
 }
}
function render(a,win,changed,scale=2){
 setup(win);current=a;page=win.id+'/'+a.key
 const c=begin(win.W,win.H,scale),tab=a.double?cfg.top:cfg.single,end=cfg.end-(a.double?0:8)
 wood(0,H);top(a,changed)
 const z=shelf(a.n>=5,false,false,tab,end)
 draw('counter',0,cfg.ty-30,W,29)
 if(a.double)device(end+8,cfg.ty-end-16)
 else{
  draw('desk_left',4,cfg.ty-(short?62:78),short?55:76)
  draw('tape',W-64,cfg.ty-56,42)
  const y=(end+cfg.ty)*.5-8
  cap(W/2-88,y-20,176,40)
  soft(a.mode==='daily'?'今日爆单  ·  盲盒潮玩夜市':a.mode==='relax'?'解压分拣  ·  悠闲':'第 '+a.level+' 关   ·   '+(a.level===33?'大促':'片区派送'),W/2,y-2,14,pine,.01,166)
 }
 tray(cfg.ty)
 if(a.urgent[0]?.drag){
  const x=z.X[1],y=z.Y[2]
  shade(()=>urgentBox(x,y,short?48:60,a.urgent[0],a,changed),6,7)
  fit('hand',x+27,y+33,51)
 }
 if(a.failed||a.paused){
  const dim=cfg.nav+cfg.hud;fill(0,dim,W,H-dim,0,'#1d292ab5')
  const w=W-52,x=26,y=tab+24
  shade(()=>slice('cream',x,y,w,a.paused?305:234,23),5,6)
  const title=a.failed?(changed?'已爆仓 · 紧急救场？':'爆仓啦！紧急救场？'):'已暂停'
  txt(title,W/2,y+37,23,a.failed?red:pine)
  soft(a.failed?'清空传送带 · 溢出归零 · 停带 6 秒':changed?'关卡、急件与加倍计时已暂停':'继续分拣后恢复',W/2,y+81,15,ink)
  for(let i=0;i<(a.paused?3:2);i++){
   slice(i?'biscuit':'coral',x+21,y+105+i*59,w-42,50,17)
   soft(a.failed?i?'放弃，进入结算':'看广告立即复活':['继续分拣','重开本关','返回关卡列表'][i],W/2,y+128+i*59,18)
  }
 }
 boundary(2)
 return c
}

const groups=[
 ['modes','三种模式',['normal','daily','wave','relax']],
 ['limits','教学保护与末十秒',['lesson','safe','eleven','ten','risk']],
 ['pressure','高压、爆仓与救场',['peak','loss','revive']],
 ['urgent','急件秒牌与末段刻线',['spawn','above','edge','under']],
 ['handling','拖动、暂停与实际损失',['drag','pause','timeout','penalty']],
 ['clocks','停带、加倍与关卡时间',['stall','both','single','moving']]
]
const overview=['safe','ten','peak','edge','under','both','wave','relax']
function crop(c,x,y,w,h,from=0){
 const scale=w/360
 shade(()=>fill(x,y,w,h,10,'#243930'),1.5,3,'#331f1633')
 cut(x,y,w,h,10,()=>ctx.drawImage(c,0,from*2,c.width,h*2/scale,x,y,w,h))
}
function board(id,name,keys,imgs){
 const intro=id==='overview',w=460,pad=26,gap=20,bw=w*2+pad*2+gap
 let rows=keys.map(key=>{
  const a=scenes.find(v=>v.key===key)
  const high=key==='drag'?428:a.paused?552:a.failed?517:219
  return {a,h:Math.floor(w/360*((intro?key==='edge'||key==='under'||key==='both'?211:135:high)-26))}
 })
 const head=107
 const full=head+rows.reduce((h,r)=>h+r.h+55,0)+54
 let c=album(bw,full)
 note('驿站不慌    /    B29    '+name,pad,32,25)
 note('360 × 640    ·    顶栏局部',bw-pad,32,16,coffee,'right')
 fill(pad,61,w,39,11,'#e9dfcc')
 fill(pad+gap+w,61,w,39,11,'#155647')
 note('改版前    /    原读数逻辑模拟',pad+w/2,80,18,coffee,'center')
 note('改版后    /    B29 设计稿',pad+gap+w*1.5,80,18,white,'center')
 let y=head
 for(let [i,{a,h}] of rows.entries()){
  const cues={safe:'第 1 关仅记漏件数',ten:'深红计时牌只用于末十秒',peak:'停带 10 秒、加倍 6 秒、关卡剩余 9 秒',edge:'金色，向上取整为 2 秒',under:'同样显示 2 秒，变红并出现末段刻线',both:'急件冻结，挑战和加倍继续计时',wave:'用时、波次与爆仓预警同时保留',relax:'隐藏倒计时和溢出警报'}
  note(String(i+1).padStart(2,'0')+'    '+a.title,pad,y+23,19)
  note(intro?cues[a.key]:a.desc,bw-pad,y+23,15,coffee,'right')
  for(let j=0;j<2;j++)crop(imgs[a.key][j],pad+j*(w+gap),y+44,w,h,26)
  y+=h+55
 }
 note('左右使用同一组输入与模拟菜单。改版前按 B28 版式与原有规则复排，均为独立校样。',pad,y+22,16,coffee)
 save(c,id)
}
async function main(){
 await prepare();initParcels()
 const imgs={},framesOut=[],assert=require('node:assert/strict')
 const folder=path.join(out,'screens')
 fs.mkdirSync(folder,{recursive:true})
 for(let win of windows){
  const {id,H:h,W:w}=win,layout=layouts[h]
  for(let a of scenes){
   const pair=[]
   for(let j=0;j<2;j++){
    const c=render(a,win,!!j)
    if(win.short)pair.push(c)
    const file=id+'-'+a.key+'-'+j+'.webp'
    fs.writeFileSync(path.join(folder,file),c.toBuffer('image/webp',96))
    const pause=targets.find(t=>t.name==='暂停')
    assert.equal(pause.w,50);assert.equal(pause.h,50)
    assert.equal(pause.x,w-57);assert.equal(pause.y,layout.nav+layout.hud/2-26)
    for(const menu of [win.wx,win.dy]){
     assert(menu[0]>=win.dy[0]-8&&menu[1]+menu[3]<layout.nav)
    }
    if(j)framesOut.push([id,a.key,pause.x,pause.y,pause.w,pause.h,layout.nav,layout.hud])
   }
   if(win.short)imgs[a.key]=pair
  }
 }
 assert.deepEqual(overflows,[])
 board('overview','顶栏和风险',overview,imgs)
 for(const [id,title,keys] of groups)board(id,title,keys,imgs)
 const c=album(1540,752)
 note('驿站不慌     /     B29    高压与计时',26,32,25)
 note('第 56 关与第 33 关    ·    360 × 640',1514,32,17,coffee,'right')
 for(let [i,key] of ['peak','both'].entries())for(let j=0;j<2;j++){
  const x=24+i*760+j*372
  note((i?'第 33 关':'第 56 关')+'    /    '+(j?'改版后':'改版前模拟'),x,76,18,j?pine:coffee)
  photo(imgs[key][j],x,98,360,640)
 }
 save(c,'full')
 const screens=windows.map(({id,W,H})=>({id,w:W,h:H,nav:layouts[H].nav,hud:layouts[H].hud}))
 fs.writeFileSync(path.join(out,'data.js'),'window.B29='+JSON.stringify({scenes,groups,screens},null,1)+'\n')
 const csv=['状态,画面,模式,关卡,分数,目标或波次,连击,连包,溢出,容量,告警,时间,停带秒,顺手加倍秒,急件初值,急件剩余,秒牌,低于35%,实际损失']
 for(let a of scenes){
  const u=a.urgent[0]
  csv.push([a.key,a.title,a.mode,a.level,a.score,a.mode==='daily'?a.wave:a.mode==='relax'?'':a.target,a.combo,a.chain,a.mode==='relax'?'':a.over,a.mode==='relax'||a.noFail?'':a.limit,a.failed?'已爆仓':a.critical?'再漏一件爆仓':a.noFail?'教学保护':a.revived?'救场成功':'无',a.clock,a.stop,a.flow,u?.total,u?+u.left.toFixed(5):'',u?.seconds,u?u.late?'是':'否':'',a.loss].join(','))
 }
 fs.writeFileSync(path.join(out,'readings.csv'),'\ufeff'+csv.join('\r\n')+'\r\n')
 fs.writeFileSync(path.join(out,'layout.json'),JSON.stringify({headers:framesOut,measurements:sizes.length,overflows},null,1))
 console.log(framesOut.length,sizes.length,'readings')
}
async function reference(){
 await prepare();initParcels()
 const win=windows.find(w=>w.H===845)
 const base99={...scenes.find(a=>a.key==='loss'),failed:false,critical:true,over:2}
 const pairs=[
  ['第 2 关   /   平稳分拣','B28 设计原稿',path.resolve(out,'../../B28/r01/390x845-l2.png'),scenes.find(a=>a.key==='normal'),'10 分   ·   1 连击   ·   剩余 45 秒'],
  ['第 99 关   /   高压临界','历史运行图 · 测试数值','docs/美术预览/v0.0.2/改版前基线/after-busy.png',base99,'135 连击   ·   4 连包   ·   已漏 2 件   ·   剩余 114 秒'],
  ['第 99 关   /   喘息生效','历史运行图 · 喘息','docs/美术预览/v0.0.1/正式合并/real-breath.png',{...base99,over:0,score:30,combo:3,chain:0,critical:false,alert:false,clock:'147s',stop:10,flow:6},'按刚生效时推演   ·   停带 10 秒   ·   顺手加倍 6 秒']
 ]
 for(const pair of pairs){
  pair[2]=await loadImage(pair[2]);pair[3]=render(pair[3],win,true)
 }
 const c=album(1040,1176)
 note('驿站不慌   /   B29    原始画面与顶栏设计',26,33,27)
 note('390 × 845    ·    局部',1014,33,17,pine,'right')
 for(let [i,[title,left,im,after,caption]] of pairs.entries()){
  const y=69+i*350
  note(title,26,y+7,21);note(caption,1014,y+7,16,coffee,'right')
  note(left,26,y+45,16,coffee);note('B29 设计稿',530,y+45,16)
  for(const [j,src] of [im,after].entries()){
   const x=26+j*504
   cut(x,y+66,484,265,10,()=>draw(src,x,y+66,484,484*845/390))
  }
 }
 note('左侧直接截取留档原图，右侧按相应读数重排。对照顶栏信息，传送带上的物件仅作位置示意。',26,1145,17,coffee)
 save(c,'reference')
}
(process.argv.includes("--reference")?reference():main()).catch(e=>{console.error(e);process.exitCode=1})
