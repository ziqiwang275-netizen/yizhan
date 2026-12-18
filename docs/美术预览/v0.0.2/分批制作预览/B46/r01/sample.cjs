'use strict'
// 在仓库根运行 node <本目录>/sample.cjs <Web Mobile 调试目录> <临时目录>
// 沿用项目的 B39、双语检查场景。在隔离页取同帧原图和隐藏评审图层的底板。
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {launch,setup}=require(path.resolve('tools/check-modes.cjs'))
const {open}=require(path.resolve('tools/check-result.cjs'))
const out=process.argv[3]
const times={urge:810,stall:1340,alarm:1380,group:810,wave:1240,dual_turbo:1300,night_rush:1300,
 scan_mystery:1300,return_storm:1300,heavy_express:1300,easy:1040,mild:1040,brisk:1040}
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
 for(const [key,ms] of Object.entries(times)){
  if(process.argv[4]&&!process.argv.slice(4).includes(key))continue
  await setup(p,key)
  const {before,base,...data}=await p.evaluate(async ms=>{
    toTime(ms)
    const v=flow.gameView,g=v.game,l=v.layout,f=l.frame,k=f.k
    const snap=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(document.querySelector('canvas').toDataURL().split(',')[1])))
    const before=await snap(),hidden=[]
    function off(n){if(n?.active){hidden.push(n);n.active=false}}
    const get=n=>v.hud.labels.get(n)?.label.string||''
    const title=get('level'),caption=get('caption'),detail=get('target')
    off(v.hud.header)
    if(g.mode==='daily'){
      off(v.hud.labels.get('target').node)
      for(const n of v.funcLayer.children)if(['dailyTheme','dailySeed','cream'].includes(n.name)&&-n.position.y<f.props[0].y)off(n)
    }
    if(g.mode==='relax')off(v.funcLayer.getChildByName('relaxCard'))
    const receipt=v.receipts.find(a=>a.node.active&&a.node.getChildByName('dispatchTitle')?.active)
    const gain=receipt?.node.getChildByName('netGain').getComponent(cc.Label).string
    if(g.packEvents.at(-1)?.groupOrder)off(receipt?.node)
    const base=await snap()
    for(const n of hidden)n.active=true
    return {before,base,gain,mode:g.mode,title,caption,detail,theme:g.sortTheme.id,id:g.level.id,score:g.score,
     placed:g.placed,packs:g.packs,wave:g.dailyWave,tag:g.mode==='daily'?flow.dailyTag:'',
     stop:Math.ceil(g.stallLeftTime),flow:Math.ceil(g.flowLeftTime),nav:f.nav/k,top:f.top/k,right:f.titleRight/k,
     hud:f.hud/k,end:l.shelfEnd/k,bottom:f.bottom/k,desk:(f.station.y+f.station.h/2)/k,
     station:[f.station.x/k,f.station.w/k],rack:l.zones.map(r=>[r.x/k,r.w/k,r.stackTop/k,r.y/k]),hidden:hidden.map(n=>n.name)}
  },ms)
  const name=path.join(dir,lang+'-'+key)
  if(lang==='en')assert(!/[一-龥]/.test(data.title+data.caption))
  for(const [tail,bytes] of [['',before],['-base',base]])fs.writeFileSync(name+tail+'.png',Buffer.from(bytes,'base64'))
  fs.writeFileSync(name+'.json',JSON.stringify({...data,w,h,key,lang,ms}))
 }
 assert.deepEqual(p.errors,[])
 console.log(w,h,lang)
 }finally{await p.close()}
}
;(async()=>{const b=await launch();try{
 for(const [w,h] of [[360,640],[390,845],[430,932],[360,840]])for(const lang of ['zh','en'])await sample(b,w,h,lang)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

