'use strict'
// Inspect the smallest rack and a typical larger parcel side by side.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out}=require('./build.cjs')
const {names}=require('./design.cjs')
const rows=['lipstick','lotion','compact','headset','nails','phone','camera','laptop']
function tiny(img,n){
 const c=canvas(n,n,g=>g.drawImage(img,0,0,n,n))
 const g=c.getContext('2d'),f=g.getImageData(0,0,n,n),p=f.data
 const mask=[],luma=[]
 for(let i=0;i<p.length;i+=4){
  const y=.213*p[i]+.715*p[i+1]+.072*p[i+2]
  p[i]=p[i+1]=p[i+2]=y
  mask.push(p[i+3]>=128)
  luma.push(252+(y-252)*p[i+3]/255)
 }
 const gray=canvas(n,n,c=>c.putImageData(f,0,0))
 for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=32
 const shape=canvas(n,n,c=>c.putImageData(f,0,0))
 return {c,gray,shape,mask,luma}
}
function compare(a,b){
 let union=0,unique=0,diff=0
 for(let i=0;i<a.mask.length;i++){
  union+=Number(a.mask[i]||b.mask[i])
  unique+=Number(a.mask[i]!==b.mask[i])
  diff+=Math.abs(a.luma[i]-b.luma[i])
 }
 assert(union>0&&unique>0&&diff>0)
 return {unique,union,distinctFraction:+(unique/union).toFixed(3),grayMAE:+(diff/a.mask.length).toFixed(3)}
}
async function run(){
 const comparisons=[],seen=[],board=canvas(1000,969),g=board.getContext('2d')
 const title=(s,x,y,n=17,col='#9ce7c8',a='center')=>label(g,s,x,y,n,n>=20?'heading':'body',col,a,920)
 rect(g,0,0,1000,969,0,'#14312c')
 title('驿站不慌    /    夜市单品试读',26,41,27,'#fffdf4','left')
 title('B06c    ·    每行左侧按 100% 查看',973,41,17,'#9ce7c8','right')
 for(const [x,name]of [[262,'16 px 原大'],[453,'24 px 原大'],[676,'16 px 放大 5 倍'],[877,'24 px 放大 3 倍']])title(name,x,94)
 for(const [j,key]of rows.entries()){
  const img=await loadImage(fs.readFileSync(src('mobile/'+key+'.png')))
  const a=tiny(img,16),b=tiny(img,24)
  for(const s of seen)comparisons.push({pair:[s.key,key],at16:compare(a,s.a),at24:compare(b,s.b)})
  seen.push({key,a,b})
  const y=173+104*j
  title(names[key],70,y,21,j%2?'#9ce7c8':'#fffdf4')
  rect(g,145,y-46,830,92,10,'#fffcf4')
  g.save();g.imageSmoothingEnabled=false
  for(const [small,n,x,mag,right]of [[a,16,262,80,676],[b,24,453,72,877]]){
   for(const [i,pic] of [small.c,small.gray,small.shape].entries())g.drawImage(pic,x+(i-1)*49-n/2,y-n/2,n,n)
   g.drawImage(small.c,right-mag-6,y-mag/2,mag,mag)
   g.drawImage(small.shape,right+6,y-mag/2,mag,mag)
  }
  g.restore()
 }
 assert.equal(comparisons.length,28)
 out('compare.png',board.toBuffer('image/png'))
 out('comparisons.json',JSON.stringify({source:'144 px mobile',threshold:128,comparisons},null,2)+'\n')
 console.log(comparisons.filter(r=>r.pair.includes('lipstick')&&r.pair.includes('lotion')||r.pair.includes('compact')&&r.pair.includes('headset')))
}
run().catch(e=>{console.error(e);process.exitCode=1})
