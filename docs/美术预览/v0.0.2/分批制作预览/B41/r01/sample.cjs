'use strict'
// 仅输出旧版对照和无待评部件的底板，设计稿不载入引擎。
const fs=require('node:fs'), path=require('node:path'), {open}=require(path.resolve('tools/check-result.cjs')), {launch}=require(path.resolve('tools/check-modes.cjs'))
async function sample(b,w,h,id,en){
 const p=await open(b,w,h)
 try{
 if(en){
   const [x,y]=await p.evaluate(()=>{const {x,y,w,h}=hits.at(-1).rect,k=flow.frame.k;return [(x+w/2)/k,(y+h/2)/k]})
   await p.touchscreen.tap(x,y)
   await p.waitForFunction(()=>localStorage.getItem('yizhan.ui.language')==='en')
 }
 await p.evaluate(id=>{flow.save.facilities.clerk=1;flow.startLevel(id)},id)
 await p.waitForFunction(id=>!flow.pending&&flow.gameView?.game.level.id===id,id)
 const meta=await p.evaluate(()=>{
 const v=flow.gameView,g=v.game
 v.enabled=false;v.tutorialDone=true;v.now=0;v.activeChainBanner=null;v.chainBannerNode.active=false;v.toastNode.active=false;v.node.setPosition(0,0)
 g.time=1;g.overflow=0;g.belt=[];let i=500
 const make=(zone,kind,variant=0,belt=0,progress=.5)=>({id:++i,zone,kind,dragging:false,revealed:true,scanningLeft:0,graced:false,belt,progress,itemName:g.sortTheme.zones[zone].items[variant]?.name})
 const ids={}
 for(const z of g.zones){
   const large=make(z.index,'large')
   z.items=[make(z.index,'normal',1),large]
   ids['shelfPkg_'+large.id]=z.index
 }
 if(g.level.id>40){
    g.belt.push(make(3,'normal',1,0,.26),make(1,'return',0,0,.54),make(5,'normal',0,0,.77),make(2,'normal',0,1,.38),make(1,'normal',0,1,.65))
 }else g.belt.push(make(1,'large'))
 v.redraw(0,null);v.now=2;v.redraw(0,null)
 const slots=[]
 window.parts=[]
 const t=v.appRoot.getComponent('cc.UITransform'),k=flow.frame.k
 function walk(n){
   if(!n.activeInHierarchy)return
   const label=n.name, big=label==='rack_shell'&&n.parent.name in ids
   const isBox=label==='rtnMail',staff=label==='clerkTag'
   if(big||isBox||staff){
     const z=big?ids[n.parent.name]:null
     const tf=n.getComponent('cc.UITransform')
     const at=t.convertToNodeSpaceAR(n.worldPosition)
     const size=staff?[42,43]:[tf.width*n.worldScale.x/v.appRoot.worldScale.x/k,tf.height*n.worldScale.y/v.appRoot.worldScale.y/k]
     const hide=staff?n:big?n.parent.children.find(c=>c.name.startsWith('box_')||c.name.startsWith('rack_face')):n
     if(!hide)throw new Error(label)
     parts.push(hide)
     slots.push({label,z,x:at.x/k,y:-at.y/k,size,key:hide.name})
   }
   for(const c of n.children)walk(c)
 }
 walk(v.node)
 window.shot=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(document.querySelector('canvas').toDataURL().split(',')[1])))
 return {theme:g.sortTheme.id,slots}
 })
 const prefix=path.join(process.argv[3],(en?'en':'zh')+id)
 console.log(id,JSON.stringify(meta))
 fs.writeFileSync(prefix+'.json', JSON.stringify({w,h,en,...meta}))
 for(const step of ['before','stage']){
   if(step==='stage')await p.evaluate(()=>parts.forEach(n=>n.active=false))
   await p.evaluate(()=>shot().then(()=>true))
   fs.writeFileSync(prefix+'-'+step+'.png',Buffer.from(await p.evaluate(()=>shot()),'base64'))
 }
 } finally{await p.close()}
}
;(async()=>{const b=await launch();try{for(const opt of [[360,640,56,true],[390,845,99,false],[360,640,8,false]])await sample(b,...opt)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
