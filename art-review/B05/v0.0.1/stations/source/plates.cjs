'use strict'
// Fixed art plates. Only stationery and furniture are baked into the background.
// No game imports, runtime outputs or save data.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const chapter=require('../../../../shared/v0.0.1/chapters.cjs')
const root=path.resolve(__dirname,'..'),src=p=>path.resolve(root,p)
const out=(p,data)=>{fs.mkdirSync(path.dirname(src(p)),{recursive:true});fs.writeFileSync(src(p),data)}
const b03=src('../../../B03/v0.0.1'),b04=src('../../../B04/v0.0.1')
const c=require(path.join(b03,'source/common.cjs')),bench=require(path.join(b03,'source/bench.cjs'))
// Layout references from B03 stationRects and the three existing chapter boards.
// Props remain visible beneath an independent teaching strip only outside a lesson.
const samples={
 weigh:{level:24,rows:4,seconds:105,interval:.983,goal:54500},
 rush:{level:33,rows:5,seconds:110,interval:.929,goal:56400},
 returns:{level:42,rows:5,seconds:115,interval:.876,goal:60800}
}
async function plates(){
 await c.load()
 await chapter.loadTheme('promo')
 await chapter.loadTheme('fresh')
 const pages={weigh:[],rush:[],returns:[]}
 for(const [name,cfg]of Object.entries(samples))for(const dim of c.spec){
  const {level,rows,interval,seconds,goal}=cfg
  const o=c.config(dim,level),{W,H,s,tray,deskH}=o,l=o.lanes[0]
  const labels=level===42?c.fresh.slice(0,5):['美妆','食品','数码','服饰']
  Object.assign(o.rack,{cols:labels.length,rows,labels,counts:labels.map((_,i)=>i?0:rows-1)})
  Object.assign(o.hud,{score:0,combo:0,packed:0,seconds,goal})
  l.boxW=W*.116;l.foot=l.cy+l.boxW*.445;l.seconds=interval*7
  l.positions=[.795-940/1080/7,.795,.795+940/1080/7]
  l.order=level===42?[1,null,3]:[2,null,3]
  const h=Math.min(52*s,deskH-7),y=tray-5-h
  o.scale=[W/18,y,W*450/1080,h]
  o.bin=level===42?[W*570/1080,y,W*450/1080,h]:null
  const theme=level===42?'fresh':'promo'
  const plate=c.canvas(W*3,H*3,g=>{
   g.scale(3,3)
   chapter.background(g,o,theme);bench.track(g,o,l);bench.desk(g,o)
   chapter.rack(g,o,theme,{counts:[]})
   o.dock=bench.dock(g,o)
  })
  out('plates/'+name+o.id+'.webp',await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:96,smartSubsample:true}).toBuffer())
  pages[name].push(o)
  console.log(level,o.id,'width',o.layout.boxW,'top gap',l.cy-l.boxW*.445-o.work)
 }
 out('source/layouts.json',JSON.stringify(pages,null,2)+'\n')
}
module.exports={out,root,src,b03,b04,c}
if(require.main===module)plates().catch(e=>{console.error(e);process.exitCode=1})
