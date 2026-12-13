'use strict'
// Reuse the approved clay parts. The plate has no movable pieces or live numbers.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const root=path.resolve(__dirname,'..'),base=path.resolve(root,'../../B03/v0.0.1')
const c=require(path.join(base,'source/common.cjs')),bench=require(path.join(base,'source/bench.cjs'))
const {spec,config,k,im,img,canvas,center,stand,shelf,hud,block}=c
const out=(p,data)=>{const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data)}
async function bake(){
 await c.load()
 const layouts=[]
 for(const specRow of spec){
  const o=config(specRow,2),{W,H,s,id,lanes,tray,deskH}=o
  const plate=canvas(W*3,H*3,g=>{
   g.scale(3,3)
   bench.wall(g,o);bench.street(g,o);bench.track(g,o,lanes[0]);bench.desk(g,o)
   o.layout=shelf.rack(g,{...o.rack,counts:[0,0,0],warn:false})
   o.hits=bench.dock(g,o)
   const y=tray-8*s
   stand(g,'tape',W*.783,y,61*s,Math.min(55*s,deskH-12))
   stand(g,'stamp',W*.902,y+1,39*s,Math.min(59*s,deskH-11))
   o.actor={x:W*.155,bottom:y,w:101*s,h:deskH+1.5*s}
   center(g,im.contact,o.actor.x,y-1,Math.min(103*s,deskH*1.14),8*s)
   const {y:top,h}=o.hud,H0=Math.max(48,Math.round(h*.61))
   // Keep B03 top chrome and placard; use the same cream block under the live type.
   const a=Math.round(W*.246),b=Math.round(W*.478),cc=Math.round(W*.65),d=W-54
   const th=h-H0-5,sh=Math.min(26,th-1)
   const ty=top+H0+3+(th-sh)/2
   const clock=Math.min(H0*.43,(d-cc)*.325)
   g.save();g.beginPath();g.rect(0,0,W,top+H0+2)
   g.rect(W*.32,top+H0+2,W*.36,h-H0);g.clip()
   o.pause=hud.draw(g,{...o.hud,score:0,combo:0}).pause
   g.restore()
   g.save();g.beginPath()
   g.rect(11,top+5,a-13,H0*.46)
   g.rect(a+2,top+3,b-a-4,H0-8)
   g.rect(cc+clock+5,top+6,d-cc-clock-7,H0-12)
   g.clip()
   block(g,4,top,W-8,H0,H0*.46,'cream',H0*.074)
   g.restore()
   o.info={H0,a,b,cc,d,clock,ty,sh,tw:Math.round(W*.36)-14}
  })
  layouts.push(o)
  await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:96,smartSubsample:true}).toBuffer().then(b=>out('plates/'+id+'.webp',b))
 }
 out('source/windows.json',JSON.stringify(layouts,null,2)+'\n')
 console.log('Plates',layouts.map(o=>[o.id,o.layout.boxW]))
}
const plugins={source:'slot',seal:'pack',reward:'ticket',actor:'shift',meter:'meter'}
function parts(){
 const refs={}
 function ref(key,src){refs[key]=path.resolve(base,src)}
 for(let i=0;i<3;i++)ref('pkg'+i,'packages/region_'+i+'.png')
 for(const key of ['tread','wheel','arrow'])ref(key,'belt/'+key+'.png')
 for(const key of ['contact','hover'])ref(key,'../../B01/v0.0.1/foundation/lighting/png/'+key+'.png')
 for(const key of ['lock','error','check_cream','alert','next'])ref(key,'../../B01/v0.0.1/foundation/icons/png/'+key+'.png')
 ref('flame','../../B02/v0.0.1/tokens/png/flame.png')
 for(const [dir,id] of Object.entries(plugins)){
  const fx=require(path.join(root,dir,id+'.js'))
  for(const [key,file] of Object.entries(fx.files)){
   if(refs[key])throw Error('duplicated key '+key)
   refs[key]=path.resolve(root,dir,file)
  }
 }
 return refs
}
async function assemble(){
 const data={imgs:{},layouts:require('./windows.json')}
 for(const [key,file] of Object.entries(parts())){
  const bytes=await sharp(file).resize({width:key.startsWith('pkg')?260:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  data.imgs[key]='data:image/webp;base64,'+bytes.toString('base64')
 }
 for(const o of data.layouts)data.imgs[o.id]='data:image/webp;base64,'+fs.readFileSync(path.join(root,'plates',o.id+'.webp')).toString('base64')
 const read=n=>fs.readFileSync(path.join(root,n),'utf8')
 const code=[...Object.entries(plugins).map(([dir,id])=>dir+'/'+id+'.js'),'buttons/source/motion.js','buttons/source/playback.js','source/scene.js','source/view.js'].map(f=>'(function(){\n'+read(f)+'\n})();').join('\n')
 out('index.html',read('source/viewer.template.html').replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c')).replace('__CODE__',()=>code))
 console.log('Offline HTML',Object.keys(data.imgs).length,'embedded files')
}
module.exports={root,base,out,parts,bake,assemble}
if(require.main===module)(process.argv[2]==='html'?assemble():bake()).catch(e=>{console.error(e);process.exitCode=1})

