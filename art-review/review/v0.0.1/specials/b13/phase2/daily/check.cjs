'use strict'
const {fs,path,bytes,embedded,reference,save,csv,json,assert,poses,previous}=require('./trace.cjs')
const {load,manifest}=require('./load.cjs')
const {createCanvas}=require('@napi-rs/canvas')
const sharp=require('sharp'),crypto=require('node:crypto')
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex')
const round=n=>+n.toFixed(5)
function compare(ga,gb,o,s){
 const w=o.W*s,h=o.H*s
 const a=ga.getImageData(0,0,w,h).data,b=gb.getImageData(0,0,w,h).data
 let max=0,sum=0,changed=0,alpha=0,large=0,div=0
 for(let i=0;i<a.length;i+=4){
  const r=Math.abs(a[i]-b[i]),g=Math.abs(a[i+1]-b[i+1]),bl=Math.abs(a[i+2]-b[i+2])
  const m=Math.max(r,g,bl)
  max=Math.max(max,m);sum+=r+g+bl
  if(m>0)changed++
  if(m>32)large++
  if(m>80)div++
  if(a[i+3]!==b[i+3])alpha++
 }
 const n=w*h
 return {mean:round(sum/(n*3)),changed:round(changed/n),over32:round(large/n),over80:round(div/n),alpha,max}
}
async function main(){
 const data=embedded(),{im}=await reference(data),results=[]
 const known=Object.keys(manifest.resources).sort()
 const listed=fs.readdirSync(path.join(__dirname,'textures')).map(f=>'textures/'+f).sort()
 assert.deepEqual(known,listed)
 const observed=new Set(),hashes=new Set()
 for(const f of known){
  const a=manifest.resources[f],buf=fs.readFileSync(path.join(__dirname,f))
  const meta=await sharp(buf).metadata()
  assert.deepEqual([hash(buf),buf.length,meta.width,meta.height,meta.format],[a.sha256,a.bytes,a.width,a.height,'webp'])
  assert(!hashes.has(a.sha256));hashes.add(a.sha256)
 }
 const sample=[0,615,1350,1710,1950,2350,2660]
 const totals={renders:0,core:0,extra:0,pixels:0,native:0,double:0}
 const worst={mean:0,over32:0,over80:0,max:0,alpha:0}
 for(const e of manifest.scenes){
  const plate=im[e.key+'_'+e.window],d1=await load(e.id,e.window,plate,false),d2=await load(e.id,e.window,plate)
  const old=previous.find(p=>p.id===e.id&&p.window===e.window)
  assert.equal(old.previewBytes-e.plateBytes,e.originalCoreBytes)
  assert.equal(old.previewRGBA8-e.plateRGBA8,e.originalCoreRGBA8)
  for(const [files,b,rgba]of [[e.files,e.bytes,e.rgba8],[e.coreFiles,e.coreBytes,e.coreRGBA8]]){
   assert.equal(files.length,new Set(files).size)
   assert.equal(files.reduce((n,k)=>n+manifest.resources[k].bytes,0),b)
   assert.equal(files.reduce((n,k)=>n+manifest.resources[k].rgba8,0),rgba)
   for(const f of files)observed.add(f)
  }
  const o=d1.o
  const result={id:e.id,window:e.window,frames:0,pause:0,checks:[]}
  for(const s of [1,2]){
   const gA=createCanvas(o.W*s,o.H*s).getContext('2d'),gB=createCanvas(o.W*s,o.H*s).getContext('2d')
   const original=gB.drawImage
   gA.scale(s,s);gB.scale(s,s)
   const samples=s===1?[...poses(o,true)]:[...sample.map(t=>[t,false,{stage:t?'play':'entry'}]),[1751,true,{}],[1400,false,{stage:'pause',press:'restart',push:1}]]
   for(const [i,[t,low,live]] of samples.entries()){
    const core=s===1&&i<e.coreFrames
    const d=core?d1:d2
    const infoA=globalThis.ModesFX.render(gA,im,o,e.key,t,low,live)
    const infoB=d.render(gB,t,low,live)
    assert.deepEqual(infoB,infoA,e.id+' '+e.window+' '+t)
    assert.equal(gB.drawImage,original)
    if(live.stage==='pause')result.pause++
    totals.renders++
    result.frames++
    core?totals.core++:totals.extra++
    if(s===1&&!(i===0||(!low&&[1000,1500,1800,2400,2850].includes(t)&&core)||(low&&core&&t===1350)||(!low&&live.stage==='pause'&&live.push===1&&live.press==='restart')))continue
    const diff=compare(gA,gB,o,s)
    for(const k of Object.keys(worst))worst[k]=Math.max(worst[k],diff[k])
    result.checks.push({s,t,low,stage:infoA.stage,...diff})
    totals.pixels++;s===1?totals.native++:totals.double++
   }
  }
  assert(result.pause>0)
  assert(e.coreBytes<e.originalCoreBytes&&e.coreRGBA8<e.originalCoreRGBA8)
  results.push(result)
 }
 assert.deepEqual([...observed].sort(),known)
 assert.equal(results.length,20);assert.equal(totals.core,2800)
 console.log(totals,worst)
 assert(worst.mean<1.2&&worst.over32<.02&&worst.alpha===0)
 json('checks.json',{totals,worst,results})
}
main().catch(e=>{console.error(e);process.exitCode=1})
