// PLAY-11. Split the supplied B03 stamp and keep a registration common to both views.
'use strict'
const fs=require('node:fs'), path=require('node:path')
const assert=require('node:assert/strict')
const { createCanvas, loadImage }=require('@napi-rs/canvas')
const dir=path.resolve(__dirname,'..'), b01=path.resolve(dir,'../../../B01/v0.0.1/foundation')
const parent=path.resolve(dir,'../props')
const view=(w,h,draw)=>{
  const c=createCanvas(w,h), g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  if(draw)draw(g)
  return c
}
const write=(name,c)=>fs.writeFileSync(path.join(dir,name+'.png'),c.toBuffer('image/png'))
const scan=c=>c.getContext('2d').getImageData(0,0,c.width,c.height)
const fromPixels=d=>view(d.width,d.height,g=>g.putImageData(d,0,0))
const crop=(source,x,y,w,h)=>view(w,h,g=>{g.imageSmoothingEnabled=false;g.drawImage(source,-x,-y)})

// Split on the red/wood contact. The rim is straight above row 215 and curved below.
// The wood behind the handle continues the texture just below its foot.
function separate(front) {
  const {width:w,height:h}=front
  assert.deepEqual([w,h],[294,424])
  const src=scan(crop(front,0,0,w,h)), a=scan(view(w,h)), b=scan(view(w,h))
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const n=4*(y*w+x), alpha=src.data[n+3]
    if(alpha<=4)continue
    const isKnob=y<214 || (y===214 && x>=95 && x<=208) ||
      (y>=215 && y<233 && x>=94 && x<210 && src.data[n]-src.data[n+1]>86)
    const d=isKnob?a.data:b.data
    d.set(src.data.subarray(n,n+4),n)
    if(alpha>250) d[n+3]=255
    if(!isKnob || y<215) continue
    const source=4*((y+22)*w+x)
    const l=4*(y*w+92), r=4*(y*w+211)
    const t=(x-92)/119
    for(let k=0;k<3;k++) {
      const grain=src.data[source+k]-src.data[source+4+k]
      b.data[n+k]=(1-t)*src.data[l+k]+t*src.data[r+k]-5*Math.sin(t*Math.PI)+grain*.45
    }
    b.data[n+3]=255
  }
  return {
    handle:crop(fromPixels(a),62,0,184,234),
    block:crop(fromPixels(b),0,212,294,212)
  }
}

function imprint(mask) {
  // Keep the B01 paw proportions. Place the brown keyline inside the silhouette
  // to keep all four toes legible when the flash is reduced to mobile size.
  const {width:w,height:h}=mask
  const frame=crop(mask,0,0,w,h), source=scan(frame)
  const data=source.data, alpha=data.filter((_,i)=>i%4===3)
  const outline=[105,72,56], fill=[247,213,107]
  const kernel=[]
  for(let dx=-6;dx<=6;dx++) for(let dy=-6;dy<=6;dy++) {
    if(dx*dx+dy*dy<=36)kernel.push(dx+dy*w)
  }
  for(let i=0;i<w*h;i++) {
    if(!alpha[i])continue
    let inside=255
    for(const d of kernel)inside=Math.min(inside,alpha[i+d]||0)
    for(let j=0;j<3;j++)data[4*i+j]=outline[j]+(fill[j]-outline[j])*inside/255
  }
  return fromPixels(source)
}

function check(front,handle,block) {
  const {width:w,height:h}=front
  const before=scan(crop(front,0,0,w,h)).data
  const after=scan(view(w,h,g=>{g.imageSmoothingEnabled=false;g.drawImage(block,0,212); g.drawImage(handle,62,0)})).data
  let n=0, delta=0, gaps=0
  for(let i=0;i<before.length;i+=4) {
    if(before[i+3]<128)continue
    n++
    if(after[i+3]<128)gaps++
    for(let j=0;j<3;j++) delta+=Math.abs(before[i+j]-after[i+j])
  }
  assert.equal(gaps,0)
  assert(delta/(n*3)<.3)
  console.log('stamp registration', {solidPixels:n, gaps, meanRGBDelta:delta/(n*3)})
}

async function build() {
  const [front, sole, paw, shadow]=await Promise.all([
    loadImage(path.join(parent,'stamp.png')),loadImage(path.join(parent,'sole.png')),
    loadImage(path.join(b01,'png/paw_mask.png')),loadImage(path.join(b01,'lighting/png/contact.png'))
  ])
  assert.deepEqual([sole.width,sole.height],[336,345])
  const {handle,block}=separate(front)
  check(front,handle,block)
  write('stamp_handle',handle)
  write('stamp_block',block)
  write('stamp_imprint',imprint(paw))
  write('stamp_shadow',view(384,72,g=>g.drawImage(shadow,0,0,384,72)))
  console.log('handle',handle.width,handle.height,'block',block.width,block.height,'imprint',paw.width,paw.height)
}
build().catch(e=>{console.error(e);process.exitCode=1})
