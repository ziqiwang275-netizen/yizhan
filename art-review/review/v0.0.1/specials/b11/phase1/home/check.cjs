'use strict'
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {scripts,data}=require('./bundle.cjs')
const b13=require('../../../b13/phase2/home/render.cjs')
const {label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const scope=vm.createContext({})
const file=f=>path.join(__dirname,f)
for(const text of [...scripts,fs.readFileSync(file('../contact.js'),'utf8')])vm.runInContext('(function(){\n'+text+'\n})()',scope)
const save=(f,c)=>fs.writeFileSync(file(f+'.png'),c.toBuffer('image/png'))
const pixels=c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)
function compare(a,b,box){
 const u=pixels(a),v=pixels(b)
 let changed=0,outside=0
 const [l,t,w,h]=box
 for(let i=0;i<u.length;i+=4){
  if(u.readUInt32LE(i)===v.readUInt32LE(i))continue
  const x=(i/4%a.width)/2,y=Math.floor(i/4/a.width)/2
  changed++
  if(x<l-5||x>=l+w+5||y<t-5||y>=t+h+7)outside++
 }
 return {changed,outside}
}
function panel(height,name,sub){
 const c=createCanvas(1640,height),g=c.getContext('2d')
 g.fillStyle='#14342e';g.fillRect(0,0,c.width,c.height)
 label(g,name,20,30,22,'heading','#fff7e5','left')
 label(g,sub,c.width-20,30,16,'heading','#92e7ca','right')
 return {c,g}
}
async function main(){
 const rows=[],results=[]
 const contacts=panel(1170,'B11   /   首页八键','四档 1×   ·   普通按压 70 ms   ·   减弱动效在图标背后留出内沿')
 const phones=panel(1036,'B11   /   首页切选','四档 1×   ·   每日无尽已选，按住解压后移出取消')
 let x=20
 for(const [id,o]of Object.entries(data.windows)){
  const {width:W,height:H,targets}=o
  const cache=new Map()
  const get=f=>{if(!cache.has(f))cache.set(f,loadImage(file('../'+f)));return cache.get(f)}
  const model=await scope.B11Home(data,id,get)
  const rects=()=>model.targets().map(t=>t.rect)
  assert.deepEqual(rects(),targets.map(t=>t.rect))
  assert(targets.every(t=>Math.min(...t.rect.slice(2))>=44))
  const render=(ms,low,depths)=>{
   const c=createCanvas(2*W,2*H),g=c.getContext('2d');g.scale(2,2)
   model.draw(g,ms,low,depths)
   return c
  }
  const base=await b13.load(id),reference=render(70,false)
  assert(pixels(reference).equals(pixels(base.frame({ms:70}))),id+' idle')
  const examples={}
  for(const low of [false,true]){
   const rest=render(70,low)
   for(const t of targets){
    const input=scope.B11Contact.create(model)
    assert(input.begin(1,t.id,0,low))
    const held=render(70,low,input.frame(70,low)),diff=compare(rest,held,t.rect)
    assert(diff.changed>100&&!diff.outside,id+t.id+JSON.stringify(diff))
    assert.deepEqual(rects(),targets.map(t=>t.rect))
    input.cancel(70,low)
    assert.equal(input.confirmed,0)
    assert.equal(input.cancelled,1)
    assert.equal(model.status().phase,'challenge')
    assert(pixels(render(180,low,input.frame(180,low))).equals(pixels(render(180,low))),id+' recovery')
    if(['daily','start','task'].includes(t.id))examples[t.id+(low?'Low':'')]=held
    rows.push({window:id,id:t.id,low,...diff})
   }
  }
  const state=scope.B11Contact.create(model)
  const tap=(key,time)=>{assert(state.begin(1,key,time,false));assert(state.end(1,time,false,true))}
  tap('daily',300)
  assert(model.targets()[1].selected)
  const stamp=render(358,false,state.frame(358,false))
  assert(state.begin(1,'relax',480,false))
  state.cancel(560,false)
  assert.equal(model.status().phase,'daily')
  assert.equal(state.confirmed,1)
  const restored=render(670,false,state.frame(670,false))
  const daily=await b13.load(id,{mode:'dailyRank'})
  assert(pixels(restored).equals(pixels(daily.frame({ms:670}))),id+' cancel')
  tap('challenge',750);tap('daily',780);tap('relax',810)
  const fast=render(820,false,state.frame(820,false))
  assert.equal(model.targets().filter(t=>t.selected).length,1)
  assert.equal(model.status().phase,'relax')
  const ending=render(990,false,state.frame(990,false))
  const relax=await b13.load(id,{mode:'relax'})
  assert(pixels(ending).equals(pixels(relax.frame({ms:990}))),id+' rapid')
  tap('start',1020)
  assert(model.status().note.includes('直接进入解压'))
  assert.equal(state.confirmed,5)
  results.push({window:id,initial:'challenge',afterCancel:'daily',afterRapid:'relax',afterStart:model.status().note,
   confirmations:state.confirmed,cancels:state.cancelled,files:cache.size,restMatchesB13:true})
  for(const g of [contacts.g,phones.g])label(g,id.replace('x',' × '),x,71,18,'heading','#ffcf86','left')
  phones.g.drawImage(restored,x,89,W,H)
  let y=100
  const block=(title,c,first,last)=>{
   const start=targets[first].rect[1],stop=targets[last].rect.slice(1)
   const top=Math.floor(start-5),len=Math.ceil(stop[0]+stop[2]-top+(first>=4?4:7))
   label(contacts.g,title,x,y,15,'heading','#fcf2db','left')
   contacts.g.drawImage(c,0,2*top,W*2,2*len,x,y+12,W,len)
   y+=(first>=4?102:first===3?96:120)+42
  }
  block('按住每日，勾留在挑战',examples.daily,0,0)
  block('同帧轻点，勾落在每日',stamp,0,0)
  block('连续换项，最后选中解压',fast,0,0)
  block('开始分拣按下',examples.start,3,3)
  block('减弱动效，底板不移动',examples.startLow,3,3)
  block('每日任务按下',examples.task,4,4)
  block('减弱动效，标记避开文字',examples.taskLow,4,4)
  assert(y<contacts.c.height+35,y)
  x+=W+20
 }
 save('probe',contacts.c);save('phones',phones.c)
 const report={screens:results.length,contacts:rows.length,results,rows}
 fs.writeFileSync(file('checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log('B11 Home',results.length,'windows,',rows.length,'press/release comparisons')
}
main().catch(e=>{console.error(e);process.exitCode=1})
