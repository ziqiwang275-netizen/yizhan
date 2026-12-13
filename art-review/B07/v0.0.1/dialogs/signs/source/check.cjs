'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),Zip=require('jszip'),sharp=require('sharp')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out}=require('./build.cjs'),{names}=require('./design.cjs')
const bytes=p=>fs.readFileSync(src(p))
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
const widths=[24,28,32,38,44,56]
const backs=['#FFFCF4','#F47758','#303654','#79CDB3']
const small=(img,n,back)=>canvas(n,n,g=>{
 if(back)rect(g,0,0,n,n,0,back)
 g.imageSmoothingQuality='high';g.drawImage(img,0,0,n,n)
})
function gray(img){
 const c=canvas(img.width,img.height),f=c.getContext('2d'),d=f.getImageData(0,0,c.width,c.height)
 const p=pixels(img)
 for(let i=0;i<p.length;i+=4){
  d.data[i]=d.data[i+1]=d.data[i+2]=.213*p[i]+.715*p[i+1]+.072*p[i+2]
  d.data[i+3]=p[i+3]
 }
 f.putImageData(d,0,0)
 return c
}
function delta(c,d){
 const a=pixels(c),b=pixels(d)
 let sum=0
 for(let i=0;i<a.length;i++)if(i%4!==3)sum+=Math.abs(a[i]-b[i])
 return +(sum/(a.length*.75)).toFixed(3)
}
async function inspectImage(file,n){
 const img=bytes(file),m=await sharp(img).metadata()
 assert(m.hasAlpha&&m.space==='srgb'&&m.width===n&&m.height===n)
 const p=await sharp(img).raw().toBuffer()
 let l=n,r=n,t=n,b=n
 for(let i=0;i<n*n;i++)if(p[i*4+3]){
  const x=i%n,y=i/n|0
  l=Math.min(l,x);r=Math.min(r,n-1-x);t=Math.min(t,y);b=Math.min(b,n-1-y)
 }
 const padding=[l,t,r,b]
 assert(Math.min(...padding)>=2)
 return {file,n,padding,bytes:img.length}
}
const shell=[]
async function read(key){
 const master=await inspectImage('png/'+key+'.png',512),mobile=await inspectImage('mobile/'+key+'.png',192)
 const zip=await Zip.loadAsync(bytes('source/'+key+'.ora'))
 assert.equal(await zip.file('mimetype').async('string'),'image/openraster')
 const xml=await zip.file('stack.xml').async('string')
 assert(xml.includes('w="512" h="512"'))
 assert((await zip.file('mergedimage.png').async('nodebuffer')).equals(bytes(master.file)))
 assert((await zip.file('Thumbnails/thumbnail.png').async('nodebuffer')).equals(bytes(mobile.file)))
 const layers=[],merged=canvas(512,512)
 for(const [,name,file]of [...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)"/g)].reverse()){
  const raw=await zip.file(file).async('nodebuffer'),pic=await loadImage(raw)
  assert.equal(pic.width,512);assert.equal(pic.height,512)
  if(key!=='pause'&&layers.length<7){
   if(key==='video')shell.push(raw)
   else assert(shell[layers.length].equals(raw),'TV shell changed')
  }
  layers.push(name)
  merged.getContext('2d').drawImage(pic,0,0)
 }
 const a=await loadImage(bytes(master.file)),b=await loadImage(bytes(mobile.file))
 const original=canvas(512,512,g=>{g.imageSmoothingEnabled=false;g.drawImage(a,0,0)})
 assert(Buffer.from(pixels(original)).equals(Buffer.from(pixels(merged))))
 const views={},tests=[]
 for(const n of widths){
  const color=small(b,n),mono=gray(color),p=pixels(mono)
  const err=backs.map(bg=>delta(small(a,n,bg),small(b,n,bg)))
  views[n]={color,mono}
  // At actual size count the bright strokes across the screen centre.
  // The exclamation uses a vertical slice so the dot must stay separate.
  const vertical=key==='failed',axis=vertical?n/2:Math.floor(n*(key==='pause'?.5:.53))
  let runs=0,on=false
  for(let i=Math.round(n*(vertical?.32:.20));i<=Math.floor(n*(vertical?.71:.80));i++){
   const j=vertical?i*n+axis:axis*n+i,bright=p[4*j]>=155
   if(bright&&!on)runs++
   on=bright
  }
  assert.equal(runs,{pause:2,video:1,wait:3,failed:2,done:2}[key],key+' '+n+' px')
  tests.push({n,runs,axis:vertical?'vertical':'horizontal',meanAbsoluteRGBError:err})
 }
 return {a,b,views,meta:{key,master,mobile,layers,tests}}
}
const paper='#14312c',text='#fffdf4',mint='#9ce7c8',gold='#ffe294'
const title=(g,s,x,y,n=18,col=mint,align='center')=>label(g,s,x,y,n,n>=20?'heading':'body',col,align,950)
function proof(items){
 const c=canvas(1256,708),g=c.getContext('2d')
 rect(g,0,0,c.width,c.height,0,paper)
 title(g,'驿站不慌    /    暂停与视频状态',26,43,28,text,'left')
 title(g,'B07    ·    FLOW-04 / FLOW-07    ·    以 100% 查看原大',1230,43,17,mint,'right')
 for(const [i,item]of items.entries()){
  const x=164+i*236
  rect(g,x-112,90,224,224,16,backs[0])
  g.drawImage(item.a,x-100,102,200,200)
  title(g,names[item.meta.key],x,351,23,text)
  title(g,item.meta.layers.length+' 层',x,385,17,mint)
  for(const [j,n]of [24,32,44,56].entries()){
   const x0=x+[-86,-40,15,80][j]
   if(!j)for(const [q,bg]of [backs[0],backs[1],backs[0]].entries())rect(g,x-112,436+q*78,224,70,10,bg)
   title(g,String(n),x0,419,15,mint)
   for(const [q,img]of [item.views[n].color,item.views[n].color,item.views[n].mono].entries())g.drawImage(img,x0-n/2,471+q*78-n/2)
  }
 }
 title(g,'原大各组从上至下为面单白、珊瑚橘、灰阶。图标不含按钮、文案或余量。',26,686,16,gold,'left')
 return c
}
async function run(){
 const items=[]
 for(const key of Object.keys(names))items.push(await read(key))
 const differences=[]
 for(let i=1;i<items.length;i++)for(let j=0;j<i;j++){
  const a=items[i],b=items[j]
  const d=delta(a.views[24].mono,b.views[24].mono)
  assert(d>0)
  differences.push({pair:[a.meta.key,b.meta.key],gray24:d})
 }
 const records=items.map(a=>a.meta)
 const report={spec:'v0.0.1',backings:backs,edgeOrder:'left,top,right,bottom',allLayerStacksMatch:true,
  sharedTVLayers:shell.length,storedLayers:records.reduce((s,a)=>s+a.layers.length,0),
  mobileBytes:records.reduce((s,a)=>s+a.mobile.bytes,0),simultaneousRGBA8:5*192*192*4,
  maxMeanError:Math.max(...records.flatMap(a=>a.tests.flatMap(t=>t.meanAbsoluteRGBError))),differences,records}
 out('proof.png',proof(items).toBuffer('image/png'))
 out('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.storedLayers,'layers',report.mobileBytes,'bytes',report.maxMeanError,'max RGB MAE')
}
run().catch(e=>{console.error(e);process.exitCode=1})
