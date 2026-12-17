'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {load,frame}=require('./boards.cjs'),charset=require('../../B27/r01/typeface.json').chars
const report={scope:'B36 离线校样',pages:0,rectangles:0,minSide:999,minGap:999,minFont:999,dates:[],tests:{},browser:[],errors:[]}
const chars=new Set,over=new Set
const {create,act,shelf}=Route
const between=(a,b)=>Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)
function audit({t,width,limit,size}){
 for(const ch of t)if(!charset.includes(ch))chars.add(ch)
 if(width>limit+.16)over.add(t+' '+width.toFixed(1)+' / '+limit)
 report.minFont=Math.min(report.minFont,size)
}
function measure(s,id,press){
 const {W,H,wx,dy,inset,bottom}=B36.windows[id],{hits}=frame(s,id,audit,press)
 report.pages++
 for(const [i,r] of hits.entries()){
  report.rectangles++
  const k=id+' '+s.view+' '+r.key
  report.minSide=Math.min(report.minSide,r.w,r.h)
  assert(Math.min(r.w,r.h)>=44,k)
  assert(r.x>=0&&r.x+r.w<=W+.01&&r.y>=inset&&r.y+r.h<=H-bottom+.01,k)
  for(const [x,y,w,h] of [wx,dy])assert(between(r,{x,y,w,h})>=0,k+' menu')
  for(const b of hits.slice(0,i)){
   const gap=between(r,b)
   report.minGap=Math.min(report.minGap,gap)
   assert(gap>7.99,k+' / '+b.key+' '+gap)
  }
 }
 return hits
}
function data(){
 const ids=B36.chapters.flatMap(c=>c.levels.map(l=>l.id))
 assert.deepEqual(ids,Array.from({length:99},(_,i)=>i+1))
 for(const [i,f] of B36.facilities.entries()){
  const s=create('up','rich')
  for(let n=0;n<f.maxLevel;n++){
   const cost=f.states[n].cost
   s.cash=cost-1;act(s,'buy'+i);assert.equal(s.levels[i],n)
   s.cash=cost;act(s,'buy'+i);assert.equal(s.levels[i],n+1);assert.equal(s.cash,0)
  }
  s.cash=999999;act(s,'buy'+i);assert.equal(s.cash,999999)
 }
 const q=create('task','ready'),before=q.cash
 for(let i=0;i<3;i++){act(q,'claim'+i);act(q,'claim'+i)}
 assert.equal(q.cash-before,600);act(q,'sign');act(q,'receive');act(q,'receive')
 assert.equal(q.praise,436);assert.equal(q.total,7);act(q,'back')
 assert.deepEqual(Route.dots(q),[true,false,false,false])
 for(let i=0;i<14;i++){
  const a=create('sign','first'),r=B36.rewards[i%7],n=a[r.currency];a.total=i
  act(a,'receive');act(a,'receive')
  assert.equal(a.total,i+1);assert.equal(a[r.currency],n+r.amount)
 }
 for(const [i,d] of B36.days.entries()){
  const q=create('rank');q.day=i;act(q,'start')
  assert.equal(d.title,q.entry.title);assert.equal(d.tag,q.entry.tag)
  assert.equal(d.boards.out.rank,11);assert.equal(d.boards.none.rank,null);assert.equal(d.boards.top.rank,1)
  report.dates.push({date:d.key,...q.entry})
 }
 const s=create('book')
 for(let i=0;i<4;i++){
  act(s,'tab'+i);assert.equal(Route.list(i).length,[30,8,12,10][i])
  assert(!s.page&&!s.selected)
  for(let j=0;j<(i?1:3);j++){
   if(j)act(s,'next')
   assert(!s.selected);assert.equal(shelf(s).length,i?[0,8,12,10][i]:[12,12,6][j])
   for(const item of shelf(s)){act(s,item.id);assert.equal(s.selected,item.id)}
   const saved=s.selected;act(s,'back');act(s,'book');assert.equal(s.selected,saved);assert.equal(s.page,j)
  }
 }
 report.tests={chapters:10,levels:99,facilities:6,upgrades:21,taskCash:600,signDays:14,bookPairs:30,filters:4,days:5}
}
async function pairs(){
 const {loadImage,createCanvas}=require('@napi-rs/canvas')
 const atlas=await loadImage(path.resolve('assets/resources/clay/collection/book.png'))
 const rows=[]
 for(const e of B36.book){
  const r={id:e.id,name:e.name}
  for(const kind of ['card','lock']){
   const [u,v,w,h]=B36.bookFrames[kind+'_'+e.id]
   assert(u>=0&&v>=0&&u+w<=atlas.width&&v+h<=atlas.height)
   const src=await loadImage(path.resolve('art-review/B08/v0.0.1/book',kind,e.id+'.png'))
   const g=createCanvas(w,h).getContext('2d')
   g.drawImage(atlas,u,v,w,h,0,0,w,h)
   const a=g.getImageData(0,0,w,h).data
   g.clearRect(0,0,w,h);g.drawImage(src,0,0,w,h)
   const b=g.getImageData(0,0,w,h).data
   const err=a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0)/a.length
   r[kind]=+err.toFixed(3);assert(err<8,e.id+' '+kind+' '+err)
  }
  rows.push(r)
 }
 report.atlas=rows
}
function contrast(){
 const lum=(r,g,b)=>[r,g,b].reduce((sum,c,i)=>{
  const k=c/255
  return sum+[.2126,.7152,.0722][i]*(k<=.04045?k/12.92:((k+.055)/1.055)**2.4)
 },0)
 let worst=21,where='',tested=0
 const issues=new Set()
 for(const id of Object.keys(B36.windows)){
  for(const [v,keys] of Object.entries({levels:['','go56','later'],up:['','buy0'],sign:['','receive'],task:['','claim0'],rank:['','start'],book:['','tab1','n_box']})){
   for(const key of keys){
    frame(create(v),id,({t,g,x,y,size,width,align,col})=>{
     const fg=lum(...col.slice(1).match(/../g).map(v=>parseInt(v,16)))
     const left=x-(align==='center'?width/2:align==='right'?width:0)
     const pix=g.getImageData(Math.round(2*left)+1,Math.round(2*y-size*.75),Math.max(1,Math.floor(2*width)-2),Math.floor(size*1.5)).data
     let ratio=21
     for(let j=0;j<pix.length;j+=4){
      const bg=lum(pix[j],pix[j+1],pix[j+2])
      ratio=Math.min(ratio,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05))
     }
     tested++
     if(ratio<worst){worst=ratio;where=[id,v,key,t]}
     if(ratio<4.5)issues.add(t+' '+ratio.toFixed(2))
    },key)
   }
  }
 }
 console.log('background samples',worst,where,[...issues].slice(0,25))
 assert(worst>=4.5);report.contrast={tested,min:+worst.toFixed(2),where,under:[...issues]}
}
async function layouts(){
 await load();contrast()
 for(const id in B36.windows){
  for(const [view,group] of Object.entries(Route.sets))for(const key in group)measure(create(view,key),id)
  for(const profile of ['new','mid','complete'])for(let i=0;i<10;i++){
   const s=create('levels',profile);s.ch=i;const h=measure(s,id)
   const levels=h.filter(r=>r.key.startsWith('go'))
   assert.equal(levels.length,i===9?9:10)
   if(i===9)assert.equal(levels.at(-1).w,B36.windows[id].W-24)
   for(const r of levels){
    act(s,r.key);assert.equal(!!s.entry,!r.off)
    act(s,'return');assert.equal(s.ch,i)
   }
  }
  for(const k of ['full','empty']){
   const s=create('book',k)
   for(const [i,e] of B36.book.entries()){
    s.page=Math.floor(i/12);act(s,e.id);measure(s,id,e.id)
   }
   for(let i=0;i<4;i++){act(s,'tab'+i);measure(s,id)}
  }
  for(const [i,f] of B36.facilities.entries()){
   const s=create('up','rich')
   for(let j=0;j<f.maxLevel;j++){act(s,'buy'+i);measure(s,id)}
  }
  for(let i=0;i<5;i++){
   const q=create('rank','none');q.day=i;measure(q,id)
   q.rank='long';measure(q,id,'start')
  }
  for(const u of ['sign','task','rank','levels','book']){
   const s=create(u);act(s,'back');measure(s,id)
  }
 }
 console.log('layout',report.pages,report.rectangles,report.minSide,report.minGap,report.minFont,[...chars].join(''),[...over])
 assert.equal(chars.size+over.size,0);report.minGap=+report.minGap.toFixed(4)
}
async function checkBrowser(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1100,height:960},hasTouch:true})
  p.on('pageerror',e=>report.errors.push(String(e)))
  await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  await p.waitForFunction(()=>!!im,null,{timeout:12000})
  const read=()=>p.evaluate(()=>structuredClone(state))
  async function tap(key){
   const xy=await p.evaluate(key=>{
    const target=hits.find(h=>h.key===key)
    if(!target)throw Error(key+' missing in '+state.view)
    const r=cv.getBoundingClientRect()
    return [r.x+(target.x+target.w/2)*2*r.width/cv.width,r.y+(target.y+target.h/2)*2*r.height/cv.height]
   },key)
   await p.touchscreen.tap(...xy)
  }
  const section=k=>p.locator('button[data-key="'+k+'"]').click()
  for(const id of Object.keys(B36.windows)){
   await p.selectOption('#size',id)
   await section('levels');await tap('prior');await tap('go41');assert.equal((await read()).entry.id,41)
   await p.click('#resume');assert.equal((await read()).ch,4)
   await p.selectOption('#sample','gate');await tap('go11');assert(!(await read()).entry)
   await p.selectOption('#sample','final');await tap('go99');assert.equal((await read()).entry.id,99)
   await p.click('#resume');await tap('back');await tap('up')
   const u=await read();await tap('buy0');assert.equal((await read()).cash,u.cash-800)
   await tap('back');await tap('task')
   const a=await read();await tap('claim0');await tap('claim0');assert.equal((await read()).cash,a.cash+200)
   await tap('sign');await tap('receive');await tap('receive');assert.equal((await read()).praise,a.praise+50)
   await tap('back');await tap('book');await tap('next');await tap('next');await tap('w_mystery')
   assert.equal((await read()).selected,'w_mystery');await tap('back');await tap('book')
   assert.equal((await read()).page,2);await tap('tab1');assert.equal((await read()).selected,null)
   await section('rank')
   for(let i=0;i<5;i++){
    await p.selectOption('#day',String(i));await tap('start')
    assert.equal((await read()).entry.title,B36.days[i].title);await p.click('#resume')
   }
   report.browser.push(id)
  }
  await section('levels');await p.selectOption('#size','390x845')
  await p.screenshot({path:'/private/tmp/yz36-web.png'})
  for(const width of [360,390,430,821,1100]){
   await p.setViewportSize({width,height:845})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'width '+width)
  }
  assert.deepEqual(report.errors,[])
 }finally{await b.close()}
}
;(async()=>{
 data();await pairs();await layouts()
 if(process.argv.includes('--layout'))return
 await checkBrowser()
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report.browser)
})().catch(e=>{console.error(e,report.errors);process.exitCode=1})
