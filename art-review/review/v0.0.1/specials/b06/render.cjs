'use strict'
const {assert,createCanvas,loadImage,get,local,windows,original,groups,refs}=require('./common.cjs')
const m=get('manifest'),scenes=get('scenes'),files={}
globalThis.DispatchGallery=m;globalThis.makeSceneCanvas=createCanvas
require('./effects.js');require('./draw.js')
const draw=globalThis.DispatchArt,candidate=globalThis.StationEngines
const reference=Object.fromEntries(Object.keys(groups).map(k=>[k,original(k).fx]))
function entry(n,i){
 const s=scenes[n]
 return m.entries.find(e=>e.window===windows[i]&&e.group===s.group&&e.family===s.family)
}
async function load(originals=false){
 for(const f of [...Object.keys(m.textures),...(originals?refs.map(r=>r[1]):[])])files[f]=await loadImage(local(f))
}
function frame(n,i,scale=1,opt={}){
 const e=entry(n,i),c=createCanvas(e.W*scale,e.H*scale),g=c.getContext('2d'),s=scenes[n]
 g.scale(scale,scale)
 c.stats=draw.render(opt.old?reference:candidate,m,files,e,s,opt.ms??s.ms,!!opt.low,g,opt)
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

module.exports={load,frame,entry,draw,m,scenes,files,diff,candidate,reference}
