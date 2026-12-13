'use strict'
const {assert,path,fs,rel,local,doc,rows,p2,unique,at}=require('./source.cjs')
const {study}=require('../../b12/phase3/source.cjs')
const atlas=doc('atlas'),scenes=doc('../scenes/scenes').scenes,report=doc('../phase2/report')
const [home,play,daily,workshop]=['home','play','daily','workshop'].map(k=>doc('../phase2/'+k+'/manifest'))
const parts=(type,e)=>e.parts.map(p=>p2(type+'/'+p.file))
const plates=['home','play','workshop'].flatMap((type,i)=>[home,play,workshop][i].entries.map(e=>({
 source:e.source,type,key:e.key||e.id,window:e.window,files:parts(type,e)
})))
const previews={}
function preview(type){
 if(previews[type])return previews[type]
 const night=type==='night'
 const folder=local('art-review/'+(night?'B06/v0.0.1/night':'B04/v0.0.1/pressure'))
 const html=fs.readFileSync(path.join(folder,'index.html'),'utf8')
 const prefix='<script>const '+(night?'DATA':'PRESSURE')+'='
 const i=html.indexOf(prefix),end=html.indexOf('</script>',i)
 assert(i>=0&&end>i)
 const data=JSON.parse(html.slice(i+prefix.length,end).trim().replace(/;$/,''))
 const refs=night?study('night/source/render.cjs',s=>s.slice(0,s.indexOf('const fx=require'))+'return refs'):require(path.join(folder,'source/bake.cjs')).parts()
 const sources={},images={}
 for(const [key,file]of Object.entries(refs)){
  const src=rel(file),url=data.imgs[key]
  assert(url.startsWith('data:image/webp;base64,'),src)
  images[key]=Buffer.from(url.split(',')[1],'base64')
  if(sources[src])assert(images[sources[src]].equals(images[key]))
  sources[src]=key
 }
 return previews[type]={folder,data,sources,images}
}
const inlineId=(id,src)=>'embedded/'+(id==='night'?'night':'pressure')+'/'+src
function inline(){
 const result=new Map()
 for(const [id,,kind,src,,,,,w,h,bytes] of rows('../scenes/references')){
  if(!['six','peak','night'].includes(id)||kind!=='分件')continue
  const name=inlineId(id,src)
  if(result.has(name))continue
  const {folder,images,sources}=preview(id==='night'?'night':'pressure')
  const key=sources[src],buf=images[key]
  assert(buf&&buf.length===+bytes,src)
  result.set(name,{src,key,location:rel(folder)+'/index.html#'+key,buf,w:+w,h:+h})
 }
 return result
}
function ambient(){
 const bands=[]
 for(const phase of ['phase2','phase3']){
  const dir='../../b12/'+phase+'/'
  for(const [theme,all] of Object.entries(doc(dir+'under/anchors'))){
   const extra=({night:['lamp0','lamp1'],mega:['clamp','tote']})[theme]||[]
   for(const [window,{file,box}]of Object.entries(all)){
    const files=[at(dir+file),...extra.map(n=>at(dir+'under/'+n+'.webp'))]
    const copies=theme==='mega'?2:1
    bands.push({theme,window,box,files,copies,cache:box[2]*box[3]*36*copies})
   }
  }
 }
 return bands
}
function requested(s,mode='core'){
 const {id,window}=s
 if(id==='home')return unique([...home.actors.map(a=>a.file),...home.entries.filter(e=>e.window===window&&home.defaultKeys.includes(e.key)).flatMap(e=>parts('home',e))])
 const plate=plates.find(p=>p.source===s.plate)
 assert(plate,s.plate)
 if(id.startsWith('daily')){
  const d=daily.scenes.find(a=>a.id===id&&a.window===window)
  return unique([...plate.files,...(mode==='pause'?d.files:d.coreFiles).map(f=>p2('daily/'+f))])
 }
 const files=mode==='frame'?s.maxFrame.files:s.files
 return unique(files.flatMap(f=>f===s.plate?plate.files:atlas.sources.some(a=>a.source===f)?[f]:[inlineId(id,f)]))
}
module.exports={atlas,scenes,report,home,play,daily,workshop,plates,preview,inline,ambient,requested}
