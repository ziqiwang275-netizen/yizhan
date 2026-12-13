'use strict'
const {k,hud,shelf,canvas,im,ink,cocoa,rect,label,put,center,shade,ellipse,scaled,img,spec,ver,region,props,items,config,panel,save,out,json,root,load,icon}=require('./common.cjs')
const {wall,street,track,desk,station,dock,guide}=require('./bench.cjs')
const chapter=require('../../../shared/v0.0.1/chapters.cjs')
const Zip=require('jszip'),{loadImage}=require('@napi-rs/canvas')
function layer(o,fn){
 return canvas(o.W*3,o.H*3,g=>{g.scale(3,3);fn(g)})
}
function stickers(){
 chapter.parcels.fresh.forEach(({file},i)=>out('packages/fresh_'+i+'.png',require('node:fs').readFileSync(file)))
 region.slice(0,3).forEach((text,i)=>{
 const c=canvas(360,321,g=>shelf.box(g,{cx:180,cy:160.5,w:360,col:i,label:text,shadow:false}))
 save('packages/region_'+i,c)
 })
}
function freshBox(g,col,x,y,w){
 center(g,im.contact,x,y+w*321/360*.492,w*1.135,w*.114)
 center(g,chapter.parcels.fresh[col].image,x,y,w,w*321/360)
}
function held(g,o,glintsOnly=false){
 const {cells,boxW:w}=o.layout
 const [x,y,b,h]=cells[0][2],cx=x+b/2,cy=y+h*.369
 if(!glintsOnly)shelf.box(g,{cx,cy,w:w*.954,angle:-.145,col:0,label:'东区',shadow:false})
 g.save();g.translate(cx+w*.495,cy-h*.188);g.rotate(.24)
 for(let i=0;i<2;i++){
 g.save();g.rotate(i*.61)
 shade(g,2,.8,()=>rect(g,-1,-11,3.5,10,2,'#fff699'),'#ff9514')
 g.restore()
 }
 g.restore()
}
function cue(g,o){
 const {level}=o
 const [x,y,w,h]=o.layout.cells[0][2],z=Math.min(w,h),dw=Math.min(w*.85,h*1.29),dh=h*.55
 const dash=clamp(z*.111,4,11),r=()=>{g.save();g.lineCap='round';g.beginPath();g.roundRect(x+(w-dw)/2,y+h*.932-dh,dw,dh,z*.109);g.strokeStyle='#FFF6A0';g.lineWidth=clamp(z*.033,1.6,3.3);g.setLineDash([dash,dash*.89]);g.stroke();g.restore()}
 shade(g,z*.103,0,()=>shade(g,z*.028,0,r,'#ffd018'),'#ffbd13')
 if(level===2)center(g,im.hover,x+w/2,y+h*.787,Math.min(w*.78,h*1.15),h*.232)
}
function packages(g,o,idx){
 const l=o.lanes[idx]
 for(const [i,col] of l.order.entries()){
 const x=l.positions[i]*o.W
 if(o.twin)freshBox(g,col,x,l.cy,l.boxW)
 else shelf.box(g,{cx:x,cy:l.cy,w:l.boxW,col,label:o.rack.labels[col]})
 }
}
function draw(o,master=false,kind=o.twin?'both':'none',status='normal'){
 const {W,H,level,twin}=o,all=[],main=canvas(W*3,H*3),plate=canvas(W*3,H*3)
 function add(name,fn,interactive=false,hidden=false){
 const c=layer(o,fn)
 if(master)all.push({name,hidden,png:c.toBuffer('image/png')})
 if(hidden)return
 for(const z of (interactive?[main]:[main,plate])){
 const g=z.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(c,0,0)
 }
 }
 if(twin){
  const layers=require('../../../B06/v0.0.1/fresh/market/source/window.cjs').layers
  const {木柜,...windowLayers}=layers
  add('内墙和上檐',g=>木柜(g,o))
  add('鲜活窗景、薄荷篷和保温箱',g=>{for(const render of Object.values(windowLayers))render(g,o)})
 }else{
  add('内墙和上檐',g=>wall(g,o))
  add('窗外街景与窗框',g=>street(g,o))
 }
 for(const [i,l] of o.lanes.entries())add((i?'下':'上')+'层传送带与进出口',g=>track(g,o,l))
 add('台面与前沿',g=>desk(g,o))
 add('可变货架与柜内件',g=>{
  if(!twin){o.layout=shelf.rack(g,{...o.rack,warn:false});return}
  const {cells,boxW}=chapter.rack(g,o,'fresh',{counts:[]})
  for(const [i,count]of o.rack.counts.entries())for(const [x,y,w,h]of cells[i].slice(0,count)){
   freshBox(g,i,x+w/2,y+h-boxW*321/360*.497,boxW)
  }
 })
 add('顶部仪表',g=>{const {pause}=hud.draw(g,o.hud);o.hits=[{id:'pause',name:'暂停',rect:pause}]})
 add('台面陈设或投放区',g=>o.hits.push(...station(g,o,kind)))
 if(kind!=='relax')add('道具底栏',g=>o.hits.push(...dock(g,o,status)))
 for(const i of o.lanes.keys())add((i?'下':'上')+'层来件',g=>packages(g,o,i),true)
 if(level===1||level===2){
 add('东区接收提示',g=>cue(g,o),true)
 if(level===2)add('手中件与高光',g=>held(g,o),true)
 else add('两列教学指引',g=>guide(g,o,o.layout.cells),true)
 }
 if(master){
 add('安全区',g=>{rect(g,0,0,W,o.inset,0,'#e9323b77');rect(g,0,H-o.bottom,W,o.bottom,0,'#e9323b77')},false,true)
 for(const n of ['wx','dy'])add(n==='wx'?'微信菜单占位':'抖音菜单占位',g=>rect(g,...o[n],20,'#231916cc'),false,true)
 add('整列接收区和按钮热区',g=>{for(const a of [...o.layout.targets,...o.hits.map(b=>b.rect)]){rect(g,...a,3,'#19d78f53');g.strokeStyle='#12624f';g.strokeRect(...a)}},false,true)
 add('移动件抓取范围',g=>{for(const l of o.lanes)for(const x of l.positions)ellipse(g,x*W,l.cy,W*94/1080,W*94/1080,'#da513982')},false,true)
 }
 return {main,plate,all}
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
async function ora(o,all){
 const z=new Zip(),stack=[],c=canvas(1080,2340),g=c.getContext('2d')
 g.imageSmoothingEnabled=false
 z.file('mimetype','image/openraster')
 for(const [i,{name,png,hidden}] of all.entries()){
 const src='data/layer_'+i+'.png'
 z.file(src,png)
 if(!hidden)g.drawImage(await loadImage(png),0,0)
 stack.unshift('<layer name="'+name+'" src="'+src+'" x="0" y="0" opacity="1.0" visibility="'+(hidden?'hidden':'visible')+'" composite-op="svg:src-over"/>')
 }
 z.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.3" name="B03 第 '+o.level+' 关" w="1080" h="2340"><stack>\n'+stack.join('\n')+'\n</stack></image>')
 z.file('mergedimage.png',c.toBuffer('image/png'))
 z.file('Thumbnails/thumbnail.png',scaled(c,118).toBuffer('image/png'))
 out('source/level_'+o.level+'.ora',await z.generateAsync({type:'nodebuffer',compression:'STORE'}))
}
async function main(){
 await load();await chapter.loadTheme('fresh');await chapter.loadDevices();stickers()
 const wins=[],shots=[]
 for(const level of [2,1,56]){
 const variants=[]
 for(const v of spec){
 const o=config(v,level)
 const {main,plate}=draw(o),name='/L'+level+'/'+o.id,one=scaled(main,o.W,o.H)
 save('hd'+name,main);save('plates'+name,plate);save('screens'+name,one)
 if(o.W===390)shots.push(one)
 variants.push(one);wins.push(o)
 console.log(name,o.rack.h,o.layout.boxW)
 }
 save(level===2?'overview':'level_'+level,panel(variants,ver,'第 '+level+' 关 · '+({1:'两列教学',2:'三列悬停',56:'六列双带试读'})[level]))
 const o=config([360,780,44,31],level),{all}=draw(o,true)
 await ora(o,all)
 json('source/master_'+level,o)
 }
 save('levels',panel([shots[1],shots[0],shots[2]],['第 1 关 · 教学','第 2 关 · 悬停','第 56 关 · 布局试读'],'三关对照'))
 const ref=await loadImage(require('node:path').resolve(root,'../../../docs/美术预览/v0.0.1/02-局内分拣.png'))
 const short=await loadImage(require('node:path').join(root,'screens/L2/360x640.png'))
 save('reference',panel([scaled(ref,390),shots[0],short],['已确认效果图 02','基准屏','短屏'],'原图与手机排版'))
 json('source/windows',wins)
}
module.exports={draw,layer,packages,held,cue,stickers}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
