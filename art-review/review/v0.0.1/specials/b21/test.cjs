'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const url=pathToFileURL(path.resolve(__dirname,'index.html')).href
const report={frames:0,states:0,errors:[],windows:[]}
async function check(p){
 await p.evaluate(async()=>{
  await document.fonts.ready
  for(const img of document.querySelectorAll('img'))if(img.offsetWidth){img.loading='eager';await img.decode()}
 })
 const issues=await p.evaluate(()=>{
  const out=[]
  if(document.documentElement.scrollWidth>innerWidth)out.push('overflow')
  for(const b of document.querySelectorAll('button,select,input')){
   if(b.offsetWidth&&(b.offsetHeight<44||b.scrollWidth>b.clientWidth+2))out.push(b.id+' '+b.textContent)
  }
  if(!document.fonts.check('700 18px YZ'))out.push('font')
  return out
 })
 assert.deepEqual(issues,[],p.url())
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  for(const [width,height]of [[1360,950],[360,640],[390,845],[430,932],[360,840]]){
   const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:width<900,isMobile:width<900})
   p.setDefaultTimeout(5000)
   p.on('pageerror',e=>report.errors.push(e.message))
   p.on('requestfailed',r=>report.errors.push(r.url().slice(-80)))
   await p.goto(url);await check(p)
   if(width===1360||height===640)await p.screenshot({path:path.join(__dirname,width===1360?'preview.png':'phone.png'),fullPage:true})
   for(const name of ['续玩','每日','解压','B20 对照','新档']){
    await p.getByRole('button',{name,exact:true}).click()
    await check(p);report.states++
   }
   await p.click('#paired');assert(!await p.isVisible('#before'));await p.click('#paired')
   for(const t of require('./pages.json')){
    await p.evaluate(id=>location.hash=id,t.id)
    await p.waitForFunction(k=>document.querySelector('#page').value===k,t.id)
    await check(p);report.frames++
   }
   for(const name of ['changes','levels','assets','pages']){
    await p.click('[data-view='+name+']');await p.waitForSelector('#'+name);await check(p)
    if(name==='levels'){
     assert.equal(await p.locator('tbody tr').count(),99)
     await p.selectOption('#chapter','10');assert.equal(await p.locator('tbody tr').count(),9)
     await p.fill('#query','99');assert.equal(await p.locator('tbody tr').count(),1)
    }
    if(name==='assets'){
     assert.equal(await p.locator('#tiles img').count(),18)
     if(width===1360)await p.screenshot({path:path.join(__dirname,'assets.png'),fullPage:true})
    }
   }
   await p.close()
   report.windows.push([width,height]);console.log(width,height)
  }
  assert.deepEqual(report.errors,[])
  report.browser=b.version()
  fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
