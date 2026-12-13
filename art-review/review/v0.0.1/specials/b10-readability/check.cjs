'use strict'
// Read commands issued by the offline renderer in phone coordinates, with no DPR scaling.
const {folder,read}=require('../../alignment/measure.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const p=require(path.join(folder('B04'),'pressure/source/render.cjs'))
const round=n=>+n.toFixed(3)
function monitor(o) {
 const c=p.createCanvas(o.W,o.H),g=c.getContext('2d')
 const rect=g.roundRect.bind(g),text=g.fillText.bind(g),labels=[],clocks=[]
 g.roundRect=(x,y,w,h,...args)=>{
  if(h===20.75&&(w===32||w===38))clocks.push({x,y,w,h:h+1.25})
  return rect(x,y,w,h,...args)
 }
 g.fillText=(word,...args)=>{
  const m=g.getTransform(),size=parseFloat(g.font.match(/[\d.]+px/)[0])
  labels.push({word,size,xScale:round(m.a),yScale:round(m.d),maxWidth:args[2],width:round(g.measureText(word).width)})
  return text(word,...args)
 }
 return (id,ms,low)=>{
  labels.length=clocks.length=0
  const {s,stats}=p.frame(o,id,ms,low,1,c)
  return {s,stats,labels,clock:clocks.at(-1)}
 }
}
function typography(render,o,low){
 const {labels,stats}=render('rush',1510,low)
 const expected={'警报':16,'再漏1件就爆仓':o.W<390?15:16,'已打包16·3连包':14,'3连包':14,'1s':16}
 assert.equal(stats.ticketSum,8160)
 assert.equal(stats.tickets,1)
 assert.equal(stats.danger,true)
 const result=[]
 for(const [word,size] of Object.entries(expected)){
  const item=labels.find(t=>t.word.replaceAll(' ','')===word)
  assert(item,o.id+' missing '+word)
  assert.equal(item.size,size)
  assert(item.xScale>=.9&&item.yScale>=.99)
  if(item.maxWidth)assert(item.width<=item.maxWidth)
  result.push(item)
 }
 return result
}
function clearance(o,render,id,low){
 const end={rush:2170,loss:1580,stop:12100}[id],step=id==='stop'?100:8
 let shown=0,held=0,faces=0,nearest=Infinity
 for(let ms=0;ms<end;ms+=step){
  const {s,stats,labels,clock}=render(id,ms,low)
  const parcel=s.boxes.find(b=>b.urgent!=null)
  if(!parcel)continue
  shown++
  const desc=[o.id,id,ms,low?'low':'normal'].join(' ')
  assert(clock,desc)
  const time=labels.find(l=>l.word===Math.ceil(parcel.urgent)+'s')
  assert(time&&time.size===16&&time.width<=time.maxWidth,desc)
  const {x,y,w,h}=clock,[,headY,,headH]=o.layout.heads[0]
  assert(x>=0&&x+w<=o.W&&y>=o.work&&y+h<=o.shelfEnd,desc)
  assert(y+h<=headY-1||y>=headY+headH+1,desc+' header')
  if(stats.held?.id===parcel.id)held++
  for(const b of s.boxes){
   if(b===parcel||b.drag||stats.held?.id===b.id)continue
   // Conservative rectangle of the printed face of another moving belt parcel.
   // This tests the clock, not natural occlusion by the player's lifted box.
   const {boxW:a,cy}=o.lanes[b.l],cx=Math.max(a*.51,Math.min(o.W-a*.51,p.fx.px(o,b.p)))
   const dx=Math.max(x-cx-a*.30,cx-a*.30-x-w)
   const dy=Math.max(y-cy-a*.35,cy-a*.17-y-h)
   const gap=Math.max(dx,dy)
   assert(gap>=1,desc+' clearance to label '+b.id+' is '+round(gap))
   nearest=Math.min(nearest,gap)
   faces++
  }
 }
 assert(shown&&faces)
 if(id!=='stop')assert(held)
 return {id,low,stepMs:step,endExclusive:end,shown,held,faces,nearest:round(nearest)}
}
async function main(){
 await p.load()
 const screens=p.layouts.six.map(o=>{
  assert.equal(o.layout.targets.length,6)
  assert(o.layout.targets.every(a=>a[2]>=44))
  const render=monitor(o)
  const labels=typography(render,o,false)
  assert.deepEqual(typography(render,o,true),labels)
  const clips=['rush','loss','stop'].flatMap(id=>[false,true].map(low=>clearance(o,render,id,low)))
  return {id:o.id,boxWidth:round(o.layout.boxW),targetWidth:round(o.layout.targets[0][2]),labels,clips}
 })
 const clips=screens.flatMap(o=>o.clips),totals={}
 for(const k of ['shown','held','faces'])totals[k]=clips.reduce((n,a)=>n+a[k],0)
 totals.minClearance=Math.min(...clips.map(a=>a.nearest))
 const {fits}=read('B03','shelf/inventory')
 const sizes=fits.filter(f=>f.cols===6&&f.rows===6)
 assert.equal(sizes.length,5)
 const {numberOfLayouts,labels,ratio,minFont,minWidth,minHeight,minGap,screens:receipts}=read('B07','results/checks/scenes')
 assert.equal(numberOfLayouts,48)
 assert(receipts.filter(s=>s.sample==='win').length===4&&receipts.filter(s=>s.sample==='win').every(s=>s.rows===11))
 assert(ratio>=4.5&&minWidth>=44&&minHeight>=44&&minGap>=8)
 const results={numberOfLayouts,labels,ratio,minFont,minWidth,minHeight,minGap}
 const solo=read('B05','urgent/checks')
 assert(solo.windows.every(s=>s.hudClearance>=1))
 const log={scope:'offline only, clock vs belt face bounds [-.30,.30] x [-.17,.35] times box width',totals,screens,solo,expanded:sizes,results}
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(log,null,2)+'\n')
 console.log(totals,results)
}
main().catch(e=>{console.error(e);process.exitCode=1})
