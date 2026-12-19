'use strict'
// node tools/check-locales.cjs <Web Mobile> <输出目录> [quick]
// 只使用测试存档。首页实点切换，逐页读取实际显示的文案。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {open,setup,cases}=require('./check-result.cjs'),{launch,setup:mode}=require('./check-modes.cjs')
const {setup:scene}=require('./check-daylight.cjs')
const output=path.resolve(process.argv[3]),quick=process.argv[4]==='quick'
async function run(b,width,height){
 const size=width+'x'+height,dir=path.join(output,size)
 fs.mkdirSync(dir,{recursive:true})
 const p=await open(b,width,height)
 p.setDefaultTimeout(10000)
 const result={},miss=new Set()
 await p.evaluate(()=>{
   window.src=document.querySelector('canvas')
   window.frame=fn=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(fn())))
   window.home=()=>{
    flow.mode='challenge';flow.save=structuredClone(blank)
    flow.save.records=Object.fromEntries(Array.from({length:55},(_,j)=>[j+1,{stars:3,grade:'S',bestScore:130000}]))
    flow.save.cash=1280;flow.save.praise=386;flow.chapter=6
    flow.showHome();flow.enabled=false;flow.homeCat.redraw('idle',1.2)
   }
   home()
 })
 async function snap(key,save=process.argv[4]!=='audit'||width===390){
   await p.waitForFunction(()=>!flow.pending)
   const {data,...info}=await p.evaluate(async save=>{
    if(flow.screen==='settle'){flow.finishEntry();flow.homeCat.redraw('idle',.86)}
    else if(flow.gameView){
     const v=flow.gameView
     for(const m of [v.pauseOverlay,v.reviveOverlay,v.propModal])m.advance(1)
    }else flow.finishEntry()
    await frame(()=>true)
    return frame(()=>{
      const list=flow.screenNode.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy&&l.string)
      return {empty:list.filter(l=>l.node.getComponent('cc.UITransform').width<=1).map(l=>l.string),draws:cc.director.root.device.numDrawCalls,labels:list.map(l=>l.string),fonts:[...new Set(list.map(l=>l.font?.name))],
        data:save?src.toDataURL().split(',')[1]:''}
    })
   },save)
   result[key]=info
   if(key.startsWith('en-'))for(const text of info.labels)if(/[一-鿿]/.test(text)&&text!=='中文')miss.add(text)
   if(save)fs.writeFileSync(path.join(dir,key+'.png'),Buffer.from(data,'base64'))
 }
 async function toggle(to){
   const [x,y]=await p.evaluate(()=>{const {x,y,w,h}=hits.at(-1).rect,k=flow.frame.k
    if(w<44*k||h<44*k||y+h>flow.frame.nav||x+w>flow.frame.titleRight)throw Error('language area')
    return [(x+w/2)/k,(y+h/2)/k]})
   const save=await p.evaluate(()=>JSON.stringify(flow.save))
   await p.touchscreen.tap(x,y)
   await p.waitForFunction(to=>localStorage.getItem('yizhan.ui.language')===to,to)
   assert.equal(await p.evaluate(()=>JSON.stringify(flow.save)),save)
   await p.evaluate(()=>{flow.homeCat.redraw('idle',1.2)})
 }
 for(const lang of ['zh','en']){
   if(lang==='en'){await p.clock.setFixedTime(new Date('2026-12-16T04:00:00Z'));await p.evaluate(()=>home());await toggle('en')}
   const shot=(key,s)=>snap(lang+'-'+key,s)
   await shot('home')
   for(const [key,fn] of Object.entries({levels:'showLevels',tasks:'showTasks',sign:'showCheckIn',upgrades:'showUpgrades',book:'showCodex',daily:'showDailyBoard'})){
     await p.evaluate(fn=>flow[fn](),fn)
     await shot(key)
   }
   for(const key of ['lv1','lv2','lv8','lv56','regionBusy','megaBusy']){
     await scene(p,key)
     await shot(key)
   }
   for(const key of ['pause','clear','poor','revive','gate','win','time','daily','rest',...cases.filter(k=>!['pause','clear','poor','revive','gate','win','time','daily','rest'].includes(k))]){
     await setup(p,key)
     await shot('res-'+key)
     if(await p.evaluate(()=>flow.screen==='settle')){
       const snapshot=()=>p.evaluate(()=>[flow.save.cash,flow.save.praise,hits.map(b=>b.rect)])
       const state=await snapshot()
       await p.evaluate(()=>hits.at(-1).action())
       await shot('detail-'+key)
       assert.deepEqual(await snapshot(),state)
     }
   }
   for(const [key,t] of Object.entries({urge:810,group:810,stall:1340,wave:1240,alarm:1380,heavy_express:1300,scan_mystery:1300,night_rush:1300,dual_turbo:1300,return_storm:1300,easy:1040,mild:1040,brisk:1040})){
    await mode(p,key)
    await p.evaluate(t=>toTime(t),t)
    await shot(key)
   }
   console.log(size,lang,'samples',Object.keys(result).length)
 }
 await p.evaluate(()=>home())
 await toggle('zh')
 await snap('back',false)
 assert.deepEqual(result.back.labels,result['zh-home'].labels)
 await toggle('en')
 await p.reload()
 await p.waitForFunction(()=>window.cc?.director?.getScene()&&cc.find('Canvas/Boot/AppRoot/home'))
 const persisted=await p.evaluate(()=>cc.find('Canvas/Boot/AppRoot/home').getComponentsInChildren(cc.Label).some(l=>l.string==='Parcel Pal'))
 assert(persisted)
 assert.deepEqual(p.errors,[])
 await p.close()
 const hidden=Object.values(result).flatMap(r=>r.empty);console.log('zero width',hidden.length,[...new Set(hidden)].slice(0,12));const peak=Math.max(...Object.values(result).map(row=>row.draws))
 console.log(size,'peak',peak,'missing',JSON.stringify([...miss]))
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({peak,miss:[...miss],persisted,result},null,2))
 if(!quick){assert.deepEqual(hidden,[]);assert.deepEqual([...miss],[]);assert(peak<=50)}
}
;(async()=>{const b=await launch();try{for(const [w,h] of [[390,845],[360,640],[430,932],[360,840]]){await run(b,w,h);if(quick)break}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
