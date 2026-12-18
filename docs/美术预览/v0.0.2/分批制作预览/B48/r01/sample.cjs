'use strict'
// 从仓库根运行 node <本目录>/sample.cjs <Web Mobile 调试包> <临时目录>
// 项目 B37 测试存档和固定时钟。仅在隔离页面内隐藏评审图层，不触发任何兑换或广告。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {open,setup,cases}=require(path.resolve('tools/check-result.cjs'))
const {launch}=require(path.resolve('tools/check-modes.cjs'))
const out=process.argv[3]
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
 for(const key of cases){
   if(process.argv[4]&&!process.argv.slice(4).includes(key))continue
   await setup(p,key)
   await p.waitForFunction(()=>!flow.pending)
   for(let detail=0;detail<2;detail++){
    const info=await p.evaluate(async detail=>{
      if(detail)hits.at(-1).action()
      const v=flow.gameView,f=flow.frame,k=f.k
      const dialog=v&&[v.pauseOverlay,v.propModal,v.reviveOverlay].find(o=>o.visible)
      if(dialog){v.enabled=false;dialog.advance(1)}
      else {flow.finishEntry();flow.homeCat.redraw('idle',.86)}
      const root=dialog?.root||flow.screenNode
      const snap=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(canvas.toDataURL().split(',')[1])))
      await snap()
      const before=await snap()
      const buttons=(dialog?.buttons||hits).map(b=>[b.rect.x/k,b.rect.y/k,b.rect.w/k,b.rect.h/k,!!b.disabled])
      const labels=root.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy&&l.string).map(l=>[l.node.parent.name,l.string,Math.round(-l.node.position.y/k)])
      const children=root.children
      const card=dialog?children.findIndex(n=>n.name==='card'):children.findIndex(n=>n.name==='cream')
      if(card<0)throw Error('Missing card '+children.map(n=>n.name).join(',').slice(0,230))
      const off=children.slice(card-(dialog?0:1)).filter(n=>n.active)
      off.forEach(n=>n.active=false)
      const base=await snap()
      off.forEach(n=>n.active=true)
      return {before,base,buttons,labels,mode:flow.mode,kind:dialog?.root.name||'result',nav:f.nav/k,top:f.top/k,bottom:f.bottom/k,
      cash:flow.save.cash,praise:flow.save.praise,short:f.compact}
    },detail)
    const {before,base,...data}=info,name=lang+'-'+key+(detail?'-detail':''),prefix=path.join(dir,name)
    for(const [suffix,bytes] of [['',before],['-base',base]])fs.writeFileSync(prefix+suffix+'.png',Buffer.from(bytes,'base64'))
    fs.writeFileSync(prefix+'.json',JSON.stringify({w,h,lang,key,detail,...data}))
    if(data.kind!=='result'||!['win','time','daily','finish','gate'].includes(key))break
   }
 }
 assert.deepEqual(p.errors,[])
 console.log(w,h,lang)
 }finally{await p.close()}
}
;(async()=>{const b=await launch();try{
 for(const [w,h] of [[390,845],[360,640],[360,840],[430,932]])for(const lang of ['zh','en'])await sample(b,w,h,lang)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

