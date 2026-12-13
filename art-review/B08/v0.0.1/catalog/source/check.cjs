'use strict'
const {assert,json,fs,loadImage}=require('./base.cjs')
const {load,frame,layouts,data,fx,im,src,createCanvas}=require('./render.cjs')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const r={geometry:0,targets:0,cardPairs:0,details:0,unlocked:0,blocked:0,buttons:0,taps:0,slides:0,interrupts:0,
 minWidth:Infinity,minHeight:Infinity,minGap:Infinity,windows:[],errors:[]}
const sep=([x,y,w,h],[a,b,c,d])=>Math.max(x-a-c,a-x-w,y-b-d,b-y-h)
// Read the real text position after both the local press and the B01 key.
// Previously Back and Close each inherited two independent press transforms.
function checkPress(o,l,act,word){
 const c=createCanvas(o.W,o.H),g=c.getContext('2d'),fill=g.fillText.bind(g)
 let baseline
 g.fillText=function(printed,x,y,w){
  if(printed===word){const t=g.getTransform();baseline=(t.b*x+t.d*y+t.f)/o.s}
  fill(printed,x,y,w)
 }
 function y(push,low=false){
  baseline=null;frame(o,{...l,press:act,push,low},1,c)
  assert(Number.isFinite(baseline),word)
  return baseline
 }
 const rest=y(0),travel=y(1)-rest
 assert(travel>1.3&&travel<2.05,act+' '+travel)
 assert.equal(y(1,true),rest)
 return {id:o.id,act,travel,low:0}
}
function inspect(o,m){
 r.geometry++
 for(const [j,t]of m.targets.entries()){
  const [x,y,w,h]=t.rect
  r.targets++
  assert(x>=0&&x+w<=o.W&&y>=o.inset&&y+h<=o.H-o.bottom+.01)
  for(const a of [o.wx,o.dy])assert(sep(t.rect,a)>0)
  assert(w>=44&&h>=44)
  r.minHeight=Math.min(r.minHeight,h);r.minWidth=Math.min(r.minWidth,w)
  for(const p of m.targets.slice(0,j)){
   const d=sep(t.rect,p.rect)
   assert(d>=7.999,[p.act,t.act,d]);r.minGap=Math.min(r.minGap,d)
  }
 }
 if(m.detail){
  assert.deepEqual(m.targets.map(t=>t.act),['close'])
  const [x,y,w,h]=m.card
  assert(x>=0&&x+w<=o.W&&y>o.inset+40&&y+h<o.H-o.bottom)
 }
}
async function measure(){
 await load()
 const csv=fs.readFileSync(src('../../../../docs/美术重制资源清单_v0.0.1.csv'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('"BOOK-')).map(t=>t.slice(1,-1).split('","'))
 assert.equal(data.entries.length,30);assert.equal(new Set(data.entries.map(e=>e.id)).size,30)
 let bytes=0,maxdetail=0
 for(const [i,e] of data.entries.entries()){
  assert.equal(e.name,csv[i][3]);assert.equal(e.id+' / '+e.kind,csv[i][5])
  assert.equal(e.rewardPraise,20)
  assert(fx.split(e.quip).every(line=>line.length<=18))
  for(const [k,n]of [['card',144],['detail',320],['lock',144]]){
   const a=im[k+e.id];assert(a.width===n&&a.height===n)
   bytes+=fs.statSync(src('../book/'+k+'/'+e.id+'.png')).size
   maxdetail=Math.max(maxdetail,n)
  }
 }
 r.images={bytes,allRGBA8:30*(144*144*2+320*320)*4,maxOnePageRGBA8:4*(12*144*144+maxdetail*maxdetail)}
 r.press=[]
 r.singleScrim=[]
 const scrim=await loadImage(src('../../../B01/v0.0.1/foundation/png/scrim.png'))
 for(const o of layouts){
  const header=c=>Buffer.from(c.getContext('2d').getImageData(0,0,o.W,o.inset+43).data)
  for(const profile of ['all','none']){
   const visible={profile,selected:'n_doc'}
   const reference=frame(o,visible).c
   reference.getContext('2d').drawImage(scrim,0,0,o.W,o.H)
   const actual=frame(o,{...visible,detail:true}).c
   assert(header(actual).equals(header(reference)),o.id+' '+profile+' scrim')
   r.singleScrim.push({id:o.id,profile})
  }
  r.press.push(checkPress(o,{},'back','返回首页'),checkPress(o,{profile:'all',filter:'special',detail:true,selected:'s_china'},'close','合上详情'))
  const c=createCanvas(o.W,o.H)
  const pixels=l=>Buffer.from(frame(o,l,1,c).c.data())
  for(const profile of ['all','none','mixed','new'])for(const [filter,num] of Object.entries({all:30,normal:8,special:12,weird:10})){
   const seen=[]
   for(let page=0;page<Math.ceil(num/12);page++){
    const l={profile,filter,page}
    const m=fx.model(o,data,l)
    inspect(o,m)
    assert.equal(m.items.length,12)
    assert.equal(m.items.filter(t=>t.e).length,Math.min(12,num-page*12))
    assert(m.tabs.filter(t=>t.selected).length===1)
    assert.equal(m.targets.filter(t=>t.e).length,m.items.filter(t=>t.e).length)
    const a=pixels(l)
    assert(a.equals(pixels({...l,low:true,turn:1,ms:10})))
    assert(!a.equals(pixels({...l,turn:1,ms:30})))
    if(profile==='mixed')for(const t of m.targets){
     const changed=!pixels({...l,press:t.act,push:1}).equals(a)
     assert.equal(changed,t.enabled,t.act)
     r.buttons++
    }
    for(const t of m.items.filter(t=>t.e)){
     seen.push(t.e.id)
     if(profile!=='all'&&profile!=='none')continue
     const state={...l,detail:true,selected:t.e.id}
     const v=fx.model(o,data,state)
     assert.equal(v.active.unlocked,profile==='all')
     inspect(o,v)
     const detail=pixels(state)
     assert(!a.equals(detail))
     assert(detail.equals(pixels({...state,low:true,ms:5})))
     r.cardPairs++
    }
   }
   assert.equal(new Set(seen).size,num)
  }
  const intro={profile:'new',page:1,selected:'w_fish',detail:true,reveal:true}
  assert(!pixels({...intro,ms:105}).equals(pixels({...intro,ms:390})))
  // 新收录 and 已收集 are distinct labels. Low motion must match the settled NEW card.
  const ready=pixels({...intro,ms:400})
  assert(ready.equals(pixels({...intro,low:true,ms:1})))
  assert(!ready.equals(pixels({...intro,reveal:false})))
  assert(ready.equals(pixels({...intro,ms:1000})))
 }
 r.minGap=+r.minGap.toFixed(2)
}
async function test(browser,o,i){
 const reduced=i%2===1
 const context=await browser.newContext({viewport:{width:o.W,height:o.H},offline:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'})
 const p=await context.newPage()
 p.on('pageerror',e=>r.errors.push(e.message))
 p.on('request',q=>{if(/^https?:/.test(q.url()))r.errors.push(q.url())})
 p.setDefaultTimeout(7000)
 await p.goto(pathToFileURL(src('index.html')).href)
 await p.waitForSelector('#stage[data-ready="1"]')
 const state=()=>p.locator('#stage').evaluate(a=>({...a.dataset}))
 const key=act=>p.locator('[data-act="'+act+'"]')
 const check=async vals=>{await p.waitForSelector('#stage[data-ready="1"]');const s=await state();assert(+s.resident<=14);assert(+s.bytes<=o.W*o.H*16+r.images.maxOnePageRGBA8);for(const [k,v]of Object.entries(vals))assert.equal(s[k],String(v),JSON.stringify(s))}
 const client=await context.newCDPSession(p)
 const tap=async(act)=>{
  await p.waitForSelector('#stage[data-ready="1"]')
  const b=await key(act).boundingBox();assert(b&&b.width>=43.9&&b.height>=43.9,JSON.stringify({act,b}))
  await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);r.taps++
 }
 const opts=async(k,v)=>{await p.selectOption('#'+k,v);await p.evaluate(()=>window.scrollTo(0,0))}
 const area=await p.locator('#screen').boundingBox()
 assert.deepEqual([area.x,area.y,area.width,area.height],[0,0,o.W,o.H])
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),o.W)
 assert.equal(await p.isChecked('#low'),reduced)
 await opts('scene','all')
 for(let page=0;page<3;page++){
  await check({page,detail:0,count:30})
  for(const e of data.entries.slice(page*12,page*12+12)){
   await tap(e.id);await check({selected:e.id,detail:1,reveal:0})
   assert.equal(await p.locator('#stage button').count(),1)
   assert((await p.textContent('#detail')).includes(e.quip))
   await tap('close');await check({selected:e.id,detail:0})
   r.details++
  }
  if(page<2)await tap('next')
 }
 assert.equal(await p.locator('#stage button').count(),13)
 assert(await key('next').isDisabled())
 await tap('next');await check({page:2})
 await tap('prev');await check({page:1,selected:''})
 for(const [k,n] of [['weird',10],['special',12],['normal',8]]){
  await tap('tab-'+k);await check({filter:k,page:0,selected:''})
  assert.equal(await p.locator('#stage button').count(),n+5)
 }
 await opts('scene','none')
 await tap('n_doc');await check({selected:'n_doc',detail:1,count:0})
 assert((await p.textContent('#detail')).includes('尚未收集'))
 await p.keyboard.press('Escape');await check({detail:0});r.blocked++
 await opts('scene','new')
 await check({detail:1,selected:'w_fish',reveal:1,count:23})
 assert(await p.locator('#loading').isHidden());await p.waitForTimeout(435)
 assert(await p.locator('#loading').isHidden());await check({detail:1,selected:'w_fish',reveal:1,count:23})
 await tap('close');await tap('w_fish');await check({reveal:0,count:23});await tap('close');r.unlocked++
 await check({detail:0})
 const hit=await key('next').boundingBox()
 const point={x:hit.x+hit.width/2,y:hit.y+hit.height/2,id:1}
 const fire=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
 await fire('touchStart',point)
 await fire('touchMove',{x:5,y:5,id:1});await fire('touchMove',point);await fire('touchEnd')
 await check({page:1});r.slides++
 await fire('touchStart',point);await fire('touchCancel');await check({page:1});r.interrupts++
 await key('next').focus();await p.keyboard.press('Enter');await check({page:2})
 await tap('back');await check({home:1})
 for(const k of ['mono','hit','wx','dy','low','long'])await p.locator('#'+k).click()
 assert.equal(await p.locator('#screen').evaluate(c=>c.style.filter),'grayscale(1)')
 r.windows.push({id:o.id,area,reduced});await context.close()
}
;(async()=>{
 await measure();console.log('Measured',r.cardPairs,'pairs')
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(let i=0;i<4;i++)await test(browser,layouts[i],i)
 }finally{await browser.close()}
 assert.deepEqual(r.errors,[]);assert.equal(r.details,120)
 json('checks/checks.json',r);console.log(r)
})().catch(e=>{console.error(e);process.exitCode=1})
