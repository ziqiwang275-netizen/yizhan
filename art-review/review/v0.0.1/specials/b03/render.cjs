'use strict'
const {assert,createCanvas,loadImage,get,local,windows}=require('./common.cjs')
const draw=require('./draw.js')
require('./gallery.js');require('./cues.js')
const q=globalThis.SortGallery,d=get('delivery'),files={}
async function load(){
 for(const f of Object.keys(d.assets))files[f]=await loadImage(local(f))
}
function view(n,i){return draw.bind(q,n,i,files)}
function frame(n,i,scale=1,opt={}){
 const v=view(n,i),{e}=v,c=createCanvas(scale*e.W,scale*e.H),g=c.getContext('2d')
 g.scale(scale,scale);v.render(g,opt)
 return c
}
function diff(a,b){
 const left=Buffer.from(a.data()),right=Buffer.from(b.data())
 assert.equal(left.length,right.length)
 let sum=0,max=0,changed=0,alpha=0,offset=0
 for(let i=0;i<left.length;i+=4){
  if(left[i+3]!==right[i+3])alpha++
  if(left.readUInt32LE(i)===right.readUInt32LE(i))continue
  changed++
  for(let j=i;j<i+3;j++){
   const v=Math.abs(left[j]-right[j])
   sum+=v;if(v>max){max=v;offset=i/4}
  }
 }
 return {mae:+(sum/(left.length*.75)).toFixed(5),max,changed,alpha,peak:max?[offset%a.width,Math.floor(offset/a.width)]:null}
}


function original(e,hero=true){return loadImage(local(hero?e.source.replace('/plates/','/hd/'):e.source))}
module.exports={q,d,draw,files,load,view,frame,diff,original}
