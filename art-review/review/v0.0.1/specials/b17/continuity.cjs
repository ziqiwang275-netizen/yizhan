'use strict'
const {load,render,createCanvas,json,save}=require('./source.cjs'),assert=require('node:assert/strict')
const result={returns:0,modes:0,belts:0,dispatches:0,frames:0,missing:new Set()}
function draw(v){
 v.trace=(g,str)=>{for(const ch of str)if(!B17Face.chars.includes(ch))result.missing.add(ch)}
 const canvas=render(v,false,1);result.frames++
 canvas.width=1
}
function act(v,id){
 assert(v.targets.some(t=>t.id===id&&t.enabled),v.id+' '+id)
 const next=UI17.perform(v,id)
 if(!next)draw(v)
 return next
}
async function jump(v,id){
 const next=act(v,id);assert(next,id)
 const w=await load(next,v.i,v.u);draw(w);return w
}
async function start(id,i){
 const v=await load(id,i);draw(v);return v
}
async function routes(i){
 for(const [id,n,k]of [['win',31,'next'],['win',30,'levels'],['finale',99,'levels'],['stars',10,'retry'],['loss',21,'retry'],['rack',56],['boss',10],['final',99],['lesson',1]]){
  let v=await start(id,i)
  if(k)v=await jump(v,k)
  if(v.kind==='game'){
   assert.equal(v.art.r.level,n);act(v,'pause');v=await jump(v,'back')
  }
  assert.equal(v.kind,'levels');assert.equal(v.u.chapter,Math.ceil(n/10))
  assert(v.targets.some(t=>t.id==='lv'+n&&t.enabled),id+' '+n)
  result.returns++
 }
 for(const [id,key,expected]of [['dailyPause','retry','scan_mystery'],['done','again','mild'],['softPause','switch','mild'],['ranking','daily','scan_mystery'],['best','daily','scan_mystery']]){
  const v=await jump(await start(id,i),key)
  assert.equal(v.art.r.name,OpeningData.cases[expected].name)
  result.modes++
 }
 let v=await start('outside',i)
 v=await jump(await jump(v,'back'),'start');assert(v.im.bronze)
 v=await jump(v,'challenge');assert.equal(v.art.r.name,Routes17.M.D.theme);result.modes++
 for(const tier of ['easy','mild','brisk']){
  const session=await load('relax',i,{...Routes17.preset('relax'),tier})
  draw(session);act(session,'pause')
  const done=await jump(session,'back')
  assert.equal(done.data.tier,session.art.r.name)
  assert.equal((await jump(done,'again')).art.r.name,done.data.tier);result.modes++
 }
 const board=await jump(await start('ranking',i),'board')
 let label=''
 board.trace=(g,s)=>{if(s.includes('榜单样本'))label=s}
 render(board,false,1).width=1
 assert(label.includes(Routes17.M.D.boards[board.u.board].seedTag));result.modes++
}
async function belt(key,i,low){
 const r=OpeningData.cases[key],id=r.mode==='daily'?'tournament':'selected'
 const v=await load(id,i,{...Routes17.preset(id),level:r.level,daily:key})
 v.low=low;draw(v)
 const probe=()=>UI17.paint(createCanvas(v.o.W,v.o.H).getContext('2d'),v)
 const before=probe()
 if(!v.targets.some(t=>t.id==='demo-breath'))return
 act(v,'demo-breath');assert.equal(v.trial.stock,0)
 UI17.advance(v,250);draw(v)
 const after=probe()
 assert.deepEqual(after.boxes,before.boxes,key);assert.deepEqual(after.stock,before.stock,key)
 assert.equal(after.t,before.t)
 const remain=v.trial.stall
 act(v,'pause');UI17.advance(v,500);assert.equal(v.trial.stall,remain);act(v,'resume')
 result.belts++
 act(v,'clear')
 if(!v.trial.modal)return
 act(v,'ad');assert(v.trial.pick)
 const z=r.stock.findIndex(c=>c.length)
 act(v,'zone'+z);assert.equal(v.trial.ads,1);assert.deepEqual(v.trial.cleared,[z])
 for(const dt of [100,300,950]){UI17.advance(v,dt);draw(v)}
 result.dispatches++
}
async function proof(){
 const c=createCanvas(1440,640),g=c.getContext('2d')
 for(const [i,[id,keys]] of [['tournament',[]],['tournament',['demo-breath']],['final',['demo-clear','ad']],['final',['demo-clear','ad','zone1']]].entries()){
  const v=await start(id,0)
  for(const k of keys){act(v,k);UI17.advance(v,250)}
  const image=render(v);g.drawImage(image,i*360,0,360,640);image.width=1
 }
 save('flow.png',c.toBuffer('image/png'))
}
;(async()=>{
 for(let i=0;i<4;i++){
  await routes(i)
  for(const k of ['L4','L10','L25','L56','L99','heavy_express','scan_mystery'])for(const low of [false,true]){
   await belt(k,i,low);global.gc?.()
  }
  console.log(i,'OK')
 }
 await proof();result.missing=[...result.missing]
 console.log(result);assert.deepEqual(result.missing,[]);json('continuity',result)
})().catch(e=>{console.error(e);process.exitCode=1})
