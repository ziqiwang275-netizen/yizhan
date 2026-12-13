'use strict'
const {fs,assert,hash,windows,local,loadImage,createCanvas,get,json,unique,prefix,rgba,verifyEdge,sources,layout}=require('./common.cjs')
const {q,d,files,load,frame,original,diff}=require('./render.cjs')
const gap=([x,y,w,h],[a,b,c,e])=>Math.max(x-a-c,a-x-w,y-b-e,b-y-h)
const hits={rectangles:0,circles:0,shortest:Infinity,columns:Infinity,diameter:Infinity,buttonGap:Infinity}
function geometry(e,i){
 const {o}=e,ref=layout(e.level,i)
 for(const k of ['hits','lanes','rack','layout','hud','inset','bottom','wx','dy'])assert.deepEqual(o[k],ref[k],e.id+' '+k)
 const {layout:L,rack,lanes}=o
 const rects=e.hits.filter(h=>h.rect)
 for(const [j,t]of rects.entries()){
  const [x,y,w,h]=t.rect
  assert(Math.min(w,h)>=44&&x>=0&&x+w<=e.W+.001&&y>=o.inset&&y+h<=e.H-o.bottom+.001)
  assert(gap(t.rect,o.wx)>=0&&gap(t.rect,o.dy)>=0)
  for(const prev of rects.slice(0,j)){
   const free=gap(prev.rect,t.rect)
   assert(free>=-.001,t.id)
   if(![prev,t].some(r=>r.id.startsWith('column')))hits.buttonGap=Math.min(free,hits.buttonGap)
  }
  hits.rectangles++
  hits.shortest=Math.min(w,h,hits.shortest)
 }
 const cols=rects.filter(t=>t.id.startsWith('column'))
 assert.equal(cols.length,rack.cols)
 for(const [j,{rect:[x,y,w,h]}]of cols.entries()){
  hits.columns=Math.min(hits.columns,w)
  assert.equal(L.cells[j].length,rack.rows)
  assert(L.cells[j][rack.counts[j]])
  for(const [a,b,c,k]of L.cells[j])assert(a>=x-.001&&b>=y-.001&&a+c<=x+w+.001&&b+k<=y+h+.001)
 }
 for(const {circle:[x,y,r]}of e.hits.filter(h=>h.circle)){
  assert(2*r>=44&&x>=r&&x<=e.W-r&&y>=o.work&&y<=o.sy)
  assert.equal(lanes.flatMap(l=>l.positions.map(p=>Math.hypot(x-p*o.W,y-l.cy))).filter(n=>n<.001).length,1)
  hits.circles++;hits.diameter=Math.min(hits.diameter,r*2)
 }
}
function old(g,img,e){g.imageSmoothingQuality='high';g.drawImage(img,0,0,e.W,e.H)}
function compare(e,source,sample,scale,opt){
 const c=createCanvas(e.W*scale,e.H*scale),g=c.getContext('2d')
 g.scale(scale,scale);old(g,source,e)
 const diffData=diff(c,frame('L'+e.level+'-'+sample,windows.indexOf(e.window),scale,opt))
 assert(diffData.mae<3&&!diffData.alpha,e.id+' '+sample+' '+JSON.stringify(diffData))
 return diffData
}
async function main(){
 const manifest=get('manifest')
 await load()
 for(const [f,t]of Object.entries(d.assets)){
  assert(!/\/(hd|plates|proof|screens)\//.test(f))
  const buf=fs.readFileSync(local(f)),pic=files[f]
  assert.equal(hash(buf),t.sha256,f);assert.equal(buf.length,t.bytes)
  assert.equal(pic.width,t.width);assert.equal(pic.height,t.height)
  assert.equal(t.width*t.height*4,t.rgba8)
  if(manifest.textures[f])verifyEdge(await rgba(buf),{x:2,y:2,w:t.width-4,h:t.height-4,id:f},2,true)
 }
 const html=fs.readFileSync(local(prefix('B03')+'index.html'),'utf8')
 const {screens}=JSON.parse(html.match(/<script id="data" type="application\/json">([^]*?)<\/script>/)[1])
 const comparisons=[],tested=[]
 assert.deepEqual(q.entries.map(e=>e.source).sort(),sources.map(r=>r[1]).sort())
 for(const [j,e]of q.entries.entries()){
  const i=windows.indexOf(e.window),ref=screens.find(s=>s.id===e.window&&s.level===e.level)
  assert.equal(e.sha256,hash(fs.readFileSync(local(e.source))))
  geometry(e,i)
  for(const p of e.parts){
   const [x,y,w,h]=p.src,t=d.assets[p.file]
   assert(x>=2&&y>=2&&x+w+2<=t.width&&y+h+2<=t.height)
   assert(p.dst[2]>0&&p.dst[3]>0)
  }
  for(const hero of [true,false]){
   const bytes=Buffer.from((hero?ref.still:ref.plate).split(',')[1],'base64')
   if(!hero)assert.equal(e.preview.sha256,hash(bytes))
   const inputs=[['embedded2x',await loadImage(bytes)],['source3x',await original(e,hero)]]
   for(const [origin,img]of inputs)for(const scale of [1,2]){
    const delta=compare(e,img,hero?'hero':'stock',scale,{backdrop:!hero})
    comparisons.push({id:e.id,origin,kind:hero?'full':'plate',scale,...delta})
   }
  }
  const group='L'+e.level
  assert.deepEqual([...q.trial[e.id].files].sort(),unique(['hero','moving','pause'].flatMap(n=>q.routes[group+'-'+n+'_'+i].files)).sort())
  for(const s of q.samples.filter(s=>s.level===e.level)){
   const id=s.id+'_'+i,r=d.routes[id]
   assert.equal(r.entry,j)
   assert.equal(new Set(r.files).size,r.files.length)
   for(const k of ['rgba8','bytes'])assert.equal(r.files.reduce((n,f)=>n+d.assets[f][k],0),d.details[id][k])
   const cards=e.parts.filter(p=>/^(empty|dock)/.test(p.role)&&r.files.includes(p.file))
   assert.equal(cards.length,3);assert.equal(cards.filter(p=>p.role.startsWith('empty')).length,s.empty.length)
   if(s.event){
    const col=e.o.lanes[s.lane].order[s.index]
    assert.equal(col===s.to,s.event!=='wrong')
   }
   for(const scale of [1,2]){
    const c=frame(s.id,i,scale),px=c.data()
    for(let k=3;k<px.length;k+=4)if(px[k]!==255)assert.fail('Alpha hole '+id+' '+k)
    if(s.event==='hover'){
     const free=frame(s.id,i,scale,{hide:{held:true}}),ctx=c.getContext('2d'),ref=free.getContext('2d')
     for(const [x,y,w,h]of e.o.layout.heads){
      const rect=[x+1,y+1,w-2,h-2].map(n=>Math.round(n*scale))
      assert(Buffer.from(ctx.getImageData(...rect).data).equals(Buffer.from(ref.getImageData(...rect).data)),id+' crossed a column label')
     }
    }
    tested.push({id,scale,sha256:hash(px)})
   }
  }
  const shot=(n,opt)=>frame(group+'-'+n,i,2,opt)
  // An empty cabinet must be clean including each parcel's grounding shadow.
  assert(!diff(shot('vacant'),shot('stock',{hide:{parcels:true,upper:true,lower:true}})).changed)
  for(const n of ['press','low','empty','vacant'])assert(diff(shot('pause'),shot(n)).changed>0)
  assert(diff(shot('press'),shot('low')).changed>0)
 }
 assert.equal(tested.length,d.stats.views*2)
 const summary={screens:q.entries.length,frames:tested.length,compared:comparisons.length,assets:Object.keys(files).length,hits,
  worst:Object.fromEntries(['embedded2x','source3x'].map(key=>[key,comparisons.filter(a=>a.origin===key).sort((a,b)=>b.mae-a.mae)[0]]))}
 json('checks',{summary,comparisons,tested})
 console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
