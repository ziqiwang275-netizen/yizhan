'use strict'
const {assert,original,get,save,json,bytes,groups,apis}=require('./common.cjs')
// Keep parcel motion and scoring in the original isolated B06 animation functions.
function adapt(code,group){
 const modes=group==='modes'
 const at=code.indexOf('function render(g,im,o,')
 assert(at>0)
 const lines=code.slice(at).split('\n')
 const marks=[
  ['root.BeltFX.draw','motion'],['for(let i=0;i<stock.length','stock'],
  [modes?"if(theme!=='region')info.signs":"face(g,im,o,i)",'signs'],
  ['const n=stock[i]','stock'],['info.particles=root.PackFX.draw','pack'],
  [modes?'const delta=relax':'for(const [at,i]of row.queue','arrivals'],
  [modes?'const shelf=place':'if(after){',modes?'parcel':'placed'],
  [modes?'root.TicketFX.draw':'info.receipt=root.TicketFX.draw','receipt']
 ]
 if(modes)marks.push(["g.drawImage(im['badge_'",'badge'],['if(bin)root.ReturnFX.draw','bin'],['if(scale)root.WeighFX','scale'],['if(!pack&&!bin)','placed'],["if(stage!=='play')overlay",'shade'])
 else{
  marks.push(['if(o.scale)root.WeighFX','scale'],['const a=p||','parcel'])
  if(group==='promo')marks.push(['root.ShiftFX.draw','actor'])
  else marks.push([group==='mega'?'if(o.bin)root.ReturnFX':'root.ReturnFX.draw','bin'])
 }
 for(const [match,key]of marks){
  const indexes=lines.flatMap((l,i)=>l.trimStart().startsWith(match)?[i]:[])
  assert.equal(indexes.length,1,group+' '+match)
  lines[indexes[0]]="im.mark('"+key+"');"+lines[indexes[0]]
 }
 let result=code.slice(0,at)+lines.join('\n')
 function patch(a,b){
  assert.equal(result.split(a).length,2,a)
  result=result.replace(a,()=>b)
 }
 patch('g.drawImage(plate,0,0,o.W,o.H)','plate(true)')
 patch('g.drawImage(plate,0,0,W,H)',"plate(false);im.mark('meter')")
 if(modes){
  patch('const [bx,by,bw,bh]=board',"im.mark('board');const [bx,by,bw,bh]=board")
  patch('card.draw(g,im,{x,y,w,id:d.id})',"im.mark('card');card.draw(g,im,{x,y,w,id:d.id});im.mark('heading')")
  patch('for(const b of buttons)drawButton',"im.mark('buttons');for(const b of buttons)drawButton")
  patch('const hint=pause?', "im.mark('hint');const hint=pause?")
  patch("if(theme!=='region')for(const [i,[,y,,h]]","if(!im.hide.signs&&theme!=='region')for(const [i,[,y,,h]]")
 }else patch('for(const [i,[,y,,h]]of o.layout.heads.entries()){','if(!im.hide.signs)for(const [i,[,y,,h]]of o.layout.heads.entries()){')
 return result
}
const focus={promo:{four:2050,dense:1250,five:1430,reveal:930,clothes:480},
 fresh:{single:2060,lower:1240,twin:1440},night:{open:1840,scan:820,rush:2460},
 mega:{arrival:1340,finale:2060,brisk:1250},
 modes:{night_rush:2180,scan_mystery:590,heavy_express:2100,return_storm:1870,dual_turbo:2050,easy:2050,mild:2050,brisk:2220}}
const m=get('manifest'),scenes={},scripts=[]
for(const group in groups){
 const {code,data,fx}=original(group),adapted=adapt(code,group)
 scripts.push(';(function(globalThis,DATA,module){\n'+adapted+'\nDispatchEngines.'+group+'=globalThis.'+apis[group]+'\n})({},DispatchGallery.data.'+group+')')
 for(const [id,arr]of Object.entries(data.layouts)){
  const o=arr[0],row=o.sample||fx.rows[id],q=o.sample?{duration:o.duration,start:1000,land:1750}:fx.timing(id)
  const ms=focus[group][id],title=row.title||row.name
  const steps=o.sample?[[0,'来件'],[1000,'拿取'],[1500,'对位'],[1750,row.bin?'入筐':row.scale?'上秤':'落位'],[row.scale?2780:2050,'回执']]:fx.marks(id)
  if(row.kind==='obscured')steps.push([300,'扫码'],[900,'揭示'])
  if(row.kind==='fragile')steps.push([2500,'加固'])
  if(!steps.some(v=>v[0]===0))steps.unshift([0,'起点'])
  if(!steps.some(v=>v[0]===ms))steps.push([ms,'特写'])
  steps.sort((a,b)=>a[0]-b[0])
  const entry=m.entries.find(e=>e.group===group&&e.family===id)
  const first=steps.find(([,label])=>label==='扫码')?.[0]??q.start
  assert(steps.every(([t])=>t>=0&&t<=q.duration),id)
  scenes[group+'-'+id]={group,family:id,id,title,ms,steps,duration:q.duration,first,land:q.land,
   urgent:id==='dense'||!!(row.mix?.urgent&&!o.twin),items:data.items?.slice(0,o.rack.cols*4).map(t=>t.name),item:row.item,
   theme:entry.theme,stock:row.stock,z:row.z}
 }
}
for(const n of [2,3])scripts.push(';(function(globalThis){\n'+bytes('../b12/rhythm.js')+'\n'+bytes('../b12/phase'+n+'/motion.js')+'\nDispatchEngines.wind'+n+'=globalThis\n})({})')
save('effects.js',"'use strict'\nconst DispatchEngines={}\n"+scripts.join('\n')+'\nglobalThis.StationEngines=DispatchEngines\n')
json('scenes',scenes)
console.log(Object.keys(scenes).length)
