// Rebuild the pose sheet and check a full loop. No browser or server is required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const dir=path.resolve(__dirname,'..')
const idle=require('../idle.js')
const a={}
const sheet=createCanvas(1420,1110)
const g=sheet.getContext('2d')
function text(s,x,y,size,color='#35251f',weight=600){
  g.font=weight+' '+size+'px "Microsoft YaHei","Noto Sans SC",sans-serif'
  g.fillStyle=color
  g.fillText(s,x,y)
}
function card(x,y,w,h,color){
  g.fillStyle=color
  g.beginPath()
  g.roundRect(x,y,w,h,24)
  g.fill()
}
function pose(t,r=false,w=1000) {
  const canvas=createCanvas(w,w*.9)
  const c=canvas.getContext('2d')
  c.imageSmoothingQuality='high'
  idle.draw(c,a,0,0,w,t,r)
  return canvas
}
function read(c) {
  return c.getContext('2d').getImageData(0,0,c.width,c.height).data
}
function bounds(c){
  const d=read(c)
  let l=c.width,u=c.height,r=0,b=0
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++) {
    if(d[(y*c.width+x)*4+3]<8)continue
    l=Math.min(x,l); u=Math.min(y,u);r=Math.max(x,r);b=Math.max(y,b)
  }
  return [l,u,r+1,b+1]
}
function inspect(t) {
  const g=pose(t).getContext('2d')
  const boundsOf=(x,y,w,h,visible)=>{
    let l=w,u=h,r=-1,b=-1
    const data=g.getImageData(x,y,w,h).data
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const p=(i+w*j)*4
      if(!visible(data[p],data[p+1],data[p+3]))continue
      l=Math.min(l,i);u=Math.min(u,j);r=Math.max(r,i);b=Math.max(b,j)
    }
    assert(r>=l&&b>=u,'missing pose region at '+t)
    return {left:x+l,bottom:y+b,height:b-u+1,width:r-l+1}
  }
  const dark=(r,g,a)=>r<95&&g<66&&a>240
  const solid=(r,g,a)=>a>232
  return {
    t,
    eyes:[boundsOf(370,241,86,105,dark),boundsOf(574,214,85,107,dark)],
    tail:boundsOf(130,525,94,275,solid),
    shadow:boundsOf(278,852,480,24,(r,g,a)=>a>25),
    pivot:boundsOf(364,794,12,72,solid),
    raised:boundsOf(594,794,22,72,solid)
  }
}
function checkActing(){
  const [rest,tilted,landed,settled,curl,returning]=[0,6.995,7.41,7.47,7.62,8.2].map(inspect)
  const blinks=[1.91,5.57,8.88].map(inspect)
  for(const blink of blinks)for(const eye of blink.eyes){
    assert(eye.height<=20&&eye.width>=44,'eyelid missing or doubled')
  }
  for(const eye of rest.eyes)assert(eye.height>=45)
  const lead=idle.sample(6.13)
  assert(lead.look>0&&lead.headDip===0&&lead.grip===0)
  assert(Math.abs(tilted.pivot.bottom-rest.pivot.bottom)<=1)
  assert(rest.raised.bottom-tilted.raised.bottom>=12)
  assert(tilted.shadow.width<rest.shadow.width*.8)
  assert(tilted.shadow.left<rest.shadow.left)
  for(const frame of [landed,settled,curl,returning]){
    assert.equal(frame.raised.bottom,rest.raised.bottom)
    assert.equal(frame.pivot.bottom,rest.pivot.bottom)
  }
  assert(settled.shadow.height<landed.shadow.height)
  assert(curl.tail.left>rest.tail.left+3&&returning.tail.left===rest.tail.left)
  for(const frame of [tilted,landed,settled,curl,returning]){
    assert.deepEqual(read(pose(frame.t,true)),read(pose(0)))
  }
  const report={period:idle.period,units:'1000 × 900 master px, bounds inclusive',blinks,poses:[rest,tilted,landed,settled,curl,returning]}
  fs.writeFileSync(path.join(__dirname,'motion-checks.json'),JSON.stringify(report,null,2)+'\n')
}
function board(){
  g.imageSmoothingQuality='high'
  g.fillStyle='#fff7e9'
  g.fillRect(0,0,sheet.width,sheet.height)
  text('驿站不慌   /   B02     HOME-07    ·    HOME-13',48,56,24,'#12624f',700)
  text('阿柴的柜台待机',45,130,53,'#35251f',800)
  text('10.8 秒循环    ·    图层独立驱动',1006,120,23,'#75513f',500)
  const frames=[
    [0,'抱稳纸箱','双爪压住箱体，条码露出'],
    [1.91,'眯眼微笑','吸气接近最高点时眨眼'],
    [3.195,'右耳轻动','耳尖外摆，帽檐留在原位'],
    [6.55,'收爪','双爪收紧，头部稍向下'],
    [6.995,'扶箱','抬高右侧，左下角保持接触'],
    [7.62,'回稳','纸箱先落稳，卷尾随后轻抬']
  ]
  for (let i=0;i<frames.length;i++) {
    const [sec,title,caption]=frames[i]
    const x=46+448*(i%3),y=176+453*Math.floor(i/3)
    card(x,y,430,331,i>=3?'#f0e0c3':'#dcefe7')
    g.save()
    g.beginPath();g.roundRect(x,y,430,331,24); g.clip()
    g.drawImage(a.wood,x,y+279,430,72)
    idle.draw(g,a,x+39,y+12,345,sec)
    g.restore()
    text(title,x+2,y+380,30,'#35251f',700)
    text(sec.toFixed(2)+' s',x+319,y+378,24,'#12624f')
    text(caption,x+2,y+421,23,'#75513f',500)
  }
  fs.writeFileSync(path.join(dir,'poses.png'),sheet.toBuffer('image/png'))
}
async function main(){
  let bytes=0,decoded=0
  for(const [name,f] of Object.entries(idle.files)){
    const p=path.join(dir,f)
    a[name]=await loadImage(p)
    const w=a[name].width,h=a[name].height,b=fs.statSync(p).size
    assert(w<=700 && h<=700)
    bytes+=b;decoded+=w*h*4
    console.log(name,w,h,b)
  }
  console.log('total',bytes,decoded)
  const still=pose(0)
  assert(fs.readFileSync(path.join(dir,'hold.png')).equals(still.toBuffer('image/png')))
  assert.deepEqual(read(still),read(pose(idle.period)))
  assert.deepEqual(read(still),read(pose(6.99,true)))
  assert(idle.sample(1.91).blink===1 && idle.sample(3.195).flick===1)
  assert(idle.sample(6.995).grip===1 && idle.sample(6.995).tilt===1)
  assert(idle.sample(7.41).tilt<.0001)
  checkActing()
  const extent=[1000,900,0,0]
  const count=Math.round(idle.period*30)
  // At 1/2 scale, test edge clearance and canvas state across all sampled poses.
  for(let f=0;f<=count;f++){
    const t=f/30
    const canvas=pose(t,false,500)
    const [l,u,r,b]=bounds(canvas)
    assert(l>0 && u>0 && r<500 && b<450)
    const e=canvas.getContext('2d').getTransform()
    assert(e.a===1&&e.b===0&&e.c===0&&e.d===1&&e.e===0&&e.f===0)
    const v=[l,u,r,b].map(x=>x*2)
    for(let j=0;j<4;j++)extent[j]=(j<2?Math.min:Math.max)(extent[j],v[j])
  }
  console.log({static:bounds(still),sampledExtent:extent,frames:count+1})
  a.wood=await loadImage(path.join(dir,'../../../B01/v0.0.1/foundation/lighting/png/counter.png'))
  board()
}
main().catch(e=>{console.error(e);process.exitCode=1})
