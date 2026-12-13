'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const Zip=require('jszip'),sharp=require('sharp')
const {loadImage}=require('@napi-rs/canvas')
const {canvas}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out,entries}=require('./build.cjs')
const read=p=>fs.readFileSync(src(p))
const bytes=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
const dims=[32,48,64,80],backs=['#fff3de','#29394a']
const res={png:512,card:144,detail:320,lock:144}
function bitmap(img,n,back){
 return canvas(n,n,g=>{
  if(back){g.fillStyle=back;g.fillRect(0,0,n,n)}
  if(img.width===n)g.imageSmoothingEnabled=false
  g.drawImage(img,0,0,n,n)
 })
}
function gray(img){
 const c=bitmap(img,img.width),g=c.getContext('2d'),f=g.getImageData(0,0,c.width,c.height),p=f.data
 for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=.213*p[i]+.715*p[i+1]+.072*p[i+2]
 g.putImageData(f,0,0)
 return c
}
function diff(x,y){
 assert.equal(x.length,y.length)
 let sum=0
 for(let i=0;i<x.length;i++)if(i%4!==3)sum+=Math.abs(x[i]-y[i])
 return +(sum/(x.length*.75)).toFixed(3)
}
function bounds(rgba,d,minA){
 let l=d,t=d,r=d,b=d,count=0
 for(let i=0;i<d*d;i++){
  if(rgba[4*i+3]<minA)continue
  const x=i%d,y=i/d|0
  l=Math.min(x,l);r=Math.min(d-1-x,r);t=Math.min(y,t);b=Math.min(d-1-y,b);count++
 }
 return {padding:[l,t,r,b],count,extentPercent:Math.round(10000*(d-Math.min(l+r,t+b))/d)/100}
}
async function imageInfo(file,d){
 const bin=read(file),decoder=sharp(bin),{width,height,channels,hasAlpha,space}=await decoder.metadata()
 assert(width===d&&height===d&&channels===4&&hasAlpha&&space==='srgb',file+' geometry and colour')
 const raw=await decoder.raw().toBuffer(),edge=bounds(raw,d,1),signal=bounds(raw,d,128)
 assert(Math.min(...edge.padding)>=2&&signal.extentPercent>89&&signal.extentPercent<95,file+' padding')
 return {bin,raw,info:{file,width,height,bytes:bin.length,edge,signal}}
}
async function inspect(entry){
 const {id}=entry,all={},files={}
 for(const [key,n]of Object.entries(res)){
  const asset=await imageInfo(key+'/'+id+'.png',n)
  all[key]=asset;files[key]=asset.info
 }
 const {png,card,detail,lock}=all
 for(const dst of [card,detail]){
  const n=dst.info.width
  assert((await sharp(png.bin).resize(n,n).raw().toBuffer()).equals(dst.raw),dst.info.file+' resize mismatch')
 }
 for(let i=0;i<card.raw.length;i+=4){
  assert.equal(lock.raw[i+3],card.raw[i+3],id+' lock alpha')
  if(lock.raw[i+3]){
   assert(lock.raw[i]===83&&lock.raw[i+1]===103&&lock.raw[i+2]===116,id+' lock color')
  }
 }
 const full=await loadImage(png.bin),small=await loadImage(card.bin)
 const archive=await Zip.loadAsync(read('source/'+id+'.ora'),{checkCRC32:true})
 assert.equal(await archive.file('mimetype').async('string'),'image/openraster')
 assert((await archive.file('mergedimage.png').async('nodebuffer')).equals(png.bin))
 assert((await archive.file('Thumbnails/thumbnail.png').async('nodebuffer')).equals(card.bin))
 const layers=[],xml=await archive.file('stack.xml').async('string')
 assert(xml.includes('w="512" h="512"')&&xml.includes('name="'+entry.name+'"'))
 const merged=canvas(512,512)
 for(const [,name,ref]of [...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)"/g)].reverse()){
  const pic=await loadImage(await archive.file(ref).async('nodebuffer'))
  assert.equal(pic.width,512);assert.equal(pic.height,512)
  merged.getContext('2d').drawImage(pic,0,0)
  layers.push(name)
 }
 assert(layers.length>=6)
 assert(Buffer.from(bytes(merged)).equals(Buffer.from(bytes(bitmap(full,512)))),id+' composited layer mismatch')
 const samples=dims.map(n=>{
  const opaquePixels=bounds(bytes(bitmap(small,n)),n,128).count
  assert(opaquePixels>n*n*.25,id+' tiny silhouette')
  const meanAbsoluteRGBError=backs.map(back=>diff(bytes(bitmap(full,n,back)),bytes(bitmap(small,n,back))))
  return {size:n,opaquePixels,meanAbsoluteRGBError}
 })
 const info={...entry,layers,files,samples}
 const art={small,gray:gray(small),silhouette:await loadImage(lock.bin),detail:await loadImage(detail.bin)}
 return {art,info}
}
async function main(){
 const csv=read('../../../../docs/美术重制资源清单_v0.0.1.csv').toString('utf8').split(/\r?\n/)
 const items=[]
 for(const entry of entries){
  const row=csv.filter(s=>s.startsWith('"'+entry.index+'","B08"'))
  assert.equal(row.length,1,entry.index)
  assert(row[0].includes('"'+entry.name+'"')&&row[0].includes('"'+entry.id+' / '+entry.kind+'"'),entry.index+' CSV mismatch')
  items.push(await inspect(entry))
 }
 for(const [dir,suffix] of [...Object.keys(res).map(dir=>[dir,'.png']),['source','.ora']]){
  assert.deepEqual(fs.readdirSync(src(dir)).filter(s=>s.endsWith(suffix)).sort(),entries.map(e=>e.id+suffix).sort())
 }
 const records=items.map(t=>t.info),comparisons={}
 for(const field of ['small','gray','silhouette']){
  const tiles=items.map(t=>bytes(bitmap(t.art[field],32,backs[0])))
  let count=0,closest
  for(const [i,a]of tiles.entries())for(let j=i+1;j<tiles.length;j++){
   const error=diff(a,tiles[j])
   assert(error>0,'indistinguishable '+field+' '+i+' '+j)
   if(!closest||error<closest.mae)closest={ids:[entries[i].id,entries[j].id],mae:error}
   count++
  }
  comparisons[field]={count,closest}
 }
 const data={spec:'v0.0.1',scope:'B08 BOOK-01 through BOOK-30, offline collection art',
  counts:Object.fromEntries(['normal','special','weird'].map(k=>[k,records.filter(e=>e.category===k).length])),
  bytes:Object.fromEntries(Object.keys(res).map(k=>[k,records.reduce((s,a)=>s+a.files[k].bytes,0)])),
  layers:records.reduce((s,a)=>s+a.layers.length,0),
  maxMeanError:Math.max(...records.flatMap(r=>r.samples.flatMap(s=>s.meanAbsoluteRGBError))),
  minOuterPadding:Math.min(...records.flatMap(r=>Object.values(r.files).flatMap(f=>f.edge.padding))),
  allLayerStacksMatch:true,lockRGB:'#536774',allLockAlphaMatchCard:true,
  edgeOrder:'left, top, right, bottom',comparisonBackings:backs,comparisons32:comparisons,records}
 await require('./pilot.cjs').pilot()
 require('./proof.cjs')(items,dims)
 out('checks.json',JSON.stringify(data,null,2)+'\n')
 console.log(JSON.stringify({...data,records:undefined},null,2))
}
main().catch(e=>{console.error(e);process.exitCode=1})
