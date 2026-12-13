'use strict'
// Each legacy painter keeps its own globals. Mark only the boundaries between paint passes.
const {assert,original,get,save,json,groups,apis}=require('./common.cjs')
const passes={
 wrap:[
  ['let guideBox,held','arrivals'],['ShiftFX.draw','actor'],['if(s.locked){','notice'],
  ['for(let k=0;k<L.cells.length;k++){','stock'],['const cells=L.cells[z],row','receipt'],
  ['if(s.tutorial)spot','guide'],['if(s.locked||complete','lock'],["if(s.tutorial==='drag'||",'guide'],
  ['if(held){','held'],['if(elapsed>=0&&elapsed<650)','receipt'],['if(s.tutorial)TeachFX','guide']
 ],
 special:[
  ['l.order.forEach','arrivals'],['ShiftFX.draw','actor'],['const before={last','notice'],
  ['if(!packed)for','stock'],['if(packed){','receipt'],['const [x,y,w,h]=cell,cx','placed'],
  ['if(guide)spot','guide'],['if(held){','held'],['if(settled&&age<650','receipt'],['if(guide)MarkFX','guide']
 ],
 stations:[
  ['for(const i of [0,2])','arrivals'],['if(!held&&','parcel'],['const placedBox=','stock'],
  ['lock(g,im,o,lockCol','lock'],['WeighFX.draw(g,im','scale'],['if(o.bin)ReturnFX','bin'],
  ['if(!o.bin){','notice'],['if(guide)StationGuide','guide'],['if(held){','held'],
  ['if(expired)hero','parcel'],['if(placed&&!returned)','placed'],['TicketFX.draw','receipt'],['if(returned&&after&&age','receipt']
 ],
 dispatch:[
  ['if(!o.scale)ShiftFX',"o.scale?'scale':'actor'"],['if(o.bin)ReturnFX','bin'],
  ['notice(g,im,o,f','notice'],['dock(g,im,o,f','tools'],['const n=counts[i]','stock'],
  ['const boxes=Array.from','receipt'],['if(locked&&!done)','lock'],['if(urge&&i===1','event'],
  ['if(held&&V&&!locked)','guide'],['if(V){','arrivals'],['if(f.taken){','parcel'],
  ['const a=belt(W*.69','parcel'],['const times=story.targets','parcel'],['const p=slot(o,4,2)','held'],
  ['if(ms>=0&&t<3510)','crew'],['const a=.68*W','arrivals'],['const p=at(belt(.68','crew'],
  ['if(!f.revived){','arrivals'],['for(let j=0;j<12','arrivals'],['if(stall)CrownFX','event'],['result.panel=rescue','panel']
 ],
 lessons:[
  ['if(held){','arrivals',0],['WeighFX.draw','scale'],['ReturnFX.draw','bin'],['ShiftFX.draw','actor'],
  ['const placedBox=','stock'],['if(after){','receipt'],['if(guide){','guide'],['if(held){','held']
 ]
}
function adapt(code,group){
 const at=code.indexOf('function render(g,im,o,')
 assert(at>0)
 const lines=code.slice(at).split('\n')
 for(const [match,key,n]of [...passes[group],['BeltFX.draw','motion']]){
  const hits=lines.map((l,i)=>l.trimStart().startsWith(match)?i:-1).filter(i=>i>=0)
  assert(n!=null?hits.length>n:hits.length===1,[group,match,hits].join(' '))
  const i=hits[n||0]
  lines[i]='im.mark('+(key.includes('?')?key:JSON.stringify(key))+');'+lines[i]
 }
 let result=code.slice(0,at)+lines.join('\n')
 function patch(a,b){
  assert.equal(result.split(a).length,2,a)
  result=result.replace(a,()=>b)
 }
 patch('g.drawImage(plate,0,0,o.W,o.H)','plate(true)')
 patch('g.drawImage(plate,0,0,W,H)',"plate(false);im.mark('meter')")
 if(group==='wrap'||group==='special')patch("g.drawImage(im['desk'+o.id],0,o.shelfEnd,W,o.deskH)","im.desk()")
 if(group==='dispatch')patch('return TicketFX.draw(g,im,{ms:a',"im.mark('receipt');return TicketFX.draw(g,im,{ms:a")
 // Delegate texture lookup so the two scan overrides do not eagerly load unrelated props.
 return result.replaceAll('{...im,scanZone1:pic(1)}','{__proto__:im,scanZone1:pic(1)}')
}
const focus={
 wrap:{teach:1980,manual:2850,partial:3340,flow:2750,auto:4760,late:4880,blocked:2440},
 special:{large:1920,last:1920,shrink:1920,scan:1100,auto:430},
 stations:{weigh:2020,lock:2660,busy:1770,need:1780,rush:1190,delay:3710,returns:1838,reject:1780},
 dispatch:{vip:1300,gold:1920,breath:1520,clear:920,helper:1300,clerk:1010,urge:1800,stall:910,group:1100,skip:1100,rescue:1180,daily:390},
 lessons:{first:460,full:1920,pack:1120,south:1920,lower:580,upper:1190}
}
function main(){
 const scenes={},scripts=[],m=get('manifest')
 for(const group in groups){
  const {code,data,fx,view}=original(group)
  const adapted=adapt(code,group)
  const modes=fx.rows||fx.modes||data.tracks?.clips||new Function('return '+view.split('const modes=')[1].split('\n }')[0]+'}')()
  assert.deepEqual(Object.keys(modes).sort(),Object.keys(focus[group]).sort())
  scripts.push(';(function(globalThis,DATA,module){\n'+adapted+'\nDispatchEngines.'+group+'=globalThis.'+apis[group]+'\n})({},DispatchGallery.data.'+group+')')
  for(const [id,v]of Object.entries(modes)){
   const family=fx.family?fx.family(id):'base',q=fx.timing?fx.timing(id):v
   const title=v.title||v[3]||v[1]
   const ms=focus[group][id],duration=q.duration
   let steps
   if(group==='dispatch')steps=fx.marks(id)
   else if(group==='wrap'){
    const labels={grab:'抓起',land:'锁列',wrap:'加固',unlock:'解锁',reject:'拒收',repeat:'再点'}
    steps=q.events.filter(e=>labels[e.kind]).map(e=>[e.t,labels[e.kind]])
    const finish=q.events.find(e=>e.kind==='pack')
    if(finish)steps.push([finish.t+300,'落章'])
   }else{
    const marks=view.slice(view.indexOf('const marks='),view.indexOf("buttons('marks'"))
    steps=new Function('q','id',marks+';return marks')(q,id)
   }
   if(steps[0][0]!==0)steps.unshift([0,'起点'])
   if(!steps.some(v=>v[0]===ms))steps.push([ms,'特写'])
   steps.sort((a,b)=>a[0]-b[0])
   assert(steps.every(([t])=>t>=0&&t<=duration),id)
   assert.equal(m.entries.filter(e=>e.group===group&&e.family===family).length,4)
   scenes[group+'-'+id]={group,family,id,title,ms,duration,steps}
  }
 }
 save('effects.js',"'use strict'\nconst DispatchEngines={}\n"+scripts.join('\n')+'\nglobalThis.StationEngines=DispatchEngines\n')
 json('scenes',scenes)
 console.log(Object.keys(scenes).length)
}
main()
