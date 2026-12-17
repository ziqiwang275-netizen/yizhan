'use strict'
// 仓库根目录运行。把 B32 绘制步骤在内存中分为窗外、木柜和不受环境光影响的分拣件。
const {art,clock}=require('./setup.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp'),Module=require('node:module')
const file=require.resolve('../../B32/r01/render.cjs'),tmp=new Module(file,module)
tmp.filename=file;tmp.paths=Module._nodeModulePaths(path.dirname(file))
let src=fs.readFileSync(file,'utf8')
function change(a,b){assert(src.includes(a),a);src=src.replace(a,b)}
change("wood(0,H)","if(!a.room)wood(0,H)")
change("draw('street',0,0,W,tab+70)","if(!a.room){draw('street',0,0,W,tab+70)")
change("wood(tab-7,H-tab+8)","wood(tab-7,H-tab+8)}else light38.back(ctx,images,frames,a,cfg,tab)")
change("outline(5,y+2,W-10,height-7,r,","if(a.room)light38.bezel(ctx,a,5,y+2,W-10,height-7,r);outline(5,y+2,W-10,height-7,r,")
change("woodPiece(c.x,bottom-bar*.82,c.w+.5,bar+.4)","if(a.room)light38.well(ctx,a,c.x,bottom-row,c.w,row);woodPiece(c.x,bottom-bar*.82,c.w+.5,bar+.4)")
change("center('box_shadow',x,cy+w*.37,w*1.15,w*.18)","center('box_shadow',x+(a.room?1:0),cy+w*.37,w*1.15,w*.18)")
change("center('box_shadow',m,bottom-.4","center('box_shadow',m+(a.room?.7:0),bottom-.4")
change("draw('desk_left',6,y-2,short?52:65)","light38.achai(ctx,a,cfg,y,h)")
change("soft(tag(a),9+lw/2,t,busy?16:18,pine,.018,lw-5)",`if(a.room){
   ctx.drawImage(light38.badges[a.room],13,ty+3,25,25)
   soft(a.test?'试光':tag(a),9+lw/2+13,t,16,pine,.015,lw-30)
  }else soft(tag(a),9+lw/2,t,busy?16:18,pine,.018,lw-5)`)
