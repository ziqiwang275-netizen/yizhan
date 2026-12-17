'use strict'
const {phone,load}=require('./boards.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {samples}=B39,{read}=Time39,layouts=Object.keys(B38.screens)
const report={scope:'B39 离线校样，受控片段与内存模拟',config:B39.audit,samples:Object.keys(samples).length,layouts:{},rates:{},browser:[],errors:[]}
async function art(){
 await load()
 const chars=require('../../B27/r01/typeface.json').chars
 assert.equal(report.samples,17)
 require('../../B34/r01/motion.js')
 let peak=0,tickets=0
 for(const [key,a] of Object.entries(B34.cases)){
  for(let ms=0;ms<=a.duration;ms++){
   const x=Seal.state(key,ms),y=Seal.state(key,ms,true)
   assert.equal(x.score,y.score);assert.deepEqual(x.tickets,y.tickets)
   assert.deepEqual(x.counts,y.counts);assert(!y.particles.length)
   peak=Math.max(peak,x.particles.length);tickets=Math.max(tickets,x.tickets.length)
  }
 }
 const rush=Seal.state('rush',600)
 assert(peak<=36&&tickets<=2&&rush.groups.length===1&&rush.tickets[0].points===8160)
 report.B34={peak,tickets,rush:rush.score}
 for(let i=0;i<3;i++){
  const s=Flow37.create('relax');s.tier=i;Flow37.act(s,'tier')
  assert.equal(B37.tiers[s.tier],samples[['mild','brisk','easy'][i]].name)
 }
 const win=Flow37.create('win'),ticket=Flow37.act(win,'video')
 assert(Flow37.finish(win,ticket,'ok'));assert(!Flow37.finish(win,ticket,'ok'));assert.equal(win.used,1)
 for(const [view,key,action] of [['up','rich','buy0'],['sign','first','receive'],['task','ready','claim0']]){
  const model=Route.create(view,key)
  Route.act(model,action);assert(model.msg)
  const balance=[model.cash,model.praise]
  Route.act(model,'back');Route.act(model,view);assert(!model.msg)
  if(view!=='up')Route.act(model,action)
  assert.deepEqual([model.cash,model.praise],balance)
 }
 for(const a of Object.values(samples).filter(a=>a.opening)){
  assert(a.opening.length>0);assert.equal(read(a.key,0).wave,1);assert.equal(read(a.key,1300).wave,2)
 }
 assert.deepEqual(['easy','mild','brisk'].map(k=>[samples[k].cols,samples[k].interval]),[[2,1.5],[3,1.1],[3,.85]])
 assert.deepEqual(samples.urge.states.map(s=>s.at),[0,1590,3190])
 assert.deepEqual(samples.manual.states.map(s=>s.at),[0,1210,3190])
 assert.equal(read('urge',1600).step.locks[2],true)
 assert.equal(read('urge',1600).step.locks[1],false)
 for(const [key,start,end] of [['stall',600,3600],['alarm',600,3600],['wave',600,10600],['overlap',300,10300]]){
  const from=read(key,start)
  for(let t=start;t<end;t+=20){
   const s=read(key,t)
   assert(s.stop&&!s.boost);assert.equal(s.travel,from.travel)
   assert.deepEqual(s.items,from.items)
  }
  assert(!read(key,end).stop)
  assert(read(key,end+60).travel>from.travel)
 }
 assert.equal(read('alarm',3680).status,'警报');assert(read('stall',3680).boost)
 assert.equal(read('wave',2000).wave,2);assert.equal(read('wave',6600).flow,0);assert.equal(read('wave',6600).stop,4)
 assert.deepEqual(samples.group.packs.map(p=>[p.gain,p.zone,p.ms]),[[200,0,600]])
 for(const k of ['empty','locked']){assert.equal(samples[k].packs.length,0);assert.equal(read(k,2000).score,1860)}
 assert(!read('locked',1500).step.locks[0]);assert.equal(read('locked',1500).step.counts[0],2)
 for(const hz of [20,30,60]){
  let frames=0
  for(const a of Object.values(samples)){
   let stamp=false
   for(let i=0;i<=a.duration*hz/1000;i++){
    const s=read(a.key,i*1000/hz)
    assert(!(s.stop&&s.boost));if(s.hit&&s.t>=s.hit.ms+200)stamp=true
    frames++
   }
   assert.equal(stamp,a.key==='group')
  }
  report.rates[hz]=frames
 }
 for(const id of layouts){
  const rec=report.layouts[id]={pairs:0,minPt:100}
  const {W,H}=B38.screens[id]
  for(const a of Object.values(samples))for(const t of new Set([0,a.focus,800,Math.min(1800,a.duration),a.duration])){
   const texts=[[],[]]
   for(const i of [0,1]){
    const c=phone(a.key,t,!!i,id,(str,w,width,pt)=>{
     for(const ch of str)assert(chars.includes(ch),ch)
     assert(w<=width+.2,id+' '+str+' '+w+'/'+width)
     rec.minPt=Math.min(rec.minPt,pt);texts[i].push(str)
    })
    assert(c.width===W*2&&c.height===H*2)
   }
   assert.deepEqual(texts[0],texts[1])
   if(a.mode==='relax')assert(!texts[0].some(v=>/溢出|救场|爆仓|加速/.test(v)))
   rec.pairs++
  }
 }
 console.log(report.layouts)
}
async function browser(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  report.chrome=b.version()
  const p=await b.newPage({viewport:{width:1250,height:1040},hasTouch:true})
  p.on('pageerror',e=>{report.errors.push(e.message);console.log(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  await p.waitForFunction(()=>window.Day39&&ready&&hits.length===0&&mode==='group',null,{timeout:8000})
  const get=s=>p.evaluate(s),select=(tag,v)=>p.selectOption('#'+tag,v),to=v=>select('scene',v)
  const pos=async(key,i=0)=>p.evaluate(([key,i])=>{
   const h=hits.find(h=>h.key===key&&!h.off),r=screens[i].getBoundingClientRect()
   if(!h)throw Error(key+' / '+JSON.stringify(hits))
   return [r.x+(h.x+h.w/2)*r.width/W,r.y+(h.y+h.h/2)*r.height/H]
  },[key,i])
  const tap=async(key,i=0)=>p.touchscreen.tap(...await pos(key,i))
  for(const id of layouts){
   await select('size',id)
   await get('for(const k of Object.keys(B39.samples)){scene.value=k;openScene()}')
   await to('task')
   const before=await get('model.cash')
   const pt=await pos('claim0')
   await p.mouse.move(...pt);await p.mouse.down()
   assert(await get('!!finger'))
   await get('window.dispatchEvent(new Event("blur"))')
   await p.mouse.up();assert.equal(await get('model.cash'),before)
   await p.mouse.down();await p.mouse.move(1,1);await p.mouse.move(...pt);await p.mouse.up()
   assert.equal(await get('model.cash'),before)
   await p.mouse.down();await select('strength','low');await p.mouse.up()
   assert.equal(await get('model.cash'),before)
   await tap('claim0',1)
   assert(await get('!!flash'))
   await p.touchscreen.tap(...await posForClaimed(p))
   assert.equal(await get('model.cash'),before+200)
   await tap('back',1);await tap('task',1)
   assert(await get('!model.msg&&model.claimed[0]&&model.cash===1480'))
   await select('strength','pair')
   await to('levels');await p.click('#play');assert.equal(await get('ms'),2400)
   await tap('go1');await tap('pause',1);await tap('resume')
   assert.equal(await get('view'),'game')
   await tap('pause');await tap('back',1);assert.equal(await get('view'),'levels')
   await to('win');const ticket=await pos('video',1)
   await p.touchscreen.tap(...ticket);await p.touchscreen.tap(...ticket)
   assert(await get('model.bonus===model.r.cash&&model.used===1&&model.bonus>0'))
   await to('task');await p.mouse.move(...pt);await p.mouse.down();await to('win');await p.mouse.up()
   assert(await get('!finger&&!model.bonus'))
   await to('tier');await tap('tier',1)
   assert(await get("mode==='mild'&&B39.samples[mode].cols===3&&ms<1000"))
   report.browser.push(id)
  }
  await to('wave')
  for(const hz of [20,30,60]){
   await select('rate',String(hz));await p.click('#reset')
   await p.waitForFunction(()=>ms>100)
   await get('window.dispatchEvent(new Event("pagehide"))')
   const pos=await get('ms')
   await p.waitForTimeout(130);assert.equal(await get('ms'),pos)
   await p.click('#play');await p.waitForFunction(x=>ms>x,pos);await get('rest()')
  }
  assert.deepEqual(report.errors,[])
 }finally{await b.close()}
}
async function posForClaimed(p){
 return p.evaluate(()=>{const h=hits.find(h=>h.key==='claim0'),r=screens[1].getBoundingClientRect();return [r.x+(h.x+h.w/2)*r.width/W,r.y+(h.y+h.h/2)*r.height/H]})
}
async function run(){
 if(!process.argv.includes('--browser'))await art()
 if(process.argv.includes('--static'))return
 await browser();console.log(report.browser)
 if(!process.argv.includes('--browser'))fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
}
run().catch(e=>{console.error(e);process.exitCode=1})
