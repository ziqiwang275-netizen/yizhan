'use strict'
// Fixed art plates. Only stationery and furniture are baked into the background.
// No game imports, runtime outputs or save data.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const root=path.resolve(__dirname,'..'),src=p=>path.resolve(root,p)
const out=(p,data)=>{fs.mkdirSync(path.dirname(src(p)),{recursive:true});fs.writeFileSync(src(p),data)}
const b03=src('../../../B03/v0.0.1'),b04=src('../../../B04/v0.0.1')
const c=require(path.join(b03,'source/common.cjs')),bench=require(path.join(b03,'source/bench.cjs'))
async function plates(){
 await c.load()
 const pages={large:[],scan:[]}
 for(const dim of c.spec)for(const name of Object.keys(pages)){
  const scan=name==='scan',o=c.config(dim,scan?14:3)
  const {W,H,s,deskH,tray}=o,l=o.lanes[0]
  Object.assign(o.rack,{cols:scan?4:3,labels:c.region.slice(0,scan?4:3),rows:4,counts:scan?[3,0,0,0]:[3,0,0]})
  Object.assign(o.hud,{score:0,combo:0,packed:0,seconds:scan?95:55,goal:scan?42300:15600})
  l.boxW=W*.116;l.foot=l.cy+l.boxW*.445;l.seconds=scan?7.301:8.54
  l.positions=[.795-940/1080/7,.795,.795+940/1080/7];l.order=scan?[2,null,3]:[0,1,2]
  o.actor={x:W*.155,bottom:tray-8*s,w:101*s,h:deskH+1.5*s}
  const plate=c.canvas(W*3,H*3,g=>{
   g.scale(3,3)
   bench.wall(g,o);bench.street(g,o);bench.track(g,o,l);bench.desk(g,o)
   o.layout=c.shelf.rack(g,{...o.rack,counts:[],warn:false})
   o.dock=bench.dock(g,o)
  })
  // L3 is the same three-column furniture as L4. Reuse that exported texture.
  if(scan)out('plates/'+o.id+'.webp',await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:96,smartSubsample:true}).toBuffer())
  pages[name].push(o)
  console.log(name,o.id,o.layout.boxW,o.layout.cells[1][0])
 }
 out('source/layouts.json',JSON.stringify(pages,null,2)+'\n')
}
module.exports={out,root,src,b03,b04,c}
if(require.main===module)plates().catch(e=>{console.error(e);process.exitCode=1})

