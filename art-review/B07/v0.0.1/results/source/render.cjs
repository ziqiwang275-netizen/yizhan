'use strict'
const {fs,path,src,out,png,json,createCanvas,loadImage,screens,sharp,assert}=require('./base.cjs')
const data=require('./data.json'),im={},refs={}
require('../actor/pose.js');require('./motion.js');require('./rewards.js')
const fx=require('./sheet.js')
const art='../../../'
function ref(keys,folder){
 for(const k of keys)refs[k]=src(folder+'/'+k+'.png')
}
ref(['S','A','B','C','empty','full'],'../levels/awards/mobile')
ref(['bronze','silver','gold','platinum','legend'],art+'B08/v0.0.1/station/mobile')
ref(['mild'],art+'B06/v0.0.1/modes/relax/mobile')
ref(['ear_l','ear_r','eye','shirt','muzzle','tail','paw_l','paw_r'],art+'B04/v0.0.1/actor/parts')
ref(['cash','heart','book','clock','cup'],art+'B02/v0.0.1/tokens/png')
ref(['retry','next','check','back'],art+'B01/v0.0.1/foundation/icons/png')
ref(['button'],art+'B01/v0.0.1/mobile/parts')
refs.alt=src(art+'B01/v0.0.1/foundation/png/secondary_up.png')
refs.dispatch=src('actor/slip.png')
ref(['head','cap','parcel'],'actor');ref(['slip'],'mobile')
for(const o of screens)for(const theme of new Set(Object.values(data).map(d=>d.theme))){
 const key=theme+'_'+o.id
 refs[key]=src('plates/'+key+'.webp')
}
async function load(){
 await Promise.all(Object.entries(refs).map(async([k,p])=>{im[k]=await loadImage(fs.readFileSync(p))}))
}
function frame(o,id,live={},scale=1,c=createCanvas(o.W*scale,o.H*scale)){
 const g=c.getContext('2d');g.setTransform(scale,0,0,scale,0,0)
 return {c,...fx.render(g,im,o,data[id],live)}
}
async function html(){
 const images={}
 for(const [k,p]of Object.entries(refs)){
  const file=fs.readFileSync(p)
  const bytes=p.endsWith('.webp')?file:await sharp(file).resize({width:k==='slip'?996:360,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  images[k]='data:image/webp;base64,'+bytes.toString('base64')
 }
 const packed=JSON.stringify({data,images,screens}).replaceAll('<','\\u003c')
 const files=[art+'B04/v0.0.1/buttons/source/motion','actor/pose','source/motion','source/rewards','source/sheet','source/view']
 const code=files.map(n=>'(function(){\n'+fs.readFileSync(src(n+'.js'),'utf8')+'\n})();').join('\n')
 out('index.html',fs.readFileSync(src('source/page.html'),'utf8').replace('__DATA__',()=>packed).replace('__CODE__',()=>code))
 console.log('Embedded',Object.keys(images).length,'images in',fs.statSync(src('index.html')).size,'bytes')
}
module.exports={load,frame,fx,html,refs,data,im,screens,fs,path,src,out,png,json,createCanvas,loadImage,sharp,assert}
if(require.main===module)html().catch(e=>{console.error(e);process.exitCode=1})
