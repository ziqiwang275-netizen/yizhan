'use strict'
const {assert,createCanvas,art,windows,json,proof}=require('./common.cjs')
const {load,frame,scenes,diff,entry}=require('./render.cjs')
const kit=art('B01','foundation/source/kit.cjs')
const probes=[
 ['special-large',1920,'placed',a=>a.slots===2&&a.settled],
 ['special-scan',1100,'arrivals',a=>a.busy],
 ['wrap-manual',2850,'lock',a=>a.s.locked&&a.s.wrapping],
 ['stations-weigh',2020,'scale',a=>a.phase==='weighing'&&!a.points],
 ['stations-weigh',2850,'placed',a=>a.phase==='placed'&&a.points===10],
 ['stations-lock',2660,'lock',a=>a.waiting&&!a.placed],
 ['stations-busy',1770,'scale',a=>a.phase==='refused'&&!a.points],
 ['stations-rush',1190,'held',a=>!!a.clock&&!!a.held],
 ['stations-delay',3710,'notice',a=>a.expired&&!a.held&&a.points===-50],
 ['stations-returns',1838,'bin',a=>a.phase==='received'&&a.points===10],
 ['stations-reject',1780,'bin',a=>a.phase==='refused'&&!a.points],
 ['dispatch-clear',920,'event',a=>a.selecting&&a.locks.includes(1)],
 ['dispatch-helper',1300,'crew',a=>a.H],
 ['dispatch-group',1100,'receipt',a=>a.packed&&a.receipt],
 ['dispatch-skip',1100,'lock',a=>!a.packed&&!a.receipt&&a.locks.includes(0)],
 ['dispatch-gold',1920,'receipt',a=>a.packed&&a.receipt],
 ['dispatch-daily',1180,'panel',a=>a.failed&&a.panel.yes&&a.panel.no],
 ['lessons-lower',580,'guide',a=>a.guide&&a.box.lane===1]
]
async function main(){
 await load()
 const results=[]
 for(const [id,ms,key,test]of probes)for(const [i,win]of windows.entries())for(const low of [false,true]){
  const a=frame(id,i,1,{ms,low}),b=frame(id,i,1,{ms,low,hide:{[key]:true}})
  assert(test(a.stats),[id,ms,win,low].join('/'))
  assert.deepEqual(a.stats,b.stats)
  const delta=diff(a,b)
  assert(delta.changed>0,[id,ms,win,low,key].join('/'))
  results.push({id,ms,win,low,key,pixels:delta.changed})
 }
 json('states',results);console.log(results.length)
 for(const [id,ms]of Object.entries({'special-large':1920,'special-scan':1100,'wrap-manual':2850,'stations-weigh':2020,'stations-lock':2660,'stations-rush':1190,'stations-delay':3710,'stations-returns':1838,'dispatch-gold':1920,'dispatch-helper':1300,'dispatch-group':1100,'dispatch-daily':1180,'lessons-first':460,'lessons-pack':1120,'lessons-lower':580})){
  const page=createCanvas(1630,1060),g=page.getContext('2d')
  g.fillStyle='#10352f';g.fillRect(0,0,page.width,page.height)
  kit.label(g,scenes[id].title+'   /   '+ms+' ms',24,34,24,'heading','#ffda8b','left')
  let x=15
  for(const [i,win]of windows.entries()){
   const e=entry(id,i)
   kit.label(g,win.replace('x',' × '),x,76,18,'heading','#ace9ce','left')
   g.drawImage(frame(id,i,1,{ms}),x,99);x+=e.W+20
  }
  proof('phones/'+id,page)
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
