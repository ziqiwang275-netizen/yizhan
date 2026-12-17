'use strict'
// node tools/check-english-levels.cjs <Web Mobile> <report.json>
const {open}=require('./check-result.cjs'),{launch}=require('./check-modes.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await launch()
 try{
  const p=await open(browser,360,640)
  const pt=await p.evaluate(()=>{
   const {x,y,w,h}=hits.at(-1).rect,k=flow.frame.k
   return [(x+w/2)/k,(y+h/2)/k]
  })
  await p.touchscreen.tap(...pt)
  await p.waitForFunction(()=>localStorage.getItem('yizhan.ui.language')==='en')
  const results=[]
  for(let id=1;id<=99;id++){
   await p.evaluate(i=>flow.startLevel(i),id)
   await p.waitForFunction(i=>!flow.pending&&flow.gameView?.game.level.id===i,id)
   results.push(await p.evaluate(async id=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    const v=flow.gameView
    const all=v.node.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy&&l.string)
    const errors=[]
    const signs=all.filter(l=>l.node.name==='sign')
    if(signs.length!==v.game.zones.length)errors.push('signs '+signs.length)
    for(const l of all){
     if(/[一-鿿]/.test(l.string)||l.node.getComponent('cc.UITransform').width<=1)errors.push(l.node.name+' '+l.string)
     if(l.font?.name==='score'&&/[^0-9 +.,/:s-]/.test(l.string))errors.push('numeric '+l.string)
    }
    signs.forEach((l,i)=>{
     if(l.node.getComponent('cc.UITransform').width>v.layout.zones[i].w)errors.push('wide '+l.string)
    })
    return {id,theme:v.game.sortTheme.id,labels:all.length,signs:signs.map(l=>l.string),errors}
   },id))
  }
  require('node:fs').writeFileSync(process.argv[3],JSON.stringify(results))
  assert.deepEqual(p.errors,[])
  assert.deepEqual([...new Set(results.flatMap(r=>r.errors))],[])
  console.log('English openings',results.length,'labels',results.reduce((n,r)=>n+r.labels,0))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
