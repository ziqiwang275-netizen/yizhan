'use strict'
// Compare the art-only replay to actual Game decisions. No compilation or asset writes.
// The local hook only resolves extensionless imports inside core, and is removed before any checks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {registerHooks}=require('node:module')
const core=path.resolve(__dirname,'../../../../assets/scripts/core')
const root=pathToFileURL(core+path.sep).href
const hooks=registerHooks({resolve(spec,ctx,next){
  if(ctx.parentURL?.startsWith(root)&&/^\.\/[a-zA-Z_]+$/.test(spec)){
    return next(spec+'.ts',ctx)
  }
  return next(spec,ctx)
},load(url,ctx,next){
  return next(url,url.startsWith(root)&&url.endsWith('.ts') ? {...ctx,format:'module-typescript'} : ctx)
}})
let Game,getLevel
try{
  ;({Game}=require(path.join(core,'game.ts')))
  ;({getLevel}=require(path.join(core,'levels.ts')))
}finally{hooks.deregister()}

const scene=require('./scene.js')
const windows=require('./windows.json')
const level=getLevel(2)
const assertEq=(actual,want,name)=>assert.deepEqual(actual,want,name)
// Fixture order is independent of snapshot's scoring model. Each row is
// [box index, grab ms, release ms, destination column, system action, auto].
const miss=(zone,reason)=>[[2,310,1130,zone,reason]]
const cases={
  dispatch:[[2,360,1200,0],[0,1440,2180,1],[1,2570,3410,2]],
  refill:[[2,350,1050,0],[0,1100,1500,0]],
  many:[[0,225,840,0],[1,940,940,1,null,true],[2,1040,1040,2,null,true]],
  wrong:miss(1,'wrong'),lock:miss(0,'lock'),cancel:miss(0,'cancel'),teach:miss(1,'teach')
}
function test(o,id,low) {
  const m0=scene.snapshot(o,id,0,low)
  const tag=o.id+' '+id+(low?' reduced':' normal')
  const initial=[1560,8,1,0]
  const counts=id==='many'?[2,2,2]:[2,1,2]
  assertEq([m0.score,m0.combo,m0.packed,m0.chain],initial,tag+' initial HUD')
  assertEq(m0.counts,counts,tag+' initial grid')
  assertEq([o.level,o.lanes[0].seconds,level.slotsPerZone,level.zones],[2,9.1,3,3],tag+' level')
  // The locked-column exercise deliberately introduces one fragile item.
  // It is a UI fixture, not part of level 2's natural spawn mix.
  const prefill=counts.map((n,zone)=>({zone,kinds:Array(n).fill('normal')}))
  if(id==='lock')prefill[0].kinds[1]='fragile'
  const game=new Game({...level,prefill})
  ;[game.score,game.combo,game.packs,game.chain]=initial
  const time0=level.duration-o.hud.seconds
  game.time=time0
  assertEq(game.beltTime,o.lanes[0].seconds,tag+' belt')
  const items=m0.boxes.map(b=>({
    id:b.i+100,kind:'normal',zone:b.col,progress:b.start,belt:0,
    dragging:false,graced:false,revealed:true,scanningLeft:0
  }))
  game.belt=items.filter((_,i)=>m0.boxes[i].born===0)
  const checks=[]
  function compare(m,stage) {
    const expected=[game.score,game.combo,game.packs,game.chain,game.zones.map(z=>z.items.length)]
    assertEq([m.score,m.combo,m.packed,m.chain,m.counts],expected,tag+' '+stage)
    assertEq(game.packEvents.length,game.packs-m0.packed,tag+' event count')
    assertEq(game.score-m0.score,game.placeScore+game.packScore,tag+' no duplicate gains')
  }
  for(const [i,grab,at,zone,reason,auto=false] of cases[id]){
    const before=scene.snapshot(o,id,at-1,low)
    compare(before,'before '+at)
    const m=scene.snapshot(o,id,at,low),e=m.events.at(-1)
    assertEq([e.zone,e.t,m.events.length],[zone,at,checks.length+1],tag+' release')
    const item=items[i],original=m0.boxes[i]
    assert(game.belt.includes(item))
    if(m0.moving)item.progress+=(grab-original.born)/(game.beltTime*1000)
    if(!auto) {
      assertEq(before.drag.b.i,i,tag+' held box')
      assert(Math.abs(before.drag.from.progress-item.progress)<1e-9,tag+' progress when held')
      game.setDragging(item.id,true)
    }
    // The clock is advanced to each scripted action without random spawns or unrelated events.
    game.time=time0+at/1000
    const oldScore=game.score,oldCombo=game.combo
    let result,pack
    if(reason==='cancel'||reason==='teach'){
      // GameView.onTouchCancel and GameView's tutorial drag branch.
      if(reason==='cancel')game.releaseToBelt(item.id)
      else {
        assert.notEqual(zone,item.zone)
        game.setDragging(item.id,false)
      }
    } else {
      result=game.place(item.id,zone,auto)
      assertEq([result.accepted,result.auto,result.comboBroken],[!reason,auto,reason==='wrong'],tag+' verdict')
      assertEq(result.reason,{wrong:'wrong_zone',lock:'locked'}[reason],tag+' reject reason')
      assertEq(game.score-oldScore,result.gain+result.packGain,tag+' gain')
      if(result.packed){
        pack=game.packEvents.at(-1)
        assertEq([pack.zone,pack.at,pack.gain],[zone,game.time,result.packGain],tag+' actual pack')
        assertEq([e.chain,e.multiplier,e.count],[pack.chain,pack.multipliers.chain,pack.count],tag+' pack event')
      }
    }
    if(reason){
      assertEq([e.kind,e.before,m.boxes[i].start,!!m.boxes[i].graced],[reason,oldCombo,item.progress,item.graced],tag+' return to belt')
      assert(!item.dragging&&game.belt.includes(item))
      assertEq([game.wrong,game.rejected],[+(reason==='wrong'),+(reason==='lock')],tag+' refusal counters')
    } else {
      assertEq([e.kind,e.fast,e.combo,e.points],[pack?'pack':'land',result.fast,game.combo,game.score-oldScore],tag+' points')
      assert(!game.belt.includes(item)&&m.boxes[i].used)
    }
    compare(m,'after '+at)
    checks.push({at,zone,auto,action:e.kind,placement:result?.gain??0,pack:pack?.gain??0,
      chain:game.chain,chainMultiplier:pack?.multipliers.chain??null,combo:game.combo,
      comboBroken:result?.comboBroken??false,score:game.score})
  }
  compare(scene.snapshot(o,id,scene.scenes[id].duration,low),'finished')
  return {steps:checks,final:{score:game.score,combo:game.combo,packs:game.packs,counts:game.zones.map(z=>z.items.length)}}
}
const results={}
let runs=0,actions=0
for(const id of Object.keys(cases))for(const o of windows)for(const low of [false,true]){
  const record=test(o,id,low)
  if(results[id])assertEq(record,results[id],id+' modes and sizes')
  else results[id]=record
  runs++;actions+=record.steps.length
}
const report={
  runtime:process.version,core:'assets/scripts/core/game.ts',level:2,
  scope:'Normal package scoring against Game.place, real PackEvent and refusal behavior in fixed snapshots. Cancellation and tutorial use GameView conventions. No Cocos or host input.',
  windows:windows.map(o=>o.id),reduced:[false,true],runs,actions,results
}
fs.writeFileSync(path.join(__dirname,'core-checks.json'),JSON.stringify(report,null,2)+'\n')
console.log('Game checks:',runs,'replays,',actions,'scripted releases.')
for(const [id,r] of Object.entries(results))console.log(id,r.final)
