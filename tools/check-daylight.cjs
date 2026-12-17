'use strict'
// 用法 node tools/check-daylight.cjs <Web Mobile 调试包> [取样文件夹] [baseline]
// 独立浏览器存档。常态和压力读取原关卡，试光固定第 56 关商品，只替换室内外受光层。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
require('../docs/美术预览/v0.0.2/分批制作预览/B38/r01/data.js')
const folder=path.resolve(process.argv[2]||'build/web-mobile')
const out=process.argv[3],baseline=process.argv[4]==='baseline'
const peaks={region:3600,promo:1780,fresh:2590,night:1520,mega:2680}
const stages=[8,33,56,78,99]
async function open(browser,width,height){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,timezoneId:'Asia/Shanghai'})
 p.setDefaultTimeout(12000)
 p.errors=[]
 p.on('pageerror',e=>{console.log(e.stack.slice(0,300));p.errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'||/missing glyph/i.test(m.text())){if(!p.errors.length)console.log(m.text().slice(0,240));p.errors.push(m.text().slice(0,180))}})
 await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  const file=path.resolve(folder,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname))
  if(!file.startsWith(folder+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''})
  return r.fulfill({path:file})
 })
 await p.clock.setFixedTime(new Date('2026-12-17T04:00:00Z'))
 await p.goto('http://127.0.0.1:8126/')
 await p.waitForFunction(()=>window.cc?.director?.getScene()&&cc.find('Canvas/Boot/AppRoot/home'))
 await p.evaluate(()=>{
  cc.profiler?.hideStats()
  window.flow=cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow')
  window.frame=fn=>new Promise(resolve=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>resolve(fn())))
  window.src=document.querySelector('canvas')
  window.pixels=(x=0,y=0,w=src.width,h=src.height)=>{
   const gl=src.getContext('webgl2')||src.getContext('webgl')
   const rgba=new Uint8Array(w*h*4)
   gl.readPixels(x,src.height-y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
   return rgba
  }
 })
 return p
}
async function setup(p,key){
 const a=B38.cases[key],light=key.endsWith('Light'),t=peaks[a.theme]
 await p.evaluate(id=>flow.startLevel(id),a.level)
 await p.waitForFunction(id=>!flow.pending&&flow.gameView?.game.level.id===id,a.level)
 await p.evaluate(async({a,light,t})=>{
  const v=flow.gameView,g=v.game
  v.enabled=false
  v.tutorialDone=true;v.activeChainBanner=null;v.chainBannerNode.active=false
  v.toastNode.active=false;v.now=0;v.particles=[];v.shakeLeft=0;v.node.setPosition(0,0)
  g.time=a.pressure?g.level.duration-8:0
  g.score=a.pressure?Math.round(g.level.targetScore*.74):0
  g.overflow=a.pressure?g.overflowLimit-1:0;g.combo=a.pressure?18:0
  g.spawnTimer=-60;g.belt=[];g.travel=0
  let id=10000
  function item(zone,variant=0,belt=0,progress=0,urgent=false){
   const label=g.sortTheme.zones[zone].items[variant]
   return {id:id++,zone,kind:urgent?'urgent':'normal',dragging:false,revealed:true,scanningLeft:0,graced:false,belt,progress,itemName:label?.name,itemIcon:label?.icon,urgentLeft:urgent?2:undefined,urgentTotal:urgent?6:undefined}
  }
  for(const z of g.zones){
   if(light)z.items=[]
   if(a.pressure||light)while(z.items.length<a.stock[z.index]){
    const variant=light&&z.index===1&&!z.items.length?0:(z.index+z.items.length)%4
    z.items.push(item(z.index,variant))
   }
  }
  if(a.pressure){
   g.belt.push(item(0,0,0,.705,a.level>=33),item(1,1,0,.315))
   if(a.belts===2)g.belt.push(item(2,2,1,.68),item(3,1,1,.28))
  }else{
   g.belt.push(item(1,0,0,light?.68:.52))
   if(light)g.belt.push(item(3,1,0,.29))
   if(a.belts===2)g.belt.push(item(0,1,1,.54))
  }
  v.redraw(0,null)
  if(light){
   const clay=await System.import('chunks:///_virtual/clay.ts')
   // 只调换上窗和色片。商品、牌面、设备、台面底纹均保持第 56 关，避免加载第二套关卡。
   const {buildWindow}=await System.import('chunks:///_virtual/WindowView.ts')
   const room=v.node.getChildByName('room')
   room.getChildByName('transom').destroy()
   v.animateWindow=buildWindow(room,a.theme,v.frame)
   const pool=new cc.Node('samples')
   for(const layer of ['Cell','Rim','Desk','Badge']){
    const sample=clay.picture(pool,'daylight',a.theme+layer,0,0,1,1).getComponent(cc.Sprite)
    for(const sp of v.node.getComponentsInChildren(cc.Sprite)){
     if(sp.node.name==='fresh'+layer)sp.spriteFrame=sample.spriteFrame
    }
   }
   pool.destroy()
  }
  v.now=t/1000;v.redraw(0,null)
  await frame(()=>true)
  await frame(()=>true)
  await frame(()=>true)
 },{a,light,t})
 const s=await p.evaluate(()=>{
   const v=flow.gameView,f=v.frame,probes=[]
   const probe=node=>{
    const sprite=node.children.find(n=>n.name.startsWith('box_'))
    const tf=sprite.getComponent('cc.UITransform')
    const q=v.node.getComponent('cc.UITransform').convertToNodeSpaceAR(sprite.worldPosition)
    probes.push([q.x/f.k,-q.y/f.k,tf.width/f.k,sprite.name])
   }
   for(const z of v.zoneViews)for(const entry of z.itemNodes.values())probe(entry.node)
   for(const entry of v.beltPkgNodes.values())probe(entry.node)
   return {width:src.width,height:src.height,probes,stock:v.game.zones.map(z=>z.items.length),draws:cc.director.root.device.numDrawCalls,
    tracks:v.layout.beltYs.length,score:v.game.score}
 })
 assert.deepEqual(s.stock,a.stock,key)
 assert.equal(s.tracks,a.belts)
 return s
}
async function run(browser,size){
 const {W,H,inset}=B38.screens[size],p=await open(browser,W,H)
 const dir=out&&path.join(out,size)
 if(dir)fs.mkdirSync(dir,{recursive:true})
 const report={size,samples:{},faces:0,change:{}}
 let reference
 for(const key of Object.keys(B38.cases)){
  const a=B38.cases[key],light=key.endsWith('Light')
  if(baseline&&light)continue
  const info=await setup(p,key)
  assert.equal(info.width,W*2);assert.equal(info.height,H*2)
  report.samples[key]=info
  if(dir){
   const image=await p.evaluate(()=>frame(()=>src.toDataURL().split(',')[1]))
   fs.writeFileSync(path.join(dir,key+'.png'),Buffer.from(image,'base64'))
  }
  if(light){
   assert.equal(info.probes.length,14)
   const faces=await p.evaluate(probes=>frame(()=>{

    return probes.map(([x,y,w])=>Array.from(pixels(Math.ceil((x-.23*w)*2),Math.ceil((y-.089*w)*2),Math.floor(.92*w),Math.floor(.54*w))))
   }),info.probes)
   if(!reference)reference=faces
   faces.forEach((f,i)=>assert(f.every((n,j)=>n===reference[i][j]),size+' '+key+' 面单 '+i))
   report.faces+=faces.length
  }else if(!baseline&&stages.includes(a.level)){
   const delta=await p.evaluate(async({inset,t})=>{
    const v=flow.gameView
    // 从真实更新路径取强度，只换上窗时间，避免阿柴和倒计时干扰越界比较。
    const paint=v.animateWindow
    let strength
    v.animateWindow=(ms,k)=>{strength=k;paint(ms,k)}
    v.redraw(0,null)
    v.animateWindow=paint
    const snap=async ms=>{
     paint(ms,strength)
     await frame(()=>true)
     return frame(()=>pixels())
    }
    const base=await snap(0),peak=await snap(t),end=await snap(10800)
    let change=0,leak=0,seam=0,first=-1,magnitude=0
    const at=base.length-(inset+7)*2*src.width*4
    for(let i=0;i<base.length;i++){
     if(base[i]!==end[i]){if(seam===0)first=i;seam++}
     if(base[i]!==peak[i]){if(i<at){leak++;magnitude=Math.max(magnitude,Math.abs(base[i]-peak[i]))}else change++}
    }
    return {change,leak,seam,first,magnitude,strength}
   },{inset,t:peaks[a.theme]})
   assert.equal(delta.strength,a.pressure?0:1)
   if(delta.leak||delta.seam)console.log(key,delta)
   assert.equal(delta.leak,0,key+' 越界')
   assert.equal(delta.seam,0,key+' 首尾')
   assert.equal(delta.change>0,!a.pressure,key+' 动静')
   report.change[key]=delta.change
  }
  assert.deepEqual(p.errors,[])
 }
 await p.close()
 if(dir)fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(report,null,2))
 console.log(size,Object.keys(report.samples).length,report.faces,JSON.stringify(report.change))
}
async function main(){
 const b=await chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']})
 try{
  for(const size of ['390x845','360x640','430x932','360x840'])await run(b,size)
 }finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={open,setup,stages,peaks}
