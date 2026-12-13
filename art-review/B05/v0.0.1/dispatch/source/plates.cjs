'use strict'
// Fixed art plates. Only stationery and furniture are baked into the background.
// No game imports, runtime outputs or save data.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const chapter=require('../../../../shared/v0.0.1/chapters.cjs')
const root=path.resolve(__dirname,'..'),src=p=>path.resolve(root,p)
const out=(p,data)=>{fs.mkdirSync(path.dirname(src(p)),{recursive:true});fs.writeFileSync(src(p),data)}
const b03=src('../../../B03/v0.0.1'),b04=src('../../../B04/v0.0.1')
const c=require(path.join(b03,'source/common.cjs')),bench=require(path.join(b03,'source/bench.cjs'))
// Reuse L7-equivalent 4×4, L33, L42, and the L24 layout for the nightly daily sample.
const models={
 base:['special','scan','../special/plates/'],
 rush:['stations','rush','../stations/plates/rush'],
 fresh:['stations','returns','../stations/plates/returns'],
 daily:['stations','weigh','plates/daily']
}
const files=(family,id)=>src((models[family]?.[2]||'plates/')+id+'.webp')
async function plates(){
 await c.load()
 await chapter.loadTheme('promo')
 const evening=require('../../../../B06/v0.0.1/modes/source/evening.cjs')
 const pages={high:[]}
 for(const [name,[dir,k]]of Object.entries(models)){
  pages[name]=JSON.parse(fs.readFileSync(src('../'+dir+'/source/layouts.json')))[k]
 }
 for(const dim of c.spec){
  const o=c.config(dim,8),{W,H}=o,l=o.lanes[0]
  Object.assign(o.rack,{cols:4,rows:5,labels:c.region,counts:[0,0,0,0]})
  l.boxW=W*.116;l.foot=l.cy+l.boxW*.445;l.seconds=7.42;l.positions=[];l.order=[]
  const plate=c.canvas(W*3,H*3,g=>{
   g.scale(3,3)
   bench.wall(g,o);bench.street(g,o);bench.track(g,o,l);bench.desk(g,o)
   o.layout=c.shelf.rack(g,{...o.rack,warn:false})
   o.dock=bench.dock(g,o)
  })
  out('plates/'+o.id+'.webp',await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:96,smartSubsample:true}).toBuffer())
  pages.high.push(o)
 }
 for(const [key,list] of Object.entries(pages))for(const o of list){
  if(key==='base')o.level=7
  if(key==='daily'){
   o.level=900
   const plate=c.canvas(o.W*3,o.H*3,g=>{
    g.scale(3,3)
    evening.draw(g,o);bench.track(g,o,o.lanes[0]);bench.desk(g,o)
    chapter.rack(g,o,'promo',{counts:[]})
    o.dock=bench.dock(g,o)
   })
   out('plates/daily'+o.id+'.webp',await sharp(plate.toBuffer('image/png')).resize(o.W*2).webp({quality:96,smartSubsample:true}).toBuffer())
  }
  o.actor={x:o.W*.135,bottom:o.tray-6*o.s,w:88*o.s,h:o.deskH+2*o.s}
  if(!['rush','fresh'].includes(key)){o.scale=null;o.bin=null}
  if(!fs.existsSync(files(key,o.id)))throw Error(o.id)
 }
 out('source/layouts.json',JSON.stringify(pages,null,2)+'\n')
}
module.exports={out,root,src,b03,b04,c,files}
if(require.main===module)plates().catch(e=>{console.error(e);process.exitCode=1})
