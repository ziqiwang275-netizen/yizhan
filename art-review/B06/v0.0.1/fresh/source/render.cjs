'use strict'
// ITEM-02, 05, 09, 16 only. Use existing B03 twin belts and category lettering.
// No game engine, input handlers, events or save state in this review.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas')
const base=path.resolve(__dirname,'..'),src=n=>path.resolve(base,n)
const c=require('../../../../B03/v0.0.1/source/common.cjs')
const bench=require('../../../../B03/v0.0.1/source/bench.cjs')
const reference=require('../../../../B03/v0.0.1/source/windows.json').filter(o=>o.level===56)
const belt=require('../../../../B04/v0.0.1/belt/belt.js')
const weigh=require('../../../../B05/v0.0.1/weigh/device.js')
const bin=require('../../../../B05/v0.0.1/returns/device.js')
const devices={}
const geom=require('../../source/parts.json')
const items=[
 ['ITEM-02','fish','鲜鱼','生鲜','beauty'],
 ['ITEM-05','milk_tea','奶茶','饮品','food'],
 ['ITEM-09','capsule','胶囊','医药','digital'],
 ['ITEM-16','bouquet','花束','鲜花','clothing']
].map(([id,key,word,label,paper],zone)=>({id,key,word,label,paper,zone}))
const {canvas,scaled,center,shade,im,img,clamp}=c
const out=(n,v)=>{const f=src(n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v)}
const png=(n,pic)=>out(n+'.png',pic.toBuffer('image/png'))
const json=(n,v)=>out(n+'.json',JSON.stringify(v,null,2)+'\n')
const round=x=>Math.round(x*1000)/1000
const image=n=>loadImage(fs.readFileSync(src(n)))
const packagePics=[],mobileIcons=[],hi=[],layouts=[]
const note={items:[],sizes:[],paper:geom.paper,symbol:geom.symbol}
function packageArt(carton,paper,icon){
 return canvas(geom.w,geom.h,g=>{
  g.drawImage(carton,0,0)
  shade(g,5,5,()=>g.drawImage(paper,...geom.paper),'#602d1178')
  g.drawImage(icon,...geom.symbol)
 })
}
function monochrome(pic,silhouette=false){
 const p=scaled(pic,pic.width,pic.height),g=p.getContext('2d')
 const bytes=g.getImageData(0,0,p.width,p.height)
 const a=bytes.data
 for(let j=0;j<a.length;j+=4){
  const v=silhouette?35:Math.round(.2126*a[j]+.7152*a[j+1]+.0722*a[j+2])
  a[j]=a[j+1]=a[j+2]=v
 }
 g.putImageData(bytes,0,0)
 return p
}
function bounds(pic){
 const p=scaled(pic,pic.width),a=p.getContext('2d').getImageData(0,0,p.width,p.height).data
 let top=p.height,bottom=-1,left=p.width,right=-1,n=0
 const mask=new Set()
 for(let i=0;i<a.length;i+=4)if(a[i+3]>=128){
  const x=i/4%p.width,y=Math.floor(i/4/p.width)
  top=Math.min(top,y);bottom=Math.max(bottom,y)
  left=Math.min(left,x);right=Math.max(right,x)
  n++;mask.add(i/4)
 }
 assert(n>0)
 return {rect:[left,top,right-left+1,bottom-top+1],pixels:n,mask}
}
function cell(o,z,j){
 const [x,y,w,h]=o.layout.cells[z][j],bw=o.layout.boxW,bh=bw*geom.aspect
 const a=x+(w-bw)/2,b=y+h-bh-.25
 assert(a>=x&&a+bw<=x+w&&b>=y&&b+bh<=y+h)
 return [a,b,bw,bh]
}
function fixed(o,items){
 const {W,H}=o
 const hi=canvas(W*3,H*3,g=>{
  g.scale(3,3);bench.wall(g,o);bench.street(g,o)
  for(const l of o.lanes)bench.track(g,o,l)
  bench.desk(g,o)
  // Category names only. B03 placeholders appear on the last two columns.
  const layout=c.shelf.rack(g,{...o.rack,counts:[],warn:false})
  assert.deepEqual(layout.heads,o.layout.heads)
  assert.deepEqual(layout.cells,o.layout.cells)
  assert.equal(layout.boxW,o.layout.boxW)
  c.hud.draw(g,o.hud)
  const [scale,returns]=['scale','bin'].map(k=>o.hits.find(b=>b.id===k))
  weigh.draw(g,devices,{rect:scale.rect,ms:-1,reduced:true})
  bin.draw(g,devices,{rect:returns.rect,ms:-1,count:0,reduced:true})
  bench.dock(g,o,'normal')
  for(let z=0;z<6;z++)for(let row=0;row<o.rack.counts[z];row++){
   const [x,y,w,h]=cell(o,z,row)
   center(g,im.contact,x+w/2,y+h,w*1.08,w*.12)
   g.drawImage(items[z],x,y,w,h)
  }
 })
 return scaled(hi,W)
}
async function load(){
 await c.load()
 for(const [key,fx] of [['weigh',weigh],['returns',bin]])for(const [tag,file] of Object.entries(fx.files)){
  devices[tag]=await image('../../../B05/v0.0.1/'+key+'/'+file)
 }
 const carton=await image('../parts/carton.png')
 const masks=[]
 for(const {id,key,word,label,paper,zone} of items){
  const icon=await image('goods/png/'+key+'.png'),mobile=await image('goods/mobile/'+key+'.png')
  const bg=await image('../parts/paper_'+paper+'.png')
  assert.deepEqual([bg.width,bg.height],geom.paper.slice(2))
  assert(icon.width===icon.height&&icon.width>=geom.symbol[2])
  assert(mobile.width===mobile.height&&mobile.width>=72)
  assert.equal(label,c.fresh[zone])
  const full=packageArt(carton,bg,icon),sample=packageArt(carton,bg,mobile)
  const file='packages/'+key+'.png';png(file.slice(0,-4),full)
  const {rect,pixels,mask}=bounds(scaled(mobile,18))
  assert(pixels>=40)
  note.items.push({id,word,label,key,zone,source:'goods/png/'+key+'.png',mobile:'goods/mobile/'+key+'.png',
   carton:'../parts/carton.png',paper:'../parts/paper_'+paper+'.png',file,width:geom.w,height:geom.h,
   icon:icon.width,mobileWidth:mobile.width,mobileBytes:fs.statSync(src('goods/mobile/'+key+'.png')).size,markAt18:{rect,pixels},bytes:fs.statSync(src(file)).size})
  masks.push(mask);packagePics.push(sample);mobileIcons.push(mobile);hi.push(icon)
 }
 note.pairwiseMaskDifferenceAt18=[]
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
  const a=masks[i],b=masks[j],delta=[...a].filter(v=>!b.has(v)).length+[...b].filter(v=>!a.has(v)).length
  assert(delta>0)
  note.pairwiseMaskDifferenceAt18.push([items[i].key,items[j].key,delta])
 }
 for(const z of [4,5])packagePics.push(await image('../../../B03/v0.0.1/packages/fresh_'+z+'.png'))
 for(const o of reference){
  const {W,H,lanes,layout}=o
  assert(o.twin&&o.rack.cols===6&&o.rack.rows===6&&lanes.length===2)
  assert.deepEqual(o.rack.labels,c.fresh)
  assert(lanes.every(l=>l.seconds===4.04&&Math.abs(l.boxW*1080/W-120)<1e-5))
  const plate=fixed(o,packagePics),gray=monochrome(plate)
  const sprites=packagePics.map(p=>scaled(p,Math.round(lanes[0].boxW*2)))
  layouts.push({o,plate,gray,sprites,mono:sprites.map(p=>monochrome(p))})
  note.sizes.push({W,H,beltW:round(lanes[0].boxW),cabinetW:round(layout.boxW),
   nominalCabinetW:round(layout.boxW/W*1080),markBelt:round(geom.symbol[2]/geom.w*lanes[0].boxW),
   markCabinet:round(geom.symbol[2]/geom.w*layout.boxW),labels:o.rack.labels,
   initialStock:o.rack.counts,lowestCell:o.rack.labels.map((_,z)=>cell(o,z,0).map(round))})
 }
 assert.equal(layouts.length,4)
}
const order=[[2,3,1,0],[3,0,2,1]]
function locations(o,time){
 const W=o.W,edge=W*70/1080,span=W-2*edge,travel=time*span/o.lanes[0].seconds
 return {travel,rows:o.lanes.map((l,lane)=>l.positions.map((v,j)=>{
  const x=edge+((v*W-edge-travel)%span+span)%span,y=l.cy,w=l.boxW,h=w*geom.aspect
  const opacity=clamp(Math.min(x-edge,W-edge-x)/(12*o.s),0,1)
  return {x,y,w,h,z:order[lane][j],opacity,foot:l.foot}
 }))}
}
const moving={}
function frame(layout,time=0,gray=false,canvasTarget=null){
 const {o}=layout,{W,H}=o,pic=canvasTarget||canvas(W,H),g=pic.getContext('2d')
 const {travel,rows}=locations(o,time)
 const sprites=gray?layout.mono:layout.sprites
 g.drawImage(gray?layout.gray:layout.plate,0,0)
 g.save()
 if(gray)g.filter='grayscale(100%)'
 if(!moving.beltTread)Object.assign(moving,{beltTread:img.tread,beltWheel:img.wheel,beltArrow:img.arrow})
 belt.draw(g,moving,{o,travel,stopped:false})
 for(const row of rows)for(const {x,y,w,h,z,opacity,foot}of row){
  g.globalAlpha=opacity
  center(g,im.contact,x,foot,w*1.1,w*.126)
  center(g,sprites[z],x,y,w,h)
 }
 g.restore()
 return pic
}
module.exports={base,src,out,png,json,c,items,note,load,layouts,order,locations,cell,frame,packagePics,mobileIcons,hi,monochrome,round,geom,bounds}

