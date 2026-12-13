'use strict'
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {root,out,src,png}=require('./base.cjs')
const layouts=require('./layouts.json'),im={}
const b04=src('../../../B04/v0.0.1')
const scripts=['source/slot','belt/belt','meter/meter','reward/ticket','seal/pack']
 .map(n=>path.join(b04,n+'.js')).concat(['weigh/device','returns/device','scan/parcel','fragile/parcel','large/parcel','urgent/parcel'].map(n=>src('../../../B05/v0.0.1/'+n+'.js')))
scripts.push(src('../fresh/market/source/sign.js'),src('daily/source/card.js'),src('relax/source/card.js'))
const b01=src('../../../B01/v0.0.1')
const refs={mainButton:path.join(b01,'mobile/parts/button.png'),play:path.join(b01,'png/parts/play.png'),
 altButton:path.join(b01,'foundation/png/secondary_up.png'),downButton:path.join(b01,'foundation/png/secondary_down.png'),
 contact:path.join(b01,'foundation/lighting/png/contact.png'),hover:path.join(b01,'foundation/lighting/png/hover.png'),
 foodPaper:src('../parts/paper_food.png')}
for(const k of ['scrim','frame','rivet','toast'])refs['board_'+k]=path.join(b01,'foundation/png/'+k+'.png')
for(const k of ['check','check_cream','retry','back','next','lock'])refs[k]=path.join(b01,'foundation/icons/png/'+k+'.png')
for(const theme of ['region','promo','fresh','night','mega']){
 refs['badge_'+theme]=src('badges/mobile/'+theme+'.png')
 if(theme==='region'){
  for(let i=0;i<2;i++)refs['regionParcel'+i]=src('../../../B03/v0.0.1/packages/region_'+i+'.png')
  continue
 }
 const folder=src(({promo:'..',fresh:'../fresh/market',night:'../night',mega:'../mega'})[theme])
 const parts=require(path.join(folder,'source/parts.json'))
 for(const [i,r]of parts.sources.slice(0,4).entries()){
  refs[theme+'Symbol'+i]=path.resolve(folder,r.icon)
  refs[theme+'Plaque'+i]=path.resolve(folder,r.plaque||r.base)
  if(theme==='promo')refs[theme+'Parcel'+i]=path.join(folder,r.testPackage)
 }
 for(const [i,r]of (parts.items||[]).slice(0,16).entries())refs[theme+'Parcel'+i]=path.join(folder,'packages',r.key+'.png')
}
for(const script of scripts){
 for(const [k,p]of Object.entries(require(script).files)){
  if(/^(scanZone|fragZone|bigFace)/.test(k))continue
  const file=path.resolve(path.dirname(script),p)
  if(refs[k]&&refs[k]!==file)throw Error('duplicate '+k)
  refs[k]=file
 }
}
for(const list of Object.values(layouts))for(const {plate}of list)refs[plate]=src('plates/'+plate+'.webp')
const fx=require('./scene.js')
async function load(){
 await Promise.all(Object.entries(refs).map(async([k,p])=>{im[k]=await loadImage(fs.readFileSync(p))}))
 fx.prepare(im,createCanvas)
}
function frame(o,id,t,reduced=false,scale=1,c=createCanvas(o.W*scale,o.H*scale),live={}){
 const g=c.getContext('2d')
 g.setTransform(scale,0,0,scale,0,0)
 return {c,...fx.render(g,im,o,id,t,reduced,live)}
}
async function html(){
 const imgs={},keys={},cache=new Map(),read=p=>fs.readFileSync(p,'utf8')
 for(const [k,file] of Object.entries(refs)){
  if(!cache.has(file)){
   const bytes=file.endsWith('.webp')?fs.readFileSync(file):await sharp(file).resize({width:540,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
   imgs[k]='data:image/webp;base64,'+bytes.toString('base64')
   cache.set(file,k)
  }
  keys[k]=cache.get(file)
 }
 const data=JSON.stringify({layouts,imgs,keys}).replaceAll('<','\\u003c')
 const modules=[...scripts,...['motion','playback'].map(n=>path.join(b04,'buttons/source/'+n+'.js')),src('source/scene.js'),src('source/view.js')]
 const code=modules.map(p=>'(function(){\n'+read(p)+'\n})();').join('\n')
 out('index.html',read(src('source/page.html')).replace('__DATA__',()=>data).replace('__CODE__',()=>code))
 console.log(Object.keys(imgs).length,'images',fs.statSync(src('index.html')).size,'bytes')
}
module.exports={load,frame,fx,layouts,src,out,png,root,im,createCanvas,html}
if(require.main===module)html().catch(e=>{console.error(e);process.exitCode=1})
