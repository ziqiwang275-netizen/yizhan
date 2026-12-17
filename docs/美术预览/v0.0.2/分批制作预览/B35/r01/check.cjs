'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const {load,frame}=require('./boards.cjs')
const checks={scope:'B35 独立离线动画',clips:Object.keys(Act.clips).length,contacts:{},samples:0,protectedFrames:0,layouts:{},browser:[],errors:[]}
const pose=(k,t,low=false)=>Act.sample(k,t,low).pose
function tracks(){
 assert.deepEqual(pose('idle',0),pose('idle',10800))
 assert(pose('idle',1895).blink>.99)
 assert(pose('hug',970).tilt===1&&pose('hug',970).grip===1&&pose('hug',1350).tilt===0)
 for(const key of ['send','chain','alarm','cut','dual']){
  const beats=[];let down=false
  for(let t=0;t<=Act.clips[key][1];t++){
   const s=Act.sample(key,t),p=s.pose
   if(p.tap>.999999&&!down&&s.visible)beats.push(t)
   down=p.tap>.999999
   if(key==='alarm'&&t>=230&&t<=1280)assert.equal(p.joy+p.blink+p.wag,0)
   if(key==='dual')assert(!s.visible)
   if(key==='cut'&&t>=870&&t<1230)assert(!s.visible)
   if(key==='cut'&&t>=1230&&t<1440)assert.equal(p.joy+p.wag+p.grip+p.tap+p.blink,0)
   if(key==='chain')assert.equal(p.joy,pose('send',t).joy)
   if(t===600)assert.equal(p.joy,0)
  }
  checks.contacts[key]=beats
  assert.deepEqual(beats,key==='cut'?[600,1640]:key==='dual'?[]:[600])
 }
 assert.equal(pose('alarm',1280).tense,1);assert.equal(pose('alarm',1480).tense,0)
 assert.equal(Act.sample('look',940).drag,1)
 for(let t=0;t<=2300;t++){
  const p=pose('win',t),{x,y,angle}=p.slip
  assert(Math.abs(p.handR[0]-(x-102*Math.cos(angle)-131*Math.sin(angle)))<.001)
  assert(Math.abs(p.handR[1]-(y-102*Math.sin(angle)+131*Math.cos(angle)))<.001)
  const f=pose('loss',t)
  if(f.reach>0)assert(f.steady>=.999)
  if(f.reach===1)assert(Math.hypot(f.handR[0]-f.brim[0],f.handR[1]-f.brim[1])<49)
  checks.samples++
 }
 assert.equal(pose('loss',970).reach,1);assert.equal(pose('loss',1530).reach,0)
 assert.equal(pose('rest',900).stretch,1)
 for(const key of ['idle','hug','win','loss','rest'])assert.deepEqual(pose(key,0,true),pose(key,1000,true))
}
async function pixels(){
 await load()
 for(const [id,a] of Object.entries(B35.windows)){
  const row=checks.layouts[id]={deskWidth:a.desk.w,homeWidth:a.home.w,results:{}}
  for(const k of ['win','loss','rest']){
   const z=a.results[k]
   assert.equal(z.stars,k==='win'?3:0)
   const g=frame(k,0,false,id).getContext('2d')
   const areas=[[0,0,Math.floor(z.left),Math.floor(z.y+z.w*.79)],...z.buttons,[0,Math.ceil(z.y+z.w*.84),a.w,Math.floor(z.footer-z.y-z.w*.84)]]
   function capture(ctx){return areas.map(r=>ctx.getImageData(...r.map(v=>Math.floor(2*v))).data)}
   const held=capture(g)
   for(const t of [...Act.clips[k][3].map(q=>q[0]),Act.clips[k][1]]){
    const frameData=capture(frame(k,t,false,id).getContext('2d'))
    for(const [i,b] of frameData.entries())assert(Buffer.from(b).equals(Buffer.from(held[i])),id+' '+k+' '+t+' region '+i)
    checks.protectedFrames++
   }
   row.results[k]={stars:z.stars,buttons:z.buttons.length}
  }
 }
}
async function browser(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1110,height:945}})
  p.on('pageerror',e=>checks.errors.push(String(e)))
  await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  await p.waitForFunction(()=>!document.querySelector('#play').disabled,null,{timeout:16000})
  for(const id of Object.keys(B35.windows)){
   await p.selectOption('#size',id)
   for(const k of Object.keys(Act.clips)){
    await p.selectOption('#sample',k)
    assert.equal(await p.locator('#phone').getAttribute('width'),String(B35.windows[id].w*2))
   }
   checks.browser.push(id)
  }
  await p.selectOption('#sample','cut');await p.selectOption('#size','360x640')
  await p.getByText('教学让位',{exact:true}).click()
  await p.locator('#phone').screenshot({path:'/private/tmp/yz35-teach.png'})
  await p.getByText('再次压爪',{exact:true}).click()
  await p.screenshot({path:'/private/tmp/yz35-page.png'})
  await p.click('#restart');await p.waitForFunction(()=>ms>115&&ms<1700)
  await p.click('#play')
  const stopped=await p.evaluate(()=>ms)
  assert(!await p.evaluate(()=>playing));await p.click('#next');assert.equal(await p.evaluate(()=>ms),stopped+17)
  await p.check('#old');await p.check('#low');assert(!await p.isChecked('#old'))
  await p.selectOption('#sample','dual');assert.equal(await p.evaluate(()=>ms),600)
  for(const width of [360,390,430,800,1024]){
   await p.setViewportSize({width,height:840})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'width '+width)
  }
  checks.video=await p.evaluate(async data=>{
   const v=document.createElement('video'),bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
   v.src=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
   await new Promise((ok,fail)=>{v.onloadedmetadata=ok;v.onerror=fail})
   const sound=await new OfflineAudioContext(1,48000,48000).decodeAudioData(bytes.buffer)
   const peaks=[];let last=-99999
   sound.getChannelData(0).forEach((x,i)=>{if(Math.abs(x)>.20){if(i-last>7200)peaks.push(Math.round(i/48));last=i}})
   return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,peaks}
  },fs.readFileSync(path.join(__dirname,'play.mp4')).toString('base64'))
  assert.equal(checks.video.peaks.length,6)
  assert(checks.video.peaks.every((v,i)=>Math.abs(v-[8467,9900,11567,13633,14673,15967][i])<17))
  assert.deepEqual(checks.errors,[])
 }finally{await b.close()}
}
async function check(){
 tracks();await pixels();await browser()
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(checks,null,2)+'\n')
 console.log(checks.protectedFrames,checks.contacts,checks.video)
}
check().catch(e=>{console.error(e,checks.errors,checks.video);process.exitCode=1})
