'use strict'
const {im,load,phone,canvas,text,rect,sheet,save}=require('./boards.cjs')
const {loadImage}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {keys,themes,period}=Room38,report={scope:'B38 独立校样，实际关卡配置与受控读数',samples:Object.keys(B38.cases).length,layouts:{},browser:[],errors:[]}
const same=(a,b)=>Buffer.from(a).equals(Buffer.from(b))
function visual(id){
 const {W,H,inset,nav,wx,dy}=B38.screens[id]
 assert(nav>=Math.max(wx[1]+wx[3],dy[1]+dy[3]))
 const checks=report.layouts[id]={samples:0,faces:0,peakDelta:{},fps:[]}
 for(const key in B38.cases){
  const pic=im[id+key]
  assert.equal(pic.width,W*2);assert.equal(pic.height,H*2)
  checks.samples++
 }
 const coords=B38.probe[id+'regionLight'],baseline=phone('regionLight',id).getContext('2d')
 const cut=(g,[x,y,w])=>g.getImageData(Math.ceil((x-.23*w)*2),Math.ceil((y-.089*w)*2),Math.floor(.92*w),Math.floor(.54*w)).data
 for(const k of keys){
  const a=phone(k+'Light',id,themes[k][3]),g=a.getContext('2d')
  assert.deepEqual(B38.probe[id+k+'Light'],coords)
  for(const p of coords){
   assert(same(cut(g,p),cut(baseline,p)),id+' '+k+' face '+p)
   checks.faces++
  }
  const lv='lv'+themes[k][2],start=phone(lv,id),end=phone(lv,id,period),peak=phone(lv,id,themes[k][3])
  assert(same(start.data(),end.data()),'loop '+id+k)
  assert(same(phone(lv,id,0,'still').data(),phone(lv,id,themes[k][3],'still').data()))
  assert(same(phone(k+'Busy',id,0).data(),phone(k+'Busy',id,themes[k][3]).data()))
  const at=4*(2*W)*2*(inset+6)
  const p=start.data(),q=peak.data()
  assert(same(p.subarray(at),q.subarray(at)),'HUD '+id+k)
  let n=0
  for(let i=0;i<at;i+=4)if(Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2])>6)n++
  assert(n>6,'no motion '+id+k)
  checks.peakDelta[k]=n
 }
 for(const hz of [20,30,60]){
  const times=period*hz/1000,c=canvas(W,inset+18,1),bottom=inset+13
  for(const k of keys){
   c.clearRect(0,0,W,inset+18)
   for(let i=0;i<times;i++){
    const t=i*1000/hz
    assert(Room38.amount('risk',t)===0&&Room38.amount('still',t)===0)
    assert(Room38.amount('urgent',t)===.45)
    Room38.paint(c,im,k,W,inset,t,'idle')
   }
   assert(!c.getImageData(0,bottom,W,4).data.some(v=>v))
  }
  checks.fps.push({hz,sampled:times*keys.length})
 }
}
async function evidence(){
 const stage=require('../../B32/r01/render.cjs'),{getLevel,RELAX_TIERS,relaxLevel}=require(path.resolve('assets/scripts/core/levels.ts'))
 const {Game}=require(path.resolve('assets/scripts/core/game.ts'))
 for(const [key,a] of Object.entries(B38.cases)){
  const l=getLevel(a.level),g=new Game(l,19,'challenge')
  assert.deepEqual([a.cols,a.rows,a.belts,a.scale,a.bin],[l.zones,g.slotsPerZone,g.beltCount,g.hasOverweight,g.hasReturn])
  if(key.endsWith('Light'))continue
  assert.equal(a.theme,l.sortTheme)
  if(!a.pressure)assert.deepEqual(a.stock,g.zones.map(z=>z.items.length))
 }
 const labels=stage.catalog.filter(v=>['fresh','night','mega'].includes(v.id))
 assert.equal(labels.length,72);assert.equal(new Set(labels.map(v=>v.item)).size,66)
 const card=sheet(996,914,'窄格面单与主题章','上方按 360 × 640 柜内小件原宽 30.4 排列。下方对照题目与局内章。')
 const seen=new Set()
 for(const [i,k] of ['fresh','night','mega'].entries()){
  const atlas=await loadImage('assets/resources/clay/'+k+'/'+k+'.png'),ctx=im['360x640'+k+'Light']
  const y=105+i*157
  card.drawImage(im['pin'+k],16,y+41,38,38)
  text(card,Room38.short[k],36,y+100,16)
  labels.filter(a=>a.id===k).forEach(({zone,variant,rect:src,item},j)=>{
   const x=60+(j%12)*77,Y=y+Math.floor(j/12)*75
   const p=zone+'-'+variant
   assert(!seen.has(k+p));seen.add(k+p)
   card.drawImage(ctx,21,578,100,54,x+12,Y,51,32)
   card.drawImage(atlas,...src,x+22,Y+2,30.4,27.1)
   text(card,item,x+37,Y+49,15,'#432817',75)
  })
 }
 require('../../B36/r01/data.js')
 const rows=B36.days.map(d=>[d.title,d.entry.theme,'daily/png/'+d.card])
 for(const a of RELAX_TIERS)rows.push([a.label,relaxLevel(a.key).sortTheme,'relax/cards/'+a.key])
 rect(card,18,575,960,1,'#d8be8c')
 for(const [i,[name,k,file]] of rows.entries()){
  const x=20+242*(i%4),y=590+154*Math.floor(i/4)
  const plate=await loadImage(path.resolve('art-review/B06/v0.0.1/modes',file+'.png'))
  card.drawImage(plate,x,y,182,105);card.drawImage(im['pin'+k],x+187,y+38,39,39)
  text(card,name+'  /  '+Room38.short[k],x+111,y+124,15,'#155446',231)
 }
 save('labels',card)
 report.labels={positions:seen.size,names:66,modeReferences:rows.map(([label,k])=>[label,k])}
}
async function browser(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1160,height:1000},hasTouch:true})
  p.on('pageerror',e=>report.errors.push(String(e)))
  await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  const ready=async()=>p.waitForFunction(()=>active!==null,null,{timeout:12000})
  await ready()
  await p.evaluate(()=>{running=false;t=1520;paint()})
  const shot=()=>p.locator('#phone').screenshot()
  for(const id of Object.keys(B38.screens)){
   await p.selectOption('#size',id);await ready()
   await p.selectOption('#scene','light');await ready()
   const first=await shot()
   for(const k of keys){
    await p.locator('[data-k="'+k+'"]').tap();await ready()
    const state=await p.evaluate(()=>[active.sample,im.current,phone.width,phone.height])
    assert.deepEqual(state,[k+'Light',id+k+'Light',B38.screens[id].W*2,B38.screens[id].H*2])
   }
   await p.locator('[data-k="night"]').tap();await ready();assert(same(first,await shot()),'switch '+id)
   await p.selectOption('#scene','risk');await ready()
   assert(await p.isDisabled('#play'));const frozen=await shot()
   await p.evaluate(()=>{t=7800;paint()});assert(same(frozen,await shot()))
   await p.selectOption('#scene','old');await ready();assert(!same(frozen,await shot()))
   await p.selectOption('#scene','normal');await ready()
   await p.selectOption('#level','72');await ready()
   await p.selectOption('#motion','still');await ready()
   assert.equal(await p.evaluate(()=>active.sample),'lv72')
   const low=await shot()
   await p.evaluate(()=>{t=1520;paint()});assert(same(low,await shot()))
   await p.selectOption('#motion','idle');await ready();assert(!same(low,await shot()))
   report.browser.push(id)
  }
  await p.evaluate(()=>{running=true;paint()});await p.waitForFunction(()=>t>1600)
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  assert(!await p.evaluate(()=>running))
  assert.deepEqual(report.errors,[]);report.chrome=b.version()
 }finally{await b.close()}
}
async function run(){
 await load()
 for(const id in B38.screens)visual(id)
 assert(Room38.amount('lift',1580)===0&&Room38.amount('lift',3900)===0&&Room38.amount('lift',4660)===1)
 await evidence()
 console.log(report.layouts)
 if(process.argv.includes('--static'))return
 await browser()
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log('browser',report.browser)
}
run().catch(e=>{console.error(e);process.exitCode=1})
