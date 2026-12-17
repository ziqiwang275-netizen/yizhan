'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
require('./data.js');require('./motion.js')
const M=Motion,results={scope:'B33 离线校样',replays:0,grabs:0,borders:0,offsets:[],pairs:0,interruptions:0,widths:[],errors:[]}
function checkModel(){
 for(const id in B33.sizes){
  const g=B33.sizes[id].board
  for(const c of g.cols){
   const s=M.create(id,'left')
   for(const [x,y,ok] of [[c.x,g.y,true],[c.x+c.w,g.end,true],[c.x-.1,g.y,false],[c.x+c.w+.1,g.end,false],[c.x,g.y-.1,false],[c.x,g.end+.1,false]]){
    assert.equal(typeof M.zoneAt(s,{x,y})==='number',ok);results.borders++
   }
  }
  for(const key of ['left','right']){
   const s=M.replay(id,key,555),b=M.pose(s,s.active),gap=s.active.at.y-b.y-.09*b.w
   assert(gap>=35&&gap<=45)
   results.offsets.push({id,key,face:+gap.toFixed(1),previousCenter:+g.oldLift.toFixed(2)})
  }
  for(const [key,expected] of Object.entries({wrong:0,device:3,busy:3,bin:0,lock:3,lesson:3,gap:3})){
   for(const f of [.1,.5,.9]){
    const initial=M.replay(id,key,620).items.find(a=>a.state==='return')
    const s=M.replay(id,key,620+f*initial.duration)
    const a=s.items[initial.i],p=M.pose(s,a)
    assert.equal(s.combo,expected);assert.equal(s.score,120)
    assert(M.down(s,p,7));assert.equal(s.active,a);assert(!s.msg)
    assert.deepEqual(M.pose(s,a),p)
    assert(!M.down(s,p,8));M.release(s,p,8);assert.equal(s.owner,7)
    const prior=a.progress
    M.release(s,p,7,true);M.advance(s,s.now+220)
    assert.equal(a.state,'belt');assert.equal(s.combo,expected);assert.equal(s.score,120)
    if(initial.graced)assert.equal(a.progress,prior)
    results.grabs++
   }
  }
  for(const key of Object.keys(M.cases)){
   for(const low of [true,false]){
    const s=M.replay(id,key,1500,low)
    assert.equal(s.owner,null)
    assert.equal(s.count,({left:1,right:1,press:1,prop:1,again:1,repeat:2,hold:1})[key]||0,key)
    if(key==='repeat'){assert.equal(s.combo,5);assert.equal(s.score,148);assert.equal(new Set(s.items.map(a=>a.dest.y)).size,2)}
    if(key==='again'){assert.equal(s.score,133);assert.equal(s.combo,1)}
    for(const hz of [20,30,60]){
     for(let t=0;t<=1500;t+=1000/hz){
      const frame=M.replay(id,key,t,low)
      for(const a of frame.items){
       const p=M.pose(frame,a)
       assert(Number.isFinite(p.x+p.y+p.w)&&p.x>0&&p.x<g.w&&p.y>0&&p.y<g.h)
      }
     }
     results.replays++
    }
   }
  }
 }
}
async function checkPage(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 results.chrome=b.version()
 const p=await b.newPage({viewport:{width:1400,height:1120},hasTouch:true})
 p.on('pageerror',e=>results.errors.push(e.message));p.on('requestfailed',r=>results.errors.push(r.url()))
 await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
 const ready=()=>p.waitForFunction(()=>document.body.dataset.ready===size+'-'+key,null,{timeout:4000})
 const select=async k=>{await p.selectOption('#scene',k);await ready()}
 await ready()
 for(const id in B33.sizes){
  await p.click('[data-size="'+id+'"]');await ready()
  for(const k of Object.keys(M.cases)){
   await select(k)
   const dims=await p.evaluate(()=>['next','before'].map(n=>{const r=$(n).getBoundingClientRect();return [r.width,r.height]}))
   assert.deepEqual(dims,Array(2).fill(id.split('x').map(Number)))
   results.pairs++
  }
 }
 await p.click('[data-size="390x845"]');await ready()
 await select('press')
 const box=await p.locator('#next').boundingBox(),bt=B33.sizes['390x845'].board.button
 await p.touchscreen.tap(box.x+195,box.y+bt.y+32)
 assert.equal(await p.evaluate(()=>s.count),1)
 for(const k of ['press','left','prop']){
  await select(k)
  for(const type of ['cancel','blur','resize','low','second','slide','pagehide']){
   const state=await p.evaluate(type=>{
    reset()
    const p=s.buttonRect?{x:s.buttonRect.x+32,y:s.buttonRect.y+24}:s.items[1],r=cv.getBoundingClientRect()
    const fire=(ev,x,y,id=1)=>cv.dispatchEvent(new PointerEvent('pointer'+ev,{pointerId:id,button:0,clientX:r.left+x,clientY:r.top+y}))
    const end=s.buttonRect?p:{x:31,y:417}
    fire('down',p.x,p.y)
    if(type==='cancel')fire('cancel',p.x,p.y)
    else if(type==='second'){fire('down',p.x,p.y,2);fire('up',end.x,end.y,2);if(s.count||s.owner!==1)throw Error('第二指改变输入')}
    else if(type==='slide'){fire('move',1,1);fire('move',p.x,p.y)}
    else if(type==='low')$('low').click()
    else window.dispatchEvent(new Event(type))
    fire('up',end.x,end.y);fire('up',end.x,end.y)
    return [s.count,s.owner]
   },type)
   assert.deepEqual(state,[type==='second'||(k==='left'&&type==='slide')?1:0,null],k+' '+type)
   results.interruptions++
  }
 }
 await p.uncheck('#low')
 await select('again')
 const got=await p.evaluate(()=>{
  position(700)
  const a=s.items[1],pt=M.pose(s,a),r=cv.getBoundingClientRect()
  cv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:18,clientX:r.left+pt.x,clientY:r.top+pt.y}))
  return [s.active?.name,s.msg,s.combo]
 })
 assert.deepEqual(got,['berry','',0])
 await select('left')
 await p.click('#manual')
 const start=await p.evaluate(()=>s.items[1])
 await p.mouse.move(box.x+start.x,box.y+start.y);await p.mouse.down()
 await p.mouse.move(box.x+42,box.y+430,{steps:9});await p.mouse.up()
 assert.deepEqual(await p.evaluate(()=>[s.count,s.score,s.combo]),[1,133,4])
 await select('wrong')
 await p.click('#ab')
 const left=await p.locator('#before').screenshot(),right=await p.locator('#next').screenshot()
 assert(!left.equals(right))
 await p.click('#slow');await p.click('#play');await p.waitForFunction(()=>s.now>575);await p.click('#play')
 for(const width of [320,360,390,430,768,901,1100,1251,1366]){
  await p.setViewportSize({width,height:930})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'width '+width)
  results.widths.push(width)
 }
 for(const link of await p.locator('a').evaluateAll(ls=>ls.map(a=>a.getAttribute('href'))))assert(fs.existsSync(path.join(__dirname,link)))
 assert.deepEqual(results.errors,[])
 }finally{await b.close()}
}
checkModel()
checkPage().then(()=>{fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(results,null,2)+'\n');console.log(results)}).catch(e=>{console.error(e);console.error(results.errors);process.exitCode=1})
