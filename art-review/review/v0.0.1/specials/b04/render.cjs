'use strict'
const {assert,createCanvas,loadImage,get,local,windows,bytes,b11,prefix,fs}=require('./common.cjs')
const {engine}=require('./runtime.cjs')
require('./draw.js')
const draw=globalThis.DispatchArt,m=get('manifest'),scenes=get('scenes'),files={},plates={}
const reference=engine(b11.code),candidate=engine(bytes('effects.js').toString())
const source=e=>prefix('B04')+(e.group==='first'?'':'pressure/')+'plates/'+(e.o.key||e.window)+'.webp'
const entry=(n,i)=>m.entries.find(e=>e.window===windows[i]&&e.group===scenes[n].group)
async function load(){
 for(const f of Object.keys(m.textures))files[f]=await loadImage(local(f))
 for(const e of m.entries)plates[source(e)]=await loadImage(local(source(e)))
}
function frame(n,i,scale=1,opt={}){
 const e=entry(n,i),c=createCanvas(e.W*scale,e.H*scale),g=c.getContext('2d')
 g.scale(scale,scale)
 const stats=draw.render(opt.old?reference:candidate,m,files,e,n,opt.ms??scenes[n].ms,!!opt.low,g,opt.hide,opt.old?plates[source(e)]:null)
 c.stats=stats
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
module.exports={load,frame,entry,draw,m,scenes,files,source,diff,candidate,reference}
