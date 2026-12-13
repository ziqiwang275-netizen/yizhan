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
    [7.70,'回稳','纸箱先回正，双爪稍后放松']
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
