'use strict'
// 从仓库根目录运行。只在内存中拆分旧版画面，保留所有原稿。
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas')
const art=path.resolve('art-review'),result=require(art+'/B07/v0.0.1/results/source/render.cjs')
const home=require('../../B31/r02/render.cjs'),idle=require(art+'/B02/v0.0.1/actor/idle.js')
const shift=require(art+'/B04/v0.0.1/actor/shift.js')
const write=(k,v)=>fs.writeFileSync(path.join(__dirname,k),v)
const file=require.resolve('../../B32/r01/render.cjs')
const Module=require('node:module'),m=new Module(file,module)
m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file))
const src=fs.readFileSync(file,'utf8')
const desk=src.replace("draw('desk_left',6,y-2,short?52:65);",'')
assert.notEqual(src,desk)
m._compile(desk,file)
const game=m.exports
const {Game}=require(path.resolve('assets/scripts/core/game.ts'))
const {getLevel}=require(path.resolve('assets/scripts/core/levels.ts'))
function gains(critical){
 const a=new Game(getLevel(14),19,'challenge')
 if(critical)a.overflow=a.overflowLimit-1
 for(const [zone,z] of a.zones.entries())z.items=Array.from({length:3},(_,i)=>({id:100+zone*4+i,zone,kind:'normal'}))
 return [0,1,2].map(zone=>{
  a.time=20+.1*zone
  a.belt.push({zone,id:zone+1,kind:'normal',dragging:true,progress:.25,belt:0})
  assert(a.place(zone+1,zone).accepted&&a.packs===zone+1)
  return a.score
 })
}
const windows={},files={},root='../../../../../../art-review/'
function save(key,c){
 files[key]='art/'+key+'.webp';write(files[key],c.toBuffer('image/webp',97))
}
async function build(){
 GlobalFonts.registerFromPath(path.resolve(__dirname,'../../B27/r01/yizhan-round-b27.ttf'),'Microsoft YaHei')
 await home.prepare();await game.prepare();await result.load()
 for(const [k,f] of Object.entries(idle.files))files['home_'+k]=root+'B02/v0.0.1/actor/'+f
 for(const [k,f] of Object.entries(shift.files))files[k]=root+'B04/v0.0.1/actor/'+f
 for(const k of ['parcel','head','cap','dispatch'])files[k]=root+'B07/v0.0.1/results/actor/'+(k==='dispatch'?'slip':k)+'.png'
 files.old='../../../../../../assets/resources/clay/lobby/home.png'
 const frames=require(path.resolve('assets/resources/clay/frames.json')).home
 const atlas=Object.fromEntries(Object.entries(frames).filter(([k])=>k.startsWith('dog_')))
 assert.equal(Object.keys(atlas).length,7)
 for(const win of home.windows){
  const {W:w,H:h,id}=win,L=game.layouts[h],v=home.info[h],short=h===640
  const o=windows[id]={w,h,home:{x:w*.505-v.aw/2,y:v.desk+(short?4:6)-v.aw*.85,w:v.aw},desk:{x:short?36:42,bottom:L.ty-9,w:short?54:68,h:L.ty-L.end-10},safe:[L.end-8,L.ty],results:{}}
  const original=idle.draw
  try{idle.draw=()=>{};save(id+'home',home.render(win,home.byKey.mid))}finally{idle.draw=original}
  o.hud=[L.nav,L.hud];o.belt=[L.single-7-(short?46:62)*.716,(short?46:62)*1.015]
  o.shelf={x:11,y:L.single+(short?57:69),end:L.end-16,w:(w-22)/4}
  for(const k of ['work','alert','full','lesson']){
   const a=structuredClone(game.scenes.find(a=>a.key===(k==='lesson'?'t7':'reveal')))
   if(k==='alert'){a.critical=true;a.over=a.limit-1;a.clock='95s'}
   if(k==='lesson')Object.assign(a.cols[1],{items:structuredClone(game.scenes.find(a=>a.key==='reveal').cols[0].items),used:3,free:1})
   if(k==='full')for(const c of a.cols.slice(1,3))Object.assign(c,{items:a.cols[0].items,used:3,free:1})
   if(k==='work')a.lanes=[[]]
   if(k==='alert'||k==='work'||k==='lesson')Object.assign(a.cols[0],{items:[],used:0,free:4})
   save(id+k,game.scene(a,win,true).c)
  }
  for(const [k,sample] of Object.entries({win:'win',loss:'burst',rest:'relax'})){
   const screen=result.screens.find(v=>v.id===id),s=screen.s
   const c=createCanvas(2*w,2*h),g=c.getContext('2d');g.scale(2,2)
   const info=result.fx.render(g,result.im,screen,result.data[sample],{t:3000,skip:true},{actor:true})
   const {y,header,footer}=info.l,aw=Math.min(112,header*1.14)
   o.results[k]={x:(282-aw/2)*s,y:(y+header-aw*.799)*s,w:aw*s,footer:footer*s,
     stars:info.stars,buttons:info.l.acts.map(b=>b.rect.map(v=>v*s)),left:s*226}
   save(id+k,c)
  }
 }
 write('data.js','globalThis.B35='+JSON.stringify({windows,files,atlas,gains:[gains(false),gains(true)]})+';\n')
}
build()
