'use strict'
// B07b. Geometry is in logical pixels, shared with the B06a and B06e scene files.
const path=require('node:path'),fs=require('node:fs')
const base=path.resolve(__dirname,'..'),b06=path.resolve(base,'../../../../B06/v0.0.1')
const promo=require(path.join(b06,'source/layouts.json'))
const modes=require(path.join(b06,'modes/source/layouts.json'))
const groups={challenge:promo.four,daily:modes.scan_mystery,easy:modes.easy,mild:modes.mild,brisk:modes.brisk,
 burst:promo.four,saved:promo.four,dailyBurst:modes.scan_mystery,dailySaved:modes.scan_mystery,
 emptyShelf:promo.four,limit:promo.four}
const pathTo=(...parts)=>path.join(base,...parts)
const file=(key,o)=>'plates/'+key+'_'+o.id+'.webp'
function build(key,o){
 const {id,W,H,inset,bottom,s,short,tall,wx,dy,level,hud,rack,sample,layout,lanes}=o
 const {mode,limit,goal}=hud,lane=lanes[0],daily=mode==='daily',challenge=mode==='challenge'
 const saved=/saved$/i.test(key),burst=/burst$/i.test(key),late=burst||saved
 const dock=o.dock.map(item=>key==='limit'&&item.id==='breath'?{...item,amount:0,state:'empty'}:item)
 const counts=key==='emptyShelf'?[0,0,0,0]:challenge?(late?[3,2,3,1]:[3,0,2,1]):sample.stock
 const seconds=late?(daily?72:12):hud.seconds
 const score=late?(daily?7350:29320):hud.score
 const combo=late?0:hud.combo,packed=late?(daily?12:16):hud.packed
 const panelH=Math.max(48,Math.round(hud.h*.61))
 const stopRect=saved?[W/2-106*s,lane.cy-18*s,212*s,36*s]:null
 return {id,W,H,inset,bottom,s,short,tall,wx,dy,mode,level,theme:sample?.theme||'promo',
  title:sample?.title||'电商大促',sampleId:sample?.id||'four',
  ...(daily?{dateKey:sample.dateKey,seedTag:sample.seedTag,seed:sample.seed,wave:1+Math.floor(seconds/30)}:{}),
  ...(sample?.next?{next:sample.next,nextTitle:sample.nextTitle}:{}),
  score,combo,packed,goal,seconds,limit,overflow:burst?limit:0,revived:saved,stallLeft:saved?6:0,
  ...(challenge?{passLine:Math.ceil(goal*.6),shortfall:Math.max(0,Math.ceil(goal*.6)-score)}:{}),
  pause:[W-53,hud.y+Math.round(panelH/2)-24,48,48],stopRect,
  counts,labels:rack.labels,rows:rack.rows,cols:rack.cols,targets:layout.targets,cells:layout.cells,heads:layout.heads,
  dock,sy:o.sy,shelfEnd:o.shelfEnd,tray:o.tray,trayH:o.trayH,laneY:lane.cy,
  hud:{...hud,score,combo,packed,seconds,overflow:burst?limit:0}}
}
const layouts=Object.fromEntries(Object.entries(groups).map(([key,list])=>[key,list.map(o=>build(key,o))]))
// Each receipt is an independent branch from the same challenge snapshot.
// No tick is advanced. The upper receipt layer owns the prop's effect status.
const actions={breathUsed:['breath'],helperUsed:['helper'],clearUsed0:['clear',0],clearUsed2:['clear',2],clearUsed3:['clear',3]}
const {Game,getLevel}=require(path.join(b06,'../../B04/v0.0.1/pressure/source/core.cjs'))
function afterUse(challenge,[prop,zone]){
 const d=structuredClone(challenge)
 const lv=getLevel(d.level),g=new Game(lv,204,d.mode)
 Object.assign(g,{time:lv.duration-d.seconds,score:d.score,packs:d.packed,combo:d.combo,overflow:d.overflow})
 for(const [i,z]of g.zones.entries()){
  z.items=Array.from({length:d.counts[i]},(_,j)=>({id:100+10*i+j,kind:'normal',zone:i,belt:0,progress:.41,
   dragging:false,graced:false,revealed:true,scanningLeft:0}))
 }
 const result=g.useProp(prop,zone)
 if(!result.ok)throw new Error(prop+' '+result.reason)
 d.receipt={prop,zone:zone??null,gain:result.packGain??0,count:g.packEvents[0]?.count??0}
 d.score=d.hud.score=g.score
 d.packed=d.hud.packed=g.packs
 d.shortfall=Math.max(0,d.passLine-d.score)
 d.counts=g.zones.map(z=>z.items.length)
 for(const item of d.dock){
  item.amount=g.propLeft(item.id)
  item.state=item.amount?'normal':'empty'
 }
 return d
}
for(const [key,action]of Object.entries(actions)){
 groups[key]=promo.four
 layouts[key]=layouts.challenge.map(o=>afterUse(o,action))
}
function write(){
 fs.writeFileSync(pathTo('layouts.json'),JSON.stringify(layouts,(_,v)=>typeof v==='number'?+v.toFixed(6):v)+'\n')
}
module.exports={pathTo,b06,groups,file,layouts,write,actions}
if(require.main===module)write()
