'use strict'
// Offline measurement only. Track the first and last patch of each sliced draw.
const {loadImage}=require('@napi-rs/canvas')
const {file,save,createCanvas,label}=require('./source.cjs')
const assert=require('node:assert/strict')
const entries=Object.entries(B16Parts),keys=new Map(entries.map(([k,v])=>[v.src,k]))
const roles=new WeakMap(),sizes={},proto=Object.getPrototypeOf(createCanvas(1,1).getContext('2d')),draw=proto.drawImage
let active,first
function log(k,w,h){
 const a=sizes[k]??={wMin:Infinity,hMin:Infinity,wMax:0,hMax:0,scenes:new Set()}
 a.scenes.add(active);a.wMin=Math.min(w,a.wMin);a.hMin=Math.min(h,a.hMin)
 a.wMax=Math.max(w,a.wMax);a.hMax=Math.max(h,a.hMax)
}
function measure(img,...args){
 const id=roles.get(img)
 if(id){
  const [x,y,w,h]=args.slice(-4)
  if(B16Parts[id].slice){
   const [sx,sy]=args
   if(!sx&&!sy)first=[x,y]
   if(sx>B16Parts[id].slice&&sy>B16Parts[id].slice)log(id,x+w-first[0],y+h-first[1])
  }else if(args.length>=4){
   const {a,b,c,d}=this.getTransform()
   log(id,Math.hypot(a,b)*w,Math.hypot(c,d)*h)
  }
 }
 return draw.call(this,img,...args)
}
async function trace(){
 proto.drawImage=measure
 try{
  for(let i=0;i<4;i++)for(const s of B16.scenes){
   active=s.id
   const v=await B16.load(s,i,async f=>{
    const img=await loadImage(file(f)),key=keys.get(f)
    if(key&&key!=='carton')roles.set(img,key)
    return img
   },createCanvas)
   if(v.r)for(const [key,pic]of Object.entries(v.art.im))if(/^(region\d+|[a-z]+_parcel\d+)$/.test(key))roles.set(pic,'carton')
   const c=createCanvas(...v.win.split('x').map(Number)),g=c.getContext('2d')
   for(const t of new Set([0,s.poster,710,1100,1550,s.end]))for(const low of [false,true])B16.draw(g,v,t,low)
   c.width=1;global.gc?.()
  }
 }finally{proto.drawImage=draw}
 const manifest={version:'v0.0.1',batch:'B16',source:'moulds.cjs',assembly:'clay.js',units:'Sampled logical width and height ranges before parent transform for sliced parts. Insets in PNG pixels. Preserve full canvas.',parts:{}}
 for(const [key,info]of entries){
  const r=sizes[key];assert(r,key)
  const range=[r.wMin,r.wMax,r.hMin,r.hMax].map(n=>+n.toFixed(2))
  assert(range.every(x=>x>0),key)
  manifest.parts[key]={...info,range,scenes:[...r.scenes]}
  console.log(key,range)
 }
 save('sizes.json',JSON.stringify(manifest,null,2)+'\n')
}
async function edges(){
 const c=createCanvas(1140,1280),g=c.getContext('2d')
 g.fillStyle='#12312c';g.fillRect(0,0,c.width,c.height)
 label(g,'驿站不慌    /    B16   分件与透明边缘',25,34,24,'heading','#fff3cf','left')
 for(const [i,[key,p]]of entries.entries()){
  const x=20+i%3*370,y=65+Math.floor(i/3)*201,img=await loadImage(file(p.src))
  const q=Math.min(163/img.width,137/img.height)
  for(const z of [0,1]){
   g.fillStyle=z?'#261d2c':'#fff4dd';g.fillRect(x+z*177,y,177,149)
   g.drawImage(img,x+z*177+88.5-img.width*q/2,y+74.5-img.height*q/2,img.width*q,img.height*q)
  }
  label(g,key+'    '+p.width+' × '+p.height,x, y+172,17,'heading','#f3dbad','left')
 }
 save('edges.png',c.toBuffer('image/png'))
}
;(async()=>{await edges();await trace()})().catch(e=>{console.error(e);process.exitCode=1})
