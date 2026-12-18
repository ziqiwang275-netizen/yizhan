'use strict'
// 从仓库根执行 node <本目录>/build.cjs <sample.cjs 输出的临时目录>。
// 只用独立画布。旧版取图集已出图层，新版复用 B05、B06 的软陶源件。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const root=path.resolve('art-review'), batch=n=>path.join(root,'B0'+n,'v0.0.1')
const {letter}=require(path.join(root,'shared/v0.0.1/clay.cjs'))
const frames=require(path.resolve('assets/resources/clay/frames.json'))
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const src=process.argv[2],out=__dirname
const file=(name,c)=>fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'))
const part=(n,f)=>loadImage(path.join(batch(n),f+'.png'))
function sheet(w,h,draw){
 const c=createCanvas(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high'
 if(draw)draw(g)
 return c
}
function rect(g,x,y,w,h,r,c){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
function fit(g,p,x,y,w,h=w){
 const s=Math.min(w/p.width,h/p.height),u=p.width*s,v=p.height*s
 g.drawImage(p,x-u/2,y-v/2,u,v)
}
function shade(g,dy,f){
 g.save();g.shadowColor='#51220950';g.shadowOffsetY=dy;g.shadowBlur=dy*1.45;f();g.restore()
}
const art={},catalog={},tex={}
function sprite(theme,key){
 const [x,y,w,h]=frames[theme][key]
 return sheet(w,h,g=>g.drawImage(tex[theme],x,y,w,h,0,0,w,h))
}
async function init(){
 assert(GlobalFonts.registerFromPath(path.resolve('assets/resources/clay/round.ttf'),'GameRound'))
 for(const key of ['common','region','promo','fresh','night','mega'])tex[key]=await loadImage(atlasPath(key))
 for(const [theme,dir] of Object.entries({fresh:'fresh/market',night:'night',mega:'mega'})){
   const folder=path.join(batch(6),dir),count=[0,0,0,0,0,0]
   for(const it of require(path.join(folder,'source/parts.json')).items){
     const key=theme+'/box_'+it.zone+'_'+count[it.zone]++
     catalog[key]={name:it.name,image:await loadImage(path.join(folder,it.dir,'png',it.key+'.png'))}
   }
 }
 for(const [i,key]of ['beauty','food','digital','clothing','gift'].entries()){
   catalog['promo/box_'+i+'_0']={name:['美妆','食品','数码','服饰','礼盒'][i],image:await part(6,'goods/png/'+key)}
 }
 for(const [i,name]of [...'东西南北'].entries())catalog['region/box_'+i+'_0']={name,dir:i}
 const mapping=fs.readFileSync(path.join(out,'../../B32/r01/mapping.csv'),'utf8').trim().split(/\r?\n/).slice(1)
 assert.equal(mapping.length,81)
 for(const row of mapping){
   const [,,,name,atlas,key]=row.split(','),theme=path.basename(atlas,'.png')
   assert(frames[theme][key]);assert.equal(catalog[theme+'/'+key].name+(theme==='region'?'区':''),name)
 }

 const b41=path.resolve(out,'../../B41/r01/parts')
 art.bag=await loadImage(path.join(b41,'return_pouch.png'))
 art.labels=await loadImage(path.join(b41,'faces.png'))
 art.map=require(path.join(b41,'faces.json'))
 art.shell=sprite('common','rack_shell')
 fs.mkdirSync(path.join(out,'parts'),{recursive:true})
 if(process.argv.includes('--mould')){
    Object.assign(art,require('./parts.cjs')())
    for(const [key,c] of Object.entries(art))if(!['bag','labels','map','shell'].includes(key))file('parts/'+key,c)
 }else for(const k of ['dumpling','medicine','movie','carton','ticket','corners','sleeve','cup','check','large','weight','dial','mask','gift','star'])
   art[k]=await loadImage(path.join(out,'parts',k+'.png'))
}
const tints=['#ffd4c5','#cbe7fb','#fbe5a8','#e4d6f5','#cdeedc','#f6d6b2']
const icon=k=>sprite('common',k)
const faceCode=(theme,key,en)=>theme+'/'+key+(theme==='region'&&en?'_en':'')
function tall(theme,key,en){
 const a=art.shell,k=faceCode(theme,key,en),[x,y,w,h]=art.map[k]
 return sheet(256,512,g=>{
  const r=Math.round(a.height*.38),s=r*256/a.width
  for(const [v,b,t,h]of [[0,r,0,s],[r,a.height-2*r,s,512-2*s],[a.height-r,r,512-s,s]])
   g.drawImage(a,0,v,a.width,b,0,t,256,h)
  shade(g,4,()=>g.drawImage(art.labels,x,y,w,h,10,145,236,236))
 })
}
function ticket(g,theme,key,en,heavy){
 const {image:source,name,dir}=catalog[theme+'/'+key],z=Number(key[4])
 const image=({'饺子':art.dumpling,'药剂':art.medicine,'影碟':art.movie})[name]||source
 g.save()
 if(heavy){g.translate(0,1);g.scale(1,.924)}
 shade(g,2,()=>g.drawImage(art.ticket,0,0,256,256))
 for(const x of [45,201])rect(g,x,84,10,116,5,tints[z])
 g.restore()
 const cy=heavy?130:140
 if(image)fit(g,image,128,cy,145,heavy?135:144)
 else if(en){
  g.save();g.font='148px GameRound';g.textAlign='center';g.fillStyle='#472a19'
  g.fillText('EWSN'[dir],128,cy+55);g.restore()
 }else letter(g,name,128,cy,136)
}
function fresh(theme,{kind='normal',wrap=false,key,stored=false},en=false){
 if(kind==='large'&&stored)return tall(theme,key,en)
 return sheet(256,256,g=>{
   const put=k=>g.drawImage(art[k],0,0,256,256)
   if(kind==='return'){fit(g,art.bag,128,128,256);return}
   if(kind==='vip'){put('gift');put('star');return}
   if(!(kind==='fragile'&&wrap))put('carton')
   if(kind==='obscured'){
     shade(g,4,()=>put('mask'))
     return
   }
   if(kind==='large')put('large')
   if(kind==='fragile')put(wrap?'sleeve':'corners')
   if(kind==='overweight')put('weight')
   ticket(g,theme,key,en,kind==='overweight')
   if(kind==='fragile')shade(g,3,()=>put(wrap?'check':'cup'))
   if(kind==='overweight')shade(g,3,()=>put('dial'))
 })
}
// 拆件板按原工程的叠层与相对尺寸复绘，局内左图则由隔离的引擎直接输出。
function baseline(theme,{kind,wrap,key}){
 return sheet(256,256,g=>{
  const layer=(name,x=0,y=0,s=1)=>fit(g,icon(name),128+x*256,128+y*256,256*s)
  if(kind==='obscured'){layer('pkg_covered');rectRim(g,33,74,190,154,26,'#fff5cf',5);return}
  if(kind==='return'){layer('rtnMail');rectRim(g,5,18,246,220,38,'#582e69',6);return}
  if(kind==='vip'){layer('crVIP');return}
  fit(g,sprite(theme,key),128,128,256)
  if(kind==='large'){
    g.drawImage(icon('pkg_straps'),16.64,14,222.72,227.84)
    g.drawImage(icon('bigClasp'),2.56,16.64,250.88,64)
    return
  }
  for(const x of [-.34,.29])rect(g,128+256*x,102,12.8,97,0,tints[+key[4]])
  if(kind==='fragile'){
    layer('fragGuard');layer('pkg_cup',.32,-.29,.34)
    if(wrap){layer('pkg_sleeve');layer('rack_check',-.34,-.26,.27)}
  }
  if(kind==='overweight'){layer('pkg_guard');layer('weighHeavy',-.29,-.24,.47)}
 })
}
function rectRim(g,x,y,w,h,r,c,s){
 g.beginPath();g.roundRect(x,y,w,h,r);g.strokeStyle=c;g.lineWidth=s;g.stroke()
}
const pine='#114f43',ink='#412b20',fog='#f8efdf',white='#fffbf2'
function txt(g,t,x,y,s,c=ink,align='center'){
 g.fillStyle=c;g.font='bold '+s+'px "Hiragino Sans GB","Noto Sans CJK SC",sans-serif'
 g.textBaseline='middle';g.textAlign=align;g.fillText(t,x,y)
}
function board(w,h,title,small,draw){
 return sheet(w,h,g=>{
   rect(g,0,0,w,h,0,fog)
   rect(g,0,0,w,92,0,pine);rect(g,30,22,99,48,14,'#ffcc71')
   txt(g,'B44',80,45,30)
   txt(g,title,154,45,33,white,'left')
   txt(g,small,w-32,46,22,'#e0f6df','right')
   draw(g)
 })
}
const types=[
 ['普通件','normal','box_1_0','面单放大'],
 ['大件','large','box_0_3','绑带外移'],
 ['易碎件','fragile','box_4_0','蓝护角与杯标'],
 ['已加固','fragile','box_4_0','气泡套与绿勾',true],
 ['超重件','overweight','box_5_0','秤标与厚底'],
 ['遮挡件','obscured',null,'扫码后揭面'],
 ['万能件','vip',null,'金冠星章'],
 ['退货件','return',null,'沿用 B41']
]
function overview(){
 file('overview',board(1450,1142,'包裹与特殊状态','R01   /   离线分件对照',g=>{
   for(const x of [22,736]){
    for(const [j,t] of ['改版前','改版后'].entries())txt(g,t,x+312+j*249,131,27,j?pine:'#79563d')
   }
   types.forEach(([name,kind,key,note,wrap],i)=>{
     const o={kind,key,wrap}
     const x=i>=4?736:22,y=168+(i%4)*242
     rect(g,x,y,692,229,23,white)
     rect(g,x+453,y+4,235,221,20,'#e2efdf')
     txt(g,name,x+95,y+89,31)
     txt(g,note,x+95,y+141,22,'#77533d')
     const old=baseline('fresh',o),next=fresh('fresh',o)
     for(const [j,p]of [old,next].entries())shade(g,4,()=>fit(g,p,x+312+j*249,y+115,202))
     rect(g,x+422,y+95,40,40,20,pine)
     g.beginPath();g.moveTo(x+432,y+115);g.lineTo(x+451,y+115);g.moveTo(x+444,y+108);g.lineTo(x+451,y+115);g.lineTo(x+444,y+122)
     g.lineCap=g.lineJoin='round';g.strokeStyle=white;g.lineWidth=3.5;g.stroke()
   })
 }))
}

function sparkle(g,x,y,r){
 g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r*.86,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r*.86,y);g.quadraticCurveTo(x,y,x,y-r);g.fillStyle='#ffdf60';g.fill()
}
function compose(g,m){
 for(const p of m.pieces){
  const {x,y,size:s,kind,stored}=p
  const obj=fresh(m.theme,p,m.en)
  const h=s*((kind==='large'&&stored)?2:1)
  assert(x>=s/2&&x+s/2<=m.w&&y-h/2>=0&&y+h/2<=m.h)
  if(kind==='vip'){
    rectRim(g,x-s*.54,y-s*.54,s*1.08,s*1.08,9,'#ffd04b',1.8)
    sparkle(g,x-s*.53,y-s*.47,4.7);sparkle(g,x+s*.51,y+s*.43,4.3)
  }
  g.drawImage(obj,x-s/2,y-h/2,s,h)
 }
}
const names={zh56:'鲜活归类',zh99:'超级云仓',zh78:'夜市',zh33:'大促',en8:'片区派送'}
async function pair(id){
 const prefix=path.join(src,id),m=JSON.parse(fs.readFileSync(prefix+'.json')),w=m.w*2,h=m.h*2
 const old=await loadImage(prefix+'-before.png'),base=await loadImage(prefix+'-stage.png')
 assert.equal(old.width,w);assert.equal(old.height,h)
 const after=sheet(w,h,g=>{g.drawImage(base,0,0);g.scale(2,2);compose(g,m)})
 file('compare-'+id,board(w*2+108,h+184,'第 '+m.id+' 关   /   '+names[id],m.w+' × '+m.h+'   /   离线对照',g=>{
  for(const [i,img]of [old,after].entries()){
   const x=36+i*(w+36)
   txt(g,i?'改版后':'改版前',x+w/2,127,29,i?pine:'#744d38')
   g.drawImage(img,x,160)
  }
 }))
 return {id,pieces:m.pieces.length,min:Math.min(...m.pieces.map(p=>p.size))}
}
function compareItems(){
 const pairs=[['牛角包','饺子'],['护肤','药剂'],['黑胶','影碟']]
 const id=name=>Object.keys(catalog).find(k=>catalog[k].name===name)
 file('products',board(1104,865,'易混商品对比','封面与轮廓   /   R01',g=>{
  for(const [j,t] of ['改版前','改版后'].entries())txt(g,t,392+454*j,126,27,j?pine:'#77513f')
  for(const [i,names] of pairs.entries()){
   const y=159+i*231
   rect(g,18,y,1068,212,22,white);rect(g,623,y+3,460,206,19,'#dfefdf')
   txt(g,names.join(' / '),112,y+102,23)
   for(const [j,name] of names.entries()){
     const [theme,key]=id(name).split('/')
     const arg={kind:'normal',key}
     const old=baseline(theme,arg),now=fresh(theme,arg)
     for(const [n,p]of [old,now].entries()){
       const cx=298+192*j+454*n
       shade(g,3,()=>fit(g,p,cx,y+86,160))
       fit(g,p,cx-43,y+180,40)
       fit(g,p,cx,y+180,29.5)
       g.save();g.filter='grayscale(100%)';fit(g,p,cx+38,y+180,29.5);g.restore()
     }
   }
  }
  txt(g,'下排依次为 40、29.5 逻辑像素与 29.5 灰度样本',552,840,20,'#694e3a')
 }))
}
function catalogSheet(){
 const groups=['region','promo','fresh','night','mega']
 const names=['片区','大促','鲜活','夜市','云仓']
 let count=0
 file('catalog',board(1212,1696,'包裹面单一览','81 个箱面   /   4 个英文方向',g=>{
   groups.forEach((theme,i)=>{
     const keys=Object.keys(catalog).filter(k=>k.startsWith(theme+'/'))
     count+=keys.length
     if(!i)keys.push(...keys)
     const y=[123,266,409,838,1267][i]
     txt(g,names[i],63,y+58,25,pine)
     keys.forEach((id,j)=>{
       const x=180+j%8*127,top=y+Math.floor(j/8)*143
       const en=!i&&j>=4
       const obj=fresh(theme,{key:id.split('/')[1]},en)
       rect(g,x-58,top,116,132,14,white)
       fit(g,obj,x,top+51,100)
       txt(g,en?'EWSN'[j-4]:catalog[id].name,x,top+113,21)
     })
   })
 }))
 assert.equal(count,81)
}
function scanTest(){
 const plain=fresh('fresh',{kind:'obscured',key:'box_0_0'}).toBuffer('image/png')
 for(const tag of Object.keys(catalog)){
   const [theme,key]=tag.split('/')
   assert(fresh(theme,{kind:'obscured',key}).toBuffer('image/png').equals(plain))
 }
}
async function rest(){
 compareItems();catalogSheet();scanTest()
 const checks=[]
 for(const id of Object.keys(names))checks.push(await pair(id))
 console.log(checks)
}

;(async()=>{await init();overview();await rest()})().catch(e=>{console.error(e);process.exitCode=1})
