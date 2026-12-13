'use strict'
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label,center}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out,entries}=require('./build.cjs')
async function pilot(){
 const selected=entries.filter(e=>['n_box','s_china','w_fish'].includes(e.id))
 const c=canvas(1000,490),g=c.getContext('2d')
 rect(g,0,0,1000,490,0,'#4c3936')
 for(const [i,e] of selected.entries()){
  const x=180+320*i
  rect(g,x-150,20,300,450,24,'#fff3de')
  const read=d=>loadImage(src(d+'/'+e.id+'.png'))
  const [pic,card,lock]=await Promise.all(['detail','card','lock'].map(read))
  label(g,e.index+'   '+e.name,x,58,21)
  center(g,pic,x,204,256)
  rect(g,x-134,349,268,102,15,'#fffcf5')
  for(const [i,n]of [32,48,48,64].entries()){
   center(g,i===2?lock:card,x+[-100,-43,26,95][i],389,n)
   label(g,i===2?'48 锁定':n+' px',x+[-100,-43,26,95][i],437,14,'meta','#6e4937')
  }
 }
 out('pilot.png',c.toBuffer('image/png'))
}
if(require.main===module)pilot().catch(e=>{console.error(e);process.exitCode=1})
module.exports={pilot}
