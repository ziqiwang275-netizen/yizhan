'use strict'

// B05 / L4. Load the real TypeScript game core with the existing temporary Node hook.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const core=require('../../../B04/v0.0.1/pressure/source/core.cjs')
const {Game,getLevel,isLocked,isWrapping,WRAP_DURATION,FLOW_COMBO_STEP}=core
const config=getLevel(4)
const step=10
const ms=s=>Math.round(1000*s)
const fixed=n=>Math.round(n*1e6)/1e6
const scripts={
  teach:  {title:'易碎件教学',tutorial:true},
  manual: {title:'满列手动加固'},
  partial:{title:'未满列加固',seed:3},
  flow:   {title:'狂热加速',combo:FLOW_COMBO_STEP-1},
  auto:   {title:'等待自动加固',tap:null},
  late:   {title:'临近自动时点击',tap:1450+ms(config.rescueInterval)-150},
  blocked:{title:'锁列拒收与重复点击',blocked:true}
}

// Mirrors GameView.resolveTutorialStep and its frozen update gate. Only this gate
// is reproduced here. Placement, locking, both timers, points and packs come from Game.
function tutorialStep(game,done) {
  if (done || game.phase!=='playing' || game.level.tutorial!=='fragile') return null
  const zone=game.zones.find(z=>isLocked(z)&&!isWrapping(z))
  if(zone) return {mode:'tap_shelf',zone:zone.index}
  const b=game.belt.find(b=>b.dragging&&b.kind==='fragile')||
    game.belt.find(b=>b.kind==='fragile'&&b.progress>=.16)
  return b?{mode:'drag',id:b.id,zone:b.zone}:null
}

function setup({seed=2,tutorial=false,combo=0}={}) {
  const g=new Game(config,seed)
  // The ordinary exercises start a little earlier to leave room for the final
  // dispatch without losing the leading parcel. The spawn stream remains intact.
  for(let t=0;t<6000;t+=step) {
    if(tutorial?tutorialStep(g,false):t>=3200) break
    g.update(step/1000)
  }
  assert.equal(!!tutorialStep(g,!tutorial),tutorial)
  if(combo) g.combo=g.maxCombo=combo
  return g
}

// Convert only a floating-point boundary error back to the exact interval.
// 349 additions of .01 can give 3.4899999999999696. Never assign a core timer.
function advance(game,z) {
  let dt=step/1000
  if(isLocked(z)) {
    const rescue=game.level.rescueInterval-z.rescueTimer
    if(Math.abs(dt-rescue)<1e-12)dt=rescue
  }
  game.update(dt)
}

function snapshot(g,t,z,tutorial) {
  const locked=isLocked(z),wrapping=isWrapping(z)
  return {
    t,seconds:fixed(g.timeLeft),score:g.score,combo:g.combo,packed:g.packs,chain:g.chain,
    flowLeft:fixed(g.flowLeftTime),overflow:g.overflow,
    counts:g.zones.map(a=>a.items.length),
    zones:g.zones.map(a=>a.items.map(p=>({id:p.id,kind:p.kind,wrapped:!!p.wrapped}))),
    boxes:g.belt.map(p=>({id:p.id,col:p.zone,kind:p.kind,p:fixed(p.progress),drag:p.dragging})),
    tutorial:tutorial?.mode??null,locked,wrapping,
    left:wrapping?ms(z.items.at(-1).wrappingLeft):0,
    autoLeft:locked?ms(g.level.rescueInterval-z.rescueTimer):0
  }
}

