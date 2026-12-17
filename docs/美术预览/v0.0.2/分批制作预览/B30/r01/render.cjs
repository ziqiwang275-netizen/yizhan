// B30 离线校样。复用 B29 顶栏、B28 画幅及既有软陶分件，工程资源只读。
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
 const cells=current.cols.map((col,i)=>col.items.map(t=>artKey(current,i,t)))
 for(let i=0;i<n;i++){
  const x=X[i],cw=step-(dense?3:5),hh=tab-(dense?(short?18:19):(short?17:20))
  const by=y+trim-1
  const title=current.cols[i].name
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
  const count=current.cols[i].used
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
  let j=0;cells[i].forEach((v,k)=>{const span=current.cols[i].items[k].size
   if(span===2)fit(v,x,Y[j]-row/2,bw*1.5,row*1.89)
   else box(v,x,Y[j]+(row-bw*.891)/2-3.7,bw)
   j+=span
  })
  const col=current.cols[i]
  if(col.locked||col.active||current.held?.kind==='vip'){
   const positive=!col.locked&&col.hint==='松手入架',color=positive?'#ffc643':'#b7382d'
   outline(x-step/2+1,y+3,step-2,end-y-7,7,color,2.5)
   if(col.locked||col.active){fill(x-step/2+2,top-18,step-4,18,6,positive?'#ffdf8c':'#942d24')
   txt(col.active?col.hint:col.wrap?'加固中':'点此加固',x,top-9,12,positive?ink:white,.01,step-6)}
  }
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

const {scenes,checks,computeLayout,hitZone,SHELF_TOP,SHELF_BOTTOM}=require('./samples.cjs')
const conveyor=require('./conveyor.js')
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

const strips={}
const icons={promo:['beauty','food','digital','clothing','gift'],fresh:['chilled','sip','kit','floral','oven','hot'],night:['beauty','digital','sign_play','sign_wear','sign_pets','sign_tunes'],mega:['beauty','meal','digital','clothing','bookpen','sign_pets']}
const plaques=['peach','blue','wheat','lavender','pea','almond']
function artKey(a,i,t={}){
 if(t.kind==='vip')return 'vip'
 if(t.kind==='large')return t.shrunk?'shrunk_0':t.size===2?'double_0':'single_0'
 if(t.kind==='fragile'&&a.theme!=='region')return 'fragileDrink'
 if(t.kind==='fragile')return t.wrapped?'wrapped_1':'bare_1'
 return a.theme==='region'?'region_'+i:'p_'+a.theme+'_'+i+'_'+(a.theme==='promo'?0:t.variant||0)
}
function parcels(){
 const pc=frames.fresh.box_1_0
 const frag=createCanvas(152,136),fg=frag.getContext('2d')
 fg.drawImage(images.fresh,...pc.slice(0,4),0,0,152,136)
 fg.drawImage(images.common,...frames.common.fragGuard.slice(0,4),0,0,152,136)
 fg.drawImage(images.cup,102,0,38,38);images.fragileDrink=frag
 const north=createCanvas(144,128)
 north.getContext('2d').drawImage(images.region,...frames.region.box_3_0.slice(0,4),0,0,144,128)
 images.region_3=north
 for(const theme in icons)icons[theme].forEach((_,i)=>{
  for(let j=0;j<(theme==='promo'?1:4);j++){
   const [x,y,w,h]=frames[theme]['box_'+i+'_'+j],c=createCanvas(w,h)
   c.getContext('2d').drawImage(images[theme],x,y,w,h,0,0,w,h)
   images['p_'+theme+'_'+i+'_'+j]=c
  }
 })
}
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
  const active=col.active,ok=col.hint==='松手入架',vip=a.held?.kind==='vip'&&ok,available=!col.locked&&col.free===1&&!a.critical&&!active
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
   const key=artKey(a,i,t),im0=im(key),ratio=im0.width/im0.height
   const bottom=bt-j*row-bar*.65
   const ph=Math.min(row*t.size-bar*.74-1.2,(w-6)/ratio),pw=ph*ratio
   assert.ok(bottom-ph>=bt-row*(j+t.size)-.01&&pw<=w-6+.001)
   center('box_shadow',m,bottom-.4,Math.min(w-2,pw*1.19),Math.max(4,pw*.14))
   shade(()=>draw(key,m-pw/2,bottom-ph,pw,ph),1.1,1.2,'#45180664')
   j+=t.size
  }
  assert.equal(j,col.used)
 }
}

