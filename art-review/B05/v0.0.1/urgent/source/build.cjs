'use strict'
// Clay inlays for the top flap. Geometry in the same 360 x 321 coordinates as B03.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs')
const root=path.resolve(__dirname,'..')
function save(name,image){
  const file=path.join(root,name)
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,image.toBuffer('image/png'))
}
const plate=(w,h,paint)=>{
  const c=createCanvas(w,h)
  paint(c.getContext('2d'))
  return c
}
function mold(w,h,draw,depth){
  const c=plate(w,h,draw),g=c.getContext('2d')
  const pixels=g.getImageData(0,0,w,h),a=pixels.data
  const d=new Float32Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x
    if(a[4*i+3])d[i]=Math.min(x+1,w-x,y+1,h-y)
  }
  // Distance from the cut line gives a convex bevel. The light stays upper
  // left on both wings; geometry is mirrored before shading, not afterward.
  for(const s of [1,-1])for(let j=1;j<h;j++)for(let m=1;m<w-1;m++){
    const n=(s===1?j:h-j-1)*w+(s===1?m:w-m-1),p=n-s*w
    d[n]=Math.min(d[n],d[n-s]+1,d[p]+1,d[p-1]+1.414,d[p+1]+1.414)
  }
  const at=(x,y)=>x<0||x>=w||y<0||y>=h?0:d[y*w+x]
  let seed=330512
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x
    if(!d[i])continue
    const dx=at(x+2,y)-at(x-2,y),dy=at(x,y+2)-at(x,y-2)
    const k=(.46*dx+.89*dy)/Math.max(1,Math.hypot(dx,dy))
    const edge=Math.max(0,1-d[i]/depth),light=Math.max(0,k),dark=Math.max(0,-k)
    const highlight=light*(.55*edge+.25*Math.exp(-(((d[i]/depth-.45)*4)**2)))
    const grain=(noise()+noise()-1)*11
    for(let ch=i*4;ch<i*4+3;ch++){
      a[ch]=a[ch]*(1-(.11+.48*dark)*edge)+(255-a[ch])*highlight+grain
    }
  }
  g.putImageData(pixels,0,0)
  return c
}
function layer(w,h,curve,colors,depth,flip=false){
  return mold(w,h,g=>{
    g.save()
    if(flip){g.translate(w,0);g.scale(-1,1)}
    const paint=g.createLinearGradient(0,0,0,h)
    colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color))
    g.fillStyle=paint
    g.fill(new Path2D(curve))
    g.restore()
  },depth)
}
function wing(flip){
  const cut='M6 17Q-2 -1 17 3L99 23Q115 26 116 43L116 60Q116 77 99 77L59 77Q38 77 34 61Q18 58 19 40Q9 34 6 17Z'
  const plume='M13 16Q10 8 20 10L99 29Q109 31 109 40V60Q109 69 98 69H59Q46 69 43 59L72 57L40 52Q27 49 26 39L70 41L28 31Q16 28 13 16Z'
  const rim=layer(120,80,cut,['#35736e','#15504c','#1e3c3a'],7,flip)
  const feather=layer(120,80,plume,['#fffef3','#fff5d7','#f0cf99'],5,flip)
  return plate(120,80,g=>{g.drawImage(rim,0,1);g.drawImage(feather,0,0)})
}
function badge(){
  const seal=layer(98,88,'M11 22Q12 3 33 3H69Q86 3 88 21L92 60Q94 85 67 85H29Q3 85 6 59Z',
    ['#aa5024','#7c3417','#572916'],10)
  const zap=layer(98,88,'M42 11H68Q74 11 70 18L57 35H74Q81 35 75 42L35 77Q27 83 31 72L40 50H24Q17 50 21 42L35 15Q37 11 42 11Z',
    ['#ffffdc','#ffed66','#ffba1d'],5)
  return plate(98,88,g=>{g.drawImage(seal,0,0);g.drawImage(zap,0,0)})
}
function build(){
  save('parts/wing_l.png',wing(false))
  save('parts/wing_r.png',wing(true))
  save('parts/bolt.png',badge())
}
if(require.main===module)build()
module.exports={build,save,plate,root}
