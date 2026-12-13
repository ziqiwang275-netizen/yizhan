'use strict'
// Read today's six inserts and the two earlier masters from disk, using only their 144px phone PNGs.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out}=require('./build.cjs')
const labels={lobster:'龙虾',fish:'鲜鱼',steak:'牛排',strawberry:'草莓',milk_tea:'奶茶',coffee:'咖啡',juice:'果汁',tea:'茗茶'}
const order=Object.keys(labels),white='#fffcf4',dark='#14312c'
function small(p,n){
 const c=canvas(n,n,g=>g.drawImage(p,0,0,n,n)),g=c.getContext('2d')
 const frame=g.getImageData(0,0,n,n),v=frame.data
 const raw=new Uint8Array(n*n)
 const gray=canvas(n,n),mask=canvas(n,n)
 for(let i=0;i<v.length;i+=4){
  raw[i/4]=v[i+3]>=128?1:0
  const light=.2126*v[i]+.7152*v[i+1]+.0722*v[i+2]
  v[i]=v[i+1]=v[i+2]=light
 }
 gray.getContext('2d').putImageData(frame,0,0)
 for(let i=0;i<v.length;i+=4)v[i]=v[i+1]=v[i+2]=32
 mask.getContext('2d').putImageData(frame,0,0)
 return {c,gray,mask,raw}
}
async function run(){
 const images={}
 for(const k of order){
  const path=(k==='fish'||k==='milk_tea'?'../../goods/':'')+'mobile/'+k+'.png'
  const p=await loadImage(fs.readFileSync(src(path)))
  assert.equal(p.width,144);assert.equal(p.height,144)
  images[k]=[small(p,16),small(p,18)]
 }
 const tests=[]
 for(const [index,size]of [16,18].entries()){
  for(let i=0;i<order.length;i++)for(let j=i+1;j<order.length;j++){
   const keys=[order[i],order[j]],a=images[keys[0]][index].raw,b=images[keys[1]][index].raw
   let distinct=0,area=0
   for(let n=0;n<a.length;n++){
    distinct+=a[n]^b[n];area+=a[n]|b[n]
   }
   assert(distinct>0,'duplicated silhouette '+keys.join(' vs '))
   tests.push({size,keys,distinct,union:area})
  }
 }
 const sheet=canvas(1270,595,g=>{
  const text=(word,x,y,h,color=white,align='center')=>label(g,word,x,y,h,h>16?'heading':'body',color,align)
  rect(g,0,0,1270,595,0,dark)
  text('驿站不慌    /    两类单品对照',25,42,27,white,'left')
  text('B06b    ·    先导鲜鱼、奶茶与新增六件',1245,42,18,'#b5d4c8','right')
  g.imageSmoothingEnabled=false
  for(const [group,name]of ['生鲜','饮品'].entries()){
   const y=84+group*237
   text(name,25,y+22,21,'#ffe294','left')
   text('16 px   ·   18 px',25,y+109,16,white,'left')
   text('原大',25,y+157,16,'#b5d4c8','left')
   for(let j=0;j<4;j++){
    const k=order[j+group*4],x=174+j*270,p=images[k]
    text(labels[k],x+130,y+21,21,'#9ce7c8')
    rect(g,x,y+50,260,141,12,white)
    for(let s=0;s<2;s++){
     const {c,gray,mask}=p[s],py=y+(s?99:73)
     for(const [col,img] of [c,gray,mask].entries())g.drawImage(img,x+26+col*39,py)
    }
    g.drawImage(p[1].mask,x+136,y+68,108,108)
   }
  }
  text('左侧每行依次为彩色、灰阶与剪影。右侧将 18 px 剪影按像素放大 6 倍。',25,555,17,'#b5d4c8','left')
 })
 out('compare.png',sheet.toBuffer('image/png'))
 out('compare.json',JSON.stringify({scope:'Offline silhouette tests at threshold alpha >= 128',tests},null,2)+'\n')
 console.log(tests.length,'pairs')
 for(const size of [16,18])console.log(tests.filter(t=>t.size===size).sort((a,b)=>a.distinct-b.distinct)[0])
}
run().catch(e=>{console.error(e);process.exitCode=1})
