'use strict'
// Same actor time and same UI on both sides. Only the environment changes.
// Each phone is rendered at 2× before a single reduction to the target size.
const path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {data,layouts,code,local}=require('../build.cjs')
const api={}
vm.runInNewContext(code,api)
const samples=[['home','店门口',1500],['play','分拣台',3600]]
const png=(c)=>sharp(Buffer.from(c.data()),{raw:{width:c.width,height:c.height,channels:4}})
function board(w,h){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#14342e';g.fillRect(0,0,w,h)
 return {
  title:(x,y,txt,size=18,color='#fff7e5',align='left')=>label(g,txt,x,y,size,'heading',color,align),
  async put(x,y,f,dw,dh){
   const image=await png(f).resize(dw,dh,{fit:'fill'}).png().toBuffer()
   g.drawImage(await loadImage(image),x,y)
  },
  save:(file)=>png(c).removeAlpha().png({compressionLevel:9}).toFile(path.join(__dirname,file+'.png'))
 }
}
const size=o=>o.W+' × '+o.H
function difference(o,scene,base,next){
 const {s,W,hud}=o,{roof}=data.anchors[o.id]
 // The two slots are tested independently. Do not count changes to the
 // lettering, wallet values, post between panes, shelf or timer as motion.
 const regions=scene==='home'
  ?[[0,0,107*s,112*s],[0,roof+8*s,66*s,roof+47*s]]
  :[[12*s,7*s,W*.315-1.5*s,hud.y-20*s],[W*.315+9*s,7*s,W*.61,hud.y-20*s]]
 const a=base.data(),b=next.data(),counts=[0,0]
 for(let i=0;i<a.length;i+=4){
  if(a.readUInt32LE(i)===b.readUInt32LE(i))continue
  const x=(i/4)%base.width,y=Math.floor(i/4/base.width)
  const index=regions.findIndex(([l,t,r,b])=>
   x>=Math.floor(l*2)&&x<Math.ceil(r*2)&&y>=Math.floor(t*2)&&y<Math.ceil(b*2))
  assert(index!==-1,o.id+' '+scene+' outside at '+[x/2,y/2])
  counts[index]++
 }
 assert(counts.every(n=>n>40),o.id+' '+scene+' no visible difference '+counts)
 return counts
}
async function main(){
 const margin=16,gap=14
 const width=1200,usable=width-2*margin-gap*(layouts.length-1)
 const scale=usable/layouts.reduce((w,o)=>w+o.W,0)
 const row=Math.round(Math.max(...layouts.map(o=>o.H))*scale)
 const overview=board(width,160+2*row)
 overview.title(margin,28,'B12    /    社区驿站',24)
 overview.title(width-margin,28,'上排    店门口   1.50 s          下排    分拣台   3.60 s',18,'#92e7ca','right')
 let column=margin
 for(const o of layouts){
  const {W,H,id}=o,w=Math.round(W*scale),h=Math.round(H*scale)
  const files=new Map()
  const load=url=>{
   if(!files.has(url))files.set(url,loadImage(url.startsWith('data:')?url:local(url)))
   return files.get(url)
  }
  const width=4*W+84,proof=board(width,H+108)
  proof.title(18,29,'B12    /    社区驿站     '+size(o),23)
  proof.title(width-18,29,'同一时刻与角色姿势    ·    每组仅切换环境动效',18,'#92e7ca','right')
  overview.title(column,71,size(o),18,'#ffcb75')
  for(const [i,[scene,title,ms]] of samples.entries()){
   const part=await api.Station.open(data,id,scene,load),t=(ms/1000).toFixed(2)+' s'
   const frames=[0,1].map(amount=>{
    const c=createCanvas(W*2,H*2),g=c.getContext('2d')
    g.scale(2,2);part.draw(g,ms,false,{amount})
    return c
   })
   const changed=difference(o,scene,...frames)
   console.log(id,scene,t,changed)
   for(const j of [0,1]){
    const x=18+i*(W*2+36)+j*(W+12)
    proof.title(x,69,title+'   '+t+'     /     '+(j?'营业候选':'静景对照'),18,j?'#ffcb75':'#fff7e5')
    await proof.put(x,90,frames[j],W,H)
   }
   // Keep the windows in two rows, centred vertically with no overlaid UI.
   const y=94+i*(row+32)+Math.round((row-h)/2)
   await overview.put(column,y,frames[1],w,h)
  }
  await proof.save(id)
  column+=w+gap
 }
 await overview.save('phones')
}
main().catch(e=>{console.error(e);process.exitCode=1})
