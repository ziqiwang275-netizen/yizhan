'use strict'
// node sample.cjs <Web Mobile 调试输出> <临时目录>。固定供件，取当前画面和不含待评图层的参考底板。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {open}=require(path.resolve('tools/check-result.cjs')),{launch}=require(path.resolve('tools/check-modes.cjs'))
const out=process.argv[3];fs.mkdirSync(out,{recursive:true})
async function sample(b,w,h,en,ids){
 const p=await open(b,w,h)
 try{
 if(en){
   const [x,y]=await p.evaluate(()=>{const {x,y,w,h}=hits.at(-1).rect,k=flow.frame.k;return [(x+w/2)/k,(y+h/2)/k]})
   await p.touchscreen.tap(x,y)
   await p.waitForFunction(()=>localStorage.getItem('yizhan.ui.language')==='en')
 }
 for(const id of ids){
 const key=(en?'en':'zh')+id+'-'+w+'x'+h
 await p.evaluate(id=>{flow.save=structuredClone(blank);flow.startLevel(id)},id)
 await p.waitForFunction(id=>!flow.pending&&flow.gameView?.game.level.id===id,id)
 const data=await p.evaluate(id=>{
   const v=flow.gameView,g=v.game,k=v.frame.k
   v.enabled=false;v.now=.56;v.activeChainBanner=null;v.chainBannerNode.active=false;v.toastNode.active=false;v.node.setPosition(0,0)
   g.belt=[];g.spawnTimer=-100
   let i=5300
   function item(zone,kind,progress=.34,belt=0,left=3,variant=0){
     return {zone,id:++i,kind,progress,belt,urgentLeft:left,urgentTotal:4,graced:false,revealed:kind!=='obscured',dragging:false,scanningLeft:0,itemName:g.sortTheme.zones[zone].items[variant]?.name}
   }
   const teach=[14,33,51].includes(id)
   if(teach){
     g.belt.push(item(1,id===33?'urgent':id===14?'obscured':'normal',.34,id===51?1:0))
   }else{
     v.tutorialDone=true;g.time=2;g.score=6180;g.overflow=id===99?g.overflowLimit-1:0
     if(id===78)g.stallLeft=3
     for(const z of g.zones)z.items=Array.from({length:[z.slots-1,1,3,2,2,1][z.index]},(_,i)=>item(z.index,'normal',0,0,0,i%4))
     g.belt.push(item(0,'urgent',.64,0,.83),item(1,'urgent',.48,0,1.71),item(4,'normal',.24,0))
     g.belt.push(item(5,'normal',.73,1),item(2,'urgent',.36,1,2.8),item(3,'urgent',.20,1,3.4))
   }
   const step=teach?v.resolveTutorialStep():null
   v.redraw(0,step)
   const rect=({x,y,w,h})=>({x:x/k,y:y/k,w:w/k,h:h/k})
   const zones=v.layout.zones.map((r,j)=>({...rect(r),stackTop:r.stackTop/k,row:r.rowH/k,slots:g.zones[j].slots,used:g.zones[j].items.length}))
   const parts=window.parts=[],labels=[]
   const t=v.appRoot.getComponent('cc.UITransform')
   const pos=n=>{const s=t.convertToNodeSpaceAR(n.worldPosition);return {x:s.x/k,y:-s.y/k}}
   if(teach)parts.push(v.tutorialLayer)
   const pkgs=g.belt.map(o=>{
     const node=v.beltPkgNodes.get(o.id).node
     const p=v.visiblePose(o)
     const badge=node.getChildByName('urgentBadge')
     if(badge)parts.push(badge,node.getChildByName('rushBolt'))
     return {...pos(node),size:p.size/k,kind:o.kind,lane:o.belt,left:o.urgentLeft,total:o.urgentTotal}
   })
   const walk=n=>{
     if(!n.activeInHierarchy)return
     if(n.name==='sign'&&n.parent?.parent?.name==='signs'){
       labels.push(n.getComponent('cc.Label').string)
       if(zones.length===6)parts.push(n)
     }
     if(zones.length===6&&n.parent?.parent?.name==='plaques'&&n.name.startsWith('rack_'))parts.push(n)
     for(const c of n.children)walk(c)
   }
   walk(v.node)
   window.shot=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(document.querySelector('canvas').toDataURL().split(',')[1])))
   return {theme:g.sortTheme.id,stopped:g.stalled,labels,zones,pkgs,step:step?{mode:step.mode,target:step.targetZone}:null,
     cardY:v.frame.props[0].y/k,pause:rect(v.frame.pause),hudBottom:(v.frame.nav+v.frame.hud)/k}
 },id)
 console.log(key,data.labels,data.pkgs[0],data.step)
 assert.equal(data.labels.length,data.zones.length)
 const file=path.join(out,key)
 fs.writeFileSync(file+'.json',JSON.stringify({...data,key,w,h,id,en}))
 for(const state of ['before','stage']){
   if(state==='stage')await p.evaluate(()=>parts.forEach(n=>n.active=false))
   await p.evaluate(()=>shot().then(()=>true))
   fs.writeFileSync(file+'-'+state+'.png',Buffer.from(await p.evaluate(()=>shot()),'base64'))
 }
 }
 } finally {await p.close()}
}
;(async()=>{const b=await launch();try{
 for(const args of [[390,845,false,[33,51,14]],[360,640,true,[56,33,78,99]],[360,640,false,[99,51]],[430,932,false,[56]],[360,840,true,[78]]])await sample(b,...args)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
