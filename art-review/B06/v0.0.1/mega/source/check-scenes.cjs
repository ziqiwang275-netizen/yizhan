'use strict'
const {fs,src,assert,items,signs,loadImage,json,createCanvas}=require('./base.cjs')
const sharp=require('sharp'),Zip=require('jszip')
const {load,frame,fx,layouts}=require('./render.cjs'),{fit}=require('../../fresh/market/source/sign.js')
const {arm}=require('./window.cjs')
const atlas=require('../mobile/atlas.json')
const summary={layers:{},windows:[],cases:0,frames:0,matched:0,min:{},max:{}}
const bound=(k,v)=>{summary.min[k]=Math.min(summary.min[k]??Infinity,v);summary.max[k]=Math.max(summary.max[k]??-Infinity,v)}
const inside=([x,y,w,h],[a,b,c,d])=>x>=a-.001&&y>=b-.001&&x+w<=a+c+.001&&y+h<=b+d+.001
const clear=([x,y,w,h],[a,b,c,d])=>x+w<=a||y+h<=b||x>=a+c||y>=b+d
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
async function archives(){
 for(const key of [signs[1],signs[4],'picker','window']){
  const main=key==='window',p=(main?'':'signs/')+'source/'+key+'.ora'
  const z=await Zip.loadAsync(fs.readFileSync(src(p)))
  const xml=await z.file('stack.xml').async('string')
  const paths=[...xml.matchAll(/<layer [^>]*src="([^"]+)"/g)].map(m=>m[1]).reverse()
  const w=main?1080:512,h=main?2340:512
  assert(paths.length>1&&xml.includes('w="'+w+'" h="'+h+'"'))
  const a=createCanvas(w,h),b=createCanvas(w,h)
  a.getContext('2d').imageSmoothingQuality='high'
  if(main)a.getContext('2d').imageSmoothingEnabled=false
  b.getContext('2d').imageSmoothingEnabled=false
  for(const path of paths)a.getContext('2d').drawImage(await loadImage(await z.file(path).async('nodebuffer')),0,0)
  b.getContext('2d').drawImage(await loadImage(await z.file('mergedimage.png').async('nodebuffer')),0,0)
  const A=pixels(a),B=pixels(b)
  let delta=0
  for(let i=0;i<A.length;i++)delta=Math.max(delta,Math.abs(A[i]-B[i]))
  assert.equal(delta,0,key+' layer merge')
  summary.layers[key]=paths.length
 }
}
async function edges(){
 const srcFile=src('mobile/'+atlas.file),{data,info}=await sharp(srcFile).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.equal(data.length,4*1024**2);assert.equal(info.width,1024)
 assert.equal(fs.statSync(srcFile).size,atlas.bytes)
 const rects=Object.values(atlas.sprites)
 assert.equal(rects.length,36)
 const at=(x,y)=>data.readUInt32LE((y*1024+x)*4)
 let checked=0
 for(const [i,[x,y,w,h]]of rects.entries()){
  const pad=[x-4,y-4,w+8,h+8]
  assert(inside(pad,[0,0,1024,1024]))
  for(const [a,b,c,d]of rects.slice(i+1))assert(clear(pad,[a-4,b-4,c+8,d+8]))
  for(let v=-4;v<h+4;v++)for(let u=-4;u<w+4;u++){
   const dist=Math.max(-u,-v,u+1-w,v+1-h)
   if(dist<=0)continue
   if(dist>2)assert.equal(at(x+u,y+v),0)
   else{
    assert.equal(at(x+u,y+v),at(x+Math.max(0,Math.min(w-1,u)),y+Math.max(0,Math.min(h-1,v))))
    checked++
   }
  }
 }
 summary.atlas={bytes:atlas.bytes,sprites:rects.length,extruded:checked}
}
function windowCheck(o,id){
 const {W,H,layout:L,rack,lanes}=o,screen=[0,0,W,H],row=fx.rows[id]
 assert.equal(lanes.length,o.level?2:1)
 assert.equal(L.targets.length,o.level?6:3)
 assert.deepEqual(o.rack.counts,row.stock)
 const g=frame(o,id,860,false,1,undefined,{interactive:true})
 assert(g.pause[2]>=48&&g.pause[3]>=48&&inside(g.pause,screen))
 for(const cap of [o.wx,o.dy]){
  assert(clear(g.pause,cap))
  assert(clear(arm(o),cap))
  assert(clear(arm(o),[8,o.inset,64,44]))
 }
 const handle=arm(o)
 assert(inside(handle,[0,0,W,o.hud.y]))
 if(o.level===0){
  assert.equal(o.hud.mode,'relax')
  assert.equal(o.hud.tier,'轻快')
  assert.deepEqual([o.scale,o.bin,o.dock],[null,null,[]])
 }else{
  assert(clear(o.scale,o.bin))
  assert.equal(o.dock.length,3)
 }
 for(const rect of [o.scale,o.bin].filter(Boolean)){
  assert(inside(rect,[0,o.shelfEnd,W,o.tray-o.shelfEnd]))
  assert(rect[3]>=44)
 }
 for(const [i,head]of L.heads.entries()){
  const {text,icon}=fit(head),target=L.targets[i]
  assert(text[3]>=14&&inside(icon,head)&&inside([text[0],text[1]-text[3]/2,text[2],text[3]],head))
  assert(icon[0]+icon[2]<=text[0]&&inside(target,screen)&&target[2]>=44)
  for(const other of L.targets.slice(i+1))assert(clear(target,other))
  bound('type',text[3]);bound('category',icon[2]);bound('column',target[2])
  for(const [j,cell]of L.cells[i].entries()){
   const {x,y,w,h}=fx.place(o,i,j)
   assert(inside([x-w/2,y-h/2,w,h],cell),o.id+' shelf '+i+','+j)
   bound('inRack',w);bound('picture',w*184/360)
  }
 }
 for(const b of [g.box,...g.neighbors]){
  const gap=Math.min(b.y-b.h/2-o.work,o.sy-b.y-b.h/2)
  assert(gap>0);bound('beltClearance',gap);bound('onBelt',b.w)
 }
 for(let t=0;t<=860;t+=20){
  const a=fx.boxAt(o,id,t,false)
  assert(inside([a.x-a.w/2,a.y-a.h/2,a.w,a.h],[0,o.work,W,o.sy-o.work]))
 }
 const screenCanvas=createCanvas(W,H)
 for(let item=0;item<rack.cols*4;item++){
  const z=items[item].zone,packed=row.stock[z]+1===rack.rows
  assert.equal(items[item].label,rack.labels[z])
  const goal=fx.place(o,z,row.stock[z])
  assert.equal(fx.target(o,goal.x,goal.y),z)
  for(const t of [800,860,1330,1759,1760,1900,2060,3200]){
   const draw=low=>frame(o,id,t,low,1,screenCanvas,{item})
   const regular=draw(false),quiet=draw(true)
   for(const f of [regular,quiet]){
    assert.equal(f.item,item);assert.equal(f.z,z)
    assert.equal(f.step,t<860?'ready':t<1760?'drag':packed?'pack':'land')
    assert.equal(f.points,t<1760?0:o.rewards[z].direct.score)
    assert.equal(f.combo,t<1760?3:4)
    assert.equal(f.danger,id==='finale')
    assert.equal(f.urgent,id==='finale')
    if(f.held)assert(f.held.y-f.held.h/2>o.work-1&&f.held.y+f.held.h/2<o.shelfEnd)
    if(t===1759)assert(Math.abs(f.held.x-goal.x)<.1&&Math.abs(f.held.y-goal.y)<.1)
    assert(f.particles<=12)
   }
   if(quiet.held)assert.equal(quiet.held.angle,0)
   assert.equal(quiet.particles,0)
   summary.frames+=2;summary.matched++
  }
  summary.cases++
 }
 summary.windows.push({id,level:o.level,size:[W,H],belt:o.hero.w,rack:L.boxW,goods:rack.cols*4,pause:g.pause})
}
async function run(){
 await archives();await edges();await load()
 for(const [id,group] of Object.entries(layouts))for(const o of group)windowCheck(o,id)
 assert.equal(summary.cases,240)
 const reuse=require('./catalog.cjs')
 assert.deepEqual(items.filter(i=>!i.reuse).map(i=>i.id),Array.from({length:18},(_,k)=>'ITEM-'+(49+k)))
 for(const entry of reuse){
  const old=await sharp(src(entry.package)).ensureAlpha().raw().toBuffer()
  const pack=await sharp(src('packages/'+items[entry.i].key+'.png')).ensureAlpha().raw().toBuffer()
  // Same 184 px product insert. The narrow label edge follows the current column.
  for(let y=104;y<288;y++)for(let x=88;x<272;x++){
   const o=(360*y+x)*4
   assert.equal(old.readUInt32LE(o),pack.readUInt32LE(o),entry.id+' insert must match')
  }
  assert.equal(old.equals(pack),entry.zone===entry.target,entry.id+' rim assignment')
 }
 summary.reusedPixels=reuse.length*184*184
 json('checks/reuse.json',reuse)
 json('checks/scenes.json',summary)
 console.log({...summary,windows:summary.windows.length})
}
run().catch(e=>{console.error(e);process.exitCode=1})
