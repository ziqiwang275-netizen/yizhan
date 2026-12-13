'use strict'
// Exercise the existing night painter offline. Only this script redirects drawImage.
// A descriptor has no pixel backing store. The actual source is always the full page.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {fs,local,path,assert,unique,sum,doc,out,save,p2,hash}=require('./source.cjs')
const {preview,atlas,play,scenes}=require('./inputs.cjs')
const {draw}=require('../phase2/play/draw.js')
const {bindings}=doc('catalog')
const {folder,data,images,sources}=preview('night')
const {fx,layouts}=require(path.join(folder,'source/render.cjs'))
const open=file=>loadImage(fs.readFileSync(local(file)))
const group=atlas.sources.find(a=>a.theme==='夜市潮玩')
const parts=atlas.routes.filter(r=>r.source===group.source)
const times=[0,300,1260,1300,1510,2010,2160,2450,3000,3590]
const rows=[]
// Decode one sheet at a time and keep only the canvas cutouts. Memory is a
// byte model, not a promise about the release timing of a particular runtime.
async function staged(){
 const im={},steps=[]
 let kept=0
 const order=group.pages.map(f=>atlas.pages.find(p=>p.path===f)).sort((a,b)=>b.rgba8-a.rgba8)
 for(const p of order){
  const list=parts.filter(r=>r.page===p.path)
  const page=await open(p.path)
  for(const r of list){
   const c=createCanvas(r.w,r.h)
   c.getContext('2d').drawImage(page,...r.xywh,0,0,r.w,r.h)
   im[r.id]=c
   if(r.id.startsWith('parcel'))im['scanZone'+r.id.slice(6)]=c
  }
  const cuts=sum(list,'rgba8')
  steps.push({page:p.path,loaded:p.rgba8,kept,cuts,count:list.length,peak:kept+p.rgba8+cuts})
  kept+=cuts
 }
 assert.equal(kept,group.wasCache)
 return {im,steps,kept,peak:Math.max(...steps.map(s=>s.peak))}
}
async function proof(){
 const {im:cutouts,steps,kept,peak}=await staged()
 assert(!cutouts.atlas)
 const sheets={},plain={},direct={}
 for(const f of group.pages)sheets[f]=await open(f)
 plain.atlas=await loadImage(images.atlas)
 fx.unpack(plain,data.atlas,createCanvas)
 let copies=0
 for(const p of parts){
  assert.deepEqual(data.atlas.sprites[p.id],p.original)
  const item={width:p.w,height:p.h,page:p.page,xywh:p.xywh,slot:p.id}
  direct[p.id]=item
  if(p.id.startsWith('parcel'))direct['scanZone'+p.id.slice(6)]=item
  assert(plain[p.id]);copies+=plain[p.id].width*plain[p.id].height*4
 }
 assert.equal(copies,group.wasCache)
 for(const o of layouts.rush){
  const plate=play.entries.find(e=>e.window===o.id&&e.id==='night'),pieces={}
  for(const p of plate.parts)pieces[p.file]=await open(bindings[p2('play/'+p.file)][0])
  const s=scenes.find(e=>e.id==='night'&&e.window===o.id)
  for(const f of s.files){
   if(f===s.plate||f===group.source)continue
   const k=sources[f],id='embedded/night/'+f
   assert(k&&bindings[id])
   plain[k]=await loadImage(images[k])
   cutouts[k]=direct[k]=await open(bindings[id][0])
  }
  const layer={width:o.W*2,height:o.H*2}
  plain[o.plate]=direct[o.plate]=cutouts[o.plate]=layer
  for(const scale of [1,2]){
   const pair=[0,1,2].map(()=>createCanvas(o.W*scale,o.H*scale))
   const render=(index,ms,low)=>{
    const c=pair[index],g=c.getContext('2d'),original=g.drawImage
    const touched=new Set(),pages=new Set()
    let layers=0,last='',runs=0,n=0,calls=0
    g.setTransform(scale,0,0,scale,0,0)
    g.clearRect(0,0,o.W,o.H);g.imageSmoothingQuality='high'
    g.drawImage=function(img,...args){
     if(img===layer){
      assert.deepEqual(args,[0,0,o.W,o.H])
      draw(g,plate,pieces,++layers>1);return
     }
     calls++
     if(!img.page){last='';return original.call(g,img,...args)}
     assert(index===1)
     if(last!==img.page)runs++
     last=img.page;n++;touched.add(img.slot);pages.add(img.page)
     const [x,y,w,h]=img.xywh
     if(args.length===2)args.push(w,h)
     if(args.length===8){
      const [sx,sy,sw,sh]=args.splice(0,4)
      assert(sx>=0&&sy>=0&&sx+sw<=w&&sy+sh<=h)
      return original.call(g,sheets[img.page],x+sx,y+sy,sw,sh,...args)
     }
     assert.equal(args.length,4)
     return original.call(g,sheets[img.page],x,y,w,h,...args)
    }
    const state=fx.render(g,[plain,direct,cutouts][index],o,'rush',ms,low,{})
    g.drawImage=original
    assert(layers>0)
    const pixels=Buffer.from(g.getImageData(0,0,c.width,c.height).data)
    return {state,layers,pixels,n,calls,runs,used:[...touched],pages:[...pages]}
   }
   for(const low of [false,true])for(const ms of times){
    const a=render(0,ms,low),b=render(1,ms,low),c=render(2,ms,low)
    assert.deepEqual(c.state,a.state);assert.equal(a.layers,c.layers);assert.equal(a.calls,c.calls)
    assert(a.pixels.equals(c.pixels),'Cutout replay mismatch '+[o.id,scale,low,ms])
    assert.deepEqual(a.state,b.state);assert.equal(a.layers,b.layers);assert.equal(a.calls,b.calls)
    assert(b.n>0&&b.pages.length>0)
    let changed=0,max=0,total=0
    if(!a.pixels.equals(b.pixels)){
     for(let i=0;i<a.pixels.length;i++){
      const d=Math.abs(a.pixels[i]-b.pixels[i])
      if(d){changed++;max=Math.max(d,max);total+=d}
     }
    }
    const result={window:o.id,scale,low,ms,changed,max,total,channels:a.pixels.length,directSHA256:hash(b.pixels),sha256:hash(c.pixels),
     oldSHA256:hash(a.pixels),draws:b.calls,regionDraws:b.n,pageRuns:b.runs,pages:b.pages,used:b.used}
    if(!low&&ms===1300&&scale===2)save('proof/night-'+o.id+'.png',pair[2].toBuffer('image/png'))
    rows.push(result)
   }
  }
 }
 const summary={frames:rows.length,exact:rows.filter(r=>r.sha256===r.oldSHA256).length,copies,kept,peak,directChanged:rows.filter(r=>r.changed).length,max:Math.max(...rows.map(r=>r.max)),
  maxMean:Math.max(...rows.map(r=>r.total/r.channels)),used:unique(rows.flatMap(r=>r.used)).length,
  pages:unique(rows.flatMap(r=>r.pages)).length,maxRuns:Math.max(...rows.map(r=>r.pageRuns)),maxDraws:Math.max(...rows.map(r=>r.draws))}
 console.log(summary)
 out('replay',{summary,steps,rows})
}
proof().catch(e=>{console.error(e);process.exitCode=1})
