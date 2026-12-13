'use strict'
// The B03 painters are the master. Never make a sprite by erasing items from a flattened frame.
const {fs,assert,sharp,file,save,hash,rel,local,prefix,unique,json,get,windows,sources,levels,layout,c,bench,b3,art,selection}=require('./common.cjs')
const play=b3('source/play.cjs'),chapter=art('shared','chapters.cjs'),{letter}=art('shared','clay.cjs')
const six=art('B04','pressure/source/layouts.json').six,p13=get('../b13/phase2/play/manifest')
const existing=new Map()
for(const [f,r]of Object.entries(get('../b07/manifest').textures))existing.set(r.sha256,{...r,file:f,origin:'B07'})
for(const t of selection.base)existing.set(t.sha256,{...t,origin:'B13'})
const pad=2,textures={},entries=[],seen=new Map(),bytesIndex=new Map()
const {min,max,floor,ceil,round}=Math
function paint(o,fn){
 return c.canvas(o.W*3,o.H*3,g=>{g.scale(3,3);fn(g)})
}
function trim(canvas){
 const {width:w,height:h}=canvas,a=canvas.getContext('2d').getImageData(0,0,w,h).data
 let l=w,t=h,r=-1,b=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]){
  l=min(l,x);t=min(t,y);r=max(r,x);b=max(b,y)
 }
 assert(l<=r&&t<=b)
 return [floor(l/3),floor(t/3),ceil((r+1)/3)-floor(l/3),ceil((b+1)/3)-floor(t/3)]
}
async function store(e,role,canvas,dst=trim(canvas),ratio=2,q=95){
 const [x,y,w,h]=dst,iw=round(w*ratio),ih=round(h*ratio)
 assert(dst.every(Number.isInteger)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=e.W&&y+h<=e.H)
 const a=canvas.getContext('2d').getImageData(x*3,y*3,w*3,h*3).data
 const buf=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 const key=[hash(buf),w,h,iw,ih,q].join('/')
 let id=seen.get(key)
 if(!id){
  const enc=await sharp(buf,{raw:{width:w*3,height:h*3,channels:4}})
   .resize(iw,ih,{fit:'fill'}).extend({top:pad,bottom:pad,left:pad,right:pad,extendWith:'copy'})
   .webp({quality:q,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer()
  const sha256=hash(enc)
  id=bytesIndex.get(sha256)
  const shared=existing.get(sha256)
  if(!id&&shared){
   id=shared.file
   const {width,height,bytes,rgba8}=shared
   textures[id]={width,height,bytes,rgba8,sha256,quality:q,origin:shared.origin}
   bytesIndex.set(sha256,id)
  }
  if(!id){
   const name='textures/'+e.window+'/'+role+'_L'+e.level+'.webp'
   id=rel(file(name))
   const width=iw+2*pad,height=ih+2*pad
   assert(max(width,height)<=2048&&!textures[id])
   save(name,enc)
   textures[id]={width,height,bytes:enc.length,rgba8:width*height*4,sha256,quality:q,origin:'B03'}
   bytesIndex.set(sha256,id)
  }
  seen.set(key,id)
 }
 e.parts.push({role,file:id,src:[pad,pad,iw,ih],dst})
}

function blankDock(g,o,status,labels){
 const {fillText,strokeText}=g
 g.strokeText=()=>{}
 g.fillText=function(word,x,y){
  const i=floor(labels.length/2),amount=labels.length%2===1,k=o.dock[i]
  assert(amount?Number.isInteger(+word):word.startsWith(k.name))
  labels.push({key:k.id,amount,x,y,font:g.font,color:g.fillStyle,line:g.lineWidth})
 }
 try{bench.dock(g,o,status)}finally{g.strokeText=strokeText;g.fillText=fillText}
 assert.equal(labels.length,6)
}

async function dock(e,o){
 o.dock=o.hits.slice(-3)
 for(const state of ['normal','empty']){
  const labels=[],tray=paint(o,g=>blankDock(g,o,state,labels)),[,y,,h]=trim(tray)
  const xs=[0,...o.dock.slice(1).map(a=>round(a.rect[0]-5*o.s)),o.W]
  e.labels[state]=labels
  for(let j=0;j<3;j++)await store(e,(state==='normal'?'dock':'empty')+j,tray,[xs[j],y,xs[j+1]-xs[j],h])
 }
}
function reuse(e,p,role){
 const id=rel(file('../b13/phase2/play/'+p.file)),t=p13.files[p.file]
 assert(selection.base.some(a=>a.file===id&&a.sha256===t.sha256))
 assert.equal(hash(fs.readFileSync(local(id))),t.sha256)
 const {width,height,rgba8,bytes,sha256}=t
 textures[id]={width,height,rgba8,bytes,sha256,origin:'B13'}
 const part={role,file:id,src:p.src,dst:p.dst.map(v=>v/2)}
 if(p.clip)part.clip=p.clip.map(v=>v/2)
 e.parts.push(part)
}
function bare(g,o){
 const rack=c.shelf.rack(g,{...o.rack,labels:Array(o.rack.cols).fill(''),counts:[],warn:false})
 for(const k of ['cells','heads','boxW','targets'])assert.deepEqual(rack[k],o.layout[k])
}
async function single(o,e){
 const {W,H,sy,shelfEnd:bottom,tray,s,deskH}=o
 const base=paint(o,g=>{bench.wall(g,o);bench.street(g,o);bench.desk(g,o)})
 await store(e,'window',base,[0,0,W,sy],1.5)
 await store(e,'worktop',base,[0,bottom,W,H-bottom],1.25)
 await store(e,'upperRail',paint(o,g=>bench.track(g,o,o.lanes[0])),undefined,1.75)
 const g=base.getContext('2d')
 g.save();g.setTransform(3,0,0,3,0,0);bare(g,o);g.restore()
 const cut=round(o.layout.cells[0].at(-1)[1]-1)
 await store(e,'headers',base,[0,sy,W,cut-sy],2)
 await store(e,'shelves',base,[0,cut,W,bottom-cut],1.5)
 for(const [i,[x,y,w,h]] of o.layout.heads.entries()){
  const word=o.rack.labels[i],size=min(h*.631,w*.84/word.length,29)*.98
  await store(e,'ink'+i,paint(o,g=>letter(g,word,x+w/2,y+h*.474,size,c.ink)),undefined,2,98)
 }
 const y=tray-8*s
 await store(e,'actor',paint(o,g=>c.stand(g,o.short?'small':'desk',W*.155,y,101*s,deskH+1.5*s)))
 await store(e,'tape',paint(o,g=>c.stand(g,'tape',W*.783,y,61*s,min(55*s,deskH-12))))
 await store(e,'stamp',paint(o,g=>c.stand(g,'stamp',W*.902,y+1,39*s,min(59*s,deskH-11))))
 await store(e,'target',paint(o,g=>play.cue(g,o)))
 if(o.level===1)for(const k of ['hand','note'])await store(e,k,paint(o,g=>bench.guide(g,o,o.layout.cells,k)))
 else await store(e,'glint',paint(o,g=>play.held(g,o,true)))
}
async function twin(o,e){
 const other=six.find(t=>t.id===o.id),p=p13.entries.find(t=>t.window===o.id&&t.parts[0].file.includes('six_window'))
 for(const k of ['sy','shelfEnd','tray','lanes','layout'])assert.deepEqual(other[k],o[k])
 assert(other.rack.counts.every(n=>n===0))
 const {W,sy,shelfEnd}=o
 const scene=art('B06','fresh/market/source/window.cjs').layers
 const base=paint(o,g=>{scene.木柜(g,o);scene.社区街道(g,o);scene.配送窗(g,o);bench.desk(g,o);bare(g,o)})
 let lane=0
 for(const part of p.parts){
  const r=part.role
  if(r==='dock')continue
  // Remove the B13 lettering and machines from the backing. Both are drawn independently.
  if(r==='window'){
   // The high pane keeps its own sharp edge. Do not bake the awning or cold box into the view.
   const cut=o.hud.y
   await store(e,'transom',base,[0,0,W,cut],2,95)
   await store(e,'window',base,[0,cut,W,sy-cut],1.75,94)
   await store(e,'canopy',paint(o,g=>scene.薄荷篷(g,o)),undefined,2,95)
   await store(e,'cooler',paint(o,g=>scene.花束与保温箱(g,o)),undefined,2,95)
  }else if(r==='signs'||r==='station'){
   const dst=part.dst.map(n=>n/2)
   assert.equal(dst[1],r==='signs'?sy:shelfEnd)
   await store(e,r==='signs'?'headers':'worktop',base,dst,r==='signs'?2:1.5)
  }else reuse(e,part,r==='rail'?(lane++?'lowerRail':'upperRail'):r)
 }
 await store(e,'symbols',paint(o,g=>chapter.signs(g,o,'fresh')),undefined,2,98)
 assert.equal(lane,2)
}
async function build(o){
 const {W,H,id:window,level,inset,bottom,wx,dy}=o,id='L'+level+'_'+window
 const record=sources.find(r=>r[1].endsWith('/L'+level+'/'+window+'.png'))
 const source=record[1],bytes=fs.readFileSync(local(source))
 assert.equal(bytes.length,+record[7]);assert.equal(+record[8],W*H*36)
 const e={id,W,H,level,window,source,sha256:hash(bytes),beforeBytes:bytes.length,beforeRGBA8:+record[8],
  safe:{inset,bottom,wx,dy},parts:[],labels:{},o}
 if(o.twin)await twin(o,e)
 else await single(o,e)
 await dock(e,o)
 const ids=unique(e.parts.filter(p=>!p.role.startsWith('empty')).map(p=>p.file))
 for(const k of ['bytes','rgba8'])e[k]=ids.reduce((n,f)=>n+textures[f][k],0)
 assert(e.rgba8<e.beforeRGBA8&&e.bytes<e.beforeBytes,id)
 entries.push(e)
 console.log(id,ids.length,e.bytes,e.rgba8)
}
async function main(){
 sharp.cache(false)
 await c.load();await chapter.loadTheme('fresh');await chapter.loadDevices()
 for(const level of levels)for(const i of windows.keys())await build(structuredClone(layout(level,i)))
 const records=Object.values(textures)
 assert.equal(new Set(records.map(t=>t.sha256)).size,records.length)
 json('manifest',{version:'v0.0.1',status:'B03 独立分层样稿，待评审',pad,units:'左上原点，src 为纹理像素，dst 与 clip 为逻辑像素，顺序为 x、y、宽、高。木台下方与后墙分片不含柜内件。',entries,textures})
 console.log(records.reduce((s,t)=>{s[t.origin]=(s[t.origin]||0)+1;return s},{}))
}
main().catch(e=>{console.error(e);process.exitCode=1})
