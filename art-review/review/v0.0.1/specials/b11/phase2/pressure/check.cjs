'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {scripts,data}=require('./bundle.cjs'),seal=require('../seal/bundle.cjs')
const dir=path.resolve(__dirname,'../../../../../../B04/v0.0.1')
const read=s=>fs.readFileSync(path.join(dir,s+'.js'),'utf8')
const save=(name,v)=>fs.writeFileSync(path.join(__dirname,name),v)
const libraries=['source/slot','reward/ticket','actor/shift','meter/meter'].map(read)
function environment(sources){
 const api={}
 for(const script of sources)vm.runInNewContext('(function(){\n'+script+'\n})()',api)
 return api
}
const old=environment([...libraries,seal.source,...scripts.slice(0,2),read('pressure/source/scene')])
const next=environment([...libraries,seal.script,...scripts])
const phase2=path.dirname(__dirname)
const cache=new Map()
function load(url){
 if(!cache.has(url))cache.set(url,loadImage(url.startsWith('data:')?url:path.resolve(phase2,url)))
 return cache.get(url)
}
const {label}=require(path.resolve(dir,'../../B01/v0.0.1/foundation/source/kit.cjs'))
const tag=(g,word,x,y,size=16,c='#baf3dc')=>label(g,word,x,y,size,'heading',c,'left')
function board(w,h,title){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#10362f';g.fillRect(0,0,w,h)
 tag(g,title,16,24,20,'#fff3cb')
 return {c,g}
}
function overlap([x,y,w,h],[l,t,a,b]){
 return x+w>l&&x<l+a&&y+h>t&&y<t+b
}
const results=[]
async function run(o){
 const {track}=data,model=await next.B11Pressure(data,o.id,load)
 const {W,H}=o,im={}
 for(const [key,url]of Object.entries(data.imgs))if(!key.startsWith('six-')||key===o.key)im[key]=await load(url)
 const c=createCanvas(W*2,H*2),g=c.getContext('2d');g.scale(2,2)
 const words=[],fill=g.fillText.bind(g)
 g.fillText=(s,...args)=>{words.push(String(s));fill(s,...args)}
 const log={window:o.id,frames:0,probes:0,moved:0,hidden:0,peak:{},replacement:0}
 function render(t,low=false,probe=null){
  words.length=0
  const {s,stats}=model.render(g,t,low,probe)
  assert(stats.main<=1&&stats.tickets<=1&&stats.particles<=(low?0:6))
  assert.equal(s.score,track.frames.findLast(f=>f.t<=t).score)
  assert(stats.paper.every(p=>[stats.hand?.rect,stats.hand?.clock].filter(Boolean).every(r=>!overlap(r,p.rect))))
  if(probe){
   log.probes++
   if(!stats.tickets)log.hidden++
   if(stats.paper[0]?.rect[0]>W/6)log.moved++
   assert.equal(stats.held.id,probe.id)
  }else log.frames++
  return {s,stats}
 }
 const top=o.layout.cells[0].at(-1),[x,y,w,h]=top
 const aim={id:106,x:x+w/2,y:y+h+34,settle:1}
 const gap={...aim,x:(o.layout.targets[0][0]+o.layout.targets[0][2]+o.layout.targets[1][0])/2}
 assert.equal(model.target(gap.x,gap.y),-1)
 assert.equal(model.target(aim.x,aim.y),0)
 const proof=board(W*3+48,H+81,'第 56 关    /    '+o.id+'    ·    1.61 秒')
 function capture(i,caption){
  const dx=12+(W+12)*i
  tag(proof.g,caption,dx,54);proof.g.drawImage(c,dx,70,W,H)
 }
 old.PressureFX.render(g,im,o,track,1610,false,aim);capture(0,'原版   /   指向第 1 列，合签消失')
 for(const low of [false,true]){
  for(const t of [850,1209,1210,1241,1242,1310,1410,1469,1470,1509,1510,1549,1550,1610,1690,1829,1830,1900,2170,2240,2320,2450,3180,3250,3330,3460,3520]){
   const {s,stats}=render(t,low)
   if(t===1242&&low)assert.equal(stats.ticketSum,2480)
   if(t===1310&&low)assert.equal(stats.ticketSum,4920)
   if(t===1510){
    assert.equal(stats.main,low?0:1);assert.equal(stats.particles,low?0:6)
    assert.equal(stats.ticketSum,8160);assert.equal(s.score,56790)
    assert(stats.danger&&stats.paper[0].vip&&stats.paper[0].chain===3)
    for(const word of ['+8160','3 连包','危急×2','警报','再漏 1 件就爆仓','1s'])assert.equal(words.filter(w=>w===word).length,1,word+' '+words.join('/'))
    log.peak[low?'low':'standard']={points:stats.ticketSum,total:s.score,main:stats.main,particles:stats.particles}
    const urgent=stats.held
    assert.equal(model.pick(s,urgent.x,urgent.y).id,105)
    const b=s.boxes.find(b=>b.id===106)
    assert.equal(model.pick(s,model.px(b.p),o.lanes[b.l].cy).id,106)
   }
   if(t>=1830&&t<=1900)assert.equal(stats.ticketSum,0)
  }
  assert.equal(render(1610,low,aim).stats.ticketSum,8160)
  if(!low)capture(1,'优化后   /   合签让到第 2、3 列')
  assert.equal(render(1610,low,gap).stats.ticketSum,0)
  if(!low)capture(2,'跨列缝   /   给手中件留空，不吸附')
  for(const id of [105,106])for(let i=0;i<=12;i++){
   const p={...aim,id,x:W*i/12}
   render(1610,low,p)
  }
  // Isolate same-column replacement without adding or modifying any real recording.
  const record=structuredClone(track)
  const f=structuredClone(record.frames.findLast(v=>v.t<=1610))
  f.t=1610;f.counts[0]=1;f.score+=42
  record.frames=record.frames.filter(v=>v.t<1610).concat(f)
  record.events=record.events.filter(v=>v.t<1610).concat({kind:'land',t:1610,zone:0,row:0,points:42})
  words.length=0
  const stats=next.B11PressureFX.render(g,im,o,record,1680,low).stats
  assert(!stats.released.includes(0)&&!words.includes('+8160')&&words.includes('+42'))
  log.replacement++
 }
 assert(log.moved&&log.hidden)
 results.push(log);save(o.id+'.png',proof.c.toBuffer('image/png'))
 console.log(log)
}
async function main(){
 for(const o of data.layouts)await run(o)
 const sum=k=>results.reduce((n,v)=>n+v[k],0)
 const summary={windows:results.length,frames:sum('frames'),probes:sum('probes'),replacement:sum('replacement')}
 save('checks.json',JSON.stringify({summary,results},null,2)+'\n')
 console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
