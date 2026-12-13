'use strict'
// Reassemble every ORA and measure the dark letter strokes / star rims after
// the same 512 -> 144 -> logical-size filtering as the transparent phone assets.
const fs=require('node:fs'),assert=require('node:assert/strict')
const sharp=require('sharp'),Zip=require('jszip'),{loadImage}=require('@napi-rs/canvas')
const {src,out,size,px}=require('./build.cjs')
const {products,names}=require('./design.cjs')
const {canvas}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const backings=['#fff3dd','#fffcf4']
const gradeSizes=[25,27,30,32],starSizes=[16,17,18,19]
const read=file=>fs.readFileSync(src(file))
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
function fit(image,n,back){
 return canvas(n,n,g=>{
  if(back){g.fillStyle=back;g.fillRect(0,0,n,n)}
  if(image.width===n)g.imageSmoothingEnabled=false
  g.drawImage(image,0,0,n,n)
 })
}
function luminance(c,i){
 let y=0
 for(const [k,m] of [.2126,.7152,.0722].entries()){
  const v=c[i+k]/255
  y+=m*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 }
 return y
}
function measure(info,n,back){
 const {small,glyph,face}=info
 const mark=pixels(fit(glyph||small,n)),bg=pixels(fit(face||canvas(n,n),n,back)),art=pixels(fit(small,n,back))
 const ratios=[]
 for(let p=0;p<art.length;p+=4){
  if(mark[p+3]<230)continue
  const a=luminance(bg,p),b=luminance(art,p)
  ratios.push((Math.max(a,b)+.05)/(Math.min(a,b)+.05))
 }
 ratios.sort((a,b)=>a-b)
 const limit=glyph&&face?4.5:3
 assert(ratios.length>0&&ratios[0]>=limit,'low contrast at '+n+' px on '+back)
 return {back,count:ratios.length,min:+ratios[0].toFixed(3),median:+ratios[Math.floor(ratios.length/2)].toFixed(3),limit}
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
 const layers=[],xml=await archive.file('stack.xml').async('string')
 assert(xml.includes('w="'+size+'" h="'+size+'"'))
 for(const [,name,ref] of [...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)"/g)].reverse()){
  const pic=await loadImage(await archive.file(ref).async('nodebuffer'))
  assert.equal(pic.width,size);assert.equal(pic.height,size)
  layers.push({name,pic})
 }
 const group=(i,j)=>canvas(size,size,g=>layers.slice(i,j).forEach(({pic})=>g.drawImage(pic,0,0)))
 const merged=group(0),grade='SABC'.split('').includes(key)
 assert(Buffer.from(pixels(merged)).equals(Buffer.from(pixels(fit(full,size)))),key+' ORA merge')
 const reduce=async img=>loadImage(await sharp(img.toBuffer('image/png')).resize(px,px).png().toBuffer())
 const glyph=grade?await reduce(fit(layers.at(-1).pic,size)):key==='full'?await reduce(canvas(size,size,g=>{
  g.drawImage(group(0,2),0,0)
  g.globalCompositeOperation='destination-out';g.drawImage(layers[2].pic,0,0)
 })):null
 const face=grade?await reduce(group(0,-1)):null
 const dims=grade?gradeSizes:starSizes
 const samples=dims.map(n=>{
  const rgba=pixels(fit(small,n)),center=(Math.floor(n/2)*(n+1))*4+3
  const solid=bounds(rgba,n,128)
  assert(solid.count>0)
  assert(key==='empty'?rgba[center]===0:rgba[center]===255,key+' center alpha')
  const contrast=backings.map(back=>measure({small,glyph,face},n,back))
  return {size:n,opaquePixels:solid.count,centerAlpha:rgba[center],contrast}
 })
 const info={key,title:names[key],layers:layers.map(l=>l.name),master,mobile,samples}
 const pieces=grade?[group(0,2),group(2,4),group(4)]:layers.map(l=>l.pic)
 return {key,info,full,small,pieces}
}
async function main(){
 const items=await Promise.all(Object.keys(products).map(inspect)),records=items.map(t=>t.info)
 const data={spec:'v0.0.1',scope:'B07 FLOW-03 offline',mobileBytes:records.reduce((n,r)=>n+r.mobile.bytes,0),
  simultaneousRGBA8:records.length*px*px*4,layers:records.reduce((n,r)=>n+r.layers.length,0),
  edgeOrder:'left, top, right, bottom',allLayerStacksMatch:true,
  contrastSampling:'Alpha >= 230, letter layer vs grade face or star rim vs paper. IEC sRGB relative luminance.',
  records}
 data.starRows=require('./proof.cjs')(items,gradeSizes,starSizes)
 assert.deepEqual(data.starRows.map(row=>row.filter(x=>x==='full').length),[0,1,2,3])
 out('checks.json',JSON.stringify(data,null,2)+'\n')
 console.log(data.scope,data.mobileBytes,'bytes',data.layers,'layers')
}
main().catch(e=>{console.error(e);process.exitCode=1})
