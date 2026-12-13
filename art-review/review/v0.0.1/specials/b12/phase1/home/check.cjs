'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const b11=require('../../../b11/phase1/home/bundle.cjs')
const {scripts,adapt,anchors}=require('./bundle.cjs')
const here=f=>path.join(__dirname,f)
const api=vm.createContext({})
function run(src){vm.runInContext('(function(){\n'+src+'\n})();',api)}
for(const src of b11.scripts)run(src)
const original=api.B11Home
for(const src of scripts)run(src)
run(adapt(b11.scripts.at(-1)))
const {sample}=api.B12Shade
for(let ms=0;ms<10800;ms+=10){
 const {lift,light}=sample({ms,amount:1})
 assert(lift>=0&&lift<=1&&light>=0&&light<=1)
 assert(!(lift&&light))
 if(ms>=6000&&ms<=8200)assert(!(lift||light))
 const third=sample({ms,amount:1/3})
 assert(Math.abs(third.lift*3-lift)<1e-10&&Math.abs(third.light*3-light)<1e-10)
}
const pixels=c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)
const same=(a,b,id)=>assert(pixels(a).equals(pixels(b)),id)
function areas(a,b,regions){
 const u=pixels(a),v=pixels(b),stats=Object.fromEntries(Object.keys(regions).map(k=>[k,{pixels:0,maxRGB:0}]))
 for(let i=0;i<u.length;i+=4){
  if(u.readUInt32LE(i)===v.readUInt32LE(i))continue
  const x=i/4%a.width/2,y=Math.floor(i/4/a.width)/2
  const key=Object.keys(regions).find(key=>{
   const [l,t,w,h]=regions[key]
   return x>=l&&x<l+w&&y>=t&&y<t+h
  })
  assert(key,'outside decoration at '+[x,y])
  const stat=stats[key]
  stat.pixels++
  for(let k=0;k<3;k++)stat.maxRGB=Math.max(stat.maxRGB,Math.abs(u[i+k]-v[i+k]))
 }
 return stats
}
const sheet=createCanvas(1312,970),g=sheet.getContext('2d')
g.fillStyle='#14342e';g.fillRect(0,0,sheet.width,sheet.height)
const text=(x,y,s,n=17,color='#fff7e5')=>label(g,s,x,y,n,'heading',color,'left')
text(22,29,'B12    /    社区驿站 · 首页',23)
text(846,29,'每组左图停风，右图营业。阿柴保持同一姿势。',18,'#92e7ca')
text(138,77,'01    枝梢抬起    /    1.50 s',19)
text(626,77,'02    叶影落在篷边    /    1.50 s',19)
text(949,77,'03    停靠的三轮车    /    9.20 s',19)
async function main(){
 const report=[]
 for(const [id,o] of Object.entries(b11.data.windows)){
  const {width:W,height:H}=o,s=W/360,{roof,glass:[vx,vy,v]}=anchors[id]
  const images=new Map()
  const load=url=>{if(!images.has(url))images.set(url,loadImage(here('../'+url)));return images.get(url)}
  const old=await original(b11.data,id,load),next=await api.B11Home(b11.data,id,load)
  assert.deepEqual(old.targets(),next.targets())
  function frame(model,ms,air,low=false,depths){
   const c=createCanvas(W*2,H*2),ctx=c.getContext('2d')
   ctx.scale(2,2);model.draw(ctx,ms,low,depths,air)
   return c
  }
  function image(ms,amount,low=false){return frame(next,ms,{ms,amount},low)}
  const base=image(0,0),still=image(1500,0),moving=image(1500,1)
  const parked=image(9200,0),lit=image(9200,1)
  same(base,image(0,1),id+' loop start')
  same(base,image(10800,1),id+' loop end')
  same(base,image(1500,1,true),id+' reduced leaves')
  same(base,image(9200,1,true),id+' reduced glass')
  same(image(6900,1),image(6900,0),id+' parcel quiet')
  same(frame(next,1500),frame(old,1500),id+' B11 fallback')
  const leaf={twig:[0,0,107*s,112*s],awning:[0,roof+8*s,66*s,39*s]}
  const van={glass:[vx+.57*v,vy+.17*v,.31*v,.25*v]}
  const first=areas(still,moving,leaf),second=areas(image(4520,0),image(4520,1),leaf)
  const glint=areas(parked,lit,van)
  assert(first.twig.pixels>1000&&first.awning.pixels>500&&glint.glass.pixels>90,id+' signals')
  assert(second.awning.pixels>100&&second.awning.maxRGB<first.awning.maxRGB)
  assert(first.awning.maxRGB<60&&glint.glass.maxRGB<70,id+' light level')
  for(const {id:key} of next.targets()){
   const down=new Map([[key,1]])
   same(frame(next,70,{ms:0,amount:0},false,down),frame(old,0,undefined,false,down),id+' '+key)
  }
  const y=98+report.length*216
  const put=(x,w,c,d,l,t)=>{
   for(const [j,canvas] of [c,d].entries()){
    g.drawImage(canvas,l*2,t*2,w*s*2,198*s,x+j*(w*2+8),y,w*2,198)
   }
  }
  text(20,y+92,id.replace('x',' × '),17,'#ffcb75')
  put(138,113,still,moving,0,0)
  put(626,71,still,moving,0,roof-38*s)
  put(949,83,parked,lit,W-83*s,vy-16*s)
  report.push({id,first,second,glint,stableKeys:next.targets().length})
 }
 fs.writeFileSync(here('probe.png'),sheet.toBuffer('image/png'))
 fs.writeFileSync(here('checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report.map(r=>[r.id,r.first.twig.pixels,r.first.awning.pixels,r.glint.glass.pixels]))
}
main().catch(err=>{console.error(err);process.exitCode=1})
