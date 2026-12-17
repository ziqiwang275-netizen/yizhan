// 仅在本地文件上检查独立预览。
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const {examples}=require('../r01/samples.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1340,height:1110},hasTouch:true}),errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()))
 await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
 const ready=(id,key)=>p.waitForSelector('#next[data-ready="'+id+'-'+key+'"]',{timeout:5000})
 const results={chrome:b.version(),scope:'离线校样',pairs:0,probes:0,cancel:0,second:0,miss:0,layouts:[]}
 for(let id of ['360x640','390x845','430x932','360x840']){
  await p.click('[data-size="'+id+'"]')
  for(const [i,a] of examples.entries()){
   await p.selectOption('#scene',String(i));await ready(id,a.key)
   const data=await p.evaluate(()=>{
    const c=document.querySelector('#next'),b=c.getBoundingClientRect()
    const out=document.querySelector('output'),s=scene.s
    const pos=i=>{const r=scene.targets[i];return [r.x+r.w/2,r.y+r.h/2]}
    const fire=(ev,[x,y],pid=1)=>c.dispatchEvent(new PointerEvent('pointer'+ev,{pointerId:pid,pointerType:'touch',button:0,clientX:b.x+x*b.width/s.w,clientY:b.y+y*b.height/s.h}))
    const actions=scene.targets.map((r,i)=>{
     fire('down',pos(i));fire('up',pos(i));return out.textContent
    })
    const cancel=[]
    for(let type of ['leave','cancel','blur','resize']){
     fire('down',pos(3))
     if(type==='leave'){fire('move',pos(2));fire('move',pos(3))}
     else if(type==='cancel')fire('cancel',pos(3))
     else window.dispatchEvent(new Event(type))
     fire('up',pos(3));cancel.push(out.textContent)
    }
    fire('down',pos(1));fire('down',pos(2),2);fire('up',pos(2),2);fire('up',pos(1))
    const second=out.textContent
    fire('down',[16,12]);fire('up',[16,12])
    return {actions,cancel,second,miss:out.textContent,width:b.width,height:b.height,boxes:scene.targets.map(r=>r.name)}
   })
   assert.deepEqual([data.width,data.height],id.split('x').map(Number))
   assert.deepEqual(data.actions,a.routes.map((r,i)=>data.boxes[i]+' → '+r))
   assert.equal(data.second,data.actions[1]);assert(data.cancel.every(x=>x==='已取消 · 无动作'));assert.equal(data.miss,'入口外 · 无动作')
   results.pairs++;results.probes+=8;results.cancel+=4;results.second++;results.miss++
  }
 }
 const frame=p.locator('#next'),read=()=>p.locator('output').textContent()
 await p.click('[data-size="390x845"]');await p.selectOption('#scene','3');await ready('390x845','mid')
 const box=await frame.boundingBox()
 await p.touchscreen.tap(box.x+195,box.y+644);assert((await read()).endsWith('第 56 关'))
 await p.mouse.move(box.x+195,box.y+644);await p.mouse.down();await p.mouse.move(box.x+190,box.y+500);await p.mouse.move(box.x+195,box.y+644);await p.mouse.up()
 assert((await read()).includes('已取消'))
 results.touchAndMouse=true
 const snap=()=>frame.screenshot()
 const still=await snap()
 for(let id of ['gray','heat','shop']){
  await p.check('#'+id);assert(!(await snap()).equals(still));await p.uncheck('#'+id)
 }
 await p.check('#live')
 const a=await snap();await p.waitForTimeout(740);assert(!(await snap()).equals(a))
 await p.selectOption('#scene','17');await ready('390x845','reduced')
 const low=await snap();await p.waitForTimeout(750);assert((await snap()).equals(low))
 results.liveChanged=true;results.reducedStill=true
 await p.uncheck('#live');await p.click('#forward');await ready('390x845','release')
 await p.keyboard.press('ArrowLeft');await ready('390x845','reduced')
 for(let w of [320,360,390,430,768,1081,1366]){
  await p.setViewportSize({width:w,height:930})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal '+w)
  results.layouts.push(w)
 }
 const ids=await p.evaluate(()=>Array.from(imgs.keys()).filter(x=>x.startsWith('screens/')).length)
 assert.equal(ids,fs.readdirSync(path.join(__dirname,'screens')).length)
 results.strips=ids
 assert.deepEqual(errors,[])
 results.errors=errors
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(results,null,2)+'\n')
 console.log(results)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
