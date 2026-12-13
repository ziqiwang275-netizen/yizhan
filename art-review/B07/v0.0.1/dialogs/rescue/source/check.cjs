'use strict'
// FLOW-06. The slots and pause bars are symbolic, with no live values.
const fs=require('node:fs'),assert=require('node:assert/strict')
const sharp=require('sharp'),Zip=require('jszip'),{loadImage}=require('@napi-rs/canvas')
const {src,out,size,px}=require('./build.cjs')
const {products,names}=require('./design.cjs')
const {canvas}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const read=p=>fs.readFileSync(src(p))
const bytes=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
const dims=[32,44,48,54],backs=['#fff3dd','#fffcf4','#303654']
const split={sweep:[4,6],reset:[2,4],stop:[2,6]}
function bitmap(img,n,back){
 return canvas(n,n,g=>{
  if(back){g.fillStyle=back;g.fillRect(0,0,n,n)}
  if(img.width===n)g.imageSmoothingEnabled=false
  g.drawImage(img,0,0,n,n)
 })
}
function tone(img,mask){
 const c=bitmap(img,img.width),g=c.getContext('2d'),f=g.getImageData(0,0,c.width,c.height),p=f.data
 for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=mask?32:.213*p[i]+.715*p[i+1]+.072*p[i+2]
 g.putImageData(f,0,0)
 return c
}
function diff(a,b){
 const x=bytes(a),y=bytes(b)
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
 const bin=read(file),decoder=sharp(bin),{width,height,hasAlpha,space}=await decoder.metadata()
 assert(width===d&&height===d&&hasAlpha&&space==='srgb',file+' geometry and colour')
 const raw=await decoder.raw().toBuffer(),edge=bounds(raw,d,1),signal=bounds(raw,d,128)
 assert(Math.min(...edge.padding)>=2&&signal.extentPercent>89&&signal.extentPercent<95,file+' padding')
 return {file,width,height,bytes:bin.length,edge,signal}
}
async function inspect(key){
 const master=await imageInfo('png/'+key+'.png',size),mobile=await imageInfo('mobile/'+key+'.png',px)
 const raw=read(master.file),mini=read(mobile.file),full=await loadImage(raw),small=await loadImage(mini)
 const archive=await Zip.loadAsync(read('source/'+key+'.ora'))
 assert.equal(await archive.file('mimetype').async('string'),'image/openraster')
 assert((await archive.file('mergedimage.png').async('nodebuffer')).equals(raw))
 assert((await archive.file('Thumbnails/thumbnail.png').async('nodebuffer')).equals(mini))
 assert((await sharp(raw).resize(px,px).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()).equals(mini))
 const layers=[],xml=await archive.file('stack.xml').async('string')
 assert(xml.includes('w="'+size+'" h="'+size+'"'))
 for(const [,name,ref] of [...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)"/g)].reverse()){
  const pic=await loadImage(await archive.file(ref).async('nodebuffer'))
  assert.equal(pic.width,size);assert.equal(pic.height,size)
  layers.push({name,pic})
 }
 const group=(i,j)=>canvas(size,size,g=>layers.slice(i,j).forEach(({pic})=>g.drawImage(pic,0,0)))
 const [a,b]=split[key]
 assert(a>0&&b>a&&b<layers.length)
 assert(Buffer.from(bytes(group(0))).equals(Buffer.from(bytes(bitmap(full,size)))),key+' composited layer mismatch')
 const samples=dims.map(n=>{
  const opaquePixels=bounds(bytes(bitmap(small,n)),n,128).count
  assert(opaquePixels>n*n*.36)
  const meanAbsoluteRGBError=backs.map(back=>diff(bitmap(full,n,back),bitmap(small,n,back)))
  return {size:n,opaquePixels,meanAbsoluteRGBError}
 })
 const info={key,id:'FLOW-06',title:names[key],layers:layers.map(l=>l.name),master,mobile,samples}
 return {key,full,small,gray:tone(small,false),silhouette:tone(small,true),pieces:[group(0,a),group(a,b),group(b)],info}
}
async function main(){
 const items=await Promise.all(Object.keys(products).map(inspect))
 const records=items.map(t=>t.info),samples32=[]
 for(const [i,a] of items.entries())for(const b of items.slice(i+1)){
  const pair={keys:[a.key,b.key]}
  for(const field of ['small','gray','silhouette']){
   pair[field==='small'?'color':field]=diff(bitmap(a[field],32,backs[0]),bitmap(b[field],32,backs[0]))
  }
  assert(pair.color&&pair.gray&&pair.silhouette)
  samples32.push(pair)
 }
 require('./proof.cjs')(items,dims)
 const data={spec:'v0.0.1',scope:'B07 FLOW-06, offline, standalone',
  mobileBytes:records.reduce((s,a)=>s+a.mobile.bytes,0),simultaneousRGBA8:records.length*px*px*4,
  layers:records.reduce((s,a)=>s+a.layers.length,0),
  maxMeanError:Math.max(...records.flatMap(r=>r.samples.flatMap(s=>s.meanAbsoluteRGBError))),
  allLayerStacksMatch:true,edgeOrder:'left, top, right, bottom',comparisonBackings:backs,
  samples32,records}
 out('checks.json',JSON.stringify(data,null,2)+'\n')
 console.log('FLOW-06',data.mobileBytes,'bytes',data.layers,'layers',data.maxMeanError,'max RGB MAE')
}
main().catch(e=>{console.error(e);process.exitCode=1})
