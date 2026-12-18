'use strict'
// node tools/check-host-window.cjs <Web Mobile 调试包> [输出 JSON]
// 仅 Web 模拟，使用隔离存档。切到第 56 / 99 关是构造测试条件，不代表通关。
const {launch}=require('./check-modes.cjs')
const path=require('node:path')
const root=path.resolve(process.argv[2]||'build/web-mobile')
const windows=[
 {api:'wx',width:393,height:852,top:59,inset:34,left:287,bottom:101,legacy:false},
 {api:'wx',width:360,height:640,top:24,inset:16,left:230,bottom:66,legacy:true},
 {api:'tt',width:430,height:932,top:59,inset:34,left:304,bottom:106,legacy:false},
 {api:'tt',width:360,height:840,top:31,inset:24,left:232,bottom:76,legacy:true},
]
async function applyWindow(p,record){
 await p.waitForFunction(()=>window.cc?.director?.getScene()&&cc.find('Canvas/Boot/AppRoot/home'))
 await p.evaluate(o=>{
 window.flow=cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow')
 const info=()=>({windowWidth:o.width,windowHeight:o.height,safeArea:{top:o.top,bottom:o.height-o.inset}})
 window[o.api]={[o.legacy?'getSystemInfoSync':'getWindowInfo']:info,getMenuButtonBoundingClientRect:()=>({left:o.left,bottom:o.bottom})}
 flow.reflow()
 },record)
}
async function route(p){
 await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  const file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname))
  if(u.origin!=='http://127.0.0.1:8126'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''})
  return r.fulfill({path:file})
 })
}
const fs=require('fs'),assert=require('assert/strict')
const output=[]
async function test(b,fixture){
 const {api,width,height,top,inset,left,bottom}=fixture
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status())})
 p.setDefaultTimeout(12000)
 await route(p)
 const record={...fixture}
 try{
 await p.goto('http://127.0.0.1:8126/')
 const ready=async()=>{
 await applyWindow(p,fixture)
 await p.waitForTimeout(200)
 }
 await ready()
 const geom=await p.evaluate(()=>{
 const f=flow.frame,k=f.k,r=f.start
 return {width:innerWidth,height:innerHeight,top:f.top/k,bottom:f.bottom/k,titleRight:f.titleRight/k,pauseY:f.pause.y/k,pauseSize:f.pause.w/k,minTap:Math.min(...[r,...f.modes,...f.entries,...f.props].flatMap(x=>[x.h/k,x.w/k])),footer:Math.max(...[...f.entries,...f.props].map(x=>(x.y+x.h)/k)),start:[(r.x+r.w/2)/k,(r.y+r.h/2)/k]}})
 record.geom=geom
 assert(geom.width===width&&geom.height===height&&Math.abs(geom.top-top)<.01&&Math.abs(geom.bottom-(height-inset))<.01)
 assert(geom.titleRight<=left-7.99&&geom.pauseY>bottom&&geom.pauseSize>=48&&geom.minTap>=44&&geom.footer<height-inset)
 await p.touchscreen.tap(...geom.start)
 await p.waitForFunction(()=>flow.screen==='game'&&!flow.pending&&flow.gameView?.game.level.id===1)
 record.tap=true
 await p.evaluate(()=>flow.startLevel(56))
 await p.waitForFunction(()=>flow.gameView?.game.level.id===56&&!flow.pending)
 record.double=await p.evaluate(()=>flow.gameView.game.beltCount===2&&flow.gameView.game.zones.length===6)
 assert(record.double)
 await p.evaluate(()=>flow.startLevel(99))
 await p.waitForFunction(()=>flow.gameView?.game.level.id===99&&!flow.pending)
 // 仅固定供件，后续拿起使用浏览器触摸事件，前后台用引擎事件模拟。
 const [x,y]=await p.evaluate(()=>{
 const v=flow.gameView,g=v.game
 g.time=g.level.duration*.25;g.belt.length=0;g.spawnTimer=-30
 let item
 for(let i=0;i<100;i++){
   g.spawn();item=g.belt.pop()
   if(item?.kind==='normal')break
 }
 if(item?.kind!=='normal')throw new Error('第 99 关未生成普通包裹')
 item.progress=.25;g.belt.push(item);window.target=item.id
 return [(1010-940*item.progress)/flow.frame.k,v.layout.beltYs[item.belt]/flow.frame.k]
 })
 const cd=await p.context().newCDPSession(p)
 const touch=(type,points)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 await p.waitForTimeout(50)
 await touch('touchStart',[{x,y}]);await touch('touchMove',[{x:x-30,y:y+80}])
 await p.waitForFunction(()=>flow.gameView.dragging?.id===target)
 record.cancel=await p.evaluate(()=>{
 const v=flow.gameView,g=v.game,prev=g.placed
 cc.game.emit(cc.Game.EVENT_HIDE)
 const pass=!v.dragging&&v.finger===null&&g.belt.some(p=>p.id===target&&!p.dragging)&&g.placed===prev
 cc.game.emit(cc.Game.EVENT_SHOW)
 return pass
 })
 assert(record.cancel)
 await touch('touchEnd',[])
 await p.waitForTimeout(330)
 record.noDrop=await p.evaluate(()=>flow.gameView.game.placed===0&&!flow.gameView.dragging&&flow.gameView.game.belt.some(p=>p.id===target))
 assert(record.noDrop)
 await p.evaluate(()=>localStorage.setItem('yizhan-buhuang-save-v1',JSON.stringify({...flow.save,cash:817})))
 await p.reload();await ready()
 record.readSave=await p.evaluate(()=>flow.save.cash===817)
 assert(record.readSave)
 assert(!errors.length)
 record.passed=true
 }catch(e){record.passed=false;console.log(String(e).slice(0,180),errors.slice(0,2))}finally{
 record.errors=errors.length;output.push(record);console.log(api,width,height,record.passed);await p.close()}
}
module.exports={windows,applyWindow}
if(require.main===module)(async()=>{const b=await launch();try{
 console.log(b.version())
 for(const fixture of windows)await test(b,fixture)
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({browser:b.version(),type:'Web Mobile local synthetic window and lifecycle',output},null,2)+'\n')
 if(output.some(x=>!x.passed))process.exitCode=1
 }finally{await b.close()}})()
