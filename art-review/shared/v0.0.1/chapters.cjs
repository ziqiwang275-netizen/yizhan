'use strict'
// Offline plates only. Load the same windows, sign layers and cutouts used by
// the chapter previews, while keeping the caller's layout, state and hit areas.
const assert=require('node:assert/strict')
const path=require('node:path')
const {loadImage}=require('@napi-rs/canvas')
const themeRoot=path.resolve(__dirname,'../../B06/v0.0.1')
const themes={promo:themeRoot,fresh:path.join(themeRoot,'fresh/market')}
const boards={},tools={}
const products=['fish','milk_tea','capsule','tulip','donut','ramen']
const parcels={}
async function loadTheme(name){
 if(boards[name])return
 const dir=themes[name]
 // Defer the scene import until B03's bench and shared assets are initialized.
 const backdrop=require(path.join(dir,name==='promo'?'afternoon/scene.cjs':'source/window.cjs'))
 const sign=require(path.join(dir,'source/sign.js'))
 const {sources,items}=require(path.join(dir,'source/parts.json'))
 const imgs={}
 await backdrop.load()
 for(const [i,e]of sources.entries()){
  imgs['symbol'+i]=await loadImage(path.resolve(dir,e.icon))
  imgs['plaque'+i]=await loadImage(path.resolve(dir,e.plaque||e.base))
 }
 const keys=name==='fresh'?products:sources.map(e=>e.key)
 parcels[name]=[]
 for(const [i,key]of keys.entries()){
  if(name==='fresh')assert.equal(items.find(item=>item.key===key)?.zone,i,key)
  const file=path.resolve(dir,'packages',key+'.png')
  const image=await loadImage(file)
  assert.equal(image.width,360);assert.equal(image.height,321)
  parcels[name].push({file,image})
 }
 boards[name]={backdrop,sign,sources,imgs}
}
async function loadDevices(){
 for(const [id,group]of [['scale','weigh'],['bin','returns']]){
  if(tools[id])continue
  const dir=path.resolve(__dirname,'../../B05/v0.0.1',group)
  const {files,draw}=require(path.join(dir,'device.js')),sprites={}
  for(const [k,f]of Object.entries(files))sprites[k]=await loadImage(path.resolve(dir,f))
  tools[id]={draw,sprites}
 }
}
function device(g,{id,rect}){
 const {draw,sprites}=tools[id]
 g.save();draw(g,sprites,{rect,ms:-1,count:0,locked:false,reduced:true});g.restore()
}
function background(g,o,name){
 boards[name].backdrop.draw(g,o)
}
function signs(g,o,name){
 const {sign,sources,imgs}=boards[name]
 for(const [i,head]of o.layout.heads.entries()){
  const word=o.rack.labels[i]
  assert.equal(word,sources[i].label)
  const [x,y,w,h]=head,{icon:[ix,iy,iw,ih],text:[tx,cy,tw,size]}=sign.fit(head)
  assert(ix>=x-.01&&iy>=y-.01&&iy+ih<=y+h+.01&&ix+iw<=tx&&tx+tw<=x+w+.01&&cy+size/2<=y+h)
  sign.draw(g,imgs,head,i,word)
 }
}
function rack(g,o,name,options={}){
 const shelf=require('../../B03/v0.0.1/shelf/draw.cjs')
 o.layout=shelf.rack(g,{...o.rack,warn:false,...options,labels:Array(o.rack.cols).fill('')})
 signs(g,o,name)
 return o.layout
}
module.exports={loadTheme,loadDevices,background,signs,rack,device,parcels}

