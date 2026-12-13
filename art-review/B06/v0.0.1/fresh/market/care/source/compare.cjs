'use strict'
// Compare the two pilot items with the new ones. All positions use the same
// 144 px mobile texture, also at the smallest expected in-rack size.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {src,out}=require('./build.cjs')
const {canvas,rect,center,label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const categories=[
 ['医药',['capsule','胶囊'],['bandage','创可贴'],['thermometer','体温计'],['potion','药剂']],
 ['鲜花',['rose','玫瑰'],['sunflower','向日葵'],['tulip','郁金香'],['bouquet','花束']]
]
const milk='#fffcf4',green='#14312c',mint='#9ce7c8',gold='#ffe294'
const title=(g,text,x,y,n,col=milk,side='left',w=850)=>label(g,text,x,y,n,n>=20?'heading':'body',col,side,w)
function sample(img,n){
 const col=canvas(n,n,g=>g.drawImage(img,0,0,n,n))
 const g=col.getContext('2d'),f=g.getImageData(0,0,n,n),p=f.data
 const mask=[],luma=[]
 for(let i=0;i<p.length;i+=4){
  const y=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2]
  p[i]=p[i+1]=p[i+2]=y
  mask.push(p[i+3]>=128)
  luma.push(252+(y-252)*p[i+3]/255)
 }
 const gray=canvas(n,n,c=>c.putImageData(f,0,0))
 for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=32
 const shape=canvas(n,n,c=>c.putImageData(f,0,0))
 return {col,gray,shape,mask,luma}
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
 const comparisons=[],w=1100,h=930
 const c=canvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,green)
 title(g,'驿站不慌    /    同类商品对照',26,42,27)
 title(g,'B06b    ·    六件新稿与两件先导',1075,42,17,mint,'right')
 title(g,'取 144 px 手机分件。原大行按 100% 查看，轮廓行将 18 px 剪影放大 4 倍。',26,84,16)
 for(const [j,[heading,...items]] of categories.entries()){
  const y=117+j*405
  title(g,heading,24,y+30,22,gold)
  const examples=[]
  for(const [i,[key,word]]of items.entries()){
   const pilot=['capsule','bouquet'].includes(key)
   const path=(pilot?'../../goods/':'')+'mobile/'+key+'.png'
   const pic=await loadImage(fs.readFileSync(src(path)))
   assert.equal(pic.width,144)
   const s16=sample(pic,16),s18=sample(pic,18)
   for(const prev of examples)comparisons.push({pair:[prev.key,key],at16:compare(s16,prev.s16),at18:compare(s18,prev.s18)})
   examples.push({key,s16,s18})
   const x=270+i*230
   title(g,word+(pilot?'  ·  先导':''),x,y+30,20,pilot?gold:mint,'center',212)
   rect(g,x-109,y+59,218,145,12,milk)
   center(g,pic,x,y+131,124)
   rect(g,x-109,y+212,218,51,11,milk)
   rect(g,x-109,y+271,218,100,11,milk)
   g.save();g.imageSmoothingEnabled=false
   for(const [a,s]of [s16.col,s18.col,s16.gray,s18.gray].entries())center(g,s,x-75+a*50,y+238,s.width)
   center(g,s18.shape,x,y+321,72)
   g.restore()
  }
  title(g,'主图',26,y+132,18)
  title(g,'原大与灰阶',26,y+228,17)
  title(g,'16 / 18 px',26,y+250,15,mint)
  title(g,'轮廓放大',26,y+322,18)
 }
 assert.equal(comparisons.length,12)
 out('compare.png',c.toBuffer('image/png'))
 out('comparisons.json',JSON.stringify({source:'144 px mobile',threshold:128,comparisons},null,2)+'\n')
 console.log('12 pairs:',...['at16','at18'].map(k=>Math.min(...comparisons.map(c=>c[k].distinctFraction))))
}
run().catch(e=>{console.error(e);process.exitCode=1})
