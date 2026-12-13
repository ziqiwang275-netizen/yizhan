'use strict'
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {root,out,src,b04,b03,files}=require('./plates.cjs')
const layouts=require('./layouts.json'),im={}
const cues=require('./cues.json')
globalThis.CueSheet=cues
const scripts=['source/slot','belt/belt','meter/meter','reward/ticket','seal/pack','actor/shift']
 .map(n=>path.join(b04,n+'.js')).concat(['crown/art','crew/art','weigh/device','returns/device','urgent/parcel','fragile/parcel','scan/parcel'].map(n=>src('../'+n+'.js')))
scripts.push(path.join(b03,'source/breath.js'),src('source/story.js'),src('source/ui.js'))
const {tile}=require('../../../../shared/v0.0.1/clay.cjs')
const refs={
 breathClay:path.join(b03,'props/breath_clay.png'),
 scrim:src('../../../B01/v0.0.1/foundation/png/scrim.png'),
 primary:src('../../../B01/v0.0.1/mobile/parts/button.png'),
 slip:src('../../../B07/v0.0.1/dialogs/mobile/slip.webp'),
 quiet:src('../../../B07/v0.0.1/dialogs/mobile/quiet.webp')
}
// Generate the same clay faces as the static dock. Keep the phone viewer self-contained.
for(const [name,tone]of Object.entries({clearClay:'apricot',helperClay:'mint',spentClay:'grey'})){
 refs[name]=tile(tone,104,70,18).toBuffer('image/png')
}
const bytesOf=p=>Buffer.isBuffer(p)?p:fs.readFileSync(p)
refs.large=src('../large/png/single_2.png')
for(const script of scripts){
 if(script===src('../crew/art.js'))globalThis.CrewFX=require(script)
 for(const [k,p]of Object.entries(require(script).files||{})){
  const file=path.resolve(path.dirname(script),p)
  if(refs[k]&&refs[k]!==file)throw Error('duplicate '+k)
  refs[k]=file
 }
}
for(const key of ['contact','hover'])refs[key]=src('../../../B01/v0.0.1/foundation/lighting/png/'+key+'.png')
for(const [name,list]of Object.entries(layouts))for(const {id}of list)refs[name+id]=files(name,id)
const promo=require('../../../../B06/v0.0.1/source/parts.json').sources
for(const [i,part]of promo.slice(0,4).entries())refs['promo'+i]=src('../../../B06/v0.0.1/'+part.testPackage)
for(let i=0;i<5;i++)refs['fresh'+i]=path.join(b03,'packages/fresh_'+i+'.png')
for(const k of ['breath','helper','clear'])refs['prop'+k]=path.join(b03,'props/'+k+'.png')
for(const k of ['lock','video','check','error'])refs[k]=src('../../../B01/v0.0.1/foundation/icons/png/'+k+'.png')
for(let j=0;j<3;j++)refs['bare'+j]=src('../fragile/png/bare_'+j+'.png')
const fx=require('./scene.js')
async function load(){
 await Promise.all(Object.entries(refs).map(async([k,p])=>{im[k]=await loadImage(bytesOf(p))}))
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
  const bytes=typeof file==='string'&&file.endsWith('.webp')?bytesOf(file):await sharp(bytesOf(file)).resize({width:/^(cr|crew)/.test(k)?1024:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  imgs[k]='data:image/webp;base64,'+bytes.toString('base64')
 }
 const data=JSON.stringify({layouts,imgs,cues}).replaceAll('<','\\u003c')
 const modules=[...scripts,...['motion','playback'].map(n=>path.join(b04,'buttons/source/'+n+'.js')),src('source/scene.js'),src('source/view.js')]
 const code='globalThis.CueSheet=DATA.cues;\n'+modules.map(p=>'(function(){\n'+read(p)+'\n})();').join('\n')
 out('index.html',read(src('source/page.html')).replace('__DATA__',()=>data).replace('__CODE__',()=>code))
 console.log(Object.keys(imgs).length,'images',fs.statSync(src('index.html')).size,'bytes')
}
module.exports={load,frame,fx,layouts,src,out,png,root,im,createCanvas,html}
if(require.main===module)html().catch(e=>{console.error(e);process.exitCode=1})