function lanes(a,z){
 let h=short?46:62
 return (a.double?[cfg.first,cfg.second]:[z.y-h-7]).map((y,k)=>{
  const size=a.double?cfg.ribbon:h,b=size*(a.double?.87:1.02)
  const items=a.lanes[k].map((i,j)=>{
    const x=a.lanes[k].length>1?W*(j?.69:a.near?.155:.27):W*(a.level===2?.662:k?.57:.55)
    const cy=y+size*(a.double?.316:.17)
    return {name:artKey(a,i),i,x,cy,w:b,h:b*.892}
  })
  return {y,h:size,items}
 })
}
function scene(a,win,changed,scale=2){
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

 if(a.key==='five'&&changed){
  const strip=createCanvas(W*S,(z.y-start)*S)
  strip.getContext('2d').drawImage(c,0,-start*S)
  strips[win.id]=strip
 }
 z.lanes=lanes(a,z)
 for(let l of z.lanes){
  function items(){for(let p of l.items)box(p.name,p.x,p.cy,p.w)}
  if(changed)conveyor(ctx,W,l.y,l.h,0,a,items)
  else{
   belt(l.y,l.h);items()
   if(a.stop){
    chip(8,l.y+l.h*.22,28,28,'#194b63','#113543')
    for(let i=0;i<2;i++)fill(16+i*7,l.y+l.h*.22+6,4,13,2,white)
   }
  }
 }
 checking=changed;after(a)
 if(changed)shelf30(a,z)
 else shelf(a.n>=5,false,false,z.y,z.end)
 checking=false
 const {end}=z
 draw('counter',0,cfg.ty-30,W,29)
 if(a.double)device(end+8,cfg.ty-end-16)
 else if(a.scale){local(()=>{cut(0,end+5,W/2,cfg.ty-end-6,0,()=>device(end+6,cfg.ty-end-12))});cap(W*.75-72,end+11,144,43);soft('第 '+a.level+' 关   ·   大促',W*.75,end+30,15,pine)}
 else{
  draw('desk_left',4,cfg.ty-(short?62:78),short?55:76)
  draw('tape',W-64,cfg.ty-56,42)
  const y=(end+cfg.ty)*.5-8
  cap(W/2-88,y-20,176,40)
  soft('第 '+a.level+' 关   ·   '+(a.theme==='promo'?'大促':'片区派送'),W/2,y-2,14,pine,.01,166)
 }
 tray(cfg.ty)

 if(a.held){
  const col=z.cols[a.hover],mx=col.x+col.w/2
  const t=a.cols[a.hover],upper=t.used>=a.rows-1||t.locked
  const cy=z.top+z.row*(upper?a.rows-1.44:.82),bw=Math.min(col.w*.83,short?52:63)
  const key=artKey(a,a.held.zone,a.held)
  local(()=>{ctx.translate(mx,cy);ctx.rotate(-.11);shade(()=>fit(key,0,0,bw,bw),5,5,'#34190caa')})
  fit('hand',mx+10,cy+bw*.62,Math.min(43,bw*.82))
 }
 boundary(2)
 return {c,z}
}

