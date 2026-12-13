'use strict'
// Measure the mobile inserts before drawing the proof. Sample straight on the
// 16- and 18-pixel grids, then enlarge those same samples without smoothing.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out}=require('./build.cjs')
const names={...require('./design.cjs').names,kibble:'狗粮',catcan:'猫罐'}
const ink='#162e42',paper='#fffcf4',gold='#ffdc84'
function sample(p,n){
 const raw=canvas(n,n,g=>g.drawImage(p,0,0,n,n))
 const frame=raw.getContext('2d').getImageData(0,0,n,n),v=frame.data
 const flags=new Uint8Array(n*n)
 const gray=canvas(n,n),mask=canvas(n,n)
 for(let i=0;i<v.length;i+=4){
  flags[i/4]=v[i+3]>=128?1:0
  v[i]=v[i+1]=v[i+2]=.2126*v[i]+.7152*v[i+1]+.0722*v[i+2]
 }
 gray.getContext('2d').putImageData(frame,0,0)
 const luma=canvas(n,n,g=>{
  rect(g,0,0,n,n,0,paper)
  g.drawImage(gray,0,0)
 }).getContext('2d').getImageData(0,0,n,n).data
 for(let i=0;i<v.length;i+=4){
  v[i]=v[i+1]=v[i+2]=30
  v[i+3]=flags[i/4]*255
 }
 mask.getContext('2d').putImageData(frame,0,0)
 return {raw,gray,mask,flags,luma}
}
async function run(){
 const keys=Object.keys(names),images={},tests=[]
 for(const k of keys){
  const p=await loadImage(fs.readFileSync(src((k==='kibble'||k==='catcan'?'../../night/arcade/':'')+'mobile/'+k+'.png')))
  assert.deepEqual([p.width,p.height],[144,144])
  images[k]={16:sample(p,16),18:sample(p,18)}
 }
 for(const n of [16,18])for(const [i,key]of keys.entries())for(const other of keys.slice(i+1)){
  const a=images[key][n],b=images[other][n]
  let distinct=0,union=0,gray=0
  for(let j=0;j<n*n;j++){
   distinct+=a.flags[j]^b.flags[j];union+=a.flags[j]|b.flags[j]
   gray+=Math.abs(a.luma[j*4]-b.luma[j*4])
  }
  assert(distinct>0&&gray>0,key+' vs '+other)
  tests.push({size:n,keys:[key,other],distinct,union,grayMAE:+(gray/(n*n)).toFixed(3)})
 }
 // Measure only the number of individual visible pixels reaching 3:1 over label
 // white. The pale centre of the bone is deliberately close to the paper.
 function Y(r,g,b){
  const f=x=>(x/=255,x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  return .2126*f(r)+.7152*f(g)+.0722*f(b)
 }
 const boneContrast=[16,18].map(size=>{
  const px=canvas(size,size,g=>{
   rect(g,0,0,size,size,0,paper)
   g.drawImage(images.bone[size].raw,0,0)
  }).getContext('2d').getImageData(0,0,size,size).data
  const counts=[0,0,0,0],base=Y(255,252,244)
  for(let i=0;i<size*size;i++){
   const v=Y(px[4*i],px[4*i+1],px[4*i+2])
   if((base+.05)/(v+.05)>=3)counts[Number(i%size>=size/2)+2*Number(i>=size*size/2)]++
  }
  assert(counts.every(x=>x>0),'bone rim missing in a quadrant')
  return {size,pixelsAtLeast3To1:counts.reduce((a,b)=>a+b),quadrants:counts}
 })
 const W=1250,H=710
 const sheet=canvas(W,H,g=>{
  const txt=(name,x,y,h,fill=paper,align='center')=>label(g,name,x,y,h,h>17?'heading':'body',fill,align)
  rect(g,0,0,W,H,0,ink)
  txt('驿站不慌    /    超级云仓',29,39,26,paper,'left')
  txt('B06d    ·    骨头深边与跨主题口粮',W-29,39,19,gold,'right')
  rect(g,29,74,W-58,1,0,'#495273')
  g.imageSmoothingEnabled=false
  for(const [i,k] of ['bone','catfood','kibble','catcan'].entries()){
   const x=139+270*i+(i>=2?22:0)
   txt((i<2?'云仓    ·    ':'夜市    ·    ')+names[k],x+128,110,21,gold)
   for(const [j,n]of [16,18].entries()){
    const y=140+240*j,v=images[k][n],w=n*6
    if(!i){
     txt(n+' px',73,y+45,22)
     txt('原大',73,y+116,18)
     txt('放大 6 倍',73,y+147,16)
    }
    rect(g,x,y,256,225,13,paper)
    for(const [m,p]of [v.raw,v.gray,v.mask].entries())g.drawImage(p,x+83+m*45-n/2,y+28-n/2)
    for(const [m,p]of [v.gray,v.mask].entries())g.drawImage(p,x+68+120*m-w/2,y+115-w/2,w,w)
    txt('灰阶',x+68,y+196,17,ink)
    txt('剪影',x+188,y+196,17,ink)
   }
  }
  txt('上排为手机分件的彩色、灰阶与剪影原大。下排从同一小图逐像素放大，剪影以 Alpha ≥ 128 为界。',30,659,18,paper,'left')
 })
 out('compare.png',sheet.toBuffer('image/png'))
 out('compare.json',JSON.stringify({source:'mobile',backing:paper,maskAlpha:128,boneContrast,tests},null,2)+'\n')
 console.log(tests.length,'pairs',tests.filter(t=>['catfood,kibble','catfood,catcan'].includes(t.keys.join())),boneContrast)
}
run().catch(e=>{console.error(e);process.exitCode=1})
