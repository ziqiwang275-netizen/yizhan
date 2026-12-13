'use strict'
// B07 artwork only. Rebuild from the artists' component painters, never cut a flattened screenshot.
const {fs,path,assert,sharp,rel,local,prefix,file,save,hash,json,read,b07,art,windows,scenes,unique}=require('./common.cjs')
const room=b07('levels/room/source/build.cjs'),screens=b07('levels/source/layouts.json')
const {groups,layouts}=b07('dialogs/board/source/layout.cjs')
const {bench,c}=art('B06','modes/source/base.cjs')
const promo=art('B06','afternoon/scene.cjs'),mega=art('B06','mega/source/window.cjs')
const workshop=read('../b13/phase2/workshop/manifest'),approved=read('../final/selection').base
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
  const shared=approved.find(t=>t.sha256===sha256)
  if(!id&&shared){
   id=shared.file
   const {width,height,bytes,rgba8}=shared
   textures[id]={width,height,bytes,rgba8,sha256,quality:q,origin:'B13'}
   bytesIndex.set(sha256,id)
  }
  if(!id){
   const name='textures/'+e.window+'/'+role+'_'+e.group+'_'+e.key+'.webp'
   id=rel(file(name))
   const width=iw+2*pad,height=ih+2*pad
   assert(max(width,height)<=2048&&!textures[id])
   save(name,enc)
   textures[id]={width,height,bytes:enc.length,rgba8:width*height*4,sha256,quality:q,origin:'B07'}
   bytesIndex.set(sha256,id)
  }
  seen.set(key,id)
 }
 e.parts.push({role,file:id,src:[pad,pad,iw,ih],dst})
}
function entry(group,key,o){
 const name=prefix('B07')+group+(group==='dialogs'?'/board':'')+'/plates/'+key+'_'+o.id+'.webp'
 const rec=scenes.find(r=>r[1]===name),src=fs.readFileSync(local(name))
 assert.equal(src.length,+rec[7])
 return {group,key,window:o.id,W:o.W,H:o.H,source:name,sha256:hash(src),beforeBytes:+rec[7],beforeRGBA8:+rec[8],
  safe:{inset:o.inset,bottom:o.bottom,wx:o.wx,dy:o.dy},parts:[],labels:[]}
}
function finish(e){
 const ids=unique(e.parts.map(p=>p.file))
 for(const k of ['bytes','rgba8'])e[k]=ids.reduce((n,f)=>n+textures[f][k],0)
 assert(e.rgba8<e.beforeRGBA8,[e.group,e.key,e.window,e.rgba8,e.beforeRGBA8].join('/'))
 entries.push(e)
}
async function hall(o,group){
 const levels=group==='levels',themes=room.themes.filter(k=>levels||k!=='fresh')
 if(!levels)o={...o,gridY:o.inset+49,gridEnd:o.H-o.bottom-126*o.s}
 const {W,H,s}=o,d=room.layout(o),a=floor(d.top*s),b=ceil(d.end*s)
 const coat=(k,t='region')=>paint(o,g=>room.draw(g,o,t,k))
 const e=entry(group,themes[0],o),wood=coat('wood')
 // The wood painter uses a solid middle behind the pinboard. Retain its actual colour.
 e.fill='#d59663'
 const start=floor((d.shelf-3)*s),edge=ceil(16*s)
 await store(e,'timberTop',wood,[0,start,W,a+edge-start],1.25,90)
 await store(e,'timberFoot',wood,[0,b-edge,W,H-b+edge],1.25,90)
 const under=e.parts.splice(0)
 await store(e,'transom',coat('frame'),undefined,1.5,92)
 if(levels)await store(e,'helper',coat('helper'))
 // Four narrow strips leave the centre hollow. Their inner edges are covered by the felt.
 const rail=coat('rail'),[x,y,w,h]=trim(rail),l=ceil(16*s),u=a+l,v=b-l
 await store(e,'rimTop',rail,[x,y,w,u-y],1.75,93)
 await store(e,'rimLeft',rail,[0,u,l,v-u],1.75,93)
 await store(e,'rimRight',rail,[W-l,u,l,v-u],1.75,93)
 await store(e,'rimFoot',rail,[x,v,w,h+y-v],1.75,93)
 await store(e,'felt',coat('cushion'),undefined,1.25,93)
 for(const theme of themes){
  const p=entry(group,theme,o)
  p.fill=e.fill;p.parts.push(...under)
  await store(p,'window',coat('windowView',theme),undefined,1.75,93)
  p.parts.push(...e.parts)
  finish(p)
 }
}
// Keep the hand-set font and baseline, but keep names, quantities and zero states out of the art.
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
async function station(o,key){
 const {W,H,sy,shelfEnd,deskH,s,tray}=o,challenge=key==='challenge'
 const e=entry('dialogs',key,o)
 const base=paint(o,g=>{
  if(key==='easy'){bench.wall(g,o);bench.street(g,o)}
  else (key==='brisk'?mega:promo).draw(g,o)
  bench.desk(g,o)
 })
 await store(e,'window',base,[0,0,W,sy],1.5)
 await store(e,'worktop',base,[0,shelfEnd,W,H-shelfEnd],1.25)
 await store(e,'track',paint(o,g=>bench.track(g,o,o.lanes[0])),undefined,1.75)
 const g=base.getContext('2d')
 g.save();g.setTransform(3,0,0,3,0,0)
 const rack=c.shelf.rack(g,{...o.rack,labels:Array(o.rack.cols).fill(''),counts:[],warn:false})
 g.restore()
 assert.deepEqual(rack.cells,o.layout.cells);assert.deepEqual(rack.heads,o.layout.heads)
 const cut=round(rack.cells[0].at(-1)[1]-1)
 await store(e,'headers',base,[0,sy,W,cut-sy],key==='easy'?2:1.75)
 await store(e,'shelves',base,[0,cut,W,shelfEnd-cut],1.5)
 if(key==='easy'){
  const {letter}=art('shared','clay.cjs')
  for(const [i,[x,y,w,h]] of rack.heads.entries()){
   const word=o.rack.labels[i],size=min(h*.631,w*.84/word.length,29)*.98
   await store(e,'ink'+i,paint(o,g=>letter(g,word,x+w/2,y+h*.474,size,c.ink)),undefined,2,98)
  }
 }
 if(!challenge)await store(e,'clerk',paint(o,g=>c.stand(g,o.short?'small':'desk',W*.155,tray-8*s,101*s,deskH-4)))
 await store(e,'tools',paint(o,g=>{
  c.stand(g,'tape',W*(challenge?.766:.783),tray-(challenge?7:8)*s,61*s,min(55*s,deskH-12))
  c.stand(g,'stamp',W*(challenge?.899:.902),tray-(challenge?6:8)*s+(challenge?0:1),39*s,min(59*s,deskH-11))
 }))
 return e.parts
}
async function dialogs(i){
 const sets={},docks={}
 for(const k of ['challenge','easy','mild','brisk'])sets[k]=await station(groups[k][i],k)
 const day=workshop.entries.find(v=>v.key==='scan_mystery'&&v.window===windows[i])
 sets.daily=day.parts.map(p=>{
  const id=rel(file('../b13/phase2/workshop/'+p.file)),t=workshop.textures[p.file]
  assert(approved.some(s=>s.file===id&&s.sha256===t.sha256),id)
  textures[id]={...t,origin:'B13'}
  return {...p,file:id}
 })
 for(const [k,list] of Object.entries(layouts)){
  const d=list[i],o=groups[k][i],e=entry('dialogs',k,o)
  e.set=d.mode==='relax'?k:d.mode
  e.parts.push(...sets[e.set])
  if(d.mode==='daily')e.labels=day.labels
  if(d.mode==='challenge'){
   const state=d.dock.map(v=>v.state),code=state.join('-')
   if(!docks[code]){
    const row={...e,parts:[],labels:[]}
    const tray=paint(o,g=>blankDock(g,o,state,row.labels))
    const [,y,,h]=trim(tray),xs=[0,...o.dock.slice(1).map(a=>round(a.rect[0]-5*o.s)),o.W]
    for(let j=0;j<3;j++)await store(row,'dock'+j,tray,[xs[j],y,xs[j+1]-xs[j],h])
    docks[code]=row
   }
   e.parts.push(...docks[code].parts);e.labels=docks[code].labels
  }
  e.board={mode:d.mode,counts:d.counts,queue:d.revived?'empty':d.mode==='relax'||k==='daily'?'sample':'backlog',
   dock:d.dock.map(v=>({id:v.id,state:v.state,amount:v.amount})),pause:d.pause,stopRect:d.stopRect}
  finish(e)
 }
}
async function main(){
 sharp.cache(false)
 await room.load();await c.load();await promo.load();await mega.load()
 for(const [i,o] of screens.entries()){
  assert.equal(o.id,windows[i])
  for(const group of ['levels','results'])await hall(o,group)
  await dialogs(i)
  console.log(o.id,entries.length,Object.keys(textures).length)
 }
 assert.deepEqual(entries.map(e=>e.source).sort(),scenes.map(r=>r[1]).sort())
 json('manifest',{version:'v0.0.1',scope:'B07 离线分层候选，待签收',pad,
  units:'file 相对仓库根。左上原点，src 纹理像素，dst 手机逻辑像素，均为 [x,y,w,h]。按数组顺序绘制。',textures,entries})
}
main().catch(e=>{console.error(e);process.exitCode=1})
