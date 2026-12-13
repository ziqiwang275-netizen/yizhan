'use strict'
// Repaint from B06e's existing drawing modules. No reads from the game or writes to its assets.
const {fs,path,assert,prefix,local,hash,read}=require('../../inventory.cjs')
const sharp=require('sharp')
const dir=prefix('B06')+'modes/',from=s=>require(local(dir+s))
const {bench,c}=from('source/base.cjs')
const layouts=read('B06','modes/source/layouts'),evening=from('source/evening.cjs')
const decor={promo:from('../afternoon/scene.cjs'),fresh:from('../fresh/market/source/window.cjs'),
 night:from('../night/source/window.cjs'),mega:from('../mega/source/window.cjs')}
const entries=[],textures={},cache=new Map(),pad=2
const {round,min,max}=Math
const disk=(name,buf)=>{const file=path.join(__dirname,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,buf)}
const paint=(o,fn)=>c.canvas(o.W*3,o.H*3,g=>{g.scale(3,3);fn(g)})
function bounds(canvas){
 const w=canvas.width,h=canvas.height,a=canvas.getContext('2d').getImageData(0,0,w,h).data
 let l=w,t=h,r=-1,b=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(!a[(y*w+x)*4+3])continue
  l=min(l,x);t=min(t,y);r=max(r,x);b=max(b,y)
 }
 assert(r>=l&&b>=t)
 l=Math.floor(l/3);t=Math.floor(t/3);r=Math.ceil((r+1)/3);b=Math.ceil((b+1)/3)
 return [l,t,r-l,b-t]
}
async function store(entry,role,canvas,dst=bounds(canvas),density=2,quality=94){
 const [x,y,w,h]=dst,iw=round(w*density),ih=round(h*density)
 const data=canvas.getContext('2d').getImageData(x*3,y*3,w*3,h*3).data
 const pixels=Buffer.from(data.buffer,data.byteOffset,data.byteLength)
 const key=hash(pixels)+'-'+[w,h,iw,ih,quality].join('-')
 let file=cache.get(key)
 if(!file){
  const bytes=await sharp(pixels,{raw:{width:w*3,height:h*3,channels:4}})
   .resize(iw,ih,{fit:'fill',kernel:'lanczos3'})
   .extend({top:pad,bottom:pad,left:pad,right:pad,extendWith:'copy'})
   .webp({quality,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer()
  const {width,height}=await sharp(bytes).metadata()
  assert(width===iw+pad*2&&height===ih+pad*2&&max(width,height)<=2048)
  const code=hash(bytes)
  file='textures/'+role+'_'+entry.window+'_'+entry.key+'.webp'
  const same=Object.keys(textures).find(f=>textures[f].sha256===code)
  if(same)file=same
  else{
   assert(!textures[file],file)
   textures[file]={width,height,bytes:bytes.length,rgba8:width*height*4,sha256:code,quality}
   disk(file,bytes)
  }
  cache.set(key,file)
 }
 const part={role,file,src:[pad,pad,iw,ih],dst}
 entry.parts.push(part)
 return part
}
function dock(g,o,labels){
 const stroke=g.strokeText,fill=g.fillText
 // Record type separately from the ceramic surfaces; read inventory at draw time.
 g.strokeText=()=>{}
 g.fillText=(word,x,y)=>{
  const i=Math.floor(labels.length/2)
  assert([o.dock[i].name,String(o.dock[i].amount)].includes(word))
  labels.push({key:o.dock[i].id,amount:labels.length%2===1,x,y,font:g.font,color:g.fillStyle,line:g.lineWidth})
 }
 try{assert.deepEqual(bench.dock(g,o),o.dock)}
 finally{g.strokeText=stroke;g.fillText=fill}
 assert.equal(labels.length,6)
}
async function frame(o){
 const {id:window,W,H,s,sample:d,sy,shelfEnd,tray,deskH}=o,key=d.id
 const source=dir+'plates/'+o.plate+'.webp'
 const old=fs.readFileSync(local(source)),m=await sharp(old).metadata()
 assert.equal(m.width,2*W);assert.equal(m.height,2*H)
 const entry={key,window,id:key==='heavy_express'?'daily':'daily_'+key,source,W,H,
  beforeBytes:old.length,beforeRGBA8:m.width*m.height*4,originalHash:hash(old),parts:[],labels:[]}
 // Keep glass lighting behind the belt and shop. Flatten only the opaque shell under the rack.
 const room=paint(o,g=>{
  if(key==='night_rush')evening.draw(g,o)
  else if(key==='dual_turbo')evening.market(g,o)
  else decor[d.theme].draw(g,o)
  bench.desk(g,o)
 })
 await store(entry,'window',room,[0,0,W,sy],1.5,93)
 await store(entry,'worktop',room,[0,shelfEnd,W,H-shelfEnd],1.25,94)
 for(const [i,l]of o.lanes.entries()){
  await store(entry,'rail'+i,paint(o,g=>bench.track(g,o,l)),undefined,1.75,95)
 }
 const g=room.getContext('2d')
 g.save();g.setTransform(3,0,0,3,0,0)
 const now=c.shelf.rack(g,{...o.rack,labels:Array(d.cols).fill(''),counts:[],warn:false})
 g.restore()
 assert.deepEqual(now.cells,o.layout.cells);assert.deepEqual(now.heads,o.layout.heads)
 // Infer shelf breaks from the reference cut lines, with first/last row lips kept distinct.
 const cells=now.cells[0].slice().reverse(),pitch=cells[1][3]/.911
 const cuts=cells.map(([x,y],i)=>round(y-(i?.045:.013)*pitch))
 const band=(role,from,to)=>store(entry,role,room,[0,from,W,to-from],1.5,94)
 await band('headers',sy,cuts[0])
 await band('upper',cuts[0],cuts[1])
 const repeat=await band('middle',cuts[1],cuts[2])
 for(let i=2;i<cuts.length-1;i++)entry.parts.push({...repeat,dst:[0,cuts[i],W,cuts[i+1]-cuts[i]]})
 await band('lower',cuts.at(-1),shelfEnd)
 const operator=paint(o,q=>{
  if(d.scale)c.stand(q,'small_left',W*.829,tray-8*s,79*s,deskH-8)
  else if(d.bin)c.stand(q,'avatar',W*.157,tray-8*s,67*s,deskH-8)
  else c.stand(q,o.short?'small':'desk',W*.155,tray-8*s,101*s,deskH+1.5*s)
 })
 await store(entry,'clerk',operator)
 if(!d.scale&&!d.bin){
  await store(entry,'tools',paint(o,q=>{
   c.stand(q,'tape',W*.783,tray-8*s,61*s,min(55*s,deskH-12))
   c.stand(q,'stamp',W*.902,tray-8*s+1,39*s,min(59*s,deskH-11))
  }))
 }
 await store(entry,'dock',paint(o,q=>dock(q,o,entry.labels)))
 entry.files=[...new Set(entry.parts.map(t=>t.file))]
 for(const k of ['bytes','rgba8'])entry[k]=entry.files.reduce((n,f)=>n+textures[f][k],0)
 assert(entry.rgba8<entry.beforeRGBA8)
 entries.push(entry)
 console.log(o.plate,entry.files.length,entry.bytes,entry.rgba8)
}
async function main(){
 sharp.cache(false)
 await c.load()
 for(const d of Object.values(decor))await d.load()
 for(const versions of Object.values(layouts))for(const o of versions)if(o.sample.mode==='daily')await frame(o)
 assert.equal(entries.length,20)
 disk('manifest.json',JSON.stringify({version:'v0.0.1',pad,units:'src texture pixels, dst logical pixels. Origin top left.',entries,textures},null,2)+'\n')
 console.log('unique',Object.keys(textures).length)
}
main().catch(err=>{console.error(err);process.exitCode=1})
