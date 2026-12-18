'use strict'
// 独立评审用。在仓库根执行 node <目录>/build.cjs <sample.cjs 的临时目录>。
// 轨道坐标取样自 309cb7b。带面、轮轴和包裹共用行程，图集仅供读取。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const frames=require(path.resolve('assets/resources/clay/frames.json'))
const folder=process.argv[2],out=__dirname,parts={},atlas={},stages={}
const modes=['normal','rush','stop','danger'],names=['运行','加速','停带','危险']
const pine='#104d41',cream='#fff6df',ink='#412b23'
function sheet(w,h,fn){
 const c=createCanvas(Math.round(w),Math.round(h)),g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 if(fn)fn(g)
 return c
}
function write(name,c){fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'))}
function fill(g,x,y,w,h,r,c){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()
}
function grad(g,y,h,...colors){
 const p=g.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p
}
function line(g,pts,c,w){
 g.beginPath();for(const [x,y]of pts)g.lineTo(x,y)
 g.lineCap=g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c;g.stroke()
}
function txt(g,t,x,y,s,c,align='center'){
 g.font='bold '+s+'px "Hiragino Sans GB","Noto Sans CJK SC",sans-serif';g.textAlign=align;g.textBaseline='middle'
 g.fillStyle=c;g.fillText(t,x,y)
}
function shadow(g,depth,fn){
 g.save()
 const k=g.getTransform().a
 g.shadowOffsetY=k*depth;g.shadowBlur=k*depth*1.35;g.shadowColor='#311a1c65'
 fn();g.restore()
}
function at(g,item,x,y,w,h=w){g.drawImage(item,x-w/2,y-h/2,w,h)}
async function init(){
 GlobalFonts.registerFromPath(path.resolve('assets/resources/clay/round.ttf'),'GameRound')
 fs.mkdirSync(path.join(out,'parts'),{recursive:true})
 if(process.argv.includes('--mould')){
   Object.assign(parts,require('./parts.cjs')())
   for(const [id,pic] of Object.entries(parts))write('parts/'+id,pic)
 }else for(const file of fs.readdirSync(path.join(out,'parts')).filter(n=>n.endsWith('.png')))
   parts[file.slice(0,-4)]=await loadImage(path.join(out,'parts',file))
 for(const key of [...modes,'single']){
   const m=JSON.parse(fs.readFileSync(path.join(folder,key+'.json')))
   stages[key]={...m,base:await loadImage(path.join(folder,key+'-stage.png')),old:await loadImage(path.join(folder,key+'-before.png'))}
   if(!atlas[m.theme])atlas[m.theme]=await loadImage(atlasPath(m.theme))
   if(key!=='single')stages[key].strip=await loadImage(path.join(folder,'old-'+key+'.png'))
 }
 assert(stages.rush.rush)
}
function rail(g,W,top,h,mode,d=0){
 const stop=mode==='stop',rush=mode==='rush',danger=mode==='danger'
 g.save();g.translate(0,top);g.scale(h,h)
 const w=W/h,step=.47
 // 侧面为三层搪瓷，履板与嵌槽分开，保持物件原中心线。
 const coat=grad(g,-.01,.98,'#ecffce','#87cdad','#458e7f','#295859')
 shadow(g,.042,()=>fill(g,.31,.01,w-.68,.94,.23,'#204842'))
 fill(g,.3,-.012,w-.66,.915,.19,coat)
 fill(g,.31,.055,w-.73,.636,.12,'#264551')
 g.save();g.beginPath();g.rect(.42,.10,w-.92,.55);g.clip()
 fill(g,0,.08,w,.58,0,'#344962')
 g.transform(1,0,-.157,1,.06,0)
 for(let x=.38-(d/h)%step;x<w;x+=step)g.drawImage(parts.tread,x,.085,step+.002,.582)
 g.restore()
 g.save();g.beginPath();g.rect(.877,.1,w-1.89,.54);g.clip()
 for(let x=1.32-(d%83)/h;x<w;x+=83/h){
   for(const u of [x,x+.136]){
     const draw=(y,c)=>line(g,[[u+.05,y-.094],[u-.041,y],[u+.05,y+.094]],c,.068)
     draw(.402,'#3846568a');draw(.372,rush?'#ffcb60':stop?'#d7ffff':'#fff4cf')
   }
 }
 g.restore()
 fill(g,.4,.605,w-.92,.307,.1,grad(g,.605,.309,'#dff8cf','#93d3ad','#5a9f89','#2a6965'))
 fill(g,.49,.682,w-1.14,.16,.077,grad(g,.682,.16,'#275454','#498074','#4c857b'))
 const left=1.045,right=w-1.22,N=Math.max(3,Math.round((right-left)/.8))
 for(let i=0;i<=N;i++){
   const x=left+(right-left)*i/N
   at(g,parts.hub,x,.76,.265)
   g.save();g.translate(x,.76);g.rotate(-d/(.105*h)-.56)
   fill(g,-.061,-.016,.122,.032,.016,'#7e4224');g.restore()
 }
 const nw=Math.min(1.035,54/h),ew=.88
 shadow(g,.038,()=>{
   g.drawImage(danger?parts.alarm:parts.outlet,.023,-.02,ew,1.01)
   g.drawImage(stop?parts.stop:rush?parts.boost:parts.inlet,w-nw-.033,-.187,nw,1.16)
 })
 g.restore()
}
function parcel(g,theme,obj,x=obj.x){
 const [u,v,sw,sh]=frames[theme][obj.name]
 g.drawImage(atlas[theme],u,v,sw,sh,x-obj.w/2,obj.y-obj.h/2,obj.w,obj.h)
}
function machine(g,dev,progress=0,angle=0){
 const {x,y,w,h,name}=dev,bin=name==='returnBin'
 const W=w*.33,H=h-8,s=Math.min(w*.302,h*.865)
 const cx=x+.18*w,cy=y+.46*h
 at(g,bin?parts.lilac:parts.sky,cx,cy,W,H)
 g.save();g.translate(cx,cy);g.scale(s/256,s/256)
 if(!bin){
   at(g,parts.scale,0,0,256)
   g.save();g.translate(0,13);g.rotate(-.74+1.67*progress)
   at(g,parts.needle,0,-13,256);g.restore()
   at(g,parts.pan,0,progress>0?14:0,256)
 }else{
   at(g,parts.bin,0,0,256)
   g.translate(-115,-60);g.rotate(-angle);at(g,parts.lid,115,60,256)
 }
 g.restore()
}
function stage(m){
 const {base,w,h,centers,rail:r,mode,devices,items,theme}=m
 assert.equal(base.width,2*w);assert.equal(base.height,2*h)
 if(centers.length===2)assert(centers[1]-centers[0]>r*1.17)
 return sheet(w*2,h*2,g=>{
   g.drawImage(base,0,0);g.scale(2,2)
   for(const y of centers)rail(g,w,y-r/2,r,mode)
   for(const o of items)parcel(g,theme,o)
   for(const q of devices)machine(g,q)
 })
}
function header(g,w,title,note){
 fill(g,0,0,w,94,0,pine)
 fill(g,30,23,100,49,14,'#ffce77')
 txt(g,'B42',80,46,30,ink)
 txt(g,title,152,46,33,cream,'left')
 txt(g,note,w-33,47,23,'#e9f5d9','right')
}
function compare(m){
 const {w,h,old,mode,id}=m,c=stage(m)
 const W=4*w+88
 write('compare-'+mode,sheet(W,2*h+186,g=>{
   fill(g,0,0,W,2*h+186,0,'#f7eedc')
   header(g,W,'第 '+id+' 关   /   '+(mode==='single'?'单带':names[modes.indexOf(mode)]+' · 双带'),w+' × '+h+'   /   同场景离线对照')
   for(const [i,img]of [old,c].entries()){
     const x=30+i*(2*w+28)
     txt(g,i?'改版后':'改版前',x+w,129,30,i?pine:'#72503d')
     g.drawImage(img,x,162)
   }
 }))
}
async function boards(){
 const m=stages.normal,front=stage(m)
 const width=1460,height=1002
 const poster=sheet(width,height,g=>{
   fill(g,0,0,width,height,0,'#f8efdd')
   header(g,width,'传送带与分拣设备','R01   /   离线材质校样')
   const a=160,b=814,bw=624
   for(const [x,name,color] of [[a,'改版前','#735340'],[b,'改版后',pine]])txt(g,name,x+bw/2,137,32,color)
   const y0=Math.floor((m.centers[0]-m.rail*.76)*2)
   modes.forEach((mode,i)=>{
     const y=180+i*154,bh=stages[mode].strip.height*.8
     fill(g,18,y-9,width-36,bh+18,22,'#fffcf5')
     const t=sheet(780,stages[mode].strip.height,s=>{
       s.drawImage(m.base,0,-y0)
       s.scale(2,2);rail(s,390,m.centers[0]-m.rail/2-y0/2,m.rail,mode)
     })
     txt(g,names[i],87,y+bh/2,31,[pine,'#97511d','#265883','#a2322a'][i])
     for(const [x,im]of [[a,stages[mode].strip],[b,t]]){
       g.save();g.beginPath();g.roundRect(x,y,bw,bh,14);g.clip();g.drawImage(im,x,y,bw,bh);g.restore()
     }
   })
   const y=796
   fill(g,18,y-9,width-36,142,22,'#fffcf5')
   txt(g,'设备',87,y+61,31,ink)
   for(const [x,pic] of [[a,m.old],[b,front]]){
     g.save();g.beginPath();g.roundRect(x,y,bw,122,14);g.clip()
     g.drawImage(pic,0,1244,780,139,x,y+6,bw,111);g.restore()
   }
   txt(g,'左侧落件口    /    右侧进件口',width/2,965,23,'#65513b')
 })
 write('overview',poster)
 if(!process.argv.includes('--motion'))return
 // 离线机械演示使用固定时长分段，暂停时保持累计行程和轮轴相位。
 const sharp=require('sharp'),W=780,H=202,frames=[],fps=25
 let d=0
 for(let i=0;i<150;i++){
   const k=Math.floor(i/38),mode=modes[k]
   const c=sheet(W,H,g=>{
     fill(g,0,0,W,H,0,'#f9f0de')
     for(let j=0;j<4;j++){
       const cx=117+j*182
       if(j===k)fill(g,cx-70,8,140,45,22,[pine,'#954816','#295a78','#a22820'][j])
       txt(g,names[j],cx,29,25,k===j?'white':'#795f4d')
     }
     g.scale(2,2)
     rail(g,390,42,51,mode,d)
   })
   frames.push(Buffer.from(c.getContext('2d').getImageData(0,0,W,H).data.buffer))
   d+=[49,87,0,49][k]/fps
 }
 assert(frames[76].equals(frames[113]))
 await sharp(Buffer.concat(frames),{raw:{width:W,height:H*frames.length,channels:4,pageHeight:H}})
   .gif({delay:frames.map(()=>40),loop:0,effort:3,dither:.2}).toFile(path.join(out,'motion.gif'))
 const {delay}=await sharp(path.join(out,'motion.gif'),{animated:true}).metadata()
 assert.equal(delay.reduce((a,b)=>a+b,0),6000)
 assert(Math.max(...delay)>=1500)
 console.log('duration: 6000, stop:',Math.max(...delay))
}

;(async()=>{await init();for(const m of Object.values(stages))compare(m);await boards()})().catch(e=>{console.error(e);process.exitCode=1})
