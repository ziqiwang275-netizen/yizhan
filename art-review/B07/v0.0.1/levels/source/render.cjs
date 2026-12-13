'use strict'
const {fs,path,src,out,png,loadImage,createCanvas,root}=require('./base.cjs')
const sharp=require('sharp')
const layouts=require('./layouts.json'),data=require('./data.json'),atlas=require('./atlas.json')
const fx=require('./scene.js'),im={atlas},refs={}
for(const o of layouts){
 refs[o.id]=src('mobile/'+o.id+'.webp')
 for(const theme of new Set(data.chapters.map(c=>c.theme))){
  refs[theme+'_'+o.id]=src('plates/'+theme+'_'+o.id+'.webp')
  refs[theme]=src('../../../B06/v0.0.1/modes/badges/mobile/'+theme+'.png')
 }
}
for(const k of ['S','A','B','C','full','empty'])refs[k]=src('awards/mobile/'+k+'.png')
for(const k of ['flag','lock','crown'])refs[k]=src('marks/mobile/'+k+'.png')
for(const k of ['prev','next','back','check'])refs[k]=src('../../../B01/v0.0.1/foundation/icons/png/'+k+'.png')
refs.clock=src('../../../B02/v0.0.1/tokens/png/clock.png')
async function load(){
 await Promise.all(Object.entries(refs).map(async([k,file])=>{im[k]=await loadImage(fs.readFileSync(file))}))
}
function frame(o,profile,chapter,live={},scale=1,canvas=createCanvas(o.W*scale,o.H*scale)){
 const g=canvas.getContext('2d')
 g.setTransform(scale,0,0,scale,0,0)
 return {c:canvas,...fx.render(g,im,o,data,profile,chapter,live)}
}
async function html(){
 const imgs={}
 for(const [key,file]of Object.entries(refs)){
  const buf=file.endsWith('.webp')?fs.readFileSync(file):await sharp(file).resize({width:160,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  imgs[key]='data:image/webp;base64,'+buf.toString('base64')
 }
 const packed=JSON.stringify({layouts,data,atlas,imgs}).replaceAll('<','\\u003c')
 const files=['../../../B04/v0.0.1/buttons/source/motion','../../../B04/v0.0.1/buttons/source/playback','source/scene','source/view']
 const code=files.map(n=>'(function(){\n'+fs.readFileSync(src(n+'.js'),'utf8')+'\n})();').join('\n')
 out('index.html',fs.readFileSync(src('source/page.html'),'utf8').replace('__DATA__',()=>packed).replace('__CODE__',()=>code))
 console.log(Object.keys(imgs).length,'images,',fs.statSync(src('index.html')).size,'bytes')
}
module.exports={load,frame,layouts,data,root,src,out,png,createCanvas,im,fx,html}
if(require.main===module)html().catch(e=>{console.error(e);process.exitCode=1})
