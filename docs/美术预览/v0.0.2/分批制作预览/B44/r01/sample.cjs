'use strict'
// 仅用于已有 Web Mobile 调试包的独立分层取样，绝不把新图载入运行页。
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {open}=require(path.resolve('tools/check-result.cjs')),{launch}=require(path.resolve('tools/check-modes.cjs'))
const out=process.argv[3]
fs.mkdirSync(out,{recursive:true})
async function sample(b,w,h,id,en){
 const p=await open(b,w,h)
 try{
 if(en){
   const [x,y]=await p.evaluate(()=>{const {x,y,w,h}=hits.at(-1).rect,k=flow.frame.k;return [(x+w/2)/k,(y+h/2)/k]})
   await p.touchscreen.tap(x,y)
   await p.waitForFunction(()=>localStorage.getItem('yizhan.ui.language')==='en')
 }
 await p.evaluate(id=>flow.startLevel(id),id)
 await p.waitForFunction(id=>!flow.pending&&flow.gameView?.game.level.id===id,id)
 const data=await p.evaluate(id=>{
 const v=flow.gameView,g=v.game,k=v.frame.k
 v.enabled=false;v.tutorialDone=true;v.now=0;v.activeChainBanner=null;v.chainBannerNode.active=false;v.toastNode.active=false;v.node.setPosition(0,0)
 g.belt=[];g.spawnTimer=-100;g.time=2;g.score=6180;g.overflow=0
 let seq=5500
 function make(zone,kind='normal',variant=0,belt=0,progress=.34){
   const it=g.sortTheme.zones[zone]?.items[variant]
   return {zone,id:++seq,kind,progress,belt,graced:false,revealed:kind!=='obscured',dragging:false,scanningLeft:0,itemName:it?.name,itemIcon:it?.icon}
 }
 for(const {index:j,slots} of g.zones){
   const z=g.zones[j];z.items=[]
   for(let i=0;i<Math.min(slots-1,[3,4,2,3,4,2][j]);i++){
     const wrapped=j===2&&i===1,large=j===3&&i===1
     if(large&&slots<4)continue
     const o=make(j,wrapped?'fragile':large?'large':'normal',i%4)
     if(wrapped)o.wrapped=true
     z.items.push(o)
   }
 }
 const rows=id===56?[[['fragile',1,0],['overweight',5,0],['large',0,3]],[['normal',4,0],['obscured',2,0],['vip',-1,0]]]:
 id===78?[[['obscured',0,0],['normal',2,0],['fragile',1,2]],[['overweight',5,0],['return',-1,0],['large',4,2]]]:
 id===99?[[['large',2,2],['fragile',5,3],['normal',1,3]],[['vip',-1,0],['overweight',4,0],['obscured',2,0]]]:
 [[['normal',0,0],['large',1,0],['fragile',2,0]]]
 rows.forEach((r,i)=>r.forEach(([kind,j,z],n)=>g.belt.push(make(j,kind,z,i,[.78,.50,.22][n]))))
 v.redraw(0,null);v.now=1;v.redraw(0,null)
 const base=v.appRoot.getComponent('cc.UITransform')
 window.parts=[]
 const pieces=[]
 const take=(o,n,stored)=>{
   const at=base.convertToNodeSpaceAR(n.worldPosition)
   const body=n.children.find(s=>s.name==='rack_shell'||s.name.startsWith('box_'))
   const tf=body?.getComponent('cc.UITransform')
   const sz=stored?tf.width/k:v.visiblePose(o).size/k
   const key=body?.name==='rack_shell'?n.children.find(s=>s.name.startsWith('box_'))?.name||'box_'+o.zone+'_0':body?.name
   pieces.push({kind:o.kind,wrap:!!o.wrapped,key,x:at.x/k,y:-at.y/k,size:sz,stored})
   for(const s of n.children)if(s.name!=='rack_shadow')parts.push(s)
 }
 for(const o of g.belt)take(o,v.beltPkgNodes.get(o.id).node,false)
 for(const z of g.zones)for(const o of z.items)take(o,v.zoneViews[z.index].itemNodes.get(o.id).node,true)
 window.shot=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(document.querySelector('canvas').toDataURL().split(',')[1])))
 return {theme:g.sortTheme.id,pieces}
 },id)
 const key=(en?'en':'zh')+id
 console.log(key,data.theme,data.pieces.length,Math.min(...data.pieces.map(a=>a.size)))
 assert(data.pieces.length>6)
 fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify({key,en,w,h,id,...data}))
 for(const label of ['before','stage']){
    if(label==='stage')await p.evaluate(()=>parts.forEach(n=>n.active=false))
    await p.evaluate(()=>shot().then(()=>true))
    fs.writeFileSync(path.join(out,key+'-'+label+'.png'),Buffer.from(await p.evaluate(()=>shot()),'base64'))
 }
 }finally{await p.close()}
}
;(async()=>{const b=await launch();try{
 for(const a of [[390,845,56,false],[360,640,99,false],[360,840,78,false],[430,932,8,true],[390,845,33,false]])await sample(b,...a)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
