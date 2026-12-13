'use strict'
const {fs,path,src,out,png,createCanvas,loadImage}=require('./base.cjs')
const chrome=require('../../station/source/chrome.js'),layouts=require('../../station/source/layouts.json')
const data=require('./data.cjs'),fx=require('./scene.js')
const im={},refs={}
for(const [k,f]of Object.entries(chrome.files))refs[k]=src('../station/source/'+f)
refs.selectedKey=src('../../../B01/v0.0.1/foundation/png/secondary_selected.png')
refs.scrim=src('../../../B01/v0.0.1/foundation/png/scrim.png')
for(const k of ['prev','next','check','lock','close'])refs[k]=src('../../../B01/v0.0.1/foundation/icons/png/'+k+'.png')
for(const e of data.entries)for(const role of ['card','detail','lock'])refs[role+e.id]=src('../book/'+role+'/'+e.id+'.png')
async function load(){
 await Promise.all(Object.entries(refs).map(async([k,path])=>{im[k]=await loadImage(fs.readFileSync(path))}))
}
function frame(o,state={},scale=1,c=createCanvas(o.W*scale,o.H*scale)){
 const g=c.getContext('2d');g.setTransform(scale,0,0,scale,0,0)
 return {c,...fx.render(g,im,o,data,state)}
}
async function html(){
 const imgs={},sharp=require('sharp')
 for(const [k,f]of Object.entries(refs)){
  const b=f.endsWith('.webp')?fs.readFileSync(f):await sharp(f).webp({lossless:true}).toBuffer()
  imgs[k]='data:image/webp;base64,'+b.toString('base64')
 }
 const bundle=JSON.stringify({layouts,data,imgs}).replaceAll('<','\\u003c')
 const code=['../station/source/chrome','../../../B04/v0.0.1/buttons/source/motion','../../../B04/v0.0.1/buttons/source/playback','source/scene','source/view']
  .map(k=>'(function(){\n'+fs.readFileSync(src(k+'.js'),'utf8')+'\n})();').join('\n')
 out('index.html',fs.readFileSync(src('source/page.html'),'utf8').replace('__DATA__',()=>bundle).replace('__CODE__',()=>code))
 console.log('Packed',Object.keys(imgs).length,'images,',fs.statSync(src('index.html')).size,'bytes')
}
module.exports={load,frame,layouts,im,fx,data,src,out,png,createCanvas}
if(require.main===module)html().catch(e=>{console.error(e);process.exitCode=1})
