'use strict'
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {root,out,src,b04,b03}=require('./plates.cjs')
const layouts=require('./layouts.json'),im={}
const scripts=['source/slot','belt/belt','meter/meter','reward/ticket']
 .map(n=>path.join(b04,n+'.js')).concat(['weigh/device','returns/device','urgent/parcel'].map(n=>src('../'+n+'.js')))
scripts.push(src('source/guide.js'))
const refs={}
for(const script of scripts){
 for(const [k,p]of Object.entries(require(script).files)){
  const file=path.resolve(path.dirname(script),p)
  if(refs[k]&&refs[k]!==file)throw Error('duplicate '+k)
  refs[k]=file
 }
}
for(const key of ['contact','hover'])refs[key]=src('../../../B01/v0.0.1/foundation/lighting/png/'+key+'.png')
for(const [name,list]of Object.entries(layouts))for(const {id}of list)refs[name+id]=src('plates/'+name+id+'.webp')
const promo=require('../../../../B06/v0.0.1/source/parts.json').sources
for(const [i,part]of promo.slice(0,4).entries())refs['promo'+i]=src('../../../B06/v0.0.1/'+part.testPackage)
for(let i=0;i<5;i++)refs['fresh'+i]=path.join(b03,'packages/fresh_'+i+'.png')
refs.buddy=path.join(b03,'actor/small_left.png')
const fx=require('./scene.js')
async function load(){
 await Promise.all(Object.entries(refs).map(async([k,p])=>{im[k]=await loadImage(fs.readFileSync(p))}))
}
function frame(o,id,t,reduced=false,scale=1,c=createCanvas(o.W*scale,o.H*scale),live={}){
 const g=c.getContext('2d')
 g.setTransform(scale,0,0,scale,0,0)
 return {c,...fx.render(g,im,o,id,t,reduced,live)}
}
const png=(key,c)=>out(key+'.png',c.toBuffer('image/png'))
async function html(){
 const imgs={},read=p=>fs.readFileSync(p,'utf8')
 for(const [k,file] of Object.entries(refs)){
  const bytes=file.endsWith('.webp')?fs.readFileSync(file):await sharp(file).resize({width:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  imgs[k]='data:image/webp;base64,'+bytes.toString('base64')
 }
 const data=JSON.stringify({layouts,imgs}).replaceAll('<','\\u003c')
 const modules=[...scripts,...['motion','playback'].map(n=>path.join(b04,'buttons/source/'+n+'.js')),src('source/scene.js'),src('source/view.js')]
 const code=modules.map(p=>'(function(){\n'+read(p)+'\n})();').join('\n')
 out('index.html',read(src('source/page.html')).replace('__DATA__',()=>data).replace('__CODE__',()=>code))
 console.log(Object.keys(imgs).length,'images',fs.statSync(src('index.html')).size,'bytes')
}
module.exports={load,frame,fx,layouts,src,out,png,root,im,createCanvas,html}
if(require.main===module)html().catch(e=>{console.error(e);process.exitCode=1})
