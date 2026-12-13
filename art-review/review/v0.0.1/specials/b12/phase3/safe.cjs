'use strict'
// Capture the actual offline viewer's guides at native CSS scale. The crop ends
// at the B06 meter so the two rows of parcels are easy to inspect separately.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {loadImage}=require('@napi-rs/canvas'),assert=require('node:assert/strict')
const {canvas,windows,local}=require('./offline.cjs')
const {layouts,write}=require('./source.cjs')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const sharp=require('sharp')
async function main(){
 const {c,g}=canvas(1636,1090,1),link=pathToFileURL(local('index.html')).href
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 const title=(s,x,y,z,color='#f4fbf5')=>label(g,s,x,y,z,'heading',color,'left')
 g.fillStyle='#13362e';g.fillRect(0,0,c.width,c.height)
 title('B12    /    上窗与平台占位',24,32,26)
 title('1× 设计占位     ·     下排灰阶保留原始临界警报',1090,32,18,'#abecd1')
 const rows=[['open','wx',1520,'夜市潮玩　/　微信占位'],['arrival','dy',2680,'超级云仓　/　抖音占位'],
  ['rush','dy',0,'夜市第 80 关　/　抖音占位'],['finale','wx',0,'云仓第 99 关　/　微信占位']]
 for(const [r,[,,,name]] of rows.entries())title(name,24,116+r*242,19,'#abecd1')
 try{
  let x=24
  for(const win of windows){
   const [width,height]=win.split('x').map(Number)
   title(win.replace('x',' × '),x,76,18,'#ffdb8b')
   const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,
    hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
   for(const [r,[id,host,t]]of rows.entries()){
    const o=layouts[id].find(f=>f.id===win)
    await p.goto(link+'#'+id);await p.waitForSelector('#stage[data-id="'+id+'"][data-ready="1"]')
    await p.selectOption('#host',host)
    if(r>=2)await p.click('#flow [value=pass]')
    await p.click('#steps [value="'+t+'"]')
    await p.evaluate(()=>scrollTo(0,0))
    const status=await p.locator('#stage').evaluate(e=>({...e.dataset}))
    assert.equal(status.win,win);assert.equal(+status.wind,+(r<2));assert.equal(+status.alarm,+(r>=2))
    const h=o.hud.y+o.hud.h
    assert(h<208)
    const img=await p.screenshot({clip:{x:0,y:0,width,height:h}})
    const tile=r<2?img:await sharp(img).greyscale().png().toBuffer()
    g.drawImage(await loadImage(tile),x,136+r*242)
   }
   await p.close();x+=width+16
  }
 }finally{await browser.close()}
 title('居中刘海可能挡住机械臂上半部。只看下方夹爪和小筐的行程。',24,1060,18,'#ffdb8b')
 title('浏览器模拟     /     真机待验',1320,1060,16,'#abecd1')
 write('proof/safe.png',c.toBuffer('image/png'))
 console.log('16 host and alarm crops saved at 1x')
}
main().catch(e=>{console.error(e);process.exitCode=1})
