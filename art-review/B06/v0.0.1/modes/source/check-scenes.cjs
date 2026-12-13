'use strict'
const {assert,json,src,createCanvas}=require('./base.cjs'),sharp=require('sharp')
const {fixtures}=require('./plates.cjs'),{load,layouts,im}=require('./render.cjs')
const {dailyWaveNumber,RELAX_TIERS}=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const inside=([x,y,w,h],[a,b,c,d])=>x>=a-.01&&y>=b-.01&&x+w<=a+c+.01&&y+h<=b+d+.01
const clear=([x,y,w,h],[a,b,c,d])=>x+w<=a||y+h<=b||x>=a+c||y>=b+d
const stats={frames:0,pairs:0,windows:[],min:{},max:{},overlay:0,hidden:0,captions:0}
function measure(k,n){
 stats.min[k]=Math.min(stats.min[k]??Infinity,n)
 stats.max[k]=Math.max(stats.max[k]??-Infinity,n)
}
// Use the painted pixels beneath the glyphs, including the pressed button.
const lin=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
const luminance=(p,i)=>.2126*lin[p[i]]+.7152*lin[p[i+1]]+.0722*lin[p[i+2]]
const mask=createCanvas(350,66).getContext('2d')
function checkInk(g,word,x,y,w){
 const m=g.getTransform(),side=g.textAlign==='left'?1:g.textAlign==='right'?-1:0
 const dx=side*Math.min(w??Infinity,g.measureText(word).width)*.5
 const ox=Math.round(m.a*(x+dx)+m.c*y+m.e)-175,oy=Math.round(m.b*x+m.d*y+m.f)-33
 const bg=g.getImageData(ox,oy,350,66).data
 mask.resetTransform();mask.clearRect(0,0,350,66)
 mask.setTransform(m.a,m.b,m.c,m.d,m.e-ox,m.f-oy)
 for(const k of ['font','textAlign','textBaseline','fillStyle'])mask[k]=g[k]
 if(w===undefined)mask.fillText(word,x,y)
 else mask.fillText(word,x,y,w)
 const fg=mask.getImageData(0,0,350,66).data
 let min=Infinity
 for(let j=3;j<fg.length;j+=4)if(fg[j]>=224){
  const a=luminance(fg,j-3),b=luminance(bg,j-3)
  min=Math.min(min,(Math.max(a,b)+.05)/(Math.min(a,b)+.05))
 }
 assert(Number.isFinite(min)&&min>=4.5,word+' '+min)
 measure('captionContrast',min);stats.captions++
}
const summary=q=>[q.theme,q.stage,q.kind,q.done,q.wrap,q.wave,q.danger,q.urgent,q.visible,q.seconds,q.score,q.pack,q.scale,q.bin,q.targets]
const times=[0,16,70,180,299,300,599,600,830,899,900,999,1000,1080,1260,1400,1590,1700,1749,1750,1810,1900,2050,2100,2140,2300,2499,2500,2549,2550,2710,2980,3200,3400]
async function audit(o,id,d){
 const {W,H,sample:s,hud,layout:L}=o,relax=s.mode==='relax'
 assert.deepEqual(s,d)
 assert.equal(o.dock.length,relax?0:3)
 assert.equal(o.lanes.length,s.belts)
 assert.equal(!!o.scale,id==='heavy_express');assert.equal(!!o.bin,id==='return_storm')
 assert.equal(L.cells.length,d.cols);assert(L.cells.every(col=>col.length===d.rows))
 assert.deepEqual(o.rack.labels,s.labels)
 assert.equal(hud.mode,d.mode);assert.equal(hud.tier,d.title)
 assert.equal(hud.overflow,id==='dual_turbo'?2:0)
 const pic=await sharp(src('plates/'+o.plate+'.webp')).metadata()
 assert.deepEqual([pic.width,pic.height],[W*2,H*2])
 const safe=[0,o.inset,W,H-o.bottom-o.inset],caps=[o.wx,o.dy]
 function free(rect){
  assert(inside(rect,safe)&&caps.every(cap=>clear(rect,cap)),id+' '+o.id+' unsafe '+JSON.stringify(rect))
 }
 measure('box',L.boxW)
 if(o.scale||o.bin){
  const rect=o.scale||o.bin;free(rect)
  assert(inside(rect,[0,o.shelfEnd,W,o.deskH]))
 }
 const canvas=createCanvas(W,H),stages=relax?['entry','pause','end']:['entry','pause']
 const seen=new Set(),shots=[],words=new Set()
 const context=canvas.getContext('2d'),fill=context.fillText.bind(context)
 let onBoard=false,outlined
 const stroke=context.strokeText.bind(context)
 // Daily and relaxation headings add weight with a same-ink outline before
 // fill. Read the paper once, before either half of the glyph is painted.
 context.strokeText=(word,...args)=>{
  if(onBoard){
   assert.equal(context.fillStyle,context.strokeStyle)
   checkInk(context,word,...args)
   outlined=word
  }
  return stroke(word,...args)
 }
 context.fillText=(word,...args)=>{
  words.add(String(word))
  if(onBoard&&outlined!==word)checkInk(context,word,...args)
  outlined=undefined
  return fill(word,...args)
 }
 const proxy=new Proxy(im,{get(target,k){seen.add(k);if(k==='board_scrim')onBoard=true;return target[k]}})
 const {render}=require('./scene.js')
 function paint(t,low,live){
  onBoard=false
  const q=render(canvas.getContext('2d'),proxy,o,id,t,low,live)
  stats.frames++
  return q
 }
 for(const stage of stages){
  seen.clear()
  const info=paint(0,false,{stage})
  const {x,y,w,h,top,buttons}=info.card,card=[x,y,w,h]
  free(card);free([x,top,w,28*o.s])
  free(info.card.board);free(info.card.plaque)
  assert(inside(card,info.card.board))
  for(const piece of ['board_scrim','board_frame','pace_paper','pace_wood','board_rivet'])assert(seen.has(piece))
  assert.equal(seen.has('board_toast'),stage==='pause')
  assert(seen.has('badge_'+d.theme))
  if(relax)assert(seen.has('pace_'+id))
  for(const [i,b]of buttons.entries()){
   free(b.rect)
   assert(inside(b.rect,info.card.board))
   assert(clear(b.rect,card)&&buttons.slice(0,i).every(t=>clear(t.rect,b.rect)))
   for(const low of [false,true]){
    const down=paint(0,low,{stage,press:b.act,push:1})
    assert.deepEqual(down.targets,buttons)
   }
   const [,,bw,bh]=b.rect
   assert(bw>=48&&bh>=48)
   measure('tapW',bw);measure('tapH',bh)
  }
  if(stage==='pause'){
   const swap=buttons.find(b=>b.act==='restart')
   if(relax){
    assert(swap.text.includes(d.nextTitle))
    assert.equal(layouts[d.next][0].sample.title,d.nextTitle)
   }else assert.equal(swap.text,'重新挑战')
  }
  stats.overlay++
 }
 for(const t of times){
  seen.clear();words.clear()
  const a=paint(t,false,{stage:'play'}),b=paint(t,true,{stage:'play'})
  assert.deepEqual(summary(a),summary(b))
  assert(a.particles<=12&&b.particles===0)
  assert.equal(a.danger,id==='dual_turbo')
  assert.equal(a.urgent,false)
  assert.equal(a.wave,relax?null:dailyWaveNumber(d.elapsed+t/1000))
  assert.equal(a.score,hud.score+(t>=(d.scale?2550:1750)?d.bonus.points:0))
  if(d.kind==='fragile')assert.equal(a.wrap,t>=2500)
  if(d.kind==='obscured'&&t<900){
   assert(!seen.has('scanZone2')&&!a.visible)
   stats.hidden+=2
  }
  if(t===900&&d.kind==='obscured')assert(seen.has('scanZone2')&&a.visible)
  assert(seen.has('badge_'+d.theme))
  assert.equal(seen.has('weighDeck'),d.scale)
  assert.equal(seen.has('rtnBed'),d.bin)
  // Neither mode has a countdown clock. Daily shows elapsed text, relax the cup.
  assert(!seen.has('meterClock'))
  assert.equal(seen.has('meterCup'),relax)
  assert.equal(words.has('已用时'),!relax)
  assert.equal(words.has('不会失败')&&words.has('不计时'),relax)
  assert.equal(words.has('再漏 1 件就爆仓'),id==='dual_turbo')
  if(relax)assert(seen.has('pace_'+id))
  if(t===0){
   free(a.badge);free(a.pause)
   measure('tapW',a.pause[2]);measure('tapH',a.pause[3])
   assert.deepEqual(a.targets[0].rect,a.pause)
   for(const [i,q] of a.signs.entries()){
    const [x,cy,w,h]=q.text
    measure('label',h)
    assert(h>=14&&inside([x,cy-h/2,w,h],L.heads[i])&&inside(q.icon,L.heads[i]))
    assert(q.icon[0]+q.icon[2]<=x+.01)
   }
  }
  if(t===3400)shots.push({score:a.score,packed:a.pack,elapsed:a.seconds,wave:a.wave})
  stats.pairs++
 }
 stats.windows.push({id,size:o.id,theme:d.theme,date:d.dateKey,seed:d.seedTag,device:d.scale?'scale':d.bin?'bin':null,shots})
}
async function main(){
 await load()
 // Match the JSON export boundary. Optional fields are absent in serialized samples.
 const rows=JSON.parse(JSON.stringify(fixtures()))
 assert.deepEqual(Object.keys(rows),Object.keys(layouts))
 for(const [i,a]of RELAX_TIERS.entries()){
  const b=RELAX_TIERS[(i+1)%RELAX_TIERS.length]
  assert.equal(rows[a.key].next,b.key)
  if(i)assert(rows[a.key].travel<rows[RELAX_TIERS[i-1].key].travel)
 }
 for(const [id,list]of Object.entries(layouts))for(const o of list)await audit(o,id,rows[id])
 assert.equal(stats.windows.length,32)
 json('checks/scenes.json',stats)
 console.log({...stats,windows:stats.windows.length})
}
main().catch(e=>{console.error(e);process.exitCode=1})

