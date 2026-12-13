'use strict'
const path=require('node:path'),assert=require('node:assert/strict')
const {b06,groups,layouts}=require('./layout.cjs')
const promo=require(path.join(b06,'source/render.cjs'))
const modes=require(path.join(b06,'modes/source/render.cjs'))
const {MeterFX,BeltFX,ShiftFX,PromoSign,FreshSign,ScanFX}=globalThis
const scale=2
const c=require(path.join(b06,'../../B03/v0.0.1/source/common.cjs'))
const bench=require(path.join(b06,'../../B03/v0.0.1/source/bench.cjs'))
const afternoon=require(path.join(b06,'afternoon/scene.cjs'))
const sharp=require('sharp'),{loadImage}=require('@napi-rs/canvas')
const challengePlates=new Map()
const {tile}=require(path.join(b06,'../../shared/v0.0.1/clay.cjs'))
function baseName(o,d){return o.id+'_'+d.dock.map(item=>item.amount).join('_')}
// B03's stock normal cards have fixed counts. Rebuild their neutral visual
// state from the same components when a receipt has reduced 2 uses to 1.
// The earlier cards are never painted underneath this version.
function receiptDock(g,o,d){
 const {W,s,tray,trayH}=o
 const {board,shade,put,icon,label,ink,center,im}=c
 board(g,4*s,tray,W-8*s,trayH-1,'cream',Math.min(23*s,trayH*.299),4*s,2*s)
 for(const [i,item]of d.dock.entries()){
  const [x,y,w,h]=item.rect,cx=x+w*.5
  const card=tile(['sky','apricot','mint'][i],w,h,Math.min(18*s,h*.27))
  shade(g,2*s,2*s,()=>put(g,card,x,y,w,h),'#7134114e')
  const sz=Math.min(49*s,h*.555)
  g.save();icon(g,item.id,cx-s,y+h*.328,sz*1.36,sz,1.7*s);g.restore()
  label(g,item.name,cx,y+h*.762,Math.min(18*s,h*.287),'title',ink,'center',w-6)
  const r=Math.min(24*s,h*.38),bx=x+w-r*.53,by=y+r*.37
  shade(g,1.5*s,1.3*s,()=>center(g,im.count,bx,by,r),'#64300977')
  label(g,String(item.amount),bx,by-.5*s,Math.max(12*s,r*.664),'score')
 }
}
// Rebuild B06a's warm afternoon set in memory for both button states. The
// disabled card is rendered by the B03 dock, never pasted onto the live card.
async function afternoonPlate(o,d){
 const {W,H,s,tray,deskH}=o
 const plate=c.canvas(W*3,H*3,g=>{
  g.scale(3,3)
  afternoon.draw(g,o)
  bench.track(g,o,o.lanes[0]);bench.desk(g,o)
  c.stand(g,'tape',W*.766,tray-7*s,61*s,Math.min(55*s,deskH-12))
  c.stand(g,'stamp',W*.899,tray-6*s,39*s,Math.min(59*s,deskH-11))
  const rack=c.shelf.rack(g,{...o.rack,counts:[],labels:Array(d.cols).fill(''),warn:false})
  assert.deepEqual(rack,o.layout)
  if(d.receipt&&d.receipt.prop!=='clear')receiptDock(g,o,d)
  else assert.deepEqual(bench.dock(g,o,d.dock.map(it=>it.state)),d.dock)
 })
 const buf=await sharp(Buffer.from(plate.data()),{raw:{width:W*3,height:H*3,channels:4}}).resize(W*scale).png().toBuffer()
 challengePlates.set(baseName(o,d),await loadImage(buf))
}
async function load(){
 await Promise.all([promo.load(),modes.load(),afternoon.load()])
 for(const key of ['challenge','limit','breathUsed','helperUsed','clearUsed0'])for(const [i,o]of groups[key].entries())await afternoonPlate(o,layouts[key][i])
}

function center(g,im,x,y,w,h){g.drawImage(im,x-w/2,y-h/2,w,h)}
function parcel(g,im,pic,{x,y,w,h}){
 center(g,im.contact,x,y+h/2,w*1.12,w*.14)
 g.save();g.translate(x,y)
 center(g,pic,0,0,w,h)
 g.restore()
}
// Each custom scene starts from an unoccupied B06 plate. The queue is drawn
// last. A revived scene never draws that layer, including its contact shadows.
function compose(o,d,queue){
 const daily=d.mode==='daily',renderer=daily?modes:promo
 const {im,fx,createCanvas}=renderer,{W,H,s}=o,l=o.lanes[0]
 const c=createCanvas(W*scale,H*scale),g=c.getContext('2d')
 g.scale(scale,scale)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 g.drawImage(daily?im[o.plate]:challengePlates.get(baseName(o,d)),0,0,W,H)
 const info=MeterFX.draw(g,im,d.hud)
 if(daily){
  const edge=Math.min(46*s,o.hud.y-o.inset-2)
  g.drawImage(im.badge_night,9*s,o.hud.y-edge-1,edge,edge)
 }
 BeltFX.draw(g,im,{o,travel:0,alarm:info.danger,stopped:d.revived})
 if(!daily)ShiftFX.draw(g,im,{...o.actor,t:0,look:.33,alarm:info.danger})
 const product=(i,j)=>daily?im['nightParcel'+(i*4+j%4)]:im['parcel'+i]
 for(const [i,n]of d.counts.entries()){
  if(daily)FreshSign.draw(g,im.nightSigns,o.layout.heads[i],i,d.labels[i])
  else PromoSign.draw(g,im,o.layout.heads[i],i,d.labels[i])
  for(let j=0;j<n;j++)parcel(g,im,product(i,j+[1,0,2,1][i]),fx.place(o,i,j))
 }
 let packages=0
 const backlog=daily?[1,3,null,0,2]:[1,3,2,0,1]
 if(queue){
  for(const [j,i]of backlog.entries()){
   const p={x:(.5+(j-2)*.169)*W,y:l.cy,w:l.boxW,h:l.boxW*.891}
   if(i===null){
    center(g,im.contact,p.x,l.foot,p.w*1.12,p.w*.14)
    ScanFX.draw(g,im,{...p,ms:-1})
   }else parcel(g,im,product(i,j+1),p)
   packages++
  }
 }
 return {c,...info,packages}
}
function draw(key,index,withoutQueue=false){
 const o=groups[key][index],d=layouts[key][index]
 const direct=d.mode==='relax'||key==='daily'
 const result=direct?modes.frame(o,d.sampleId,0,false,scale):compose(o,d,!withoutQueue&&!d.revived)
 assert.deepEqual(result.pause,d.pause)
 assert.equal(result.danger,d.overflow>=d.limit-1&&d.mode!=='relax')
 assert.equal(result.wave,d.wave??null)
 assert.equal(result.c.width,scale*o.W)
 assert.equal(result.c.height,scale*o.H)
 if(direct)assert.equal(result.score,d.score)
 return result
}
module.exports={load,draw,scale,promo,modes}
