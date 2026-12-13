'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {data,scripts}=require('./bundle.cjs')
for(const src of scripts)new Function(src)()
const C=globalThis.B11RewardArt.chrome
const arr=data.layouts,checks=[],write=(n,b)=>fs.writeFileSync(path.resolve(__dirname,n),b)
const width=arr.reduce((a,o)=>a+o.W+18,18),height=Math.max(...arr.map(o=>o.H))+104
const names={ready:'原大试按  /  可领、进行中与已领取',pending:'处理中  /  时钟留在原键位置，金额不变',claimed:'确认后  /  原位勾与入账数',signed:'签到  /  绿色日签与第二笔入账',contact:'同一任务键  /  正常和低动效'}
const strip=['待按','压实','处理中','确认后','低动效按下','低动效等待','低动效确认']
const members=Object.fromEntries(Object.entries(names).map(([id,title])=>{
 const contact=id==='contact',c=createCanvas(contact?1240:width,contact?517:height),g=c.getContext('2d')
 g.fillStyle='#113d39';g.fillRect(0,0,c.width,c.height)
 C.text(g,'驿站不慌    /    '+title+'     B11',18,29,23,c.width-48,'#fff2cb','left')
 if(contact)strip.forEach((name,i)=>C.text(g,name,125+i*158+76,73,17,149,'#afe9d6'))
 return [id,{c,g}]
}))
function bytes(c,x,y,w,h){return Buffer.from(c.getContext('2d').getImageData(x,y,w,h).data)}
async function run(o,x,row,low){
 const files=new Set()
 const load=async f=>{files.add(f);return loadImage(path.resolve(__dirname,'..',f))}
 const model=await B11Reward(data,o.id,load)
 assert.equal([...files].filter(f=>f.endsWith('.webp')).length,1)
 const primary=model.targets()[0].rect
 const record={window:o.id,low,files:files.size,frames:0,claims:[],minimum:Infinity}
 function snapshot(ms,phase,cash,which='',pressed=''){
  model.tick(ms,low)
  assert.equal(model.status().phase,phase);assert.equal(model.status().cash,cash)
  const c=createCanvas(o.W,o.H),g=c.getContext('2d')
  const actual=model.draw(g,ms,low,new Map(pressed?[[pressed,1]]:[])),keys=model.targets()
  assert.equal(actual.length,keys.length)
  for(const [i,{id,rect:r,disabled,busy}] of keys.entries()){
   const a=actual[i]
   assert.equal(id,a.act)
   assert(r.every((v,j)=>Math.abs(v-a.rect[j])<.001))
   assert(r[0]>=0&&r[1]>=0&&r[0]+r[2]<=o.W&&r[1]+r[3]<=o.H)
   assert(r[2]>=44&&r[3]>=44)
   record.minimum=Math.min(record.minimum,r[2],r[3])
   if(phase==='pending')assert(disabled)
   else assert.equal(!disabled,a.enabled)
   if(busy)assert.equal(phase,'pending')
   for(const other of keys.slice(0,i).map(t=>t.rect))assert(other[0]+other[2]<=r[0]||r[0]+r[2]<=other[0]||other[1]+other[3]<=r[1]||r[1]+r[3]<=other[1])
  }
  if(which&&!low){
   const m=members[which].g
   C.text(m,o.W+' × '+o.H,x,68,18,o.W,'#afe9d6','left')
   m.drawImage(c,x,86)
  }
  record.frames++
  return c
 }
 function crop(c,col){
  const [px,py,pw,ph]=primary,g=members.contact.g
  const y=106+row*99
  if(col===0)C.text(g,o.id.replace('x',' × '),14,y+37,16,108,'#afe9d6','left')
  g.drawImage(c,Math.round(px)-9,Math.round(py)-11,Math.round(pw)+18,Math.round(ph)+22,125+col*158+Math.round((134-pw)/2),y,Math.round(pw)+18,Math.round(ph)+22)
 }
 const base=snapshot(0,'ready',1800,'ready')
 model.confirm('claim1',1,low);model.confirm('claim2',2,low)
 const press=snapshot(70,'ready',1800,'','claim0')
 const [u,v,w,h]=primary.map(Math.round)
 assert(!bytes(base,u,v,w,h).equals(bytes(press,u,v,w,h)))
 if(!low)crop(base,0)
 crop(press,low?4:1)
 const restored=snapshot(180,'ready',1800)
 assert(bytes(base,0,0,o.W,o.H).equals(bytes(restored,0,0,o.W,o.H)))
 model.confirm('claim0',200,low)
 model.confirm('checkin',201,low)
 const pending=snapshot(410,'pending',1800,'pending')
 crop(pending,low?5:2)
 model.confirm('claim0',415,low)
 const wait=snapshot(800,'pending',1800)
 if(low)assert(bytes(pending,0,0,o.W,o.H).equals(bytes(wait,0,0,o.W,o.H)))
 model.interrupt(810,low)
 snapshot(1280,'ready',1800)
 model.confirm('claim0',1400,low)
 snapshot(2479,'pending',1800)
 snapshot(2480,'claimed',2000)
 model.confirm('claim0',2481,low)
 crop(snapshot(2560,'claimed',2000,'claimed'),low?6:3)
 record.claims.push(model.status().note)
 model.confirm('checkin',3110,low)
 snapshot(3120,'checkin',2000)
 model.confirm('sign',3200,low)
 snapshot(3270,'pending',2000,'','sign')
 model.confirm('sign',4000,low)
 snapshot(4279,'pending',2000)
 snapshot(4380,'signed',2200,'signed')
 model.confirm('sign',4381,low)
 snapshot(4920,'signed',2200)
 record.claims.push(model.status().note)
 model.confirm('back',5100,low)
 snapshot(5150,'claimed',2200)
 checks.push(record)
}
async function main(){
 let x=18
 for(const [i,o] of arr.entries()){
  for(const low of [false,true])await run(o,x,i,low)
  x+=o.W+18
 }
 for(const [id,{c}]of Object.entries(members))write(id+'.png',c.toBuffer('image/png'))
 const summary={windows:arr.length,modes:checks.length,frames:checks.reduce((a,c)=>a+c.frames,0),minHit:Math.min(...checks.map(c=>c.minimum))}
 write('checks.json',JSON.stringify({summary,checks},null,2)+'\n')
 console.log(summary)
}
main().catch(err=>{console.error(err);process.exitCode=1})
