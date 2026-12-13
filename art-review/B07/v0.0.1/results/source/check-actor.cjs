'use strict'
// Test visible shape overlap, not just joint coordinates. Every mask inherits the
// exact rig transform used to paint it. A 4:1 reduction leaves room to detect slip.
const {load,im,createCanvas,assert,json,fs,src,loadImage}=require('./render.cjs')
let stamp
const actor=require('../actor/pose.js')
const W=302,H=252,pad=6,fps=60
const names=['paw_l','paw_r','dispatch','parcel','cap','eye']
const make=()=>createCanvas(W,H).getContext('2d')
const stage=make(),layers=Object.fromEntries(names.map(key=>[key,make()]))
layers.stamp=make()
const canvas=new Proxy(stage,{get(g,key){
 if(key==='drawImage')return (image,...args)=>{
  const target=names.find(k=>im[k]===image)
  if(target){
   const z=layers[target]
   z.setTransform(g.getTransform());z.drawImage(image,...args)
   if(target==='dispatch'){layers.stamp.setTransform(g.getTransform());layers.stamp.drawImage(stamp,...args)}
  }
  g.drawImage(image,...args)
 }
 const fn=g[key]
 return typeof fn==='function'?fn.bind(g):fn
},set(g,k,v){g[k]=v;return true}})
function pose(kind,t){
 for(const g of [stage,...Object.values(layers)]){
  g.resetTransform();g.clearRect(0,0,W,H)
 }
 const p=actor.draw(canvas,im,kind,t,pad,pad,290)
 const read=g=>g.getImageData(0,0,W,H).data
 const a=read(stage),right=read(layers.paw_r),left=read(layers.paw_l),eye=read(layers.eye)
 const seal=read(layers.stamp),paper=read(layers.dispatch),box=read(layers.parcel),cap=read(layers.cap)
 const r={paperContact:0,stamp:0,stampObscured:0,eyesObscured:0,leftBox:0,rightBox:0,brim:0,bottom:0,outside:0}
 for(let i=3;i<a.length;i+=4){
  if(paper[i]>128&&right[i]>128)r.paperContact++
  if(seal[i]>32){
   r.stamp++
   if(right[i]>32)r.stampObscured++
  }
  if(eye[i]>128&&right[i]>128)r.eyesObscured++
  if(box[i]>128&&left[i]>128)r.leftBox++
  if(box[i]>128&&right[i]>128)r.rightBox++
  if(cap[i]>128&&right[i]>128)r.brim++
  if(a[i]>128){
   const x=((i-3)/4)%W-pad,y=Math.floor((i-3)/4/W)-pad
   r.bottom=Math.max(r.bottom,y)
   if(x<0||x>=290||y<0||y>=240)r.outside++
  }
 }
 return {p,r}
}
async function main(){
 await load()
 // Project the actual stamp layer. An RGB threshold also picks up barcode edges.
 const z=await require('jszip').loadAsync(fs.readFileSync(src('source/masters/dispatch.ora')))
 const name=(await z.file('stack.xml').async('string')).match(/name="爪印签收" src="([^"]+)"/)[1]
 stamp=await loadImage(await z.file(name).async('nodebuffer'))
 const data={fps,rigScale:.25,frames:0,minimum:{},maximum:{},events:{}}
 const min=(k,v)=>{data.minimum[k]=Math.min(v,data.minimum[k]??Infinity)}
 const max=(k,v)=>{data.maximum[k]=Math.max(v,data.maximum[k]??0)}
 for(const kind of ['win','loss','rest']){
  let prior
  for(let n=0;n<=90;n++){
   const t=n*1000/fps,{p,r}=pose(kind,t)
   data.frames++
   if(kind==='win'){
    min('handOnPaper',r.paperContact)
    min('stamp',r.stamp)
    max('stampObscured',r.stampObscured)
   }
   if(kind==='loss'){
    min('supportingPaw',r.leftBox)
    if(t<=445||t>=1210)min('holdingPaw',r.rightBox)
    if(prior&&Math.abs(p.cap-prior.cap)>.00001)min('brimWhileTurning',r.brim)
   }
   if(prior)for(const key of ['handL','handR']){
    max('pawTravelPerFrame',Math.hypot(...p[key].map((v,i)=>v-prior[key][i]))*.25)
   }
   prior=p
   max('eyesObscured',r.eyesObscured)
   max('outside',r.outside)
   max('bottom',r.bottom)
  }
  assert.deepEqual(actor.sample(kind,0,true),actor.sample(kind,1500))
 }
 const at=(key,ms)=>data.events[key]=pose('loss',ms).r
 at('contact',710);at('settled',960)
 console.log(data)
 assert(data.minimum.handOnPaper>=55&&data.minimum.stamp>=20)
 assert(data.minimum.supportingPaw>=35&&data.minimum.holdingPaw>=35)
 assert(data.minimum.brimWhileTurning>=16)
 assert(data.events.contact.brim>=16&&data.events.settled.brim>=16)
 assert(data.maximum.stampObscured===0&&data.maximum.eyesObscured===0)
 assert(data.maximum.pawTravelPerFrame<17&&data.maximum.outside===0)
 assert(data.maximum.bottom<.799*290)
 json('checks/actor.json',data)
}
main().catch(e=>{console.error(e);process.exitCode=1})
