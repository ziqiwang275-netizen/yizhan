'use strict'
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs')
const {file,save,load,render,createCanvas}=require('./source.cjs')
const report={parts:0,pngBytes:0,partsRGBA:0,bindings:0,framePairs:0,labels:0,minButton:Infinity,plaqueChecks:0,peakSource:{bytes:0},peakAdded:{bytes:0}}
function parts(){
 for(const info of Object.values(B16Parts)){
  const raw=fs.readFileSync(file(info.src))
  assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),info.sha256)
  assert.deepEqual([raw.readUInt32BE(16),raw.readUInt32BE(20),raw[25],raw.length],[info.width,info.height,6,info.bytes])
  assert(info.slice*2<Math.min(info.width,info.height))
  report.parts++;report.pngBytes+=raw.length;report.partsRGBA+=4*info.width*info.height
 }
 assert.equal(report.parts,18)
}
function verifyLabels(v){
 for(const [k,pic] of Object.entries(v.old.im)){
  if(!/^(region\d+|[a-z]+_parcel\d+)$/.test(k))continue
  const {width:w,height:h}=pic,other=v.art.im[k]
  assert.notEqual(other,pic)
  assert.deepEqual([w,h],[other.width,other.height])
  const a=createCanvas(w,h),g=a.getContext('2d')
  g.drawImage(pic,0,0,w,h)
  const core=ctx=>Buffer.from(ctx.getImageData(Math.ceil(w*.24),Math.ceil(h*.41),Math.floor(w*.52),Math.floor(h*.39)).data)
  assert(core(g).equals(core(other.getContext('2d'))),v.win+' '+v.scene.id+' '+k)
  report.labels++
 }
}
function verifyControls(v){
 const sets=[]
 if(!v.r){
  assert.deepEqual(v.old.targets(),v.art.targets());sets.push(v.art.targets().map(o=>o.rect))
 }else{
  assert.deepEqual(v.old.e.dock,v.art.e.dock)
  assert.deepEqual(v.old.e.o.layout,v.art.e.o.layout)
  sets.push(v.art.e.dock.map(o=>o.rect))
  if(v.scene.trial){
   const a=B16.trial(v)
   assert.deepEqual(PropArt.controls(v.old,a),PropArt.controls(v.art,a))
   sets.push(PropArt.controls(v.art,a).map(q=>q[1]))
  }
  verifyLabels(v)
 }
 const [W,H]=v.win.split('x').map(Number)
 for(const rects of sets)for(const [i,[x,y,w,h]]of rects.entries()){
  report.minButton=Math.min(report.minButton,w,h)
  assert(x>=0&&y>=0&&x+w<=W+.01&&y+h<=H+.01&&w>=44&&h>=44)
  for(const [a,b,c,d]of rects.slice(i+1))assert(x+w<=a||y+h<=b||a+c<=x||b+d<=y)
 }
 report.bindings++
}
function budget(v){
 let bytes=0,extra=0
 for(const [k,[w,h]]of Object.entries(v.sources)){
  bytes+=w*h*4
  if(k.startsWith('parts/'))extra+=w*h*4
 }
 const key=v.win+' '+v.scene.id
 if(bytes>report.peakSource.bytes)report.peakSource={key,bytes}
 if(extra>report.peakAdded.bytes)report.peakAdded={key,bytes:extra}
}
function frames(v){
 const s=v.scene
 for(const low of [false,true])for(const t of new Set([0,s.poster,s.trial?710:1100,1550,s.end])){
  const old=render(v,false,t,low),art=render(v,true,t,low)
  assert.deepEqual(old.state,art.state,s.id+' '+t)
  assert(!old.data().equals(art.data()),s.id+' unchanged')
  const p=art.state.plaque
  if(p){
   const {W,H}=v.e.o
   assert(t<1550&&p.x>4&&p.x+p.w+6<=W&&p.y>p.h*.3&&p.y+p.h+12<H)
   for(const [x,y,w,h]of art.state.stock)assert(x+w<=p.x-5||x>=p.x+p.w+6||y+h<=p.y-p.h*.30||y>=p.y+p.h+12)
   if(s.id==='final')assert.equal(art.state.stock.length,10)
   report.plaqueChecks++
  }
  old.width=art.width=1;report.framePairs++
 }
}
;(async()=>{
 parts()
 for(let i=0;i<4;i++)for(const s of B16.scenes){
  const v=await load(s.id,i)
  verifyControls(v);budget(v);frames(v);global.gc?.()
 }
 assert(report.labels>0&&report.plaqueChecks>0)
 report.contrast=await require('./contrast.cjs')()
 report.minimum=Math.min(...Object.values(report.contrast))
 assert(report.minimum>=4.5)
 save('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log(report)
})().catch(e=>{console.error(e);process.exitCode=1})
