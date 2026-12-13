'use strict'
// Read the ORA layers from disk, then compare the same five symbols at phone sizes.
const assert=require('node:assert/strict'),fs=require('node:fs')
const sharp=require('sharp'),Zip=require('jszip')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,center,rect,label,palette}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const paper='#14312c',text='#fffdf4',gold='#ffe294',mint='#9ce7c8',rule='#41675c',note='#b5d4c8',milk='#fffcf4',ink='#35251f'
const sizes=[16,18,21,32]
const draw=(g,s,x,y,w,c=text,align='center',limit=Infinity)=>label(g,s,x,y,w,w>=20?'heading':'body',c,align,limit)
const C=(size,fn)=>canvas(size,size,fn)
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
function boundary(raw,d,minAlpha=1){
 let l=d,t=d,r=d,b=d,count=0
 for(let i=0;i<d*d;i++)if(raw[4*i+3]>=minAlpha){
  const x=i%d,y=i/d|0
  l=Math.min(l,x);t=Math.min(t,y);r=Math.min(r,d-1-x);b=Math.min(b,d-1-y);count++
 }
 return {padding:[l,t,r,b],count,extentPercent:Math.round((d-Math.min(l+r,t+b))/d*10000)/100}
}
async function texture(file,d,bytes){
 const b=bytes(file),{width,height,hasAlpha,space}=await sharp(b).metadata()
 assert.equal(space,'srgb')
 assert(hasAlpha&&width===d&&height===d)
 const raw=await sharp(b).raw().toBuffer()
 const edge=boundary(raw,d),signal=boundary(raw,d,128)
 assert(Math.min(...edge.padding)>=2&&signal.extentPercent>89&&signal.extentPercent<95,file)
 return {file,width,height,bytes:b.length,edge,signal}
}
function toned(img,mask=false){
 const px=img.width
 return C(px,g=>{
  g.imageSmoothingEnabled=false;g.drawImage(img,0,0)
  const frame=g.getImageData(0,0,px,px),p=frame.data
  for(let i=0;i<p.length;i+=4){
   const v=mask?32:.213*p[i]+.715*p[i+1]+.072*p[i+2]
   p[i]=p[i+1]=p[i+2]=v
  }
  g.putImageData(frame,0,0)
 })
}
function tiny(img,n,back){
 return C(n,g=>{
  if(back)rect(g,0,0,n,n,0,back)
  g.drawImage(img,0,0,n,n)
 })
}
function difference(a,b){
 const u=pixels(a),v=pixels(b)
 let total=0
 for(let i=0;i<u.length;i++)if(i%4!==3)total+=Math.abs(u[i]-v[i])
 return +(total/(u.length*.75)).toFixed(3)
}
async function inspect({px,size,src},key,[id,title,tintIndex,split,description,category]){
 const bytes=file=>fs.readFileSync(src(file))
 const original='png/'+key+'.png',phone='mobile/'+key+'.png'
 const master=await texture(original,size,bytes),mobile=await texture(phone,px,bytes)
 const archive=await Zip.loadAsync(bytes('source/'+key+'.ora'))
 assert.equal(await archive.file('mimetype').async('string'),'image/openraster')
 const xml=await archive.file('stack.xml').async('string')
 assert(xml.includes('w="'+size+'" h="'+size+'"'))
 const layers=[]
 for(const m of [...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)"/g)].reverse()){
   const pic=await loadImage(await archive.file(m[2]).async('nodebuffer'))
   assert(pic.width===size&&pic.height===size)
   layers.push({name:m[1],pic})
 }
 const group=(a,b)=>C(size,g=>layers.slice(a,b).forEach(({pic})=>g.drawImage(pic,0,0)))
 const full=await loadImage(bytes(original)),small=await loadImage(bytes(phone))
 assert((await archive.file('mergedimage.png').async('nodebuffer')).equals(bytes(original)))
 // Mirror the filtered layer compositing at build time. The already-merged
 // reference must be decoded without a second pass of interpolation.
 const reference=C(size,g=>{g.imageSmoothingEnabled=false;g.drawImage(full,0,0)})
 assert(Buffer.from(pixels(group(0,layers.length))).equals(Buffer.from(pixels(reference))),key+' ORA merge')
 assert(split[0]>0&&split[1]>split[0]&&split[1]<layers.length)
 const pieces=[group(0,split[0]),group(...split),group(split[1],layers.length)]
 const gray=toned(small),shape=toned(small,true),tint=palette.columns[tintIndex]
 const samples=[]
 for(const n of sizes){
  const values=[milk,'#303654',tint].map(back=>difference(tiny(full,n,back),tiny(small,n,back)))
  const visible=boundary(pixels(tiny(small,n)),n,128)
  assert(visible.count>n*n*.36,key+' insufficient opaque area '+n)
  samples.push({size:n,opaquePixels:visible.count,meanAbsoluteRGBError:values})
 }
 return {full,small,pieces,gray,shape,tint,description,meta:{key,id,title,category:category||title,layers:layers.map(l=>l.name),master,mobile,samples}}
}
function review(items,batch,title){
 const pitch=270,w=items.length*pitch+50,h=785,x0=25
 const c=canvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,paper)
 draw(g,'驿站不慌    /    '+title,x0,38,28,text,'left')
 draw(g,batch+'    ·    软陶分层稿    /    v0.0.1',w-x0,38,18,note,'right')
 rect(g,x0,75,w-x0*2,282,20,milk)
 for(const [i,item] of items.entries()){
  const x=x0+(i+.5)*pitch
  if(i)rect(g,x-pitch/2,107,1,218,0,'#f0dfce')
  center(g,item.full,x,216,232)
  draw(g,item.meta.title,x,397,26,text)
  draw(g,item.meta.id+'    '+item.description,x,433,16,mint,'center',pitch-8)
 }
 rect(g,x0,468,w-x0*2,1,0,rule)
 draw(g,'分件',x0,505,21,gold,'left')
 draw(g,'从底层至表面，按结构分成三组',w-x0,505,16,note,'right')
 for(const [i,item] of items.entries()){
  const x=x0+(i+.5)*pitch
  if(i)rect(g,x-pitch/2,530,1,98,0,rule)
  item.pieces.forEach((p,j)=>center(g,p,x+(j-1)*79,575,78))
  draw(g,item.meta.layers.length+' 层',x,642,16,note)
 }
 rect(g,x0,677,w-x0*2,1,0,rule)
 draw(g,'原大',x0+18,728,20,gold,'left')
 for(const [i,item] of items.entries()){
  const x=x0+(i+.5)*pitch
  rect(g,x-48,705,113,47,10,item.tint)
  center(g,item.small,x-22,728,22)
  draw(g,item.meta.category,x+23,728,22,ink)
 }
 return c
}
function tests(items,batch,title){
 const pitch=166,left=270,w=left+pitch*items.length+40,h=860,c=canvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,paper)
 draw(g,'驿站不慌    /    '+title+'原大对照',26,38,26,text,'left')
 draw(g,batch+'    ·    以 100% 查看，插片本身不带衬底',w-26,38,17,note,'right')
 rect(g,26,71,w-52,1,0,rule)
 const rows=[
  ['移动分件','144 × 144 px',218,null],
  ['面单白','16 / 18 / 21 / 32 px',353,milk],
  ['夜幕蓝','16 / 18 / 21 / 32 px',430,'#303654'],
  ['分区色','16 / 18 / 21 / 32 px',507,'zone'],
  ['灰度','16 / 18 / 21 / 32 px',584,milk],
  ['轮廓','16 / 18 / 21 / 32 px',661,milk],
  ['灰度及轮廓放大','64 × 64 px',767,milk]
 ]
 for(const [j,[title,description,y,bg]]of rows.entries()){
  draw(g,title,28,y-12,21,j?text:gold,'left',left-35)
  draw(g,description,28,y+16,16,note,'left',left-35)
  for(const [i,item] of items.entries()){
   const x=left+(i+.5)*pitch
   if(!j){
    draw(g,item.meta.title,x,106,20,mint)
    g.save();g.imageSmoothingEnabled=false;center(g,item.small,x,y,144);g.restore()
    continue
   }
   const height=j===6?86:64
   rect(g,x-pitch*.5+3,y-height*.5,pitch-6,height,9,bg==='zone'?item.tint:bg)
   if(j===6){center(g,item.gray,x-37,y,64);center(g,item.shape,x+37,y,64)}
   else for(const [a,n] of sizes.entries()){
    const pic=j===4?item.gray:j===5?item.shape:item.small
    g.drawImage(pic,Math.round(x+[-57,-22,14,52][a]-n/2),Math.round(y-n/2),n,n)
   }
  }
 }
 return c
}
async function check(target,batch,title,table){
 const keys=Object.keys(table)
 const items=await Promise.all(keys.map(k=>inspect(target,k,table[k])))
 const pairs=[]
 for(let i=0;i<keys.length;i++)for(let j=0;j<i;j++){
  const a=items[i],b=items[j]
  const d=difference(tiny(a.gray,16,milk),tiny(b.gray,16,milk))
  const e=difference(tiny(a.shape,16,milk),tiny(b.shape,16,milk))
  assert(d>0&&e>0)
  pairs.push({keys:[keys[j],keys[i]],gray:d,silhouette:e})
 }
 const records=items.map(a=>a.meta)
 const summary={spec:'v0.0.1',scope:batch+', offline, standalone',mobileBytes:records.reduce((n,r)=>n+r.mobile.bytes,0),
  simultaneousRGBA8:items.length*target.px*target.px*4,layers:records.reduce((n,r)=>n+r.layers.length,0),
  maxMeanError:Math.max(...records.flatMap(r=>r.samples.flatMap(s=>s.meanAbsoluteRGBError))),
  allLayerStacksMatch:true,edgeOrder:'left, top, right, bottom',comparisonBackings:[milk,'#303654','column tint'],
  samples16:pairs,records}
 target.out('proof.png',review(items,batch,title).toBuffer('image/png'))
 target.out('sizes.png',tests(items,batch,title).toBuffer('image/png'))
 target.out('checks.json',JSON.stringify(summary,null,2)+'\n')
 console.log(batch,summary.mobileBytes,'bytes',summary.layers,'layers',summary.maxMeanError,'max RGB MAE')
}
module.exports={check}
if(require.main===module)check(require('./build.cjs'),'B06a','大促品类插片',{
 beauty:['CAT-01','美妆',0,[4,6],'斜切口红与粉盒'],
 food:['CAT-02','食品',1,[4,7],'汉堡与提手纸袋'],
 digital:['CAT-03','数码',2,[2,5],'竖屏手机与听筒'],
 clothing:['CAT-04','服饰',3,[2,4],'短袖与前袋'],
 gift:['CAT-05','礼盒',4,[4,6],'紫盒与双环蝴蝶结']
}).catch(e=>{console.error(e);process.exitCode=1})
