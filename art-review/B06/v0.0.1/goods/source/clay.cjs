'use strict'
// Original B06a clay miniatures. Coordinates use a 256-unit square.
// Depth is baked from each component's silhouette in the same light as B05.
const {Path2D}=require('@napi-rs/canvas')
const {canvas}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {min,max,sqrt,hypot,exp,PI}=Math
const scale=2,size=256*scale
const sheet=fn=>canvas(size,size,fn)
const unit=v=>max(0,min(1,v))
const path=d=>g=>g.fill(new Path2D(d))
const line=(d,w)=>g=>{g.lineWidth=w;g.stroke(new Path2D(d))}
function box(x,y,w,h,r){return g=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}}
function oval(cx,cy,x,y,angle=0){return g=>{g.beginPath();g.ellipse(cx,cy,x,y,angle,0,PI*2);g.fill()}}
function around(x,y,theta,p){return g=>{g.save();g.translate(x,y);g.rotate(theta);shape(g,p);g.restore()}}
function shape(g,p){
 if(typeof p==='string')path(p)(g)
 else if(Array.isArray(p))p.forEach(v=>shape(g,v))
 else p(g)
}
const rgb=h=>[0,2,4].map(j=>parseInt(h.slice(j,j+2),16))
function mould(geometry,r,palette,form=0){
 const mask=sheet(g=>{
  g.fillStyle=g.strokeStyle='white';g.lineJoin=g.lineCap='round';g.scale(scale,scale)
  shape(g,geometry)
 })
 const w=size,n=w*w,ctx=mask.getContext('2d')
 const img=ctx.getImageData(0,0,w,w),p=img.data,D=new Float32Array(n)
 let x0=w,y0=w,x1=0,y1=0
 for(let i=0;i<n;i++)if(p[i*4+3]){
  const x=i%w,y=i/w|0
  x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
  D[i]=w
 }
 for(const d of [1,-1]){
  for(let y=0;y<=y1-y0;y++)for(let x=0;x<=x1-x0;x++){
   const i=(d>0?y+y0:y1-y)*w+(d>0?x+x0:x1-x),prev=i-d*w
   if(D[i])D[i]=min(D[i],D[prev]+1,D[i-d]+1,D[prev-1]+Math.SQRT2,D[prev+1]+Math.SQRT2)
  }
 }
 const [light,body,dark]=palette.split(' ').map(rgb)
 const R=r*scale
 let seed=6667
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const i=y*w+x,d=D[i]
  if(!d)continue
  const u=(x-x0)/(x1-x0),v=(y-y0)/(y1-y0)
  const dx=D[i+3]-D[i-3],dy=D[i+3*w]-D[i-3*w]
  const face=(.48*dx+.88*dy)/max(1,hypot(dx,dy))
  const a=unit(1-d/R),b=sqrt(max(0,1-a*a))
  const spec=exp(-(((a-.58)*4.5)**2))*.33*max(0,face)
  const along=.72*v+.28*u
  const center=.25*form*(1-4*(u-.38)**2)
  const intensity=1.15*(.49-along)+center+.65*a*face-.69*(1-b)+spec
  const glow=unit(intensity),shade=unit(-intensity)
  const grain=(rand()+rand()-1)*8
  for(let k=0;k<3;k++)p[i*4+k]=body[k]*(1-glow-shade)+dark[k]*shade+light[k]*glow+grain
 }
 ctx.resetTransform()
 ctx.putImageData(img,0,0)
 return mask
}
// Contact shadows are clipped to earlier pieces. No invisible rectangle or
// prepainted ground shadow is included in the finished label.
function model(){
 const layers=[],merged=sheet(),under=merged.getContext('2d')
 function layer(name,geometry,r,paint,depth=0,curve=0){
  const face=mould(geometry,r,paint,curve)
  const layer=sheet(g=>{
   if(depth>0){
    g.shadowColor='#35153270';g.shadowOffsetY=depth*scale;g.shadowOffsetX=depth*.4*scale
    g.shadowBlur=depth*1.6*scale;g.drawImage(face,0,0)
    g.shadowColor='transparent';g.globalCompositeOperation='destination-in';g.drawImage(merged,0,0)
    g.globalCompositeOperation='source-over'
   }
   g.drawImage(face,0,0)
  })
  layers.push([name,layer]);under.drawImage(layer,0,0)
 }
 return {layer,merged,layers}
}
module.exports={model,size,box,line,oval,around}
