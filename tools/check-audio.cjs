'use strict'
// node tools/check-audio.cjs <Web Mobile 调试包>。临时浏览器存档，固定包裹与成绩，使用正式处理和发声路径。
const {open}=require('./check-daylight.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function check(){
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server','--mute-audio']})
 try{
  const p=await open(b,390,845)
  const wait=ms=>p.waitForTimeout(ms)
  const tap=async index=>{
   const [x,y]=await p.evaluate(index=>{
    const f=flow.frame,r=index<0?f.pause:flow.gameView.pauseOverlay.buttons[index].rect
    return [(r.x+r.w/2)/f.k,(r.y+r.h/2)/f.k]
   },index)
   await p.touchscreen.tap(x,y)
   await wait(220)
  }
  async function track(id){
   await p.waitForFunction(id=>flow.audio.source.clip?.name===id && flow.audio.source.playing &&
     flow.audio.source.volume>.12 && flow.audio.source.currentTime>0.05,id)
   assert(await p.evaluate(()=>flow.audio.source.loop))
   console.log('music',id)
  }
  async function ready(){
   await p.waitForFunction(()=>!flow.pending&&flow.screen==='game')
   await p.evaluate(()=>{
    window.calls=[]
    const a=flow.audio
    if(!a.recorded){
     const play=a.play.bind(a)
     a.play=id=>{window.calls.push(id);play(id)}
     a.recorded=true
    }
    const v=flow.gameView
    v.tutorialDone=true
    window.drag=(kind='normal',zone=0)=>{
     const g=v.game
     const pkg={id:5301+g.placed,zone,kind,belt:0,progress:.34,revealed:kind!=='obscured',scanningLeft:0,graced:false,dragging:false}
     g.belt=[pkg]
     const r=kind==='overweight'?v.frame.station:kind==='return'?v.frame.bin:v.layout.zones[zone]
     const touch=(x,y)=>({getID:()=>4,getUILocation:()=>v.appRoot.getComponent('cc.UITransform').convertToWorldSpaceAR(new cc.Vec3(x,-y,0))})
     const pos=v.visiblePose(pkg),to=touch(r.x+r.w/2,r.y+r.h*.56)
     v.onTouchStart(touch(pos.x,pos.y))
     v.onTouchMove(to)
     v.onTouchEnd(to)
    }
   })
  }
  assert(!await p.evaluate(()=>flow.audio.source.playing))
  await p.touchscreen.tap(16,110)
  await track('M01')
  await p.waitForFunction(()=>flow.audio.samples.size===49)
  await p.evaluate(()=>flow.startLevel(2))
  await track('M02')
  await ready()
  await p.evaluate(()=>{flow.gameView.game.zones[0].items=[];drag()})
  await wait(380)
  const ids=await p.evaluate(()=>calls)
  console.log('drag',ids)
  assert(ids.includes('S01')&&ids.includes('S02')&&ids.includes('N01'))
  await tap(-1)
  await p.waitForFunction(()=>flow.audio.paused&&!flow.audio.source.playing)
  await tap(0)
  await tap(2)
  assert.deepEqual(await p.evaluate(()=>[flow.audio.music,flow.audio.effects,flow.audio.source.playing]),[false,true,false])
  await p.evaluate(()=>{calls=[];drag()})
  await wait(360)
  assert(await p.evaluate(()=>calls.includes('S01')))
  await tap(-1);await tap(1)
  const reload=async()=>{
   await p.reload()
   await p.waitForFunction(()=>window.cc?.director?.getScene()&&cc.find('Canvas/Boot/AppRoot/home'))
   await p.evaluate(()=>{window.flow=cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow')})
   await p.touchscreen.tap(16,110)
  }
  await reload()
  assert.deepEqual(await p.evaluate(()=>[flow.audio.music,flow.audio.effects,flow.audio.source.playing]),[false,false,false])
  await p.evaluate(()=>flow.startLevel(2));await ready()
  await tap(-1);await tap(0);await tap(2)
  await track('M02')
  await p.evaluate(()=>{calls=[];drag()});await wait(360)
  assert.deepEqual(await p.evaluate(()=>calls),[])
  await reload()
  await track('M01')
  assert.equal(await p.evaluate(()=>flow.audio.effects),false)
  await p.evaluate(()=>flow.startLevel(56));await ready()
  await tap(-1);await tap(1);await tap(2)
  await p.waitForFunction(()=>flow.audio.samples.size===49)
  await p.evaluate(()=>{calls=[];drag('obscured')})
  await p.waitForFunction(()=>calls.includes('D02'))
  await p.evaluate(()=>drag('overweight'))
  await p.waitForFunction(()=>calls.includes('D04'))
  await p.evaluate(()=>drag('return'))
  const devices=await p.evaluate(()=>calls)
  console.log('devices',devices)
  for(const id of ['D01','D02','D03','D04','D05'])assert(devices.includes(id))
  assert(await p.evaluate(()=>flow.frame.props.length===1&&!flow.gameView.adQuota.canUse('revive')))
  await p.evaluate(()=>flow.startDaily());await track('M03')
  await p.evaluate(()=>flow.startRelax());await track('M04')
  await p.evaluate(()=>flow.startLevel(21));await track('M05');await ready()
  await p.evaluate(()=>{
   const g=flow.gameView.game
   g.manualHandled=5;g.score=999999;g.settle(false)
   g.settlement.cleared=true;g.settlement.stars=3
   flow.finish(g,21,flow.gameView.adQuota)
  })
  await wait(500);await p.evaluate(()=>flow.showSettle());await wait(450)
  const reward=await p.evaluate(()=>calls)
  console.log('result',reward)
  for(const k of ['J01','J04','J11','J12'])assert.equal(reward.filter(id=>id===k).length,1)
  assert(!await p.evaluate(()=>flow.audio.source.playing))
  await p.evaluate(()=>flow.showHome())
  await track('M01')
  assert.deepEqual(p.errors,[])
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
