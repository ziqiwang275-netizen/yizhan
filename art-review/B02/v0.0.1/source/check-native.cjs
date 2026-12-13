'use strict'
// Validate the actual exported HTML at matching mobile sizes. Use touch movement,
// not scrollIntoView, so a full-screen canvas cannot hide the review tools.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const windows=require('./windows.json')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const screens=[],errors=[]
 try{
   for(const [name,root]of [['core','../../B01/v0.0.1/mobile'],['widgets','../../B01/v0.0.1/foundation'],['home','.']]){
     for(const {id,width,height}of windows){
       const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'})
       page.setDefaultTimeout(3800)
       page.on('pageerror',e=>errors.push(e.message))
       const session=await page.context().newCDPSession(page)
       const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
       const b=selector=>page.locator(selector).boundingBox()
       await page.goto(pathToFileURL(path.resolve(__dirname,'..',root,'index.html')).href)
       await page.waitForSelector('#screen[data-ready=true]')
       const first=await b('#screen')
       assert.deepEqual(first,{x:0,y:0,width,height})
       assert(await page.isChecked('#actual'))
       assert(await page.isChecked('#low'))
       if(name==='home'){
         const one=await b('#hit-challenge'),two=await b('#hit-daily')
         await send('Start',{x:one.x+1,y:one.y+1,id:1})
         assert.equal(await page.getAttribute('#screen','data-owner'),'challenge')
         await send('Start',{x:one.x+1,y:one.y+1,id:1},{x:two.x+20,y:two.y+20,id:2})
         assert.equal(await page.getAttribute('#screen','data-owner'),'challenge')
         await send('Cancel')
       }
       const start=await b(({core:'#contact button',widgets:'#contact button:last-child',home:'#hit-start'})[name])
       const x=start.x+start.width/2,y=start.y+start.height/2
       await send('Start',{x,y,id:3})
       for(let j=1;j<=11;j++)await send('Move',{x,y:y-360*j/11,id:3})
       await send('End')
       await page.waitForFunction(()=>window.scrollY>80)
       await page.waitForTimeout(400)
       const top=await page.evaluate(()=>window.scrollY)
       assert.equal(await page.getAttribute('#screen','data-actions'),'0')
       const toggle=await b('#actual')
       assert(toggle.y>=0 && toggle.y+toggle.height<=height,name+' '+id+' zoom unreachable at '+toggle.y)
       await page.touchscreen.tap(toggle.x+toggle.width*.5,toggle.y+toggle.height*.5)
       assert(!await page.isChecked('#actual'))
       const preview=await b('#screen')
       assert(preview.height<height)
       const controls=await b(name==='core'?'#sizes':'#controls')
       assert(controls.y<height)
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
       screens.push({name,id,native:first,swipe:top,previewHeight:preview.height,zoomReachable:true})
       console.log(name,id,'swipe',top,'native',height,'preview',preview.height)
       await page.close()
     }
   }
   assert.deepEqual(errors,[])
   fs.writeFileSync(path.join(__dirname,'native-checks.json'),JSON.stringify({screens,errors},null,2)+'\n')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