function run(id,s=scripts[id],observe=()=>{}) {
  const {title,seed=2,tutorial=false,tap=2650,blocked=false}=s
  const g=setup(s)
  const start=fixed(g.time)
  const fragile=g.belt.find(b=>b.kind==='fragile')
  assert(fragile)
  const {id:pkg,zone}=fragile,z=g.zones[zone]
  const next=g.belt.find(b=>b.kind==='normal'&&b.zone===zone)
  let done=!tutorial,finish=null
  const frames=[],events=[]
  for(let t=0;t<=7500;t+=step) {
    const emit=(kind,extra={})=>events.push({t,kind,id:pkg,zone,points:0,...extra})
    const guide=tutorialStep(g,done)
    if(t&&!guide) {
      const locked=isLocked(z)
      // advanceRescue tries tickWrap first. Tag the winner before the core
      // consumes the package so an auto finish cannot look like a second tap.
      const manualDue=isWrapping(z)&&z.items.at(-1).wrappingLeft<=step/1000*(g.inFlow?2:1)+1e-12
      const prev=g.packEvents.length
      advance(g,z)
      if(locked&&!isLocked(z)) {
        assert(fragile.wrapped)
        assert.equal(finish,null)
        finish=t
        emit('unlock',{source:manualDue?'manual':'auto'})
      }
      for(const p of g.packEvents.slice(prev)) {
        assert.equal(finish,t)
        emit('pack',{points:p.gain,pack:{...p,at:fixed(p.at)}})
      }
    }
    if(t===650) {
      if(tutorial)assert.equal(guide.id,pkg)
      g.setDragging(pkg,true)
      emit('grab')
    }
    if(t===1450) {
      const row=z.items.length
      const r=g.place(pkg,zone)
      assert(r.accepted&&!r.packed&&isLocked(z))
      emit('land',{points:r.gain,row,fast:r.fast})
    }
    if(blocked&&t===1770) {
      g.setDragging(next.id,true)
      emit('grab',{id:next.id})
    }
    if(blocked&&t===2400) {
      const r=g.place(next.id,zone)
      assert(!r.accepted&&!r.comboBroken)
      emit('reject',{id:next.id,reason:r.reason})
    }
    if(t===tap) {
      if(tutorial)assert.equal(guide.mode,'tap_shelf')
      const wr=g.wrap(zone)
      assert(wr.ok)
      done=true
      emit('wrap')
    }
    if(blocked&&t===2760) {
      const r=g.wrap(zone)
      assert(!r.ok)
      emit('repeat',{reason:r.reason})
    }
    const frame=snapshot(g,t,z,tutorialStep(g,done))
    frames.push(frame)
    observe(g,frame)
    if(finish!==null&&t-finish>=(g.packs?1100:1000))break
  }
  assert.notEqual(finish,null)
  return {id,title,duration:frames.at(-1).t,seed,zone,pkg,start,events,frames}
}

function build() {
  const g=new Game(config,2)
  const level={
    id:config.id,goal:config.targetScore,seconds:config.duration,slots:g.slotsPerZone,
    labels:g.sortTheme.zones.slice(0,config.zones).map(z=>z.name+'区'),
    prefill:g.zones.map(z=>z.items.length),beltTime:fixed(g.beltTime),
    wrapMs:ms(WRAP_DURATION),rescueMs:ms(config.rescueInterval),limit:g.overflowLimit,step
  }
  return {level,clips:Object.fromEntries(Object.keys(scripts).map(id=>[id,run(id)]))}
}

if(require.main===module) {
  const data=build()
  for(const c of Object.values(data.clips))
    console.log(c.id,c.duration,c.events.map(e=>e.t+' '+e.kind+(e.points?' +'+e.points:'')).join(' / '))
  const lines=Object.entries(data.clips).map(([id,{frames,...clip}])=>
    JSON.stringify(id)+':'+JSON.stringify(clip).slice(0,-1)+',"frames":[\n'+
    frames.map(f=>JSON.stringify(f)).join(',\n')+'\n]}')
  fs.writeFileSync(path.join(__dirname,'game.json'),'{"level":'+JSON.stringify(data.level)+',"clips":{\n'+lines.join(',\n')+'\n}}\n')
}
module.exports={core,config,scripts,setup,tutorialStep,run,build}
