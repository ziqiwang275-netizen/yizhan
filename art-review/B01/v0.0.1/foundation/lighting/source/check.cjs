// Read back exports, not in-memory canvases. No disk writes.
const {dir, names, png, surface} = require('./parts.cjs')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const {loadImage} = require('@napi-rs/canvas')
const sizes = {
  counter:[864,144], counter_top:[864,100], counter_lip:[864,44],
  contact:[512,96], hover:[512,128], rim:[512,64], vignette:[512,512],
  day:[1170,720], night:[1170,720], proof:[1440,1440], mobile:[736,384]
}
async function main() {
  const d={}
  let rgba=0,bytes=0
  for (const [key,[w,h]] of Object.entries(sizes)) {
    const part=names.includes(key)
    const file=part ? png(key) : path.join(dir,key+'.png')
    const img=await loadImage(file)
    assert.deepEqual([img.width,img.height],[w,h])
    const b=Buffer.from(surface(w,h,g=>{
      g.imageSmoothingEnabled=false
      g.drawImage(img,0,0)
    }).getContext('2d').getImageData(0,0,w,h).data)
    d[key]=b
    const n=fs.statSync(file).size
    if (part) { rgba+=b.length; bytes+=n }
    const foot=['contact','hover','rim'].includes(key)
    let x0=w,y0=h,x1=0,y1=0, peak=0
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const p=b[4*(y*w+x)+3]
      peak = Math.max(peak,p)
      if(foot && (x===0||y===0||x===w-1||y===h-1)) assert.equal(p,0)
      if(!foot && key!=='vignette') assert.equal(p,255)
      if(p>=8) {x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y)}
    }
    if(key==='vignette') assert.equal(b[4*(256*512+256)+3],0)
    if(foot) assert.ok(peak>70 && peak<200)
    console.log(key,n,'bytes',w,h,'margins',[x0,y0,w-1-x1,h-1-y1],'peak alpha',peak)
  }
  for(let y=0;y<144;y++) for(let i=0;i<4;i++) {
    const l=4*y*864+i
    assert.equal(d.counter[l],d.counter[l+4*863])
  }
  assert.equal(Buffer.compare(d.counter,Buffer.concat([d.counter_top,d.counter_lip])),0)
  // A 210x147 crop across the cream label, border, and the region letter.
  for(let y=438;y<585;y++) for(let x=831;x<1041;x++) for(let i=0;i<4;i++){
    const p=4*(y*1170+x)+i
    assert.equal(d.day[p],d.night[p])
  }
  const light=(b,x,y)=>{
    const i=4*(y*1170+x)
    return .2126*b[i]+.7152*b[i+1]+.0722*b[i+2]
  }
  assert.ok(light(d.day,116,55) > light(d.night,116,55)+55)
  const largest=['counter','contact','hover','rim','vignette'].reduce((n,k)=>n+d[k].length,0)
  console.log('Checks OK.',{allByteSize:bytes,allDecoded:rgba,assembledDecoded:largest})
}
main().catch(e=>{console.error(e);process.exitCode=1})
