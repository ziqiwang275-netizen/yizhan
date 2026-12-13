'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const wins=require('./windows.json')
async function test(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
 const p=await browser.newPage({viewport:{width:1060,height:940},offline:true,reducedMotion:'no-preference',hasTouch:true})
 p.setDefaultTimeout(4500)
 const errors=[]
 p.on('request',req=>{if(/^https?:/.test(req.url())) errors.push('network request')})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,150))})
 const check=k=>p.isChecked('#'+k),click=k=>p.tap('#'+k),select=(k,value)=>p.selectOption('#'+k,value)
 const prop=async(k,v)=>assert.equal(await p.getAttribute('#screen','data-'+k),v)
 const ready=id=>p.waitForSelector('#screen[data-ready=true][data-size="'+id+'"]')
 const pixels=()=>p.evaluate(()=>{
 const c=document.getElementById('scene'),arr=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 let a=0
 for(let i=0;i<arr.length;i+=412)a=(a*13+arr[i])|0
 return a})
 await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
 await ready('390x845')
 for(const w of wins){
 await p.setViewportSize({width:w.width,height:w.height})
 await click('tab-sizes')
 await click('size-'+w.id)
 await ready(w.id)
 assert.equal(await p.locator('#hits button').count(),8)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 for(const t of w.targets){
 await click('hit-'+t.id)
 if(['challenge','daily','relax'].includes(t.id))await prop('mode',t.id)
 else assert((await p.textContent('#notice')).includes(t.name))
 }
 await click('tab-state')
 await click('mode-daily')
 await prop('info','dailyRank')
 await click('ranked')
 await prop('info','dailySeed')
 await click('ranked')
 await click('alerts')
 await prop('alerts','quiet')
 await click('alerts')
 await prop('alerts','alerts')
 for(const val of ['large','zero','normal']){await select('numbers',val);await prop('numbers',val)}
 await click('tab-guides')
 for(const platform of ['wx','dy']){
 await select('platform',platform)
 assert(await check('safe'))
 const [x,y]=w[platform]
 assert(await p.evaluate(([x,y])=>document.getElementById('mask').getContext('2d').getImageData((x+26)*2,(y+14)*2,1,1).data[3]>0,[x,y]))
 }
 await click('targets')
 assert(await check('targets'))
 await click('gray')
 assert(await p.evaluate(()=>document.getElementById('scene').classList.contains('gray')))
 await click('actual')
 const box=await p.locator('#screen').boundingBox()
 assert.equal(box.width,w.width)
 assert.equal(box.height,w.height)
 await click('actual')
 await click('tab-motion')
 await click('leaf')
 await click('idle')
 await p.waitForTimeout(125)
 const still=await pixels()
 await p.waitForTimeout(220)
 assert.equal(await pixels(),still)
 await click('idle')
 await p.waitForTimeout(500)
 assert.notEqual(await pixels(),still)
 await click('leaf')
 await click('tab-guides')
 await click('gray')
 await click('targets')
 await select('platform','')
 console.log(w.id,'8 touch targets, daily states, numbers, alerts, guides, 1x, still and motion OK')
 }
 await p.setViewportSize({width:1060,height:940})
 await p.emulateMedia({reducedMotion:'reduce'})
 await click('reset')
 await ready('390x845')
 await prop('mode','challenge')
 assert(!await check('idle'))
 assert.deepEqual(errors,[])
 console.log('Desktop reset, reduced motion, offline file, no console errors OK')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
