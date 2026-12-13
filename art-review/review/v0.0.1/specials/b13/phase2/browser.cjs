'use strict'
// Fresh file:// navigation per test so cached requests cannot hide premature loading.
const {chromium}=require('playwright')
const {pathToFileURL,fileURLToPath}=require('node:url')
const {assert,fs,path}=require('../inventory.cjs')
const {scenes}=require('./daily/manifest.json'),{entries}=require('./workshop/manifest.json')
const pageURL=pathToFileURL(path.join(__dirname,'index.html')).href
const rows=[],errors=[]
function expected(e,p,pause){
 return [...(pause?e.files:e.coreFiles).map(f=>'daily/'+f),...p.files.map(f=>'workshop/'+f)].sort()
}
async function wait(page,id,win,stage){
 await page.waitForFunction(([id,w,step])=>{
  const s=document.getElementById('stage').dataset
  return document.body.dataset.ready==='1'&&s.id===id&&s.window===w&&(!step||s.stage===step)
 },[id,win,stage],{timeout:7500})
}
async function test(browser,e){
 const [width,height]=e.window.split('x').map(Number)
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,offline:true})
 try{
  const p=await ctx.newPage(),used=new Set(),b=entries.find(s=>e.id===s.id&&e.window===s.window)
  p.setDefaultTimeout(5000)
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('request',r=>{
   if(!r.url().startsWith('file:'))errors.push('external '+r.url())
   else if(r.resourceType()==='image')used.add(path.relative(__dirname,fileURLToPath(r.url())).replaceAll('\\','/'))
  })
  await p.goto(pageURL+'#'+e.key)
  await wait(p,e.key,e.window,'entry')
  assert.deepEqual([...used].sort(),expected(e,b,false))
  const stage=p.locator('#stage'),attr=k=>stage.getAttribute('data-'+k)
  assert.equal(+await attr('bytes'),e.coreBytes+b.bytes)
  const bb=await stage.boundingBox()
  assert.equal(bb.width,width);assert.equal(bb.height,height)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  const tap=name=>p.locator('[data-act='+name+']').tap()
  await tap('start');await wait(p,e.key,e.window,'play')
  await tap('pause');await wait(p,e.key,e.window,'pause')
  assert.equal(+await attr('bytes'),e.bytes+b.bytes)
  assert.deepEqual([...used].sort(),expected(e,b,true))
  await tap('resume');await wait(p,e.key,e.window,'play')
  await p.locator('#marks [value="1970"]').tap()
  assert.equal(+await attr('time'),1970)
  await p.locator('#low').check()
  await p.locator('#mono').check()
  await p.locator('#safe').check()
  await p.locator('#hit').check()
  assert.equal(await stage.locator('canvas').evaluate(el=>el.style.filter),'grayscale(1)')
  await p.keyboard.press('Escape');await wait(p,e.key,e.window,'pause')
  await tap('restart');await wait(p,e.key,e.window,'play')
  await tap('pause');await wait(p,e.key,e.window,'pause')
  await tap('leave');await wait(p,e.key,e.window,'entry')
  assert.equal(errors.length,0,errors.join('\n'))
  rows.push({id:e.id,window:e.window,core:expected(e,b,false).length,withPause:used.size,taps:6})
  if(e.key==='dual_turbo'){
   await p.selectOption('#scene','night_rush');await wait(p,'night_rush',e.window,'entry')
   const value=width===430?'360x640':'430x932'
   await p.selectOption('#size',value);await wait(p,'night_rush',value,'entry')
   assert.equal(await attr('pause-assets'),'0')
  }
 }catch(error){console.error(e.key,e.window,errors);throw error}
 finally{await ctx.close()}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const e of scenes)await test(browser,e)
  const p=await browser.newPage({viewport:{width:1300,height:944},offline:true})
  await p.goto(pageURL);await wait(p,'dual_turbo','390x845','entry')
  await p.locator('#marks [value="1970"]').click()
  await p.screenshot({path:path.join(__dirname,'preview.png')})
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(__dirname,'browser.json'),JSON.stringify({pages:rows.length,offline:true,errors,rows},null,2)+'\n')
  console.log(rows.length,'routes checked, no extra textures')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
