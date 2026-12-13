'use strict'
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const root=path.join(__dirname,'..'),b03=path.resolve(root,'../../../B03/v0.0.1')
const chapter=require('../../../../shared/v0.0.1/chapters.cjs')
const evening=require('../../../../B06/v0.0.1/modes/source/evening.cjs')
const src=p=>path.join(root,p)
const c=require(path.join(b03,'source/common.cjs')),b=require(path.join(b03,'source/bench.cjs'))
const out=(p,data)=>{const f=src(p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data)}
const {spec,config,canvas,im,center,stand,rect,label,shelf}=c
async function bake(){
 await c.load()
 await chapter.loadTheme('fresh')
 await chapter.loadDevices()
 const layouts={six:[],one:[],daily:[]}
 for(const scene of Object.keys(layouts))for(const size of spec){
  const o=config(size,scene==='one'?2:56),{W,H,s,deskH,tray}=o
  o.key=scene+'-'+o.id
  if(scene==='daily')Object.assign(o.rack,{cols:4,rows:5,labels:o.rack.labels.slice(0,4)})
  o.rack.counts=Array(o.rack.cols).fill(0)
  const base=canvas(W*3,H*3,g=>{
   g.scale(3,3)
   if(scene==='daily')evening.market(g,o)
   else if(scene==='six')chapter.background(g,o,'fresh')
   else {b.wall(g,o);b.street(g,o)}
   for(const l of o.lanes)b.track(g,o,l)
   b.desk(g,o)
   if(scene==='one')o.layout=shelf.rack(g,{...o.rack,warn:false})
   else chapter.rack(g,o,'fresh')
   if(scene==='six')o.devices=b.station(g,o,'both')
   else{
    const y=tray-8*s
    stand(g,'tape',W*.783,y,61*s,Math.min(55*s,deskH-12))
    stand(g,'stamp',W*.902,y+1,39*s,Math.min(59*s,deskH-11))
    o.actor={x:W*.155,bottom:y,w:101*s,h:deskH+1.5*s}
    center(g,im.contact,o.actor.x,y-1,Math.min(103*s,deskH*1.14),8*s)
   }
   o.dock=b.dock(g,o)
  })
  out('plates/'+o.key+'.webp',await sharp(base.toBuffer('image/png')).resize(W*2).webp({quality:94,smartSubsample:true}).toBuffer())
  layouts[scene].push(o)
 }
 out('source/layouts.json',JSON.stringify(layouts,null,2)+'\n')
 // Keep the historical proof filename but use the B05 parcel at its native pivot.
 out('plates/crown_demo.png',fs.readFileSync(src('../../../B05/v0.0.1/crown/png/vip.png')))
 console.log('Plates',Object.keys(layouts).map(k=>[k,layouts[k].length]))
}
const modules=['source/slot','belt/belt','meter/meter','actor/shift','seal/pack','reward/ticket']
function parts(){
 const refs={}
 for(const file of modules){
  const script=src('../'+file+'.js')
  for(const [key,v]of Object.entries(require(script).files)){
   if(refs[key])throw Error(key)
   refs[key]=path.resolve(path.dirname(script),v)
  }
 }
 for(const [type,n]of [['fresh',6],['region',3]])for(let i=0;i<n;i++)refs[type+i]=path.join(b03,'packages/'+type+'_'+i+'.png')
 for(const key of ['contact','hover'])refs[key]=src('../../../B01/v0.0.1/foundation/lighting/png/'+key+'.png')
 refs.check=src('../../../B01/v0.0.1/foundation/icons/png/check_cream.png')
 refs.breath=path.join(b03,'props/breath.png')
 refs.breathClay=path.join(b03,'props/breath_clay.png')
 refs.vip=src('plates/crown_demo.png')
 const urgent=src('../../../B05/v0.0.1/urgent')
 for(const [key,file] of Object.entries(require(path.join(urgent,'parcel.js')).files))refs[key]=path.join(urgent,file)
 return refs
}
async function html(){
 const layouts=require('./layouts.json'),tracks=require('./tracks.json')
 const imgs={}
 for(const [key,file] of Object.entries(parts())){
  const bytes=await sharp(file).resize({width:key.startsWith('fresh')||key.startsWith('region')?226:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  imgs[key]='data:image/webp;base64,'+bytes.toString('base64')
 }
 for(const o of Object.values(layouts).flat())imgs[o.key]='data:image/webp;base64,'+fs.readFileSync(src('plates/'+o.key+'.webp')).toString('base64')
 const read=p=>fs.readFileSync(src(p),'utf8')
 const scripts=['../buttons/source/motion.js','../buttons/source/playback.js','../../../B03/v0.0.1/source/breath.js',...modules.map(f=>'../'+f+'.js'),'source/scene.js','source/view.js'].map(f=>'(function(){\n'+read(f)+'\n})();').join('\n')
 const data=JSON.stringify({layouts,tracks,imgs}).replaceAll('<','\\u003c')
 out('index.html',read('source/viewer.template.html').replace('__DATA__',()=>data).replace('__SCRIPTS__',()=>scripts))
 console.log('Offline',Object.keys(imgs).length,fs.statSync(src('index.html')).size)
}
module.exports={root,out,parts,bake,html}
if(require.main===module)(process.argv[2]==='html'?html():bake()).catch(e=>{console.error(e);process.exitCode=1})
