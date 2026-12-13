'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {data,layouts,code,local,read4}=require('./build.cjs')
const vm=require('node:vm'),api={},old={}
vm.runInNewContext(code,api)
for(const f of ['source/slot.js','source/scene.js'])vm.runInNewContext(read4(f),old)
const fx=api.SortFX,clips=api.B11Sort
const totals={windows:layouts.length,pairedStates:0,legacyStates:0,rendered:0,regrabs:0,reversible:0}
const rows=[]
const state=m=>[m.score,m.combo,m.chain,m.packed,...m.counts,m.drag?.b.i??-1]
function compareTimelines(o){
 for(const key of ['dispatch','many','relay','cancel','retry']){
  const clip=clips.scenes[key],times=new Set(clip.steps.map(s=>s[0]))
  for(const hz of [24,30,60]){
   for(let i=0;1000*i/hz<clip.duration;i++)times.add(Math.round(1000*i/hz))
  }
  for(const t of times){
   const m=clips.sample(o,key,t,false)
   assert.deepEqual(state(m),state(clips.sample(o,key,t,true)),key+' '+t)
   totals.pairedStates++
   if(['many','dispatch','cancel'].includes(key)){
    assert.deepEqual(state(m),state(old.SortFX.snapshot(o,key,t)),key+' '+t)
    totals.legacyStates++
   }
  }
 }
}
function retry(o,low,elapsed){
 const m=clips.practice(o,false)
 const cell=j=>{const [x,y,w,h]=o.layout.cells[j][1];return [x+w/2,y+h/2]}
 fx.grab(m,2,0);fx.move(m,170,...cell(1))
 const refusal=clips.release(m,180,false,low)
 assert.equal(refusal.kind,'wrong');assert.equal(m.score,1560)
 const t=180+elapsed,b=m.boxes[2],p=fx.returnPose(m,b,refusal,t,low)
 const which=fx.pick(m,t,p.x,p.y,low)
 assert.equal(which,2)
 fx.grab(m,which,t,p.x,p.y)
 assert(refusal.retired&&!fx.returning(m,b,t))
 fx.move(m,t+30,...cell(0))
 const event=clips.release(m,t+86,false,low)
 assert.equal(event.kind,'pack');assert.equal(event.points,113);assert.equal(m.score,1673)
 assert.equal(clips.release(m,t+93,false,low),undefined)
 const other=clips.practice(o,false)
 fx.grab(other,1,0);fx.move(other,80,...cell(1))
 const origin=other.drag.from.progress
 clips.release(other,110,true,low)
 assert.equal(other.boxes[1].start,origin-.2)
 fx.grab(other,1,400);clips.release(other,420,true,low)
 assert.equal(other.boxes[1].start,origin-.2)
 assert.deepEqual([other.score,other.combo],[1560,8])
 totals.regrabs++
}
async function check(o){
 const urls=new Map(),load=url=>{
  if(!urls.has(url))urls.set(url,loadImage(url.startsWith('data:')?url:local(url)))
  return urls.get(url)
 }
 const standard=await clips.open(data.standard,o.id,load),rush=await api.B11Pressure(data.pressure,o.id,load)
 const c=createCanvas(o.W,o.H),g=c.getContext('2d')
 function draw(k,t,low=false){
  const info=k==='rush'?rush.render(g,t,low):standard.render(g,k,t,low)
  totals.rendered++
  if(low)assert.equal(info.stats.particles,0)
  if(k!=='rush')assert(info.stats.stamps<=1&&info.stats.impacts<=1)
  return info.stats
 }
 compareTimelines(o)
 for(const low of [false,true]){
  for(const delta of [35,65,90,115])retry(o,low,delta)
  const verified=[]
  for(const at of [839,840,940,1040,1139,1140,1179,1180,1461]){
   const z=draw('many',at,low)
   assert.equal(z.points,at<840?1560:at<940?1725:at<1040?2045:2465)
   assert.equal(z.impacts,Number(low?at>=872&&at<980:at>=1140&&at<1180))
   if(at===1140){
    assert.equal(z.tickets,1);assert.equal(z.receipts[0].gain,905)
    assert(z.receipts[0].grouped&&z.receipts[0].chain===3)
   }
  }
  for(const t of [760,790,925,980,1050,1150,1160,1230,1440,1660]){
   const z=draw('relay',t,low)
   if(t>=980)assert(!z.main&&!z.stamps&&!z.zones.length)
   if(t>=1160)assert.equal(z.points,1769)
   if(t===1050||t===1230)assert(z.tickets===1&&z.receipts[0].gain===20)
  }
  for(const t of [700,766,790,1050,1220,1520]){
   const z=draw('retry',t,low)
   assert.equal(z.points,t<1220?1560:1673)
   if(t<1220)assert.equal(z.tickets,0)
  }
  for(const t of [1130,1190,1260,1420]){
   const z=draw('cancel',t,low)
   assert.equal(z.points,1560);assert.equal(z.combo,8);assert(!z.particles&&!z.tickets&&!z.stamps)
  }
  const high=draw('rush',1510,low)
  assert.equal(high.ticketSum,8160);assert.equal(high.main,low?0:1);assert.equal(high.particles,low?0:6)
  for(const [k,t]of [['dispatch',1500],['retry',790],['relay',1230],['many',1140],['rush',1510]]){
   draw(k,t,low);const expected=Buffer.from(c.data())
   draw(k,t+400,low);draw(k,t-240,low);draw(k,t,low)
   assert(expected.equals(Buffer.from(c.data())),k+' '+o.id+' seek')
   verified.push(k);totals.reversible++
  }
  rows.push({window:o.id,low,verified,groupPoints:905,highPoints:high.ticketSum})
 }
 const captures=[['relay',1230,'同列补位　+20'],['retry',790,'回带重抓　旧叉收起'],['many',1140,'三列合签　+905'],['rush',1510,'双带高峰　+8160']]
 const width=4*o.W+80,height=o.H+100
 const proof=createCanvas(width,height),ctx=proof.getContext('2d')
 ctx.fillStyle='#10352e';ctx.fillRect(0,0,width,height)
 label(ctx,'驿站不慌    /    B11   连续操作与发货',16,24,21,'heading','#fffaf0','left')
 label(ctx,o.id+'    /    1×',width-16,24,17,'heading','#98e7c8','right')
 for(const [i,[key,t,text]]of captures.entries()){
  const x=16+i*(o.W+16)
  label(ctx,text,x,62,16,'heading','#98e7c8','left')
  label(ctx,(t/1000).toFixed(2)+' s',x+o.W,62,16,'heading','#ffda85','right')
  draw(key,t);ctx.drawImage(c,x,84)
 }
 fs.writeFileSync(local('proof/'+o.id+'.png'),proof.toBuffer('image/png'))
}
async function main(){
 fs.mkdirSync(local('proof'),{recursive:true})
 for(const o of layouts)await check(o)
 fs.writeFileSync(local('checks.json'),JSON.stringify({totals,rows},null,2)+'\n')
 console.log(totals)
}
main().catch(e=>{console.error(e);process.exitCode=1})
