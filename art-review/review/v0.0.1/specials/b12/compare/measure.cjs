'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs')
const {open,canvas,windows,ids,local,save,json,idle,top}=require('./source.cjs')
const original=process.argv.includes('--original'),tag=original?'original':'current'
if(original)assert(!fs.existsSync(local('original.json')),'The initial measurement is immutable')
const report={hz:60,period:10800,rows:[]}
const fix=n=>+n.toFixed(3)
// Area weighted by actual RGB change. One unit = one 360-wide logical pixel
// changing all three channels by 255. This is a visual comparison, not a user test.
async function run(win,id,strip,i){
 const v=await open(win,id),{W,H,s,hud}=v.o,h=hud.y
 const base=canvas(W,H,1),{c,g}=canvas(W,h,1)
 idle(v,base.g,0,0)
 const reset=()=>{g.save();g.imageSmoothingEnabled=false;g.drawImage(base.c,0,0);g.restore()}
 reset()
 const still=Buffer.from(c.data()),u=3*255*s*s
 let prev=still,peak=0,area=0,active=0,travel=0,fast=0,at=0
 for(let f=0;f<=648;f++){
  const ms=f*1000/report.hz
  reset();top(v,g,ms)
  const a=c.data()
  let delta=0,step=0
  for(let j=0;j<a.length;j+=4){
   for(let b=j;b<j+3;b++){
    delta+=Math.abs(a[b]-still[b])
    step+=Math.abs(a[b]-prev[b])
   }
  }
  delta/=u;step/=u
  if(!f||f===648)assert.equal(delta,0)
  if(delta>peak){peak=delta;at=ms}
  if(delta>1)active++
  area+=delta;travel+=step;fast=Math.max(fast,step)
  prev=Buffer.from(a)
 }
 const row={win,theme:v.theme,peak:fix(peak),average:fix(area/648),active:fix(active/60),
  travel:fix(travel),fast:fix(fast),at:Math.round(at)}
 report.rows.push(row)
 if(strip){
  idle(v,base.g,v.peak)
  strip.g.drawImage(base.c,0,0,W,h,0,i*h,W,h)
 }
}
async function main(){
 for(const win of windows){
  const strip=win==='390x845'?canvas(390,5*91,1):null
  for(const [i,id]of ids.entries())await run(win,id,strip,i)
  if(strip)save('proof/'+tag+'.png',strip.c.toBuffer('image/png'))
  console.log(win,report.rows.filter(v=>v.win===win).map(v=>[v.theme,v.peak,v.average,v.active,v.travel,v.fast].join(' ')).join('\n'))
 }
 json(tag+'.json',report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
