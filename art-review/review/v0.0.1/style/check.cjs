'use strict'
// Compare the actual exported plates at 1x, before dynamic text or review controls.
// Compare only equivalent artwork, excluding the foreground and the timing layer.
const {folder,read}=require('../alignment/measure.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const file=(b,n)=>path.join(folder('B0'+b),n)
const checks={windows:[],foreground:[],products:[],urgent:0}
async function main(){
 const layouts=read('B03','source/windows').filter(o=>o.level===56)
 assert.equal(layouts.length,4)
 for(const {id,W,H,hud,layout,hits} of layouts){
  const cache=new Map()
  const at=async(b,name)=>{
   const p=file(b,name.replace('@',id))
   if(!cache.has(p)){
    const input=sharp(p),{width,height}=await input.metadata()
    assert.equal(width/W,height/H);assert(width/W>=2)
    cache.set(p,await input.resize(W,H).removeAlpha().raw().toBuffer())
   }
   return cache.get(p)
  }
  const compare=(a,b,[x,y,w,h])=>{
   let diff=0,channels=0
   for(let j=Math.ceil(y);j<Math.floor(y+h);j++)for(let i=Math.ceil(x);i<Math.floor(x+w);i++){
    for(let k=(j*W+i)*3;k<(j*W+i+1)*3;k++){diff+=Math.abs(a[k]-b[k]);channels++}
   }
   assert(channels>500)
   return +(diff/channels).toFixed(3)
  }
  const fresh=await at(6,'fresh/market/plates/p56_@.webp')
  const promo=await at(6,'plates/p33_@.webp')
  const b03=await at(3,'plates/L56/@.png'),b04=await at(4,'pressure/plates/six-@.webp')
  const sky=[0,0,W,hud.y-6]
  for(const [caseName,proof,reference]of [
   ['B03 56',b03,fresh],['B04 56',b04,fresh],
   ['B05 24',await at(5,'stations/plates/weigh@.webp'),promo],
   ['B05 33',await at(5,'stations/plates/rush@.webp'),promo],
   ['B05 42',await at(5,'stations/plates/returns@.webp'),fresh],
   ['B05 51',await at(5,'lessons/plates/dual@.webp'),fresh],
   ['B04 dual_turbo',await at(4,'pressure/plates/daily-@.webp'),await at(6,'modes/plates/dual_turbo_@.webp')],
   ['B05 night_rush',await at(5,'dispatch/plates/daily@.webp'),await at(6,'modes/plates/night_rush_@.webp')]
  ])checks.windows.push({id,caseName,mae:compare(proof,reference,sky)})
  const others=hits.filter(t=>['scale','bin'].includes(t.id))
  assert.equal(others.length,2);assert.equal(layout.heads.length,6)
  for(const [i,r]of [...layout.heads,...others.map(t=>t.rect)].entries()){
   checks.foreground.push({id,part:i<6?'tag'+i:others[i-6].id,mae:compare(b03,b04,r)})
  }
 }
 const same=(a,b,key)=>{
  assert(fs.readFileSync(a).equals(fs.readFileSync(b)),key)
  checks.products.push(key)
 }
 const products=['fish','milk_tea','capsule','tulip','donut','ramen']
 products.forEach((key,i)=>same(file(3,'packages/fresh_'+i+'.png'),file(6,'fresh/market/packages/'+key+'.png'),key))
 same(file(4,'pressure/plates/crown_demo.png'),file(5,'crown/png/vip.png'),'vip')
 const frames=read('B04','pressure/source/frame-checks')
 checks.urgent=frames.results.reduce((count,r)=>count+r.lidSamples,0)
 assert(checks.urgent>0&&frames.peakStamps===1&&frames.peakTickets===1)
 const max=a=>Math.max(...a.map(row=>row.mae))
 console.log('window',checks.windows.length,max(checks.windows),'foreground',checks.foreground.length,max(checks.foreground),'same PNG',checks.products.length,'urgent',checks.urgent)
 // Allow WebP and density differences. The source samples have 8-bit RGB channels.
 for(const row of checks.windows)assert(row.mae<5,JSON.stringify(row))
 for(const row of checks.foreground)assert(row.mae<7,JSON.stringify(row))
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(checks,null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
