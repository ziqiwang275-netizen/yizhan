'use strict'
const {createCanvas,save,assert,file}=require('./source.cjs')
const {rows,hash,local,fs}=require('../b13/phase3/source.cjs')
const {loadImage}=require('@napi-rs/canvas')
const {scenes,request,paint,prepare}=Studio23
const {takes,counter,lobby}=Actor24
const sources=new Map()
const inputs=new Map(rows('../../b22/inputs').map(r=>[r[0],r]))
async function read(f){
 const path=file(f),rel=path.replaceAll('\\','/').split('/art-review/').at(-1)
 const key='art-review/'+rel
 if(!sources.has(key)){
  const row=inputs.get(key),sha=hash(fs.readFileSync(local(key)))
  if(row)assert.equal(sha,row[1],key)
  sources.set(key,[key,sha,row?.[4]||'B22 未列入',row?.[5]||''])
 }
 return loadImage(path)
}
const frame=(pair,after,k,t,low)=>{
 const {W,H}=pair.prev.o,c=createCanvas(W*2,H*2),g=c.getContext('2d')
 g.scale(2,2);paint(g,pair,after,k,t,low)
 return hash(c.data())
}
const report={layouts:0,comparisons:0,labels:0,actorClear:0,doubleDeviceHidden:0,pressCycles:0,poses:0,targets:0}
function pixels(pic){
 const c=createCanvas(pic.width,pic.height),g=c.getContext('2d')
 g.drawImage(pic,0,0)
 return c.data()
}
function label(old,next){
 const w=old.width,h=old.height
 assert.deepEqual([next.width,next.height],[w,h])
 const a=pixels(old),b=pixels(next)
 assert.notEqual(hash(a),hash(b))
 // Leave a pixel around the antialiased edge of the rounded print mask.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=Math.max(0,Math.abs((x+.5)*360/w-180)-94)
  const dy=Math.max(0,Math.abs((y+.5)*321/h-198)-70)
  if(dx*dx+dy*dy<=23*23)assert.equal(a.readUInt32LE((y*w+x)*4),b.readUInt32LE((y*w+x)*4))
 }
 report.labels++
}
function clear(g,[x,y,w,h]){
 const a=g.getImageData(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h)).data
 for(let i=3;i<a.length;i+=4)assert.equal(a[i],0,'actor crosses control')
}
function space(p,actors){
 const {W,H}=p.next.o,c=createCanvas(W,H),g=c.getContext('2d')
 const o=p.next.art?.e.o,controls=p.next.targets.map(a=>a.rect)
 if(o?.scale&&o.bin){
  assert.equal(o.actor,undefined)
  report.doubleDeviceHidden++;return
 }
 if(o?.scale)controls.push(o.scale)
 if(o?.bin)controls.push(o.bin)
 if(o)controls.push(...o.layout.cells.flat())
 const keys=o?['look','send','chain','alarm']:['idle','hug']
 for(const k of keys){
  for(let t=0;t<takes[k][1];t+=40){
   if(o)ShiftFX.draw(g,actors.im,{...o.actor,pose24:counter(k,t,false,-1)})
   else AchaiIdle.draw(g,actors.home,...p.next.layout.actor,0,false,lobby(k,t,false))
  }
 }
 for(const rect of controls)clear(g,rect)
 report.actorClear++
}
async function main(){
 const actors=await Actor24.load(read)
 for(const [k,[,end]] of Object.entries(takes)){
  let count=0,pressed=false,prior=-1
  for(let t=0;t<=end;t+=10){
   let p
   if(['win','loss','rest'].includes(k)){
    const ms=Actor24.resultTime(k,t,false)
    assert(ms>=prior);prior=ms
    p=AchaiResult.sample(k,ms)
   }else if(['idle','hug'].includes(k))p=lobby(k,t,false)
   else{
    p=counter(k,t)
    if(k==='alarm'&&t>=260&&t<=1360){
     assert.equal(p.tense,1)
     assert.equal(p.joy+p.grip+p.wag+p.breath+p.dip,0)
    }
    if(k==='alarm'&&t>=1560)assert.equal(p.tense,0)
    if(k==='chain'&&t>=555)assert.equal(p.joy+p.grip+p.tap,0)
    if(p.tap>0&&!pressed)count++
    pressed=p.tap>0
   }
   assert(!JSON.stringify(p).includes('null'))
   report.poses++
  }
  assert.equal(count,['send','chain','alarm'].includes(k)?1:0)
  report.pressCycles+=count
  const reduced=t=>{
   const c=createCanvas(320,230)
   Actor24.draw(c.getContext('2d'),actors,k,t,true)
   return hash(c.data())
  }
  assert.equal(reduced(200),reduced(end))
 }
 for(let slot=0;slot<4;slot++)for(const [i,row]of scenes.entries()){
  const {id,u}=request(i),v=await Routes17.load(id,slot,read,createCanvas,u)
  const pair=prepare(v),k=row[2],t=takes[k][2]
  if(v.art){
   const o=v.art.e.o,n=pair.next.art.e.o
   assert.deepEqual(n.layout,o.layout)
   assert.deepEqual(pair.next.art.e.dock,v.art.e.dock)
   for(const [name,pic] of Object.entries(v.art.im)){
    if(/^(region\d+|[a-z]+_parcel\d+)$/.test(name))label(pic,pair.next.art.im[name])
    else assert.equal(pic,pair.next.art.im[name])
   }
  }
  for(const low of [false,true]){
   const a=frame(pair,false,k,t,low),b=frame(pair,true,k,t,low)
   if(!low)assert.notEqual(a,b,'no change '+id+' '+slot)
   assert.deepEqual(pair.prev.targets,pair.next.targets)
   report.targets+=pair.next.targets.length
   assert.equal(frame(pair,false,k,t,low),a,'baseline drift')
   report.comparisons++
  }
  if(i<6)space(pair,actors)
  report.layouts++
  global.gc?.()
 }
 const list=[...sources.values()].sort(([a],[b])=>a.localeCompare(b))
 report.files=list.length
 report.B22=Object.fromEntries([...new Set(list.map(r=>r[2]))].map(k=>[k,list.filter(r=>r[2]===k).length]))
 save('inputs.csv',[['输入','SHA256','B22 用途','B22 对应候选'],...list].map(row=>row.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\n')+'\n')
 save('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
