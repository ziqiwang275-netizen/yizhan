'use strict'
// node tools/check-startup.cjs <R01 Web 目录> <R02 Web 目录> <输出目录> [cold|flow|limited]
// 新浏览器上下文、同一台机器，拦截文件请求，拒绝外部地址。只模拟包文件损坏及恢复。
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {launch}=require('./check-modes.cjs')
const limited=process.argv[5]==='limited'
const old=path.resolve(process.argv[2]),current=path.resolve(process.argv[3]),out=process.argv[4]
fs.mkdirSync(out,{recursive:true})
async function open(b,root,fail=''){
 const p=await b.newPage({viewport:{width:390,height:845},hasTouch:true,isMobile:true,deviceScaleFactor:2,timezoneId:'Asia/Shanghai'})
 const files=new Map(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(22000)
 const state={p,files,errors,fail,rejected:0}
 let freeAt=0
 await p.route('**/*',async route=>{
   const u=new URL(route.request().url()),rel=decodeURIComponent(u.pathname.slice(1))||'index.html'
   const f=path.resolve(root,rel)
   if(u.host!=='127.0.0.1:8126'||!f.startsWith(root+path.sep)||!fs.existsSync(f))return route.abort()
   if(state.fail&&rel.startsWith('assets/'+state.fail+'/config.')){
     state.rejected++;return route.fulfill({status:503,body:'unavailable'})
   }
   files.set(rel,fs.statSync(f).size)
   // 对美术 PNG 共用一个 10 Mbit/s 队列，模拟传输耗时。引擎脚本、解码与触控路径不变。
   if(limited&&rel.endsWith('.png')&&rel.startsWith('assets/')){
     freeAt=Math.max(freeAt,Date.now())+files.get(rel)*8/10000
     await new Promise(done=>setTimeout(done,Math.max(0,freeAt-Date.now())))
   }
   return route.fulfill({path:f})
 })
 await p.goto('http://127.0.0.1:8126/',{waitUntil:'commit'})
 state.ready=async()=>p.evaluate(async()=>{
  while(!window.cc?.director?.getScene()||!cc.find('Canvas/Boot/AppRoot'))await new Promise(r=>requestAnimationFrame(r))
  const f=window.flow=cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow')
  const frame=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,r))
  do{await frame()}while(f.pending||!f.screenNode?.getChildByName('start')||!f.screenNode.getComponent('TapProxy')?.enabledInHierarchy)
  const t=performance.now();cc.profiler?.hideStats()
  return Math.round(t)
 })
 return state
}
const groups=s=>[...new Set([...s.files.keys()].filter(k=>k.endsWith('.png')&&k.startsWith('assets/')).map(k=>k.split('/')[1]))].sort()
const bytes=s=>[...s.files.entries()].filter(([k])=>k.endsWith('.png')&&k.startsWith('assets/')).reduce((t,[,n])=>t+n,0)
async function cold(b){
 const r={before:[],after:[]}
 for(let j=0;j<(limited?4:7);j++)for(const k of j%2?['after','before']:['before','after']){
   const s=await open(b,k==='before'?old:current)
   const ms=await s.ready()
   const entry={ms,groups:groups(s),pngBytes:bytes(s)}
   if(k==='after')assert.deepEqual(entry.groups,['lobby'])
   assert.deepEqual(s.errors,[])
   r[k].push(entry);console.log(k,j,ms,entry.pngBytes);await s.p.close()
 }
 fs.writeFileSync(path.join(out,limited?'limited.json':'cold.json'),JSON.stringify(r,null,2))
}
const tap=async p=>{
 const {x,y}=await p.evaluate(()=>{const f=flow.frame,r=f.start;return {x:(r.x+r.w/2)/f.k,y:(r.y+r.h/2)/f.k}})
 await p.touchscreen.tap(x,y)
}
async function flowCheck(b){
 const log={}
 for(const [key,expected,schema] of [
   ['showTasks','tasks',['lobby','shared']],['showCodex','codex',['collection','lobby','shared']],
   ['start','game',['lobby','region','shared','workshop']],['startLevel','game',['fresh','lobby','shared','workshop']]
 ]){
   const s=await open(b,current),p=s.p;await s.ready()
   assert.deepEqual(groups(s),['lobby'])
   if(key==='start')await tap(p)
   else await p.evaluate(key=>flow[key](56),key)
   await p.waitForFunction(expected=>!flow.pending&&flow.screen===expected,expected)
   assert.deepEqual(groups(s),schema,key)
   assert.deepEqual(s.errors,[])
   log[key]={groups:groups(s),pngBytes:bytes(s)}
   console.log(key,schema)
   await p.close()
 }
 for(const group of ['lobby','shared','collection','fresh']){
   const s=await open(b,current,group),p=s.p
   if(group!=='lobby'){
     await s.ready()
     await p.evaluate(gr=>{if(gr==='shared')flow.showLevels();else if(gr==='collection')flow.showCodex();else flow.startLevel(56)},group)
   }
   await p.waitForFunction(()=>{
    const root=window.cc?.director?.getScene()&&cc.find('Canvas/Boot/AppRoot')
    return root&&root.getComponentsInChildren(cc.Label).some(l=>l.string.includes('点击重试'))
   })
   assert(s.rejected>0)
   await p.evaluate(()=>{window.flow=cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow');cc.profiler.hideStats()})
   await p.screenshot({path:path.join(out,'retry-'+group+'.png')})
   s.fail=''
   await p.touchscreen.tap(195,423)
   const expected=({lobby:'home',shared:'levels',collection:'codex',fresh:'game'})[group]
   await p.waitForFunction(screen=>flow.screen===screen&&!flow.pending&&!!flow.screenNode,expected)
   assert.deepEqual(s.errors,[])
   log['retry-'+group]={rejected:s.rejected,screen:expected}
   console.log(group,'retry',expected,s.rejected)
   await p.close()
 }
 fs.writeFileSync(path.join(out,'routes.json'),JSON.stringify(log,null,2))
}
;(async()=>{const b=await launch()
 try{
  if(!limited&&process.argv[5]!=='cold')await flowCheck(b)
  if(process.argv[5]!=='flow')await cold(b)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
