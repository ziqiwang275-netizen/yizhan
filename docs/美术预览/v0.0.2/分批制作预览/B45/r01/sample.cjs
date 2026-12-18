'use strict'
// 从仓库根运行 node <本目录>/sample.cjs <Web Mobile 调试目录> <临时帧目录>
// 原样取引擎帧，另取隐藏演出层的底板。所有新动画只在离线画布绘制。
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const tool=n=>require(path.resolve('tools/check-'+n+'.cjs'))
const {launch}=tool('modes'),{open}=tool('daylight'),{start}=tool('dispatch-batches')
const out=process.argv[3]
async function single(p){
 await p.evaluate(()=>flow.startLevel(56))
 await p.waitForFunction(()=>!flow.pending&&flow.gameView?.game.level.id===56)
 await p.evaluate(()=>{
   const v=window.v=flow.gameView,g=window.g=v.game
   v.enabled=false;v.tutorialDone=true;v.activeChainBanner=null;v.chainBannerNode.active=false
   v.now=0;g.belt=[];g.spawnTimer=-100;g.time=12;g.score=8100
   let seq=5000
   function pkg(zone,i,progress,belt=0){
     const it=g.sortTheme.zones[zone].items[i%4]
     return {id:seq++,zone,kind:'normal',itemName:it.name,itemIcon:it.icon,progress,belt,dragging:false,revealed:true,graced:false,scanningLeft:0}
   }
   for(const z of g.zones)z.items=Array.from({length:[2,5,3,2,4,2][z.index]},(_,i)=>pkg(z.index,i,.1))
   g.belt.push(pkg(1,0,.26),pkg(0,0,.78),pkg(4,1,.31,1))
   v.redraw(0,null)
   const touch=(x,y)=>({getID:()=>7,getUILocation:()=>v.appRoot.getComponent('cc.UITransform').convertToWorldSpaceAR(new cc.Vec3(x,-y,0))})
   const r=v.layout.zones[1],x0=1010-940*.26,y0=v.layout.beltYs[0],x1=r.x+r.w/2,y1=r.stackTop+1.43*r.rowH
   const ease=q=>q<=0?0:q>=1?1:q*q*(3-2*q)
   let phase=0,last=0
   window.step=t=>{
     v.now=2+t/1000;g.time=12+t/1000
     if(t>=240&&phase===0){v.onTouchStart(touch(x0,y0));phase=1}
     if(phase===1){
       const x=x0+(x1-x0)*ease((t-350)/860),y=y0+(y1-y0)*ease((t-335)/490)
       v.onTouchMove(touch(x,y))
       if(t>=1500){v.onTouchEnd(touch(x1,y1));phase=2}
     }
     v.redraw((t-last)/1000,null);last=t
   }
 })
}
async function sequence(b,key,w,h,count){
 const p=await open(b,w,h),dir=path.join(out,key)
 fs.mkdirSync(dir,{recursive:true})
 try{
  if(key==='single')await single(p)
  else await start(p,key)
  const layout=await p.evaluate(()=>{
   const k=v.frame.k
   return {k,theme:g.sortTheme.id,cols:v.layout.zones.map((r,i)=>({x:r.x/k,y:r.y/k,w:r.w/k,top:r.stackTop/k,row:r.rowH/k,slots:g.zones[i].slots}))}
  })
  const frames=[]
  for(let i=0;i<count;i+=4){
   const chunk=await p.evaluate(async({i,count})=>{
     const batch=[],k=v.frame.k
     for(let j=i;j<Math.min(count,i+4);j++){
       step(j*1000/30)
       const snap=()=>frame(()=>src.toDataURL('image/jpeg',.972).split(',')[1])
       const prior=await snap(),hidden=[]
       const off=n=>{if(n&&n.active){hidden.push(n);n.active=false}}
       let held=null
       if(v.dragging&&v.dragNode){
         const d=v.dragging,n=v.dragNode,o=g.belt.find(t=>t.id===d.id)
         held={x:n.position.x/k,y:-n.position.y/k,s:140*n.scale.x/k,sy:n.scale.y/n.scale.x,angle:n.angle,tx:d.x/k,ty:d.y/k,zone:o.zone,kind:o.kind,id:o.id,
           key:n.children.find(a=>a.name.startsWith('box_')||a.name==='crVIP')?.name}
       }
       const aim=held?v.layout.zones.findIndex(q=>held.ty>=q.y/k&&held.ty<=(q.y+q.h)/k&&held.tx>=q.x/k&&held.tx<=(q.x+q.w)/k):-1
       const data={t:j/30,score:g.score,placed:g.placed,packs:g.packs,held,aim,used:g.zones.map(z=>z.items.length),
         fx:v.packFlys.map(a=>({zone:a.zone,born:a.born-2,lead:a.lead,strong:a.group.vip||a.group.chain>1,group:a.group.born-2,marked:a.marked})),
         groups:v.dispatches.map(o=>({...o,born:o.born-2})),events:g.packEvents.map(a=>({z:a.zone,gain:a.gain+(a.placeGain||0),chain:a.chain}))}
       off(v.dragNode)
       for(const a of v.packFlys)off(a.node)
       for(const a of v.receipts)if(a.node.getChildByName('dispatchTitle')?.active)off(a.node)
       if(v.dispatches.length)off(v.confetti.node)
       const bare=hidden.length?await snap():null
       for(const n of hidden)n.active=true
       batch.push({data,prior,bare})
     }
     return batch
   },{i,count})
   for(const {data,prior,bare} of chunk){
    const f=frames.length
    fs.writeFileSync(path.join(dir,f+'.jpg'),Buffer.from(prior,'base64'))
    if(bare)fs.writeFileSync(path.join(dir,f+'b.jpg'),Buffer.from(bare,'base64'))
    frames.push({...data,bare:!!bare})
   }
  }
  const end=frames.at(-1)
  fs.writeFileSync(path.join(dir,'track.json'),JSON.stringify({key,w,h,...layout,frames}))
  console.log(key,end.score,end.placed,end.packs,end.events)
  assert.deepEqual(p.errors,[])
  if(key==='single')assert.equal(end.packs,1)
  if(key==='rush')assert.equal(end.score,56790)
  if(key==='peak')assert.equal(end.placed,21)
 }finally{await p.close()}
}
;(async()=>{const b=await launch();try{
 for(const row of [['single',390,845,81],['rush',390,845,57],['peak',360,640,123]])
   if(!process.argv[4]||process.argv[4]===row[0])await sequence(b,...row)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
