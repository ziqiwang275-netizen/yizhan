'use strict'
// Offline paint example. Only the active window and requested state are loaded.
// No temporary full-size foreground. UI patches follow the original contact timing.
const path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const manifest=require('./manifest.json'),root=path.resolve(__dirname,'../../../../../../..')
const source=path.join(root,'art-review/B02/v0.0.1')
const press=require(path.join(source,'source/press.js')),rig=require(path.join(source,'actor/idle.js'))
const windows=require(path.join(source,'source/windows.json'))
const defaults={numbers:'normal',mode:'challenge',alerts:true,ms:0,low:false,leaf:true,contact:null}
function controls(o){
 if(!o.contact)return new Map()
 const state=press.create()
 state.begin(o.contact,0,o.low)
 if(o.release!=null)state.end(o.contact,o.release,o.success!==false)
 return state.sample(o.age??70).amounts
}
async function load(id,options={}){
 const o={...defaults,...options},win=windows.find(r=>r.id===id)
 assert(win&&['normal','large','zero'].includes(o.numbers))
 assert(['challenge','dailyRank','dailySeed','relax'].includes(o.mode))
 const keys=['back','leaf','front',o.numbers,o.mode,o.alerts?'alerts':'quiet','start']
 const textures=new Map(),parts={},dog={}
 function fetch(file){
  if(!textures.has(file))textures.set(file,loadImage(file))
  return textures.get(file)
 }
 for(const a of manifest.actors)dog[a.key]=await fetch(path.join(root,a.file))
 for(const key of keys){
  const e=manifest.entries.find(t=>t.window===id&&t.key===key)
  parts[key]=await Promise.all(e.parts.map(async p=>({...p,image:await fetch(path.join(__dirname,p.file))})))
 }
 const ui=['front',o.numbers,o.mode,o.alerts?'alerts':'quiet'].flatMap(k=>parts[k])
 const view={...win,frames:win.layers}
 function draw(g,live={}){
  const current={...o,...live},seconds=current.low?0:current.ms/1000
  // Rectangles are half-open intervals in the exact 2× source grid. Clip moving
  // regions in that space, so a selected badge and its card move together.
  function paint(list,src,offset=[0,0]){
   for(const {src:[sx,sy],dest:[x,y,w,h],image}of list){
    const [a,b,c,d]=src||[x,y,w,h],l=Math.max(a,x),t=Math.max(b,y)
    const cw=Math.min(a+c,x+w)-l,ch=Math.min(b+d,y+h)-t
    if(cw<=0||ch<=0)continue
    g.drawImage(image,sx+l-x,sy+t-y,cw,ch,l*.5+offset[0],t*.5+offset[1],cw*.5,ch*.5)
   }
  }
  paint(parts.back)
  if(current.leaf){
   const [x,y,w,h]=win.layers.leaf.rect,px=x+w*.08,py=y+h*.08
   g.save();g.translate(px,py)
   g.rotate(1.7*Math.PI/180*Math.sin(2*Math.PI*seconds/5.4))
   paint(parts.leaf,null,[-px,-py]);g.restore()
  }
  rig.draw(g,dog,...win.actor,seconds,current.low)
  const drawImage=(image,...args)=>{
   if(image===ui){
    if(args.length===8){
     assert.deepEqual(args.slice(4).map(n=>2*n),args.slice(0,4))
     paint(ui,args.slice(0,4))
    }else paint(ui)
   }else {assert.equal(image,parts.start);paint(parts.start)}
  }
  const proxy=new Proxy(g,{
   get(ctx,key){
    if(key==='drawImage')return drawImage
    const val=ctx[key];return typeof val==='function'?val.bind(ctx):val
   },
   set(ctx,key,v){ctx[key]=v;return true}
  })
  press.draw(proxy,view,ui,parts.start,controls(current),current.low)
 }
 function frame(live={}){
  const c=createCanvas(win.width*2,win.height*2),g=c.getContext('2d')
  g.scale(2,2);draw(g,live);return c
 }
 return {draw,frame,count:textures.size}
}
module.exports={load,defaults,controls,press,rig,windows}

