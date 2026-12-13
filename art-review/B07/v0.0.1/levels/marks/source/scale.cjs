'use strict'
// Additional logical-size checks for level cards, independent from the B06
// 16–32px label test. No UI, text or hit target is baked into the three stamps.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,label,rect}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out}=require('./build.cjs')
const {names}=require('./design.cjs')
const widths=[24,28,32,38]
const backing={flag:'#FFF3DD',lock:'#D8E3EB',crown:'#FFF0BC'}
const alpha=(bytes,n,x,y)=>bytes[4*(x+y*n)+3]
function lum(bytes,n,x,y){
 const j=(x+y*n)*4
 return [.2126,.7152,.0722].reduce((s,k,a)=>{
  const v=bytes[j+a]/255
  return s+k*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 },0)
}
function render(pic,n,key){
 const c=canvas(n,n,g=>g.drawImage(pic,0,0,n,n)),g=c.getContext('2d')
 const frame=g.getImageData(0,0,n,n),a=frame.data
 let covered=0
 for(let i=0;i<a.length;i+=4)if(a[i+3]>=128)covered++
 const sample={key,n,covered}
 if(key==='lock'){
  const x=n/2,y=Math.round(.59*n),hole=lum(a,n,x,y)
  const ring=Math.max(...Array.from({length:Math.ceil(n*.2)},(_,i)=>lum(a,n,x+i,y)))
  assert(alpha(a,n,x,y)>245)
  assert(alpha(a,n,x,Math.round(.29*n))<64,'arch opening')
  sample.keyholeContrast=+((ring+.05)/(hole+.05)).toFixed(2)
  assert(sample.keyholeContrast>=3,JSON.stringify(sample))
 }
 for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=.213*a[i]+.715*a[i+1]+.072*a[i+2]
 const gray=canvas(n,n,q=>q.putImageData(frame,0,0))
 for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=32
 const shape=canvas(n,n,q=>q.putImageData(frame,0,0))
 return {sample,c,gray,shape}
}
async function run(){
 const board=canvas(928,512),g=board.getContext('2d'),inspect=[]
 const title=(s,x,y,n=18,col='#9ce7c8',a='center')=>label(g,s,x,y,n,n>=20?'heading':'body',col,a,880)
 rect(g,0,0,928,512,0,'#14312c')
 title('驿站不慌    /    选关标识',24,42,26,'#fffdf4','left')
 title('B07    ·    FLOW-02    /    以 100% 查看',903,42,17,'#9ce7c8','right')
 for(const [j,n]of widths.entries())title(n+' px',238+j*188,100)
 g.imageSmoothingEnabled=false
 for(const [i,key]of Object.keys(names).entries()){
  const y=173+i*113
  title(names[key],69,y,22,'#ffe294')
  const pic=await loadImage(fs.readFileSync(src('mobile/'+key+'.png')))
  for(const [j,n]of widths.entries()){
   const x=238+j*188
   rect(g,x-90,y-49,180,98,12,backing[key])
   const {sample,c,gray,shape}=render(pic,n,key)
   for(const [a,icon]of [c,gray,shape].entries())g.drawImage(icon,x+(a-1)*55-n/2,y-n/2)
   inspect.push(sample)
  }
 }
 title('每组依次为彩色、灰阶和剪影。锁梁内侧保留空隙，深色锁孔用浅色内沿分隔。',24,477,16,'#d6e3df','left')
 out('scale.png',board.toBuffer('image/png'))
 out('scale.json',JSON.stringify({backing,inspect},null,2)+'\n')
 console.log('Lock keyhole contrast',inspect.filter(s=>s.key==='lock').map(s=>s.keyholeContrast))
}
module.exports={run}
