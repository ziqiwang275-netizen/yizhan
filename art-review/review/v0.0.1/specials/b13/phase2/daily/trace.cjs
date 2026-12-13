'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const root=path.resolve(__dirname,'../../../../../../..')
const b4='art-review/B04/v0.0.1/',b5='art-review/B05/v0.0.1/',modes='art-review/B06/v0.0.1/modes/'
const modules=[...['source/slot','belt/belt','meter/meter','reward/ticket','seal/pack'].map(s=>b4+s+'.js'),
 ...['weigh/device','returns/device','scan/parcel','fragile/parcel','large/parcel','urgent/parcel'].map(s=>b5+s+'.js'),
 'art-review/B06/v0.0.1/fresh/market/source/sign.js',...['daily/source/card','relax/source/card','source/scene'].map(s=>modes+s+'.js')]
for(const f of modules)require(path.join(root,f))
const layout=modes+'source/layouts.json',layouts=require(path.join(root,layout))
const previous=require('../../scenes/scenes.json').scenes.filter(s=>s.id.startsWith('daily'))
const save=(f,d)=>fs.writeFileSync(path.join(__dirname,f),d)
function json(f,d){save(f,JSON.stringify(d,null,2)+'\n')}
function csv(f,rows){save(f,'\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')}
function embedded(){
 const text=fs.readFileSync(path.join(root,modes,'index.html'),'utf8')
 const marker='<script>const DATA='
 const start=text.indexOf(marker)+marker.length
 const d=JSON.parse(text.slice(start,text.indexOf('</script>',start)).trim().replace(/;$/,''))
 assert.deepEqual(d.layouts,layouts)
 return d
}
function bytes(data,key){return Buffer.from(data.imgs[data.keys[key]].split(',')[1],'base64')}
async function reference(data){
 const im={},name=new Map()
 await Promise.all(Object.keys(data.keys).map(async k=>{
  if(!k.includes('x')||previous.some(e=>e.plate.endsWith('/'+k+'.webp'))||!/^.+_\d+x\d+$/.test(k)){
   const a=im[k]=await loadImage(bytes(data,k))
   name.set(a,k)
  }
 }))
 globalThis.ModesFX.prepare(im,createCanvas)
 return {im,name}
}
const sourceKey=id=>id==='daily'?'heavy_express':id.slice(6)
function* poses(o,all=false){
 for(const low of [false,true]){
  yield [0,low,{stage:'entry'}]
  for(let ms=0;ms<=o.duration;ms+=50)yield [ms,low,{}]
 }
 if(!all)return
 for(const low of [false,true]){
  for(const t of [299,301,599,899,901,999,1001,1351,1449,1451,1749,1751,2049,2099,2499,2501,2549,2551,2729])yield [t,low,{}]
  for(const [stage,act] of [['entry','start'],['play','pause'],['pause','resume'],['pause','restart'],['pause','leave']]){
   for(const push of [0,.35,1])yield [stage==='entry'?0:1400,low,{stage,press:act,push}]
  }
 }
}
async function main(){
 const data=embedded(),{im,name}=await reference(data),scenes=[]
 const demands={}
 for(const e of previous){
  const key=sourceKey(e.id),o=layouts[key].find(w=>w.id===e.window)
  assert(o&&im[o.plate])
  const g=createCanvas(o.W,o.H).getContext('2d'),original=g.drawImage.bind(g)
  const core=new Set(),all=new Set()
  let frames=0
  g.drawImage=function(pic,...a){
   const id=name.get(pic)
   assert(id,'unknown image')
   if(id!==o.plate){
    assert(!/_\d+x\d+$/.test(id))
    const slice=id==='dayView'||id==='dayProps'
    if(slice)assert.equal(a.length,8)
    const token=slice?[id,...a.slice(0,4)].join('/'):id
    all.add(token)
    if(frames<e.frames)core.add(token)
    const T=g.getTransform(),dims=a.length===2?[pic.width,pic.height]:a.slice(-2)
    const w=Math.hypot(T.a,T.b)*Math.abs(dims[0]),h=Math.hypot(T.c,T.d)*Math.abs(dims[1])
    const record=demands[token]??={key:id,source:[pic.width,pic.height],view:[0,0]}
    if(slice)record.crop=a.slice(0,4)
    else if(a.length===8)record.partial=true
    record.view=[Math.max(record.view[0],Math.ceil(w)),Math.max(record.view[1],Math.ceil(h))]
   }
   return original(pic,...a)
  }
  for(const [t,low,live]of poses(o,true)){
   globalThis.ModesFX.render(g,im,o,key,t,low,live)
   frames++
  }
  const oldNames=[...new Set([...core].map(t=>data.keys[demands[t].key]))]
  const originalCoreBytes=oldNames.reduce((n,k)=>n+bytes(data,k).length,0)
  const originalCoreRGBA8=oldNames.reduce((n,k)=>n+im[k].width*im[k].height*4,0)
  const plateBytes=bytes(data,o.plate).length,plateRGBA8=im[o.plate].width*im[o.plate].height*4
  assert.equal(originalCoreBytes+plateBytes,e.previewBytes,e.id)
  assert.equal(originalCoreRGBA8+plateRGBA8,e.previewRGBA8,e.id)
  scenes.push({id:e.id,key,window:o.id,frames,coreFrames:e.frames,theme:o.sample.theme,plateBytes,plateRGBA8,originalCoreBytes,originalCoreRGBA8,originalCache:e.scratchRGBA8,
   core:[...core].sort(),all:[...all].sort()})
 }
 json('demands.json',{scenes,demands})
 console.log('traced',scenes.length,scenes.reduce((n,e)=>n+e.frames,0),Object.keys(demands).length)
}
module.exports={fs,path,root,layout,layouts,modules,bytes,embedded,reference,save,csv,json,assert,previous,poses}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