change("a.theme==='region'?'满列自动打包':'按商品归类'","a.test?'同件同格':a.theme==='region'?'满列自动打包':'按商品归类'")
change("cap(W*.75-70,y+h/2-21,140,42);soft('第 '+a.level+' 关   ·   大促'","cap(W*.75-70,y+h/2-21,140,42);soft('第 '+a.level+' 关   ·   '+(a.theme==='fresh'?'鲜活':'大促')")
change('ctx.translate(x,y);ctx.scale(w/100,w/100)','if(current.probes)current.probes.push([x,y,w,k,i,j]);ctx.translate(x,y);ctx.scale(w/100,w/100)')
change('return {c,events}','return {c,events,z}')
tmp._compile(src,file)
const stage=tmp.exports
const {Game}=require(path.resolve('assets/scripts/core/game.ts')),{getLevel}=require(path.resolve('assets/scripts/core/levels.ts'))
const {categoryZoneFor}=require(path.resolve('assets/scripts/core/categories.ts'))
const {keys,themes}=Room38,frames=require(path.resolve('assets/resources/clay/frames.json'))
require('../../B35/r01/boards.cjs')
const actor={},badges={},files={},screens={},samples={},dir=__dirname
const save=(key,v)=>fs.writeFileSync(path.join(dir,key),v)
const asset=(k,f)=>files[k]=path.relative(dir,f)
const local=(k,c)=>{files[k]='art/'+k+'.png';save(files[k],c.toBuffer('image/png'))}
const tone={
 region:['#efaf5308','#b06e3614','#ffe3980c','#bdecad16'],
 promo:['#f8922630','#bc502622','#ffe59617','#ffaa4c36'],
 fresh:['#399aaf28','#396e7e2a','#b9fcf31e','#24baa627'],
 night:['#2a285c78','#3f285658','#ffcf7416','#3c32765c'],
 mega:['#35639747','#234f783d','#fff8ca12','#598bbc45']
}
function fill(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
globalThis.light38={
 badges,
 achai(g,a,cfg,y,h){
  const W=Math.min(cfg.H===640?58:70,(h+10)*950/824)
  const s=Act.sample(a.critical?'alarm':'look',a.critical?380:540,true)
  Rig35.desk(g,actor,{x:W*.58,bottom:y+h+2,w:W,h:W*824/950,pose:s.pose})
 },
 back(g,im,F,a,cfg,tab){
  const {W,H,inset,nav}=cfg,k=a.room
  const atlas=(part,x,y,w,h)=>g.drawImage(im[k],...F[k][part].slice(0,4),x,y,w,h)
  atlas('window',0,0,W,tab+5)
  atlas('worktop',0,tab-7,W,H-tab+8)
  const v=g.createLinearGradient(0,0,W,0)
  v.addColorStop(0,tone[k][3]);v.addColorStop(.25,'#ffdf9900');v.addColorStop(.7,'#ffc88100');v.addColorStop(1,tone[k][0])
  fill(g,0,tab-7,W,H-tab+7,v)
  // 上窗由 window.js 逐帧重绘，胶囊与关号仍在其前。
  g.clearRect(0,0,W,inset+8)
 },
 bezel(g,a,x,y,w,h,r){
  g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip()
  const c=tone[a.room],v=g.createLinearGradient(x,y,w*.95,y+h*.6)
  v.addColorStop(0,c[2]);v.addColorStop(.72,c[3]);v.addColorStop(1,c[0]);fill(g,x,y,w,h,v);g.restore()
 },
 well(g,a,x,y,w,h){
  const c=tone[a.room],v=g.createLinearGradient(x,y,x+w*.23,y+h)
  v.addColorStop(0,c[0]);v.addColorStop(.63,c[1]);v.addColorStop(1,c[2])
  fill(g,x,y,w+.2,h,v)
 }
}
function mock(lv,critical=false,test=false){
 const l=getLevel(lv),g=new Game(l,19,'challenge'),n=l.zones,rows=g.slotsPerZone,theme=l.sortTheme
 const cols=g.zones.map((z,i)=>{
  const label=categoryZoneFor(theme,i),items=z.items.map(v=>({kind:'normal',size:1,variant:Math.max(0,label.items.findIndex(o=>o.name===v.itemName))}))
  if(critical||test){
   if(test)items.length=0
   const count=test?[2,3,1,2,1,2][i]:rows-1-i%3
   while(items.length<count)items.push({kind:'normal',size:1,variant:(i+items.length)%4})
   if(test&&i===1)items[0].variant=0
  }
  return {name:label.name+(theme==='region'?'区':''),items,used:items.length,free:rows-items.length}
 })
 const pkg=(zone,variant=0,kind='normal')=>({kind,zone,variant})
 const double=g.beltCount===2,urgent=critical&&lv>=33
 const lanes=critical?[[pkg(0,0,urgent?'urgent':'normal'),pkg(1,1)]]:[[pkg(1,0)]]
 if(double)lanes.push(critical?[pkg(2,2),pkg(3,1)]:[pkg(0,1)])
 if(test)lanes[0]=[pkg(1),pkg(3,1)]
 const a={key:String(lv),mode:'challenge',level:lv,theme,n,rows,cols,lanes,double,target:l.targetScore,
  scale:g.hasOverweight,bin:g.hasReturn,score:critical?Math.round(.74*l.targetScore):0,combo:critical?18:0,chain:0,
  clock:(critical?8:l.duration)+'s',last:critical,over:critical?g.overflowLimit-1:0,limit:g.overflowLimit,critical,hot:critical,
  urgent:urgent?[1]:[],stop:0,flow:0,noFail:g.noFail,hover:-1,test,room:theme}
 assert(!critical||!a.noFail)
 if(lv===99&&!critical)assert.deepEqual(cols.map(c=>c.used),[5,5,0,0,0,0])
 return a
}
async function build(){
 await stage.prepare()
 for(const name of 'tail shirt ear_l ear_r face muzzle paw_l paw_r eye'.split(' '))actor[name]=await loadImage(path.resolve(dir,B35.files[name]))
 for(const k of keys)badges[k]=await loadImage(art+'/B06/v0.0.1/modes/badges/mobile/'+k+'.png')
 for(const k of ['leaves','van','street'])asset(k,art+'/B02/v0.0.1/scene/'+k+(k==='street'?'.webp':'.png'))
 asset('flowers',art+'/B02/v0.0.1/tokens/png/flowers.png')
 for(const k of ['stack','reels'])asset(k,art+'/B06/v0.0.1/afternoon/parts/'+k+'.png')
 for(const k of ['lamp0','lamp1','clamp','tote'])asset(k,clock+'phase3/under/'+k+'.webp')
 asset('picker',art+'/B06/v0.0.1/mega/signs/png/picker.png')
 const clips={promo:{promoView:'window',promoShade:'canopy'},fresh:{freshSky:'transom',freshShade:'canopy',freshDisplay:'display'},night:{nightSky:'transom',wheel:'wheel',nightShade:'canopy'},mega:{megaSky:'transom',baskets:'baskets'}}
 for(const [k,cut] of Object.entries(clips)){
  const a=await loadImage('assets/resources/clay/'+k+'/'+k+'.png')
  for(const [name,part] of Object.entries(cut)){
   const [x,y,w,h]=frames[k][part],c=createCanvas(w,h)
   c.getContext('2d').drawImage(a,x,y,w,h,0,0,w,h);local(name,c)
  }
 }
 const levels=[1,2,8,24,33,41,42,51,56,72,78,99]
 for(const lv of levels)samples['lv'+lv]=mock(lv)
 for(const k of keys){
  samples[k+'Busy']=mock(themes[k][2],true)
  samples[k+'Light']={...mock(56,false,true),room:k}
 }
 const probe={},before={}
 for(const win of stage.windows){
  const {id,W,H,inset,bottom,dy,wx}=win
  screens[id]={W,H,inset,bottom,dy,wx,...stage.layouts[H]}
  for(const [key,a] of Object.entries(samples)){
   const probes=[],{c}=stage.scene({...a,probes},win,true,2),name=id+key
   probe[name]=probes
   files[name]='art/'+name+'.webp'
   // 同件试光图使用无损编码，避免把 WebP 量化误差当成光照变化。
   if(a.test)await sharp(c.toBuffer('image/png')).webp({lossless:true,effort:2}).toFile(path.join(dir,files[name]))
   else save(files[name],c.toBuffer('image/webp',93))
   if(id==='390x845'&&key.endsWith('Busy')){
    const b=stage.scene({...a,room:null},win,true,2).c
    before[key]='art/before-'+a.theme+'.webp';save(before[key],b.toBuffer('image/webp',93))
   }
  }
  console.log(id,stage.overflows.length)
 }
 const cases=Object.fromEntries(Object.entries(samples).map(([k,a])=>[k,{theme:a.room,level:a.level,cols:a.n,rows:a.rows,belts:a.lanes.length,scale:a.scale,bin:a.bin,pressure:a.critical,stock:a.cols.map(c=>c.used)}]))
 save('data.js','globalThis.B38='+JSON.stringify({screens,cases,files,before,levels,probe})+'\n')
 console.log('wide',stage.overflows.slice(0,5))
}
build()
