// 仅检查本地独立校样。在装有 Chrome、Playwright 的 Node 环境下运行。
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:1360,height:1080},hasTouch:true}),errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()))
 await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
 const report=await p.evaluate(async()=>{
  const tally={views:0,rects:0,inside:0,outside:0,cancel:0,second:0,drag:0}
  const check=(v,...args)=>{if(!v)throw Error([id,k,...args,out.textContent].join(' '))}
  function fire(kind,x,y,n=1){
   const a=after.getBoundingClientRect()
   after.dispatchEvent(new PointerEvent('pointer'+kind,{clientX:a.x+x*a.width/s.w,clientY:a.y+y*a.height/s.h,isPrimary:n===1,pointerId:n,pointerType:'touch'}))
  }
  for(let size of Object.keys(screens))for(let key of Object.keys(labels)){
   id=size;k=key
   for(let host of ['wx','dy','']){
    $('#host').value=host;paint()
    await Promise.all([...document.images].map(i=>i.decode()))
    const a=after.getBoundingClientRect()
    check(Math.abs(a.width-s.w)<.1&&Math.abs(a.height-s.h)<.1,'size',a.width,a.height)
    check(after.querySelector('img').naturalWidth===2*s.w&&after.querySelector('img').naturalHeight===2*s.h,'pixels')
    check(after.querySelectorAll('.cap').length===Number(!!host),'overlay')
    tally.views++
   }
   for(let [idx,t] of row.targets.entries()){
    const a=after.getBoundingClientRect(),q=after.querySelectorAll('.zone')[idx].getBoundingClientRect()
    const {x,y,w,h,type,off}=t,X=x+w/2,Y=y+h/2
    check(Math.max(Math.abs(q.left-a.left-x),Math.abs(q.top-a.top-y),Math.abs(q.width-w),Math.abs(q.height-h))<.1,'zone',t.name)
    tally.rects++
    for(let [u,v] of [[X,Y],[x+1,Y],[x+w-1,Y],[X,y+1],[X,y+h-1]]){
     fire('down',u,v);check(out.textContent.includes(describe(t)),'down',t.name)
     fire('up',u,v)
     check(out.textContent.startsWith(off?'禁用':type==='grab'?'未落入':type==='drop'?'接收列':'命中'),'up',t.name)
     tally.inside++
    }
    for(let [u,v] of [[x-1,Y],[x+w+1,Y],[X,y-1],[X,y+h+1]]){
     fire('down',u,v);fire('up',u,v);check(out.textContent==='未命中','outside',t.name);tally.outside++
    }
    if(off||type==='drop')continue
    if(type==='grab'){
     for(let d of row.targets.filter(z=>z.type==='drop')){
      fire('down',X,Y);fire('move',d.x+10,d.y+26);fire('up',d.x+10,d.y+26)
      check(out.textContent==='松手 · '+describe(d),'drag');tally.drag++
     }
     continue
    }
    for(let fn of [()=>{fire('move',x-2,Y);fire('move',X,Y)},()=>fire('cancel',X,Y),()=>window.dispatchEvent(new Event('blur')),()=>window.dispatchEvent(new Event('resize')),()=>document.dispatchEvent(new Event('visibilitychange'))]){
     fire('down',X,Y);fn();fire('up',X,Y);check(out.textContent==='已取消','cancel',t.name);tally.cancel++
    }
    let other=row.targets.find(a=>!a.off&&a!==t&&a.type==='tap')||t
    fire('down',X,Y);fire('down',other.x+8,other.y+8,2);fire('up',other.x+8,other.y+8,2)
    check(press?.t===t,'second');fire('up',X,Y);check(out.textContent==='命中 · '+describe(t),'second up');tally.second++
   }
  }
  return tally
 })
 for(let [width,height] of [[1280,960],[390,845],[360,640],[430,932],[360,840],[768,1024]]){
  await p.setViewportSize({width,height})
  await p.locator('#sizes button').first().click();await p.locator('[data-key=l56]').click()
  await p.locator('#host').selectOption('dy')
  await p.locator('#heat').uncheck()
  const area=await p.locator('#after').boundingBox()
  await p.locator('#after').tap({position:{x:area.width*328/360,y:area.height*101/640}})
  if(!(await p.locator('output').textContent()).startsWith('命中 · 暂停'))errors.push('touch '+width)
  if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors.push('overflow '+width)
 }
 const session=await p.context().newCDPSession(p)
 await p.setViewportSize({width:1200,height:970})
 const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
 const position=async(x,y,id=1)=>{let a=await p.locator('#after').boundingBox();return {x:a.x+x,y:a.y+y,id}}
 const expectOut=async name=>{let t=await p.locator('output').textContent();if(!t.startsWith(name))errors.push(name+' / '+t)}
 await p.locator('[data-key=l2]').click()
 await touch('touchStart',[await position(238,167)])
 await touch('touchMove',[await position(281,290)])
 await touch('touchEnd',[]);await expectOut('松手 · 南区')
 await touch('touchStart',[await position(330,100)])
 await touch('touchMove',[await position(266,100)])
 await touch('touchMove',[await position(330,100)])
 await touch('touchEnd',[]);await expectOut('已取消')
 await touch('touchStart',[await position(330,100)])
 await touch('touchStart',[await position(330,100),await position(55,574,2)])
 await touch('touchEnd',[]);await expectOut('命中 · 暂停')
 for(let modal of ['pause','helper','revive']){
  await p.locator('[data-key='+modal+']').click()
  for(let [x,y] of [[330,100],[55,574]]){
   await touch('touchStart',[await position(x,y)]);await touch('touchEnd',[]);await expectOut('未命中')
  }
 }
 report.touchScenarios=['南区件拖放','滑出移回','第二指','三弹窗各两处背景点按']
 if(errors.length)throw Error(errors.join(', '))
 report.chrome=b.version();report.touchViewports=6
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
