'use strict'
const {frame,load,layouts,fx,src,im,createCanvas}=require('./render.cjs')
const {keys,labels,json}=require('./base.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),sharp=require('sharp'),Zip=require('jszip')
const atlas=require('../mobile/atlas.json')
const out={scope:'B06a offline art only',frames:0,pairs:0,hidden:0,clock:0,windows:[],atlas:{}}
const rectGap=([x,y,w,h],[a,b,c,d])=>Math.max(x-a-c,a-x-w,y-b-d,b-y-h)
async function assets(){
 const data=require('./plates.cjs').audit()
 assert.deepEqual(data,require('../checks/levels.json'))
 const ora=await Zip.loadAsync(fs.readFileSync(src('source/promo.ora')))
 const layers=Object.keys(ora.files).filter(k=>/^data\/.+png$/.test(k))
 assert.equal(layers.length,30)
 const bytes=fs.readFileSync(src('mobile/'+atlas.file))
 assert.equal(bytes.length,atlas.bytes)
 const {data:p,info:m}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.deepEqual([m.width,m.height],atlas.size)
 assert(Math.max(...atlas.size)<=2048)
 const entries=Object.entries(atlas.sprites)
 const pixel=(x,y)=>p.readUInt32LE((x+m.width*y)*4)
 let edges=0
 for(const [name,r]of entries){
  const [x,y,w,h]=r
  assert(x>=2&&y>=2&&x+w+2<=m.width&&y+h+2<=m.height)
  for(const [other,b]of entries)if(name!==other)assert(rectGap(r,b)>=8)
  for(let i=0;i<w;i++)for(const v of [1,2]){
   assert.equal(pixel(x+i,y-v),pixel(x+i,y))
   assert.equal(pixel(x+i,y+h-1+v),pixel(x+i,y+h-1))
   edges+=2
  }
  for(let i=0;i<h;i++)for(const v of [1,2]){
   assert.equal(pixel(x-v,y+i),pixel(x,y+i))
   assert.equal(pixel(x+w-1+v,y+i),pixel(x+w-1,y+i))
   edges+=2
  }
 }
 for(const [i,k] of keys.entries()){
  const [x,y,w,h]=atlas.sprites['symbol'+i]
  const raw=await sharp(src('goods/mobile/'+k+'.png')).ensureAlpha().raw().toBuffer()
  assert.equal(raw.length,w*h*4)
  for(let a=0;a<w;a++)for(let b=0;b<h;b++){
   const n=(b*w+a)*4
   if(raw[n+3])assert.equal(pixel(x+a,y+b),raw.readUInt32LE(n))
  }
 }
 out.atlas={size:atlas.size,bytes:bytes.length,rgba8:m.width*m.height*4,entries:entries.length,edges,layers:layers.length}
}
async function run(){
 await assets();await load()
 const code=fs.readFileSync(src('index.html'),'utf8')
 for(const name of ['view','story','scene','sign'])assert(code.includes(fs.readFileSync(src('source/'+name+'.js'),'utf8').trim()))
 for(const [id,set] of Object.entries(layouts)){
  const q=fx.timing(id),r=fx.rows[id]
  assert.equal(set.length,4)
  const times=new Set([0,310,599,600,620,820,1020,1199,1200,1352,q.start-1,q.start,q.land-1,q.land,q.duration,...fx.marks(id).map(a=>a[0])])
  for(let t=q.start;t<=q.land+620;t+=50)times.add(t)
  for(const o of set){
   const {layout:L,W,H}=o
   const c=createCanvas(W,H),g=c.getContext('2d')
   const original=g.drawImage.bind(g),fill=g.fillText.bind(g),pics=[],words=[]
   g.drawImage=(p,...args)=>{pics.push(p);original(p,...args)}
   g.fillText=(str,...args)=>{words.push(str);fill(str,...args)}
   assert.deepEqual(o.rack.labels,labels.slice(0,o.rack.cols))
   const signs=L.heads.map(a=>globalThis.PromoSign.fit(a))
   signs.forEach(({icon:[ix,iy,iw,ih],text:[tx,ty,tw,d]},i)=>{
    const [x,y,w,h]=L.heads[i]
    assert(ix>=x&&iy>=y&&iy+ih<=y+h&&ix+iw<tx&&tx+tw<=x+w&&ty-d/2>=y&&ty+d/2<=y+h)
    assert(iw>=18&&d>=14)
    const a=L.targets[i]
    assert(a[2]>=44&&a[3]>=44)
    for(const b of L.targets)if(b!==a)assert(rectGap(a,b)>=-1e-5)
    for(const [x,y,w,h]of L.cells[i])assert.equal(fx.target(o,x+w/2,y+h/2),i)
   })
   const l=o.lanes[0]
   for(const graced of [false,true]){
    const box=fx.boxAt(o,id,q.start,graced)
    assert(box.x-box.w/2>=0&&box.x+box.w/2<=W)
    for(const [x]of r.queue)assert(Math.abs(box.x-x*W)>l.boxW, id+' return runs into neighbour')
   }
   const records=new Map()
   for(const low of [false,true])for(const t of times){
    pics.length=words.length=0
    const f=frame(o,id,t,low,1,c)
    out.frames++
    assert.deepEqual(f.pause.slice(2),[48,48])
    for(const rect of [o.wx,o.dy])assert(rectGap(rect,f.pause)>=0)
    for(const [j,s]of o.rack.labels.entries()){
     assert(words.includes(s));assert(pics.includes(im['symbol'+j]))
    }
    if(id==='reveal'){
     if(t<1200){
      assert(f.z===null&&pics.includes(im.scanMark)&&!f.held)
      assert.equal(pics.filter(p=>p===im.parcel2).length,r.stock[2])
      out.hidden++
     }else assert.equal(f.z,2)
    }
    if(id==='dense'&&t<q.land){
     const b=f.clock.badge
     assert(b[0]>=0&&b[0]+b[2]<=W&&b[1]>=o.work&&b[1]+b[3]<=o.shelfEnd)
     for(const h of L.heads)assert(rectGap(b,h)>=0,'clock over sign')
     out.clock++
    }
    const after=t>=q.land
    assert.equal(f.score,o.hud.score+(after?o.rewards.direct.score:0))
    assert.equal(f.packed,after&&id==='four')
    if(!f.packed)assert(!pics.includes(im.seal_handle))
    assert.equal(!!f.held,t>=q.start&&t<q.land)
    assert(f.particles<=(low?0:12))
    const state=[f.score,f.combo,f.z,f.visible,f.packed,f.step,f.points,f.clock?.seconds]
    if(low){assert.deepEqual(records.get(t),state);out.pairs++}
    else records.set(t,state)
   }
   out.windows.push({id,viewport:o.id,frames:times.size*2,tagText:Math.min(...signs.map(a=>a.text[3])),
    minTagIcon:Math.min(...signs.map(a=>a.icon[2])),belt:l.boxW,shelf:L.boxW})
  }
 }
 json('checks/scenes.json',out)
 console.log(out.atlas,out.frames,'samples',out.pairs,'pairs',out.hidden,'hidden',out.clock,'clock')
}
run().catch(e=>{console.error(e);process.exitCode=1})
