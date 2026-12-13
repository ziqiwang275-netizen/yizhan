'use strict'
const {chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const {pathToFileURL}=require('node:url'),{folder,read}=require('../alignment/measure.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {rect,label}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const cases=[
 ['B01','mobile','核心母版','#mask'],['B01','foundation','界面组件','#mask'],
 ['B02','','首页','#scene'],['B03','','局内分拣','#scene'],
 ['B04','','上架与发货'],['B04','pressure','双带高峰'],['B04','buttons','按钮五态','#screen canvas'],
 ['B05','','易碎与加固'],['B05','special','大件与扫码'],['B05','stations','工位与急件'],['B05','dispatch','奖励与救场'],['B05','lessons','首关教学'],
 ['B06','','电商大促'],['B06','fresh/market','同城鲜活'],['B06','night','夜市潮玩'],['B06','mega','超级云仓'],['B06','modes','每日与解压'],
 ['B07','levels','章节选关'],['B07','dialogs','暂停与救场'],['B07','results','结算与演出'],
 ['B08','station','驿站经营'],['B08','catalog','包裹图鉴']
]
const file=(k,v)=>fs.writeFileSync(path.join(__dirname,k),v)
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 const report={chrome:b.version(),offline:true,rows:[],errors:[]},imgs=[]
 try{
  for(const {id,width,height}of read('B01','mobile/source/measurements').windows){
   const page=await b.newPage({offline:true,reducedMotion:'reduce',hasTouch:true,viewport:{width,height},deviceScaleFactor:1})
   page.setDefaultTimeout(12000)
   page.on('pageerror',e=>report.errors.push(e.message))
   page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push('external request')})
   for(const [batch,dir,name,selector='#stage']of cases){
    const p=path.join(folder(batch),dir,'index.html')
    await page.goto(pathToFileURL(p).href)
    await page.waitForSelector('[data-ready="true"],[data-ready="1"]',{state:'attached'})
    const el=page.locator(selector)
    await el.waitFor()
    const r=await el.boundingBox(),doc=await page.evaluate(()=>document.documentElement.scrollWidth)
    const h=dir==='buttons'?read('B04','buttons/source/windows').find(s=>s.id===id).H:height
    const item={batch,dir,name,id,rect:[r.x,r.y,r.width,r.height],doc,bytes:fs.statSync(p).size}
    if(r.width!==width||Math.abs(r.height-h)>.02||r.x!==0||r.y<-.02||r.y+r.height>height+.02||doc>width)report.errors.push(item)
    report.rows.push(item)
    if(id==='360x640'){
     await page.waitForTimeout(250)
     imgs.push(await loadImage(await page.screenshot()))
    }
   }
   console.log(id,report.rows.length,report.errors.length)
   await page.close()
  }
 }finally{await b.close()}
 file('windows.json',JSON.stringify(report,null,2)+'\n')
 const sheet=(name,title,nums,cols)=>{
  const w=20+380*cols,h=72+700*Math.ceil(nums.length/cols)
  const c=createCanvas(w,h),g=c.getContext('2d')
  rect(g,0,0,w,h,0,'#14332e')
  label(g,'驿站不慌     /     '+title,20,35,25,'heading','#fff7eb','left')
  label(g,'360 × 640     ·     Chrome 离线模拟     /     减弱动效',w-20,35,16,'body','#b5d8cd','right')
  rect(g,20,66,w-40,1,0,'#43685f')
  nums.forEach((idx,i)=>{
   const x=20+380*(i%cols),y=72+Math.floor(i/cols)*700,[batch,,labelText]=cases[idx]
   label(g,labelText,x,y+19,18,'heading','#aaf1cd','left')
   label(g,batch,x+360,y+19,15,'body','#cbe9df','right')
   g.drawImage(imgs[idx],x,y+40)
  })
  file(name+'.png',c.toBuffer('image/png'))
 }
 sheet('overview','全流程美术复核',[2,5,19,21],4)
 sheet('interaction','基础界面与局内反馈',[0,1,2,3,4,5,6,7,8,9,10,11],4)
 sheet('themes','主题、结算与经营',[12,13,14,15,16,17,18,19,20,21],5)
 assert.equal(report.rows.length,88)
 assert.deepEqual(report.errors,[])
}
main().catch(e=>{console.error(e);process.exitCode=1})
