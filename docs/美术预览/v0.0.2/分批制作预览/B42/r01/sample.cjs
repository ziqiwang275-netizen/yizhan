'use strict'
// node sample.cjs <已有 Web Mobile 调试目录> <临时目录>。只读已构建的资源，在隔离测试页分层取样。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {open}=require(path.resolve('tools/check-result.cjs')),{launch}=require(path.resolve('tools/check-modes.cjs'))
const output=process.argv[3]
fs.mkdirSync(output,{recursive:true})
async function sample(b,w,h,id,mode){
 const p=await open(b,w,h)
 try{
 await p.evaluate(id=>flow.startLevel(id),id)
 await p.waitForFunction(id=>!flow.pending&&flow.gameView?.game.level.id===id,id)
 const meta=await p.evaluate(mode=>{
 const v=window.v=flow.gameView,g=v.game,k=v.frame.k
 v.enabled=false;v.tutorialDone=true;v.now=0;v.activeChainBanner=null;v.chainBannerNode.active=false;v.toastNode.active=false;v.node.setPosition(0,0)
 g.time=1;g.score=6180;g.overflow=mode==='danger'?g.overflowLimit-1:0;g.belt=[]
 if(mode==='stop')g.stallLeft=3
 if(mode==='rush')while(!g.rushActive&&g.time<g.level.duration-1)g.time+=.25
 let i=500
 const make=(zone,variant=0,belt=0,progress=.5)=>({id:++i,zone,kind:'normal',dragging:false,revealed:true,scanningLeft:0,graced:false,belt,progress,itemName:g.sortTheme.zones[zone].items[variant]?.name})
 for(const z of g.zones)z.items=Array.from({length:[2,1,3,2,1,2][z.index]},(_,i)=>make(z.index,i))
 g.belt.push(make(0,0,0,.729),make(1,0,0,.336))
 if(g.beltCount===2)g.belt.push(make(4,0,1,.565),make(2,0,1,.20))
 v.redraw(0,null);v.now=2;v.redraw(0,null)
 const t=v.appRoot.getComponent('cc.UITransform'),items=[],devices=[]
 window.parts=[]
 const layers=window.layers=[]
 function walk(n){
   if(!n.activeInHierarchy)return
   if(n.name==='beltBg')window.bg=n
   if(['returnBin','scaleStation'].includes(n.name)){
     const r=n.name==='returnBin'?v.frame.bin:v.frame.station
     devices.push({name:n.name,x:r.x/k,y:r.y/k,w:r.w/k,h:r.h/k})
     for(const node of n.children)if(node.name!=='cream')parts.push(node)
   }
   if(/^pkg_5\d\d$/.test(n.name)){
     layers.push(n)
     let box=n.children.find(s=>s.name.startsWith('box_'))
     const at=t.convertToNodeSpaceAR(box.worldPosition),tf=box.getComponent('cc.UITransform')
     items.push({name:box.name,x:at.x/k,y:-at.y/k,w:tf.width/k,h:tf.height/k})
   }
   for(const child of n.children)walk(child)
 }
 walk(v.node)
 window.shot=(crop=false)=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>{
   let c=document.querySelector('canvas')
   if(crop){
     const {beltYs,railHeight}=v.layout
     const sheet=document.createElement('canvas')
     sheet.width=c.width;sheet.height=Math.ceil(railHeight/k*2*1.35)
     sheet.getContext('2d').drawImage(c,0,-Math.floor((beltYs[0]-railHeight*.76)/k*2))
     c=sheet
   }
   r(c.toDataURL().split(',')[1])
 }))
 return {theme:g.sortTheme.id,devices,items,centers:v.layout.beltYs.map(y=>y/k),rail:v.layout.railHeight/k,rush:g.rushActive}
 },mode)
 const write=async(s,crop=false)=>{
   await p.evaluate(()=>shot().then(()=>true))
   fs.writeFileSync(path.join(output,s+'.png'),Buffer.from(await p.evaluate(f=>shot(f),crop),'base64'))
 }
 console.log(id,mode,meta.rail,meta.devices.length,meta.rush)
 assert.equal(meta.items.length,meta.centers.length*2)
 fs.writeFileSync(path.join(output,mode+'.json'),JSON.stringify({...meta,w,h,id,mode}))
 await write(mode+'-before')
 await p.evaluate(()=>layers.forEach(n=>n.active=false))
 if(mode==='normal'){
   await write('desk')
   for(const m of ['normal','rush','stop','danger']){
     await p.evaluate(m=>v.animateBelt(0,m==='rush',m==='stop',m==='danger'),m)
     await write('old-'+m,true)
   }
 }
 await p.evaluate(()=>{bg.active=false;parts.forEach(n=>n.active=false)})
 await write(mode+'-stage')
 }finally{await p.close()}
}
;(async()=>{const b=await launch();try{
 for(const opt of [[390,845,56,'normal'],[360,640,99,'danger'],[430,932,8,'single'],[360,840,78,'stop'],[390,845,99,'rush']])await sample(b,...opt)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
