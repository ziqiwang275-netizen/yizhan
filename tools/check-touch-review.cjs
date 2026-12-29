'use strict'
// node tools/check-touch-review.cjs <Web Mobile 调试包> <输出目录>
// 用固定供件触发正式教学，沿用 Cocos 触控处理函数。只记录本地测试副本。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {open,setup}=require('./check-result.cjs'),{launch}=require('./check-modes.cjs')
const dest=path.resolve(process.argv[3])
fs.mkdirSync(dest,{recursive:true})
const report={},en=process.argv[4]==='en'
async function run(b){
 const p=await open(b)
 try{
  p.setDefaultTimeout(10000)
  if(en){
   const [x,y]=await p.evaluate(()=>{const {x,y,w,h}=hits.at(-1).rect,k=flow.frame.k;return [(x+w/2)/k,(y+h/2)/k]})
   await p.touchscreen.tap(x,y)
   await p.waitForFunction(()=>localStorage.getItem('yizhan.ui.language')==='en')
  }
  await p.evaluate(()=>{
   window.shot=()=>new Promise(resolve=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>{
    resolve([document.querySelector('canvas').toDataURL().split(',')[1],cc.director.root.device.numDrawCalls])
   }))
   window.touch=(x,y)=>({getID:()=>4,getUILocation:()=>v.appRoot.getComponent('cc.UITransform').convertToWorldSpaceAR(new cc.Vec3(x,-y,0))})
   window.review=()=>{
    const step=v.resolveTutorialStep()
    v.redraw(0,step)
    const badge=v.tutorialBadge.label.string
    return {badge,mode:step?.mode,caption:v.tutorialTitleText.label.string,zone:step?.targetZone,help:v.tutorialLayer.active}
   }
  })
  const snap=async name=>{
   await p.evaluate(()=>shot().then(()=>true))
   const [data,draws]=await p.evaluate(()=>shot())
   fs.writeFileSync(path.join(dest,name+'.png'),Buffer.from(data,'base64'))
   report[name].draws=draws
   const text=await p.evaluate(()=>flow.screenNode.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy&&l.string).map(l=>l.string))
   if(en)assert.deepEqual(text.filter(t=>/[一-鿿]/.test(t)),[],name+' '+text.filter(t=>/[一-鿿]/.test(t)).join(' / '))
  }
  for(const [id,kind] of [[1,'normal'],[2,'normal'],[3,'large'],[4,'fragile'],[14,'obscured'],[24,'overweight'],[33,'urgent'],[42,'return'],[51,'normal'],[56,'normal']]){
   await p.evaluate(id=>{flow.save=structuredClone(blank);flow.startLevel(id)},id)
   await p.waitForFunction(id=>!flow.pending&&flow.gameView?.game.level.id===id,id)
   const key='L'+id
   const r=report[key]=await p.evaluate(({id,kind})=>{
    window.v=flow.gameView;window.g=v.game;v.enabled=false
    g.spawnTimer=-20;g.belt.length=0;v.now=.56
    const zone=id===2?0:1,belt=id===51?1:0
    window.pkg={id:5301,zone,kind,belt,progress:.34,revealed:id!==14,graced:false,dragging:false,
     itemName:g.sortTheme.zones[zone].items[0].name,scanningLeft:0,urgentLeft:3,urgentTotal:4}
    g.belt.push(pkg)
    window.target=()=>{
     const rect=id===24?v.frame.station:id===42?v.frame.bin:v.layout.zones[zone]
     return [rect.x+rect.w/2,rect.y+rect.h*.56]
    }
    window.xy=()=>{const a=v.visiblePose(pkg);return [a.x,a.y]}
    return review()
   },{id,kind})
   if(id!==56){
    assert(r.help&&r.badge===(id===14?(en?'Tap':'点击'):(en?'Hold':'按住')),key)
    await snap(key)
   }
   if(id===1){
    const restored=await p.evaluate(()=>{
     const original=v.tutorialSubText.label.string
     v.onTouchStart(touch(0,0));v.onTouchEnd(touch(0,0));review()
     const note=v.tutorialSubText.label.string
     v.now+=2;review();review()
     return original!==note&&v.tutorialSubText.label.string===original&&g.placed===0
    })
    assert(restored,'误触后应恢复教学说明')
   }
   if(id===14){
    assert.equal(r.mode,'tap_pkg')
    assert.equal(r.zone,undefined)
    const next=report.scan=await p.evaluate(()=>{
     v.onTouchStart(touch(...xy()));v.onTouchEnd(touch(...xy()))
     if(!pkg.scanningLeft||v.resolveTutorialStep())throw Error('scan')
     for(let i=0;i<14;i++)g.update(.05)
     v.now+=.7
     return review()
    })
    assert.equal(next.mode,'drag')
    assert.equal(next.zone,1)
    await snap('scan')
   }
   if(id===56){
    const wrong=report.wrong=await p.evaluate(()=>{
     const a=v.layout.zones[2],x=a.x+a.w/2,y=a.stackTop+2*a.rowH
     v.onTouchStart(touch(...xy()));v.onTouchMove(touch(x,y));v.now+=.23;review()
     const message=v.zoneViews[2].status.label.string
     v.onTouchEnd(touch(x,y));v.now+=.04;review()
     return {message,notice:v.toastText.label.string,wrong:g.wrong,custom:g.sortTheme.zones[pkg.zone].name}
    })
    assert(!wrong.message.includes(en?'Retry':'分类不符'))
    assert.equal(wrong.wrong,1)
    assert.equal(wrong.notice,en?'Wrong · Try Drinks':'放错了 · 应放'+wrong.custom)
    await snap('wrong')
    report.alarm=await p.evaluate(()=>{
     g.flowLeft=5;g.overflow=g.overflowLimit-1;v.now+=.06;review()
     return {tip:v.toastText.label.string,warning:v.hud.labels.get('riskNote').label.string,
       head:v.hud.header.active,icon:v.hud.title.active,fontsize:v.toastText.label.fontSize/v.frame.k}
    })
    assert(report.alarm.head&&!report.alarm.icon&&report.alarm.fontsize>=12&&report.alarm.warning===(en?'to fail':'就爆仓'))
    await snap('alarm')
    continue
   }
   r.aligned=await p.evaluate(()=>{
    v.onTouchStart(touch(...xy()));v.now+=.16
    const [x,y]=target();v.onTouchMove(touch(x,y));return review().badge
   })
   assert.equal(r.aligned,en?'Drop':'松手',key)
   if(id===2||id===24||id===42){report[key+'-hover']={};await snap(key+'-hover')}
   const end=await p.evaluate(()=>{
    v.onTouchEnd(touch(...target()));v.now+=.04
    return {state:review(),done:v.tutorialDone,placed:g.placed,packs:g.packs}
   })
   if(id===4){
    report.wrap=end.state
    assert.equal(end.state.mode,'tap_shelf')
    await snap('wrap')
    assert(await p.evaluate(()=>{v.onTouchStart(touch(...target()));v.onTouchEnd(touch(...target()));return v.tutorialDone}))
   }else assert(end.done,key)
   if(id===2)assert.equal(end.packs,1)
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await setup(p,'pause')
  report.press=await p.evaluate(()=>{
   const v=flow.gameView,m=v.pauseOverlay
   m.advance(1)
   // 音乐和音效开关在前，继续分拣是第一个通栏按钮。
   const r=m.buttons.find(b=>b.rect.w>v.frame.width*v.frame.k/2).rect
   window.v=v
   v.onTouchStart(touch(r.x+r.w/2,r.y+r.h/2))
   const mark=m.root.getChildByName('card').getChildByName('sheet').getChildByName('copy').getChildByName('resume').getChildByName('contactEdge')
   const check={edge:mark.activeInHierarchy,scale:m.root.getChildByName('card').scale.x}
   v.onTouchCancel(touch(0,0))
   v.feedback.update(1)
   return {...check,cancelled:!mark.active&&m.visible}
  })
  assert.deepEqual(report.press,{edge:true,scale:1,cancelled:true})
  const away=await p.evaluate(()=>{
   const v=flow.gameView,g=v.game
   v.pauseOverlay.close()
   v.tutorialDone=true
   const before=g.time
   window.dispatchEvent(new Event('blur'))
   v.update(.05)
   const paused=v.pauseOverlay.visible && g.time===before
   v.pauseOverlay.close()
   v.update(.05)
   return paused && g.time>before
  })
  assert(away,'失焦应暂停，继续后恢复计时')
  assert.deepEqual(p.errors,[])
  console.log('9 lessons, 11 steps, alignment, wrong drop, combined risk and reduced press passed')
  fs.writeFileSync(path.join(dest,'touch.json'),JSON.stringify(report,null,2)+'\n')

 }finally{await p.close()}
}
;(async()=>{const b=await launch();try{await run(b)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
