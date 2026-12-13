'use strict'
// Inspect actual draw calls as well as the staged receipt, at logical size.
const {load,im,fx,layouts,frame,createCanvas,out}=require('./render.cjs')
const {probe}=require('./cues.cjs')
const assert=require('node:assert/strict')
const report={scope:'offline art samples, 1x',frames:0,paired:0,maxParticles:0,sizes:[],rescueButtons:[],clockComparisons:0}
const cues=require('./cues.json')
async function check(){
 assert.deepEqual(probe(),cues)
 await load()
 const lookup=new Map(Object.entries(im).map(([key,p])=>[p,key]))
 for(const [i,{W,H}]of layouts.base.entries()){
  const c=createCanvas(W,H),g=c.getContext('2d'),pics=[],words=[]
  const draw=g.drawImage.bind(g),fill=g.fillText.bind(g)
  g.drawImage=(p,...args)=>{pics.push(lookup.get(p));draw(p,...args)}
  g.fillText=(txt,...args)=>{words.push(String(txt));fill(txt,...args)}
  const has=k=>pics.includes(k),count=k=>pics.filter(x=>x===k).length
  const sample=(id,t,low,live={})=>{
   const o=layouts[fx.family(id)][i]
   pics.length=words.length=0
   const f=frame(o,id,t,low,1,c,live)
   report.frames++
   assert.deepEqual(f.pause.slice(2),[48,48])
   for(const [x,y,w,h]of [o.wx,o.dy])assert(x>=0&&x+w<=W&&y+h<=f.pause[1])
   assert(f.particles<=(low?0:16))
   report.maxParticles=Math.max(report.maxParticles,f.particles)
   const receipts=words.filter(w=>/^\+\d+$/.test(w))
   assert(receipts.length<=1&&receipts.every(w=>w==='+'+f.bonus),id+' duplicated/mismatched ticket')
   if(!f.packed)assert(!has('seal_handle')&&!words.includes('已发货'))
   return f
  }
  const periods={
   vip:[1619,1620,1870],gold:[1619,1620,1858,1920,2025,2240],clear:[920,1619,1620,1920],
   urge:[2389,2390,3979,3980,10799,10800],stall:[3799,3800,4199,4200],
   helper:[1000,1149,1150,1183,1216,1850,2060,2760,2960,3040,3510],clerk:[925,1166],
   breath:[1399,1400,1599,1600,6799,6800,10799,10800],
   rescue:[979,980,1799,1800,2399,2400,2640,8399,8400]
  }
  periods.daily=periods.rescue
  const cases={}
  for(const id of Object.keys(fx.rows)){
   const o=layouts[fx.family(id)][i],q=fx.timing(id)
   const times=[...new Set([0,180,396,650,799,800,885,1038,1100,1220,1420,1910,2150,q.duration,...(periods[id]||[]),...fx.marks(id).map(m=>m[0])])].sort((a,b)=>a-b)
   const baseline=new Map()
   cases[id]=times.length*2
   for(const low of [false,true]){
    let badge
    for(const t of times){
     const f=sample(id,t,low),{ms,age}=f
     const key=[f.step,f.score,f.combo,f.stop,f.flow,f.overflow,f.hits,f.locks,f.packedCount,f.seconds]
     if(low){assert.deepEqual(key,baseline.get(t));report.paired++}
     else baseline.set(t,key)
     if(f.packed){
      assert.equal(has('seal_handle'),!low&&age>=238&&age<405)
      if(age===300&&!low)assert.equal(words.filter(v=>v==='已发货').length,1)
     }
     if(f.V){
      assert.equal(f.taken,t>=1620)
      if(!f.packed)assert.equal(count('crVIP'),1)
      assert.equal(f.score,t<1620?1500:id==='gold'?1951:1550)
     }
     if(f.C){
      assert.equal(count('crSeal'),t>=800&&t<1620?3:0)
      assert.equal(f.locks.includes(1),t<1620)
      assert.equal(f.score,t>=1620?953:820)
     }
     if(f.R){
      assert.equal(f.overflow,t<800?2:t<2400?3:0)
      assert.equal(!!f.panel,t>=980&&t<2400)
      assert.equal(count('scrim'),f.panel?1:0)
      assert.equal(count('slip'),f.panel?4:0)
      assert.equal(has('primary'),f.step==='ask')
      if(f.failed)assert(!words.includes('快满了，试试喘息'))
      if(t===1300||t===1180){
       assert(f.panel.no[0]+f.panel.no[2]+8<=f.panel.yes[0])
       for(const [x,y,w,h] of [f.panel.no,f.panel.yes])assert(x>=0&&x+w<=W&&w>=44&&h>=44&&y>=o.work&&y+h<=o.shelfEnd)
       if(!low&&id==='rescue')report.rescueButtons.push({W,H,...f.panel})
      }
      if(t>=1800&&t<2400)assert.equal(Object.keys(f.panel).length,0)
      assert.equal(!!f.stop,t>=2400&&t<8400)
      const n=pics.filter(k=>k&&(f.daily?/^promo\d$/:/^scanZone\d$/).test(k)).length
      if(t<2400)assert.equal(n,12)
      if(t>=2640&&t<8400)assert.equal(n,5)
      if(f.daily)assert(words.includes('第 2 波'))
     }
     if(f.B){
      assert.equal(has('promo1'),t>=1400)
      assert.equal(f.score,t>=1600?650:630)
      assert.equal(words.some(w=>w.startsWith('狂热')),t>=800&&t<6800)
      assert.equal(!!f.stop,t>=800&&t<10800)
      if(f.stop)assert(has('breathClay')&&words.includes('1次')&&words.includes('停带 '+Math.ceil(f.stop)+'s'))
      assert(f.clock.badge[1]>=o.work)
      if(t===800)badge=f.clock
      else if(t>800&&t<10800){assert.deepEqual(badge,f.clock);report.clockComparisons++}
     }
     if(f.H){
      if(ms>=0&&f.hits<5)assert(has('helperClay')&&words.includes('1次')&&words.includes('帮手余 '+(5-f.hits)+' 件'))
      assert.equal(f.hits?cues.crew[f.hits-1].helper:5,5-f.hits)
      assert.equal(f.score,400+(cues.crew[f.hits-1]?.score||0))
      assert.equal(count('fresh4'),2)
      assert.equal(count('crewHull'),Number(ms>=0&&t<3510))
     }
     if(id==='clerk')assert(has('crewPass')&&!has('crewHull')&&has('large')&&f.combo===3&&f.score===(ms>=0?830:820))
     if(id==='stall')assert(has('crVan')&&has('crService')===(ms>=0&&ms<3000)&&!f.flow)
     if(id==='urge'){
      assert.equal(has('crArrows'),t>=800&&t<2390)
      assert.equal(has('crBell'),t>=800&&t<10800)
      assert.deepEqual(f.locks,t<2390?[1,2]:t<3980?[2]:[])
     }
     if(id==='skip')assert(f.score===820&&f.locks.includes(0)&&!f.receipt)
     if(id==='group')assert.equal(f.score,t<800?820:987)
    }
   }
  }
  for(const low of [false,true]){
   for(const id of ['rescue','daily','clear']){
    const f=sample(id,2600,low,{cancel:true,interactive:true})
    assert.equal(f.step,'cancel')
    assert(!f.revived&&!f.packed&&f.bonus===0&&f.overflow===(f.R?3:0))
   }
   const early=sample('urge',1300,low,{manual:{2:900}})
   assert.deepEqual(early.locks,[1])
   assert(has('crArrows'))
   for(const z of [0,1,3]){
    const f=sample('clear',1920,low,{zone:z})
    assert(f.packed&&f.bonus===cues.clear[z].score)
    const v=sample('vip',1920,low,{zone:z})
    assert(v.taken&&v.bonus===cues.vip[z].score)
   }
  }
  report.sizes.push({W,H,cases})
 }
 out('checks/scenes.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.frames,'render samples',report.paired,'paired comparisons',report.maxParticles,'particles max',report.clockComparisons,'frozen clock samples')
}
check().catch(e=>{console.error(e);process.exitCode=1})
