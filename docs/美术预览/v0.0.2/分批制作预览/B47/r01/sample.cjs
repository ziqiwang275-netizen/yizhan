'use strict'
// 仓库根运行 node <本目录>/sample.cjs <Web Mobile 调试包> <临时目录>
// 复用项目隔离浏览器，无需启动试玩服务。所有预置数据仅在临时页面内生效。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {open}=require(path.resolve('tools/check-result.cjs')),{launch}=require(path.resolve('tools/check-modes.cjs'))
const out=process.argv[3]
const pages={home:'showHome',levels:'showLevels',tasks:'showTasks',sign:'showCheckIn',upgrades:'showUpgrades',book:'showCodex',daily:'showDailyBoard',final:'showLevels',first:'showHome'}
async function sample(b,w,h,lang){
 const dir=path.join(out,w+'x'+h)
 fs.mkdirSync(dir,{recursive:true})
 const p=await open(b,w,h)
 try{
 if(lang==='en'){
  const [x,y]=await p.evaluate(()=>{const {x,y,w,h}=hits.at(-1).rect,k=flow.frame.k;return [(x+w/2)/k,(y+h/2)/k]})
  await p.touchscreen.tap(x,y)
  await p.waitForFunction(()=>localStorage.getItem('yizhan.ui.language')==='en')
 }
 await p.evaluate(()=>{flow.enabled=false;window.canvas=document.querySelector('canvas')})
 for(const [page,fn] of Object.entries(pages)){
  await p.evaluate(({page,fn})=>{
    const s=flow.save=structuredClone(blank)
    flow.mode='challenge'
    if(page!=='first'){
      const n=page==='final'?98:55
      s.records=Object.fromEntries(Array.from({length:n},(_,j)=>[j+1,{stars:3,grade:'S',bestScore:130000}]))
      s.cash=1280;s.praise=386;flow.chapter=page==='final'?10:6
      s.dailyTasks={date:'2026-12-16',progress:{runs3:3,combo15:11,zeroOverflow:1},claimed:['zeroOverflow']}
      s.checkIn={totalDays:3,lastDate:'2026-12-15'}
      s.facilities.shelf=3
      s.codexUnlocked=['n_box','n_doc','n_gift','n_cloth','s_fresh','s_china']
      flow.codexSelectedId='n_gift'
    }
    flow[fn]()
  },{page,fn})
  await p.waitForFunction(()=>!flow.pending)
  const info=await p.evaluate(async page=>{
    flow.finishEntry()
    const root=flow.screenNode,f=flow.frame,k=f.k
    if(root.name==='home')flow.homeCat.redraw('idle',1.2)
    const snap=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(canvas.toDataURL().split(',')[1])))
    await snap()
    const before=await snap(),off=n=>{n.active=false}
    const labels=root.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy&&l.string).map(l=>[l.node.parent.name,l.string])
    const buttons=hits.map(({rect:r,disabled})=>[r.x/k,r.y/k,r.w/k,r.h/k,!!disabled])
    const nodes={}
    if(root.name==='home'){
     for(const n of root.children)if(['clock','flame','cup','upgrade','book','task','calendar'].includes(n.name)&&n.getChildByName('face')){
       nodes[n.name]={dot:!!n.getChildByName('notice'),title:n.getComponentInChildren(cc.Label).string}
       off(n)
     }
    }else for(const layer of root.children){
      if(!['paper','copy','cards','marks'].includes(layer.name))continue
      let body=false
      for(const n of layer.children){
       const name=n.name
       if(page==='levels'||page==='final'){
          if(/^go\d+/.test(name))off(n)
       }else if(page==='book'){
          if(/^[nsw]_/.test(name))off(n)
       }else if(body&&name!=='receive')off(n)
       if(name===(['daily','tasks'].includes(page)?'forward':'back'))body=true
      }
    }
    const base=await snap()
    return {before,base,labels,buttons,nodes,nav:f.nav/k,foot:f.bottom/k-56,res:f.brand.resources,short:f.brand.short,titleY:f.top/k+4}
  },page)
  const {before,base,...data}=info,prefix=path.join(dir,lang+'-'+page)
  for(const [suffix,bytes] of [['',before],['-base',base]])fs.writeFileSync(prefix+suffix+'.png',Buffer.from(bytes,'base64'))
  fs.writeFileSync(prefix+'.json',JSON.stringify({w,h,lang,page,...data}))
  if(page==='home')assert.equal(Object.keys(data.nodes).length,7)
 }
 assert.deepEqual(p.errors,[])
 console.log(w,h,lang)
 }finally{await p.close()}
}
;(async()=>{const b=await launch();try{
 for(const [w,h] of [[390,845],[360,640],[360,840],[430,932]])for(const lang of ['zh','en'])await sample(b,w,h,lang)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

