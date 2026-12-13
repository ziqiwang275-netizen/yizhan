'use strict'
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const api=require('../shift.js')
const root=path.resolve(__dirname,'..')
async function images(){
  const a={}
  for(const [name,file] of Object.entries(api.files))a[name]=await loadImage(path.join(root,file))
  return a
}
// Two flood fills. Disconnected opaque islands and enclosed transparent holes
// both indicate seams. Keep four-connected exterior pixels and diagonal foreground.
function measure(c,alpha=128){
  const W=c.width,H=c.height
  const px=c.getContext('2d').getImageData(0,0,W,H).data
  const map=new Uint8Array(W*H),queue=new Int32Array(W*H)
  let left=W,top=H,right=0,bottom=0,first=-1
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x
    if(px[i*4+3]<alpha)continue
    if(first<0)first=i
    map[i]=1
    left=Math.min(x,left);top=Math.min(y,top)
    right=Math.max(x,right);bottom=Math.max(y,bottom)
  }
  function flood(start,from,to){
    queue[0]=start;map[start]=to
    let n=1
    const visit=j=>{if(map[j]===from){map[j]=to;queue[n++]=j}}
    for(let i=0;i<n;i++){
      const at=queue[i],x=at%W
      if(x>0)visit(at-1)
      if(x<W-1)visit(at+1)
      visit(at-W);visit(at+W)
      if(from===1){
        if(x>0){visit(at-W-1);visit(at+W-1)}
        if(x<W-1){visit(at-W+1);visit(at+W+1)}
      }
    }
  }
  flood(0,0,2)
  if(first>=0)flood(first,1,3)
  const holes=[],loose=[]
  for(let i=0;i<W*H;i++)if(map[i]<2)(map[i]?loose:holes).push(i)
  return {left,top,right,bottom,holes:holes.length,loose:loose.length,firstHole:holes.length?[holes[0]%W,Math.floor(holes[0]/W)]:null}
}
function frame(a,opt,{W,H,w=W-16,h=H-16}){
  const c=createCanvas(W,H),g=c.getContext('2d')
  api.draw(g,a,{x:W/2,bottom:H-8,w,h,...opt})
  return c
}
module.exports={images,measure,frame,root}
