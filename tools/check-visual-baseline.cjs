'use strict'
// node tools/check-visual-baseline.cjs <Web Mobile 调试包> <图片目录> [before]
// 由 B37 与 B39 的同一组关卡夹具取样，独立浏览器及存档。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {open,setup,info}=require('./check-result.cjs'),{launch}=require('./check-modes.cjs')
const before=process.argv[4]==='before',dest=path.resolve(process.argv[3])
const report={}
async function run(b,width,height){
 const size=width+'x'+height,dir=path.join(dest,size),row=report[size]={}
 fs.mkdirSync(dir,{recursive:true})
 const p=await open(b,width,height)
 p.setDefaultTimeout(12000)
 await p.evaluate(()=>{
  window.frame=fn=>new Promise(done=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>done(fn())))
  window.capture=()=>frame(()=>[document.querySelector('canvas').toDataURL().split(',')[1],cc.director.root.device.numDrawCalls])
 })
 const snap=async name=>{
  await p.evaluate(()=>frame(()=>true))
  const [image,draws]=await p.evaluate(()=>capture())
  fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(image,'base64'))
  row[name]={draws}
 }
 for(const key of ['pause','clear','poor','revive','gate','win','time','daily','rest']){
  await setup(p,key)
  await p.waitForFunction(()=>!flow.pending)
  await p.evaluate(()=>{
   if(flow.screen==='settle'){
    flow.enabled=false;flow.finishEntry();flow.homeCat.redraw('idle',.86)
   }else{
    const v=flow.gameView
    for(const m of [v.pauseOverlay,v.reviveOverlay,v.propModal])m.advance(1)
   }
  })
  await snap(key)
  if(flowResult(key)&&!before){
   const current=await info(p),[x,y,w,h]=current.buttons.at(-1)
   for(let j=0;j<2;j++){
    await p.touchscreen.tap(x+w/2,y+h/2)
    await p.waitForFunction(expected=>flow.resultDetail===expected,j===0)
    const state=await info(p)
    assert.equal(state.cash,current.cash)
    assert.equal(state.praise,current.praise)
    assert.deepEqual(state.buttons,current.buttons)
    assert(state.text.includes(j?'查看明细':'收起明细'))
    if(!j)await snap(key+'-details')
   }
   row[key].toggle=true
  }
 }
 function flowResult(k){return ['gate','win','time','daily','rest'].includes(k)}
 for(const id of [2,14,56,99]){
  await p.evaluate(id=>{flow.save=structuredClone(blank);flow.startLevel(id)},id)
  await p.waitForFunction(id=>!flow.pending&&flow.gameView?.game.level.id===id,id)
  await p.evaluate(id=>{
   const v=flow.gameView,g=v.game;v.enabled=false;v.now=.51
   g.belt=[];g.spawnTimer=-30
   let count=0
   const pkg=(zone,belt,progress,kind='normal')=>({id:++count+4000,zone,belt,kind,progress,dragging:false,graced:false,
     revealed:kind!=='obscured',scanningLeft:0,itemName:g.sortTheme.zones[zone].items[0].name})
   g.belt.push(pkg(id===2?0:1,0,.36,id===14?'obscured':'normal'))
   if(id>=56)g.belt.push(pkg(0,1,.66))
   if(id===56){g.score=46320;g.combo=8;g.time=20}
   v.redraw(0,v.resolveTutorialStep())
  },id)
  await snap('scene'+id)
  if(id===2||id===14){
   assert(await p.evaluate(()=>flow.gameView.tutorialLayer.active))
   if(id===14)assert(await p.evaluate(()=>flow.gameView.resolveTutorialStep().mode==='tap_pkg'&&!('targetZone' in flow.gameView.resolveTutorialStep())))
  }
  if(id===99&&!before){
   const bounds=await p.evaluate(()=>{
    const v=flow.gameView,f=v.frame,n=v.chainBannerNode
    return [n.activeInHierarchy,(n.position.x-460*n.scale.x)/f.k,(n.position.x+460*n.scale.x-f.titleRight)/f.k,
      (-n.position.y-80*n.scale.y-f.top)/f.k,(-n.position.y+80*n.scale.y-f.nav)/f.k]
   })
   row.scene99.bounds=bounds
   assert(bounds[0]&&bounds[1]>=0&&bounds[2]<=.01&&bounds[3]>=0&&bounds[4]<0,JSON.stringify(bounds))
  }
 }
 assert.deepEqual(p.errors,[])
 await p.close()
 console.log(size,Object.entries(row).map(([k,v])=>k+' '+v.draws).join(', '))
 fs.writeFileSync(path.join(dest,'observations.json'),JSON.stringify(report,null,2)+'\n')
}
;(async()=>{
 const b=await launch()
 try{for(const [w,h] of [[390,845],[360,640],[360,840],[430,932]])await run(b,w,h)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
