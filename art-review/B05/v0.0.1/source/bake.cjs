'use strict'
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp')
const root=path.resolve(__dirname,'..'),src=f=>path.resolve(root,f)
const b03=src('../../B03/v0.0.1'),b04=src('../../B04/v0.0.1')
const core=require(path.join(b04,'pressure/source/core.cjs'))
const {getLevel,Game}=core
const c=require(path.join(b03,'source/common.cjs')),bench=require(path.join(b03,'source/bench.cjs'))
const {spec,config,shelf,canvas,stand,im,center}=c
const out=(f,data)=>{fs.mkdirSync(path.dirname(src(f)),{recursive:true});fs.writeFileSync(src(f),data)}
async function bake(){
 await c.load()
 const layouts=[],level=getLevel(4),game=new Game(level,2,'challenge')
 for(const dim of spec){
  const o=config(dim,4),{W,H,s,deskH,tray}=o
  o.rack.rows=level.slotsPerZone
  o.rack.counts=game.zones.map(z=>z.items.length)
  Object.assign(o.hud,{level:4,goal:level.targetScore,score:0,seconds:level.duration,packed:0,combo:0,limit:game.overflowLimit})
  const l=o.lanes[0]
  // Keep the real progress centres. A spawn interval of 1.18 s means
  // only 12.43% of the screen width is available per parcel at base speed.
  l.boxW=W*.116;l.seconds=game.beltTime;l.foot=l.cy+l.boxW*.445
  l.order=[0,0,2];l.positions=[.671,.795,.919]
  const base=canvas(W*3,H*3,g=>{
   g.scale(3,3)
   bench.wall(g,o);bench.street(g,o);bench.track(g,o,l);bench.desk(g,o)
   o.layout=shelf.rack(g,{...o.rack,counts:[0,0,0],warn:false})
   o.dock=bench.dock(g,o)
  })
  const y=tray-8*s
  o.actor={x:W*.155,bottom:y,w:101*s,h:deskH+1.5*s}
  const props=canvas(W*3,deskH*3,g=>{
   g.scale(3,3);g.translate(0,-o.shelfEnd)
   stand(g,'tape',W*.783,y,61*s,Math.min(55*s,deskH-12))
   stand(g,'stamp',W*.902,y+1,39*s,Math.min(59*s,deskH-11))
   center(g,im.contact,o.actor.x,y-1,Math.min(103*s,deskH*1.14),8*s)
  })
  for(const [id,pic]of [['base',base],['desk',props]]){
   out('plates/'+id+o.id+'.webp',await sharp(pic.toBuffer('image/png')).resize(W*2).webp({quality:96,smartSubsample:true}).toBuffer())
  }
  layouts.push(o)
  console.log(o.id,l.boxW,o.layout.boxW,o.layout.heads[0],o.layout.cells[0].at(-1))
 }
 out('source/layouts.json',JSON.stringify(layouts,null,2)+'\n')
}
const specs=['source/slot','belt/belt','meter/meter','seal/pack','actor/shift','reward/ticket']
const scripts=specs.map(n=>path.resolve(b04,n+'.js')).concat(src('fragile/parcel.js'),src('guide/teach.js'))
function parts(){
 const refs={}
 for(const script of scripts){
  for(const [key,p]of Object.entries(require(script).files)){
   if(refs[key])throw Error('duplicate '+key)
   refs[key]=path.resolve(path.dirname(script),p)
  }
 }
 for(let i=0;i<3;i++){
  refs['pkg'+i]=path.resolve(b03,'packages/region_'+i+'.png')
  refs['wrapped'+i]=src('fragile/png/wrapped_'+i+'.png')
 }
 for(const key of ['contact','hover'])refs[key]=src('../../B01/v0.0.1/foundation/lighting/png/'+key+'.png')
 for(const key of ['check_cream','lock','error'])refs[key]=src('../../B01/v0.0.1/foundation/icons/png/'+key+'.png')
 return refs
}
const read=f=>fs.readFileSync(f,'utf8')
async function html(){
 const imgs={},layouts=require('./layouts.json'),tracks=require('../rules/game.json')
 for(const [key,p]of Object.entries(parts())){
  const bytes=await sharp(p).resize({width:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  imgs[key]='data:image/webp;base64,'+bytes.toString('base64')
 }
 for(const o of layouts)for(const k of ['base','desk'])imgs[k+o.id]='data:image/webp;base64,'+fs.readFileSync(src('plates/'+k+o.id+'.webp')).toString('base64')
 const data=JSON.stringify({imgs,layouts,tracks}).replaceAll('<','\\u003c')
 const code=[...scripts,path.resolve(b04,'buttons/source/motion.js'),src('source/scene.js'),src('source/view.js')].map(f=>'(function(){\n'+read(f)+'\n})();').join('\n')
 out('index.html',read(src('source/page.html')).replace('__DATA__',()=>data).replace('__CODE__',()=>code))
 console.log('embedded',Object.keys(imgs).length,fs.statSync(src('index.html')).size)
}
module.exports={src,root,parts,out,bake,html}
if(require.main===module)(process.argv[2]==='html'?html():bake()).catch(e=>{console.error(e);process.exitCode=1})

