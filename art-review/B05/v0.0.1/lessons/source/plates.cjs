'use strict'
// Fixed art plates. Only stationery and furniture are baked into the background.
// No game imports, runtime outputs or save data.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const chapter=require('../../../../shared/v0.0.1/chapters.cjs')
const root=path.resolve(__dirname,'..'),src=p=>path.resolve(root,p)
const out=(p,data)=>{fs.mkdirSync(path.dirname(src(p)),{recursive:true});fs.writeFileSync(src(p),data)}
const b03=src('../../../B03/v0.0.1'),b04=src('../../../B04/v0.0.1')
const c=require(path.join(b03,'source/common.cjs')),bench=require(path.join(b03,'source/bench.cjs'))
// Frozen visual samples. Read-only provenance and alternate draws are in README.
const groups={
  first:{level:1,cols:2,rows:3,duration:30,interval:1.55,goal:200},
  pack:{level:2,cols:3,rows:3,duration:45,interval:1.3,goal:8700},
  dual:{level:51,cols:5,rows:5,duration:120,interval:.83,goal:88700}
}
async function plates(){
 await c.load()
 await chapter.loadTheme('fresh')
 const pages={}
 for(const [name,cfg] of Object.entries(groups)){
  const twin=name==='dual'
  pages[name]=[]
  for(const dim of c.spec){
   const {level,cols,rows,duration,interval,goal}=cfg
   const o=c.config(dim,twin?56:level),{W,H,s,deskH,tray}=o
   o.level=level;o.key=name+o.id
   Object.assign(o.rack,{cols,labels:(twin?c.fresh:c.region).slice(0,cols),rows,
    counts:Array.from({length:cols},(_,n)=>n?0:rows-1)})
   Object.assign(o.hud,{level,score:0,combo:0,packed:0,seconds:duration,goal,overflow:0})
   for(const l of o.lanes){
    // Keep 1/7 of the 940px belt between spawns. Two lanes alternate arrivals.
    l.boxW=twin?40*s:W*.116;l.foot=l.cy+l.boxW*.445;l.seconds=7*interval
    delete l.order;delete l.positions
   }
   const plate=c.canvas(W*3,H*3,g=>{
    g.scale(3,3)
    if(twin)chapter.background(g,o,'fresh')
    else {bench.wall(g,o);bench.street(g,o)}
    for(const l of o.lanes)bench.track(g,o,l)
    bench.desk(g,o)
    if(twin)chapter.rack(g,o,'fresh',{counts:[]})
    else o.layout=c.shelf.rack(g,{...o.rack,counts:[],warn:false})
    if(twin){
     const h=Math.min(52*s,deskH-7),y=tray-5-h
     o.scale=[W/18,y,W*450/1080,h]
     o.bin=[W*570/1080,y,W*450/1080,h]
    }else{
     const y=tray-8*s
     o.actor={x:W*.155,bottom:y,w:101*s,h:deskH+1.5*s}
     c.stand(g,'tape',W*.783,y,61*s,Math.min(55*s,deskH-12))
     c.stand(g,'stamp',W*.902,y+1,39*s,Math.min(59*s,deskH-11))
     c.center(g,c.im.contact,o.actor.x,y-1,Math.min(103*s,deskH*1.14),8*s)
    }
    o.dock=bench.dock(g,o)
   })
   out('plates/'+o.key+'.webp',await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:95,smartSubsample:true}).toBuffer())
   pages[name].push(o)
  }
 }
 out('source/layouts.json',JSON.stringify(pages,null,2)+'\n')
}
module.exports={root,out,src,b03,b04}
if(require.main===module)plates().catch(e=>{console.error(e);process.exitCode=1})
