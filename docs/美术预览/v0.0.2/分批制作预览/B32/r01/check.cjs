const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1400,height:1080},hasTouch:true})
 const res={chrome:b.version(),pairs:0,steps:0,widths:[],errors:[]}
 p.on('pageerror',e=>res.errors.push(e.message));p.on('requestfailed',r=>res.errors.push(r.url()))
 await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
 const ready=async()=>p.waitForFunction(()=>document.body.dataset.ready===size+'-'+$('scene').value,null,{timeout:5000})
 await ready()
 const [ids,keys,seqs]=await p.evaluate(()=>[ids,scenes.map(a=>a.key),sequences])
 for(const [j,id] of ids.entries()){
  await p.locator('#sizes button').nth(j).click()
  for(const key of keys){
   await p.selectOption('#scene',key);await ready()
   const images=await p.evaluate(()=>[...document.images].map(i=>[i.naturalWidth,i.naturalHeight,i.width,i.height]))
   const [w,h]=id.split('x').map(Number)
   assert.deepEqual(images,Array(2).fill([w*2,h*2,w,h]));res.pairs++
  }
 }
 for(const [name,keys] of Object.entries(seqs)){
  await p.getByRole('button',{name,exact:true}).click()
  for(let [i,k] of keys.entries()){
   if(i)await p.click('#step')
   await ready();assert.equal(await p.inputValue('#scene'),k);res.steps++
  }
 }
 await p.tap('#gray');assert.equal(await p.locator('#after').evaluate(i=>getComputedStyle(i).filter),'grayscale(1)')
 await p.click('#reset');await p.click('#prev');await ready();assert.equal(await p.inputValue('#scene'),'dense')
 for(const width of [320,360,390,430,768,901,1080,1241,1366]){
  await p.setViewportSize({width,height:940})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'页面过宽 '+width)
  res.widths.push(width)
 }
 for(const link of await p.locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))))assert(fs.existsSync(path.join(__dirname,link)))
 assert.deepEqual(res.errors,[]);assert.equal(res.pairs,140)
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(res,null,2)+'\n');console.log(res)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
