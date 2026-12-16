const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const scenes=require('./samples.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:1300,height:1100}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()))
  await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  assert.deepEqual(await p.evaluate(()=>B29.scenes),scenes)
  const files=await p.evaluate(async()=>{
   const urls=[]
   for(let [i,s] of screens.entries()){
    $('#sizes').children[i].click()
    for(let [j,g] of groups.entries()){
     $('#group').value=j;$('#group').dispatchEvent(new Event('change'))
     for(let [m,k] of g[2].entries()){
      $('#states').children[m].click()
      await Promise.all([...document.images].map(async(im,side)=>{
       await im.decode();const r=im.getBoundingClientRect()
       if(!im.src.endsWith(s.id+'-'+k+'-'+side+'.webp')||im.naturalWidth!==s.w*2||im.naturalHeight!==s.h*2||Math.abs(r.width-s.w)>.1||Math.abs(r.height-s.h)>.1)throw Error(im.src)
       urls.push(im.src)
      }))
     }
    }
   }
   return new Set(urls).size
  })
  assert.equal(files,192)
  for(let [width,height] of [[360,640],[390,845],[430,932],[360,840],[768,1024],[1180,980]]){
   await p.setViewportSize({width,height})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
  }
  const pulses=await p.evaluate(async()=>{
   let events=[];pop.addEventListener('animationend',e=>events.push(e.elapsedTime))
   $('#gray').click();if(getComputedStyle($('.frame')).filter!=='grayscale(1)')throw Error('gray')
   for(let reduce of [false,true]){
    $('#reduce').checked=reduce;await $('#pulse').onclick()
    await new Promise(r=>setTimeout(r,360))
    if(!document.images[1].src.endsWith('ten-1.webp')||events.length!==1)throw Error('pulse '+reduce)
   }
   return events
  })
  assert(Math.abs(pulses[0]-.14)<.001)
  let states=Object.fromEntries(scenes.map(s=>[s.key,s]))
  assert(!states.lesson.critical&&!states.safe.critical&&states.safe.alert&&states.risk.critical&&states.wave.critical&&!states.relax.critical)
  assert(states.loss.failed&&!states.loss.critical&&states.revive.revived&&states.revive.over===0&&states.revive.stop===6)
  assert(!states.eleven.last&&states.ten.last&&states.daily.wave===3&&states.wave.wave===4&&!states.relax.clock)
  assert.deepEqual(['above','edge','under','drag'].map(k=>[states[k].urgent[0].late,states[k].urgent[0].seconds]),[[false,2],[false,2],[true,2],[true,1]])
  assert.deepEqual(['stall','both','single','moving'].map(k=>[states[k].stop,states[k].flow,states[k].urgent[0].seconds]),[[10,6,2],[6,2,2],[4,0,2],[0,0,1]])
  const layout=require('./layout.json')
  assert.equal(layout.headers.length,96);assert.deepEqual(layout.overflows,[])
  assert.deepEqual(errors,[])
  const report={node:process.version,chrome:browser.version(),states:scenes.length,files,widthChecks:6,normalAndReducedPulses:pulses,readings:layout.measurements,errors}
  fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n');console.log(report)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
