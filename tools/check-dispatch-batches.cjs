'use strict'
// node tools/check-dispatch-batches.cjs <调试包> <输出目录> [对照目录]
// B34 固定来件，B39 抛锚、团购。按 30 Hz 的逻辑时点取样，输出实际提交的绘制数和对应画面。
const {launch,setup}=require('./check-modes.cjs'),{open}=require('./check-daylight.cjs')
const fs=require('fs'),assert=require('node:assert/strict')
async function start(p,key){
 await p.emulateMedia({reducedMotion:'no-preference'})
 const level=key==='peak'?99:56
 await p.evaluate(n=>flow.startLevel(n),level)
 await p.waitForFunction(n=>!flow.pending&&flow.gameView?.game.level.id===n,level)
 await p.evaluate(({key,level})=>{
   const v=window.v=flow.gameView,g=window.g=v.game
   v.enabled=false
   const rush=key==='rush',peak=level===99
   g.belt=[];g.spawnTimer=-30;g.time=peak?37.5:10
   g.overflow=(rush)?g.overflowLimit-1:0
   g.score=rush?48630:0
   g.combo=rush?11:0;g.flowLeft=rush?5:0
   v.now=0;v.tutorialDone=true;v.activeChainBanner=null;v.chainBannerNode.active=false
   const counts=peak?[5,5,0,0,0,0]:[5,5,5,2,3,2]
   const parcel=(id,zone,kind='normal')=>({id,zone,kind,progress:rush?.66:.25,dragging:false,revealed:true,graced:false,belt:0,itemName:g.sortTheme.zones[zone].items[0].name})
   g.zones.forEach((z,i)=>z.items=Array.from({length:counts[i]},(_,j)=>parcel(900+i*10+j,i)))
   v.redraw(0,null)
   const events=peak?Array.from({length:21},(_,i)=>[i<16?400+i*100:2620+(i-16)*135,i<16?i%2:0,'normal']):[[400,0,'vip'],[500,1],[600,2]]
   const touch=(x,y)=>({getID:()=>7,getUILocation:()=>v.appRoot.getComponent('cc.UITransform').convertToWorldSpaceAR(new cc.Vec3(x,-y,0))})
   let n=0,held=false,last=0
   function grab(zone,kind){
    const a=parcel(1200+n,zone,kind)
    g.belt.push(a)
    const x=1010-940*a.progress,y=v.layout.beltYs[0]
    v.onTouchStart(touch(x,y))
    if(!v.dragging)throw Error('pickup failed')
    held=true
   }
   const pos=(zone,ratio)=>{
     const r=v.layout.zones[zone]
     return touch(r.x+r.w/2,r.stackTop+r.rowH*ratio)
   }
   function step(t){
    const dt=(t-last)/1000
    last=t
    v.now=2+t/1000;g.time=(rush?114.36:peak?37.5:10)+t/1000
    while(events[n]&&events[n][0]<=t){
      const [at,z,kind]=events[n]
      if(!held)grab(z,kind)
      const to=pos(z,Math.max(.5,5.5-g.zones[z].items.length))
      v.onTouchMove(to);v.onTouchEnd(to);held=false;n++
      if(g.placed!==n)throw Error('placed '+g.placed+' '+n+' t='+t)
    }
    if(!n&&t>=160&&t<400){
      if(!held)grab(events[n][1],events[n][2])
      v.onTouchMove(pos(events[n][1],1.45))
    }
    if(peak&&n>0&&events[n]&&t>=events[n][0]-83){
      const z=events[n][1]
      if(!held)grab(z,'normal')
      const progress=1-(events[n][0]-t)/83
      const r=v.layout.zones[z]
      const y=r.stackTop+r.rowH*(6.6-g.zones[z].items.length)
      v.onTouchMove(touch(775+(r.x+r.w/2-775)*progress,v.layout.beltYs[0]+(y-v.layout.beltYs[0])*progress))
    }
    if(rush&&t>=715&&t<1130){
      if(!held)grab(0)
      v.onTouchMove(pos(0,3.5))
    }else if(rush&&t>=1130&&held){
      v.onTouchCancel(touch(0,0));held=false
    }
    v.redraw(dt,null)
   }
   window.step=step
 },{key,level})
}
const scenes=[['rush',63],['peak',126],['stall',126],['group',60]]
const folder=process.argv[3],result={}
module.exports={start}
if(require.main===module)(async()=>{
 const b=await launch()
 try{
 const p=await open(b,390,845)
 if(process.argv[5]==='en'){
  const [x,y]=await p.evaluate(()=>[48,flow.frame.top/flow.frame.k+22])
  await p.touchscreen.tap(x,y)
  await p.waitForFunction(()=>localStorage.getItem('yizhan.ui.language')==='en')
 }
 fs.mkdirSync(folder,{recursive:true})
 for(const [key,n] of scenes){
  const physical=['rush','peak'].includes(key)
  if(physical)await start(p,key);else await setup(p,key)
  result[key]=[]
  for(let i=0;i<n;i+=12){
   const rows=await p.evaluate(async({i,n,physical})=>{
    const data=[]
    for(let j=i;j<Math.min(i+12,n);j++){
      if(physical)step(j*1000/30);else toTime(j*1000/30)
      const view=flow.gameView,game=view.game
      data.push(await frame(()=>[cc.director.root.device.numDrawCalls,game.score,game.packs,game.placed,view.packFlys.length,view.dispatchDust+view.particles.length,src.toDataURL('image/jpeg',.976).split(',')[1]]))
    }
    return data
   },{i,n,physical})
   rows.forEach((v,j)=>{fs.writeFileSync(folder+'/'+key+'-'+(i+j)+'.jpg',Buffer.from(v.pop(),'base64'));result[key].push(v)})
  }
  fs.writeFileSync(folder+'/frames.json',JSON.stringify(result))
  const peak=Math.max(...result[key].map(f=>f[0]))
  console.log(key,n,result[key].at(-1),peak)
  if(process.argv[4]){
    const ref=JSON.parse(fs.readFileSync(process.argv[4]+'/frames.json','utf8'))
    assert.deepEqual(result[key].map(f=>f.slice(1)),ref[key].map(f=>f.slice(1)),key)
    assert(peak<=50,key+' peak '+peak)
  }
  assert.deepEqual(p.errors,[])
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
