'use strict'
// Compare a mid-return catch to the same retry after the parcel has settled.
// The original B06 painter still chooses points, warning state and receipt.
const assert=require('node:assert/strict'),{open,windows}=require('../b12/compare/source.cjs')
const {createCanvas}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs')
const ids=['five','dense','four','twin','single','lower','open','scan','rush','arrival','finale','brisk']
const rows=[]
function retry(v,g,low,wrong,during){
 const {o,zone,id}=v,t=v.api.ShopTrial(v)
 function point(z){
  const [x,y,w,h]=o.layout.cells[z][1]
  return [x+w/2,y+h/2]
 }
 function show(ms){
  const f=t.frame(ms,low)
  const r=v.draw(g,v.peak,{...f,low})
  // A delayed retry after cancellation arrives 60 ms into the permitted recovery.
  const recovering=!during&&!wrong&&(ms===1390||ms===1560)
  if(low||v.alarm||ms>=1200&&ms<=1560&&!recovering)assert.equal(r.amount,0,id+' should be still at '+ms)
  else if(recovering)assert(r.amount>=0&&r.amount<=v.api.ShopFocus.ease(60/760))
  if(ms===1660)assert.equal(r.amount,0)
  return {s:r.state,live:f.live}
 }
 const down=(n,p)=>t.begin(n,p.box.x,p.box.y,p.neighbors)
 if(v.scan){
  assert(down(0,show(0).s));t.end(20,low)
  assert.equal(show(619).s.visible,false);assert(!t.waiting)
  assert.equal(show(620).s.visible,true)
 }
 const initial=show(950).s
 assert(down(950,initial))
 t.move(1110,...point((zone+1)%o.layout.targets.length))
 t.end(1150,low,!wrong)
 const at=during?1210:1390,r=show(at)
 assert.equal(r.live.back,during)
 assert.equal(r.s.score,initial.score)
 assert.equal(!!r.live.graced,!wrong)
 assert.equal(r.s.step,during?(wrong?'wrong':'back'):'ready')
 const pick=t.pickup()
 assert(pick)
 if(during)assert.deepEqual([pick.x,pick.y],[r.s.held.x,r.s.held.y])
 assert(!t.begin(at,-100,-100,r.s.neighbors))
 assert(t.begin(at,pick.x,pick.y,r.s.neighbors),id+' retry')
 const caught=show(at)
 assert.equal(caught.s.step,'drag');assert(!caught.live.back&&!caught.live.message)
 if(during&&!low)for(const k of ['x','y','w','h','angle'])assert(Math.abs(caught.s.held[k]-pick[k])<1e-6,id+' jump '+k)
 assert(!t.begin(at,pick.x,pick.y))
 t.move(1450,...point(zone));t.end(1480,low)
 const end=show(1560).s
 assert(t.finished&&end.points>0&&end.score===initial.score+end.points,id)
 assert(!t.begin(1580,pick.x,pick.y))
 t.end(1580,low);show(1660)
 assert.equal(show(1900).s.score,end.score)
 return {score:end.score,points:end.points,packed:end.packed,combo:end.combo}
}
async function main(){
 for(const win of windows){
  const [w,h]=win.split('x').map(Number),g=createCanvas(w,h).getContext('2d')
  for(const id of ids){
   const v=await open(win,id)
   for(const wrong of [true,false]){
    const baseline=retry(v,g,false,wrong,false)
    for(const low of [false,true]){
     assert.deepEqual(retry(v,g,low,wrong,true),baseline)
     rows.push({win,id,low,wrong,...baseline})
    }
   }
  }
  console.log(win,rows.length,'catches')
 }
 assert.equal(rows.length,192)
 fs.writeFileSync(path.resolve(__dirname,'handoff.json'),JSON.stringify({catches:rows.length,rows},null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
