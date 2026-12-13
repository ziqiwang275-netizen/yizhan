'use strict'
const Zip=require('jszip')
const {loadImage}=require('@napi-rs/canvas')
const {save,root,png,parts}=require('./props.cjs')
const {fs,path,assert,canvas,label,rect,scaled,put,spec,config,hud,ver}=require('../../../../B03/v0.0.1/source/common.cjs')
const bench=require('../../../../B03/v0.0.1/source/bench.cjs')
const scene=require('../scene.cjs')
const value=(x)=>Math.round(x*100)/100
const read=n=>fs.readFileSync(path.resolve(root,n))
function source(dim){
 const o=config(dim,21),l=o.lanes[0]
 Object.assign(o.hud,{seconds:100,goal:49100,combo:0,packed:0,score:0})
 l.boxW=o.W*.116;l.foot=l.cy+l.boxW*.445
 return o
}
const reference=source([360,780,40,30])
function upper(o,scale,old=false,gauges=false){
 return canvas(o.W*scale,o.sy*scale,g=>{
  g.scale(scale,scale)
  if(old){bench.wall(g,o);bench.street(g,o)}else scene.draw(g,o)
  bench.track(g,o,o.lanes[0])
  if(gauges)hud.draw(g,o.hud)
 })
}
async function archive(){
 const names={wood:'原木窗框与背板',courtyard:'临街窗景和绿叶',light:'斜照与玻璃暖光',awning:'薄荷雨篷',stock:'备货纸箱和封箱带'}
 const zip=new Zip(),xml=[]
 const o=reference,w=1080,h=2340,full=canvas(w,h),g=full.getContext('2d')
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 let i=0
 for(const [key,draw]of Object.entries(scene.layers)){
  const layer=canvas(w,h,p=>{p.scale(3,3);draw(p,o)})
  const url='data/'+key+'.png'
  zip.file(url,layer.toBuffer('image/png'));g.drawImage(layer,0,0)
  xml.unshift('<layer name="'+(++i)+' '+names[key]+'" src="'+url+'" x="0" y="0" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>')
 }
 zip.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image name="大促午后背景" w="1080" h="2340" version="0.0.3"><stack>\n'+xml.join('\n')+'\n</stack></image>')
 zip.file('mergedimage.png',full.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',scaled(full,118).toBuffer('image/png'))
 save('source/afternoon.ora',await zip.generateAsync({type:'nodebuffer',compression:'STORE'}))
 const loaded=await Zip.loadAsync(read('source/afternoon.ora'),{checkCRC32:true})
 const namesInFile=Object.keys(loaded.files).filter(n=>n.startsWith('data/')&&n.endsWith('.png'))
 assert.equal(namesInFile.length,5)
 const merged=await loadImage(await loaded.file('mergedimage.png').async('nodebuffer'))
 assert.equal(merged.height,2340);assert.equal(merged.width,1080)
 return {width:w,height:h,layerNames:namesInFile}
}
const dark='#14312c',paper='#fffcf4',mint='#9ce7c8',orange='#ffe293',muted='#b5d4c8'
const title=(g,word,x,y,size,col=paper,align='left',limit=Infinity)=>label(g,word,x,y,size,size>20?'heading':'body',col,align,limit)
function proof(images){
 const hero=upper(reference,3),w=1128,h=86+hero.height+354
 const c=canvas(w,h,g=>{
  rect(g,0,0,w,h,0,dark)
  title(g,'驿站不慌    /    午后备货',24,42,29)
  title(g,'B06a   ·   大促窗景   /   ENV-01',w-24,42,19,mint,'right')
  // Show a threefold crop, including the frame, afternoon street and belt.
  put(g,hero,24,86,1080)
  const row=86+hero.height
  title(g,'备货箱',26,row+40,23,orange)
  title(g,'四件错位叠放，正面留空',132,row+40,17,muted)
  title(g,'封箱带',604,row+40,23,orange)
  title(g,'一卷竖放，两卷平放',711,row+40,17,muted)
  const y=row+68
  for(const [key,x]of [['stack',24],['reels',600]]){
   rect(g,x,y,key==='stack'?556:504,216,10,'#274940')
   const dim=images[key]
   const width=key==='stack'?350:321
   put(g,dim,x+((key==='stack'?556:504)-width)*.5,y+(216-width*dim.height/dim.width)*.5,width)
  }
  assert(y+270<=h)
  title(g,'窗口和柜体坐标沿用社区关。午后光停在窗景层，货架、设备和前景包裹保持原色。',24,y+253,18,mint,'left',1080)
 })
 png('proof',c)
}
const overlap=([x,y,w,h],[a,b,c,d])=>x<a+c&&a<x+w&&y<b+d&&b<y+h
function alpha(g,w,h,test){
 const rgba=g.getImageData(0,0,w,h).data
 let x0=w,y0=h,x1=-1,y1=-1,pixels=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=rgba[(y*w+x)*4+3]
  if(!a)continue
  pixels++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
  if(test)test(x,y,a)
 }
 assert(pixels>10)
 return {pixels,pad:[x0,y0,w-1-x1,h-1-y1],rect:[x0,y0,x1+1-x0,y1+1-y0]}
}
async function inspect(){
 const assets=[],images={}
 for(const key of Object.keys(parts))for(const folder of ['parts','mobile']){
  const file=folder+'/'+key+'.png',bytes=read(file),pic=await loadImage(bytes),w=pic.width,h=pic.height
  const c=canvas(w,h,g=>g.drawImage(pic,0,0)),stats=alpha(c.getContext('2d'),w,h)
  assert(stats.pad.every(n=>n>=1))
  assert(w/h===parts[key][0]/parts[key][1]&&Math.max(w,h)<=2048)
  assets.push({file,w,h,bytes:bytes.length,rgba8:w*h*4,transparentBorder:stats.pad})
  if(folder==='parts')images[key]=pic
 }
 const data=spec.map(d=>{
  const o=source(d),{W,H,hud,sy,wx,dy,inset}=o,{stack,reels}=scene.bounds(o),compact=[8,inset,64,44],forbidden=[wx,dy,compact]
  const stacks=canvas(W,sy,g=>scene.layers.stock(g,o))
  const canopy=canvas(W,sy,g=>scene.layers.awning(g,o))
  const tint=canvas(W,sy,g=>scene.layers.light(g,o))
  const stats=[stacks,canopy].map(c=>alpha(c.getContext('2d'),W,sy,(x,y)=>{
   assert(y<hud.y&&forbidden.every(r=>!overlap([x,y,1,1],r)),o.id+' upper decoration '+[x,y])
  }))
  const dims=alpha(tint.getContext('2d'),W,sy)
  const gap=stats.map(a=>hud.y-a.rect[1]-a.rect[3])
  const shown=[stack,reels].map((r,i)=>{
   const scale=r[2]/parts[i?'reels':'stack'][0]
   assert(3/scale>=2)
   return {rect:r.map(value),minPixelsPerUnit:value(3/scale)}
  })
  return {W,H,inset,compact,wx,dy,hudTop:hud.y,stock:shown[0],tape:shown[1],gap,canopy:stats[1].rect,light:dims.rect}
 })
 const total=key=>assets.filter(x=>x.file.startsWith('mobile/')).reduce((a,b)=>a+b[key],0)
 return {images,assets,mobile:{bytes:total('bytes'),rgba8:total('rgba8')},data}
}
function sizeProof(){
 const w=spec.reduce((a,b)=>a+b[0]+18,18),h=943
 const c=canvas(w,h,g=>{
  rect(g,0,0,w,h,0,dark)
  title(g,'午后备货    /    四档窗口',18,36,28)
  title(g,'B06a   ·   1× 逻辑尺寸   /   第 21 关',w-18,36,18,mint,'right')
  let x=18
  for(const [i,d]of spec.entries()){
   const o=source(d),{W,H}=o
   title(g,ver[i],x,92,19,orange)
   title(g,W+' × '+H,x+W,92,17,muted,'right')
   const now=scaled(upper(o,3,false,true),W),old=scaled(upper(o,3,true,true),W)
   g.drawImage(now,x,116)
   title(g,'社区原窗景对照',x,506,18,muted)
   g.drawImage(old,x,531)
   assert(x+W<=w&&531+o.sy<h-44)
   for(const row of [116,531]){
    const center=g.getImageData(x+Math.floor(W/2),row,1,o.sy).data
    let seen=0
    for(let i=0;i<center.length;i+=4)if(center[i]>60)seen++
    assert(seen>.9*o.sy,o.id+' blank image')
   }
   x+=W+18
  }
  title(g,'保留同一套轨道与读数位置。两组均隐藏来件，仅对照背景。',18,h-26,18,mint)
 })
 png('sizes',c)
}
async function run(){
 await scene.load()
 const {images,assets,mobile,data}=await inspect()
 proof(images);sizeProof()
 const details={version:'v0.0.1',part:'ENV-01',test:'offline composition, logical units, no live host or touch',assets,mobile,sizes:data,source:await archive()}
 save('checks.json',JSON.stringify(details,null,2)+'\n')
 console.log(mobile,data.map(a=>[a.W,a.H,a.gap]))
}
run().catch(err=>{console.error(err);process.exitCode=1})