const groups=[
 ['opening','片区与大促',['first','three','north','four','gifts']],
 ['dense','双带与六列',['five','six','night','boss']],
 ['cabinet','柜体状态',['empty','almost','full','cleared']],
 ['aim','悬停与落格',['accept','wrong','vip']],
 ['large','大件与缩格',['double','stacked','one','small']],
 ['guard','易碎锁列',['locked','blocked','wrap','unlock']],
 ['motion','传送与警报',['rush','stop','resume','danger']]
]
const summary={zones:0,edges:0,gaps:0,landings:0}
function audit(a,z){
 const layout=computeLayout(a.n,a.rows,a.double?2:1)
 const hit=(x,y)=>hitZone(layout,(x-z.pad)/z.kx+20,SHELF_TOP+(y-z.y)/(z.end-z.y)*(SHELF_BOTTOM-SHELF_TOP))
 assert(z.y>=cfg.nav+cfg.hud&&z.end<=cfg.ty-56)
 for(const [i,r] of z.cols.entries()){
  const {x,y,w,h}=r
  const X=x+w/2,Y=y+h/2
  summary.zones++
  for(let [u,v,e] of [[X,Y,i],[x+.5,Y,i],[x+w-.5,Y,i],[X,y+.5,i],[X,y+h-.5,i],[x-.5,Y,-1],[x+w+.5,Y,-1],[X,y-.5,-1],[X,y+h+.5,-1]]){
   assert.equal(hit(u,v),e);summary.edges++
  }
  if(i+1<a.n){assert.equal(hit((x+w+z.cols[i+1].x)/2,Y),-1);summary.gaps++}
  const col=a.cols[i]
  if(col.landing){
    assert(!col.locked&&col.used+col.landing<=a.rows)
    for(let j=0;j<col.landing;j++){
     assert.equal(hit(X,z.bt-(col.used+j+.5)*z.row),i);summary.landings++
    }
  }
 }
 for(let l of z.lanes)for(let item of l.items){
  assert(item.cy+item.h/2<z.y&&item.cy-item.h/2>cfg.nav+cfg.hud)
 }
 if(z.lanes.length===2)assert(z.lanes[0].y+z.lanes[0].h<z.lanes[1].y)
}
function area(c,x,y,w,start,end,gray=false){
 const ratio=c.width/2,h=(end-start)*w/ratio
 shade(()=>fill(x,y,w,h,9,'#48341f'),2,4,'#613b2733')
 cut(x,y,w,h,9,()=>{if(gray)ctx.filter='grayscale(1)';ctx.drawImage(c,0,start*2,c.width,(end-start)*2,x,y,w,h)})
}
function sheet(name,title,keys,imgs,gray=false){
 const w=414,step=503,bw=894,bh=98+step*keys.length
 const c=album(bw,bh)
 note('驿站不慌    /    B30    '+title,24,31,23)
 note(gray?'灰度复核   ·   360 × 640':'360 × 640   ·   同一组输入',bw-24,31,16,coffee,'right')
 for(let [i,k] of keys.entries()){
  const a=scenes.find(v=>v.key===k),y=54+step*i
  note('第 '+a.level+' 关   /   '+a.title,24,y+15,18)
  note(a.desc,bw-24,y+15,14,coffee,'right')
  for(let j=0;j<2;j++){
   const x=24+j*432
   fill(x,y+37,w,26,8,j?'#185c4a':'#ebdeca')
   note(j?'B30   /   精修后':'改版前   /   模拟复排',x+w/2,y+50,15,j?white:coffee,'center')
   area(imgs[k][j],x,y+71,w,130,476+10,gray)
  }
 }
 note('左侧参照 B29 及原交互提示复排。右侧为独立设计稿。局部对比，不代表工程运行效果。',24,bh-14,15,coffee)
 save(c,name)
}
function overview(imgs,name,keys,title){
 const c=album(1520,947)
 note('驿站不慌    /    B30    '+title,24,34,27)
 note('每组左为改版前模拟，右为 B30 设计    ·    360 × 640',1496,34,18,coffee,'right')
 for(let [i,k] of keys.entries()){
  let a=scenes.find(s=>s.key===k),x=24+i%2*751,y=66+Math.floor(i/2)*437
  note('第 '+a.level+' 关    /    '+a.title,x,y+12,20)
  note(a.n+' 列 × '+a.rows+' 格    ·    '+(a.double?'双带':'单带'),x+722,y+12,16,coffee,'right')
  for(let j=0;j<2;j++)area(imgs[k][j],x+j*368,y+38,354,130,488)
  note(a.desc,x,y+408,17,coffee)
 }
 save(c,name)
}
async function build(){
 await prepare();parcels()
 const imgs={},sizesOut={},dir=path.join(out,'screens')
 fs.mkdirSync(dir,{recursive:true})
 for(const win of windows){
  const {id,W:w,H:h}=win
  const cfgW=layouts[h]
  const data=sizesOut[id]={w,h,nav:cfgW.nav+cfgW.hud,cases:{}}
  for(const a of scenes){
   let pair=[]
   for(let j=0;j<2;j++){
    const {c,z}=scene(a,win,!!j)
    if(win.short)pair.push(c)
    if(j){audit(a,z);data.cases[a.key]=z}
    fs.writeFileSync(path.join(dir,id+'-'+a.key+'-'+j+'.webp'),c.toBuffer('image/webp',95))
   }
   if(win.short)imgs[a.key]=pair
  }
  save(strips[id],'screens/'+id+'-base')
 }
 for(const p of sizesOut['360x640'].cases.five.lanes.flatMap(l=>l.items))save(im(p.name),'screens/'+p.name)
 assert.deepEqual(overflows,[])
 for(let [key,title,keys] of groups)sheet(key,title,keys,imgs)
 sheet('gray','灰度与落格',['five','accept','vip','danger'],imgs,true)
 overview(imgs,'overview',['first','three','five','boss'],'货架与传送带')
 overview(imgs,'states',['accept','double','locked','vip'],'落格与锁列')
 const full=album(1540,750)
 note('驿站不慌    /    B30    双带与货架整屏',24,32,25)
 for(let [i,k] of ['six','danger'].entries())for(let j=0;j<2;j++){
  const x=22+760*i+j*374
  note((i?'第 99 关':'第 56 关')+'    /    '+(j?'精修后':'改版前模拟'),x,73,18,j?pine:coffee)
  photo(imgs[k][j],x,98,360,640)
 }
 save(full,'full')
 fs.writeFileSync(path.join(out,'data.js'),'window.B30='+JSON.stringify({scenes,groups,sizesOut})+'\n')
 fs.writeFileSync(path.join(out,'geometry.json'),JSON.stringify({checks,...summary,measurements:sizes.length,overflows},null,2))
 console.log(summary)
}
build().catch(e=>{console.error(e);process.exitCode=1})
