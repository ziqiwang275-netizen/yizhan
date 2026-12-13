'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright')
const {folder,out,read}=require('./measure.cjs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {rect,label}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const entries=[
 ['B01','mobile','#mask','核心母版'],['B01','foundation','#mask','通用组件'],
 ['B02','','#scene','首页'],['B03','','#scene','分拣台'],['B04','','#stage','试拖'],
 ['B04','buttons','#screen canvas','五态按钮'],['B04','pressure','#stage','双带高峰'],['B05','','#stage','易碎件']
]
const devices=read('B01','mobile/source/measurements').windows
const fmt=n=>+n.toFixed(3)
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const rows=[],errors=[],screens={}
 try{
  const page=await browser.newPage({hasTouch:true,offline:true,deviceScaleFactor:1,reducedMotion:'reduce'})
  page.setDefaultTimeout(6500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')})
  for(const o of devices){
   const {width,height,id}=o
   await page.setViewportSize({width,height})
   for(const [b,dir,selector,name]of entries){
    const url=pathToFileURL(path.resolve(folder(b),dir,'index.html')).href
    await page.goto(url)
    await page.waitForSelector('[data-ready="true"],[data-ready="1"]',{state:'attached'})
    const el=page.locator(selector)
    await el.waitFor()
    const r=await el.boundingBox()
    const crop=dir==='buttons'
    const h=crop?read('B04','buttons/source/windows').find(s=>s.id===id).H:height
    const measure=[r.x,r.y,r.width,r.height].map(fmt)
    rows.push({b,name,id,rect:measure})
    if(r.width!==width||Math.abs(r.height-h)>.02||r.x!==0||r.y<0||r.y+r.height>height)
     errors.push([name,id,measure])
    if(o.id==='360x640'&&['首页','分拣台','双带高峰','易碎件'].includes(name)){
     screens[name]=await loadImage(await page.screenshot())
    }
   }
  }
 }finally{await browser.close()}
 console.log('pages',rows.length,errors)
 assert.equal(rows.length,32);assert.deepEqual(errors,[])
 out('browser.json',JSON.stringify({deviceScaleFactor:1,offline:true,reducedMotion:true,rows,errors},null,2)+'\n')
 const ink='#effbf4',muted='#b9d8cd',mint='#99e6be',bg='#14312c'
 function board(file,title,desc,cols){
  const W=20+cols.length*380,H=773,c=createCanvas(W,H),g=c.getContext('2d')
  rect(g,0,0,W,H,0,bg)
  label(g,title,20,33,24,'heading',ink,'left')
  label(g,desc,W-20,33,16,'body',muted,'right')
  rect(g,20,62,W-40,1,0,'#42665e')
  cols.forEach(([name,pic],i)=>{
   const x=20+i*380
   label(g,name,x,88,18,'heading',mint,'left')
   g.drawImage(pic,x,112)
  })
  out(file+'.png',c.toBuffer('image/png'))
 }
 board('overview','驿站不慌    /    手机原大校对','360 × 640    ·    离线浏览器    ·    低动效    ·    1×',Object.entries(screens))
 board('comparison','第 4 关    /    暂停热区','360 × 640    ·    同一设备窗口',[
   ['原默认    ·    约 29 × 29',await loadImage(path.join(__dirname,'before.png'))],
   ['调整后    ·    48 × 48',screens['易碎件']]])
}
main().catch(e=>{console.error(e);process.exitCode=1})

