'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const crypto=require('node:crypto'),sharp=require('sharp')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const {draw}=require('./draw.js'),m=require('./manifest.json')
const {scenes}=require('../../scenes/scenes.json')
const root=path.resolve(__dirname,'../../../../../../..')
const file=p=>path.join(__dirname,p),sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const rounded=n=>+n.toFixed(4),sum=(a,k)=>a.reduce((n,x)=>n+x[k],0)
const write=(path,txt)=>fs.writeFileSync(file(path),txt)
const images={},reports=[],tests=[]
function exported(e){
 const refs=[...new Set(e.parts.map(p=>p.file))].map(f=>m.files[f])
 assert.equal(refs.length,8)
 for(const k of ['bytes','rgba8']){
  const prior=k==='bytes'?e.beforeBytes:e.beforeRGBA8
  assert.equal(sum(refs,k),e[k]);assert(e[k]<prior,e.source)
 }
 for(const p of e.parts){
  const f=m.files[p.file]
  assert.deepEqual(p.src,[2,2,f.width-4,f.height-4])
  const [x,y,w,h]=p.dst
  assert(w>0&&h>0&&x>=0&&y>=0&&x+w<=e.width&&y+h<=e.height)
 }
}
async function verifyTextures(){
 for(const [name,t]of Object.entries(m.files)){
  const buf=fs.readFileSync(file(name))
  assert.equal(buf.length,t.bytes);assert.equal(sha(buf),t.sha256)
  const {data,info}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.equal(data.length,t.rgba8)
  const {width:w,height:h}=info
  assert.deepEqual([w,h],[t.width,t.height])
  const alpha=(x,y)=>data[(y*w+x)*4+3]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(x>=2&&x<w-2&&y>=2&&y<h-2)continue
   assert.equal(alpha(x,y),alpha(Math.min(w-3,Math.max(2,x)),Math.min(h-3,Math.max(2,y))))
  }
  images[name]=await loadImage(buf)
 }
}
function compare(a,b,o){
 const w=a.width,h=a.height,aa=a.getContext('2d').getImageData(0,0,w,h).data,bb=b.getContext('2d').getImageData(0,0,w,h).data
 let sum=0,sq=0,err=0,mask=0
 for(let y=0;y<h;y++){
  let row=0
  for(let i=y*w*4;i<(y+1)*w*4;i+=4){
   if(aa[i+3]!==bb[i+3]||bb[i+3]!==255)throw Error('Uncovered area near '+y)
   const r=aa[i]-bb[i],g=aa[i+1]-bb[i+1],b=aa[i+2]-bb[i+2]
   sq+=r*r+g*g+b*b
   row+=Math.abs(r)+Math.abs(g)+Math.abs(b)
  }
  sum+=row
  const yy=y*o.H/h
  if(yy>=o.sy&&yy<o.layout.heads[0][1]+o.layout.heads[0][3]||yy>=o.tray&&yy<o.tray+o.trayH){mask+=w*3;err+=row}
 }
 const mae=rounded(sum/(w*h*3)),ui=rounded(err/mask),psnr=rounded(10*Math.log10(255*255*w*h*3/sq))
 return {mae,ui,psnr}
}
function sideBySide(a,b){
 const c=createCanvas(a.width*2+12,a.height),g=c.getContext('2d')
 g.fillStyle='#123630';g.fillRect(0,0,c.width,c.height);g.drawImage(a,0,0);g.drawImage(b,a.width+12,0)
 return c
}
async function scene(group,dir){
 const base=path.resolve(root,'art-review',dir),r=require(path.join(base,'source/render.cjs'))
 const press=group==='six',tag='<script>const '+(press?'PRESSURE':'DATA')+'='
 const html=fs.readFileSync(path.join(base,'index.html'),'utf8')
 const a=html.indexOf(tag)+tag.length,b=html.indexOf('</script>',a)
 const data=JSON.parse(html.slice(a,b).trim().replace(/;$/,''))
 const media={}
 if(press)require(path.join(base,'source/bake.cjs')).parts()
 for(const [key,img]of Object.entries(data.imgs)){
  const buf=Buffer.from(img.slice(img.indexOf(',')+1),'base64')
  media[key]=buf
  r.im[key]=await loadImage(buf)
 }
 if(!press)r.fx.unpack(r.im,data.atlas,createCanvas)
 for(const o of r.layouts[press?'six':'rush']){
  const e=m.entries.find(e=>e.id===group&&e.window===o.id)
  exported(e)
  const old=r.im[o.key||o.plate]
  assert.equal(e.beforeSHA256,sha(media[o.key||o.plate]))
  assert.equal(e.beforeSHA256,sha(fs.readFileSync(path.resolve(root,e.source))))
  const before=createCanvas(o.W,o.H),after=createCanvas(o.W,o.H)
  function sample(plain,clip,ms,low,canvas){
   const ctx=canvas.getContext('2d')
   ctx.clearRect(0,0,o.W,o.H)
   ctx.imageSmoothingQuality='high'
   let calls=0
   const fn=ctx.drawImage
   ctx.drawImage=function(pic,...args){
    if(pic!==old)return fn.call(ctx,pic,...args)
    assert.deepEqual(args,[0,0,o.W,o.H]);calls++
    if(plain)return fn.call(ctx,pic,...args)
    // Both source renderers only repeat the plate for SlotFX.foreground's
    // clipped header restoration. No need to draw a second full background.
    draw(ctx,e,images,calls>1)
   }
   const s=r.frame(o,clip,ms,low,1,canvas)
   ctx.drawImage=fn
   assert(calls>0)
   return {stats:s.stats,plateCalls:calls}
  }
  const row={source:e.source,window:e.window,base:[],clips:[]}
  for(const scale of [1,2]){
   const w=o.W*scale,h=o.H*scale,p=createCanvas(w,h),c=createCanvas(w,h)
   const pg=p.getContext('2d'),cg=c.getContext('2d')
   pg.imageSmoothingQuality='high';pg.drawImage(old,0,0,w,h)
   cg.scale(scale,scale);draw(cg,e,images)
   const delta=compare(p,c,o)
   assert(delta.mae<3.4&&delta.ui<2.5,JSON.stringify(delta))
   row.base.push({scale,...delta})
  }
  const variants=press?[['six','peak',1940],['peak','rush',1510]]:[['night','rush',300]]
  for(const [id,clip,still]of variants){
   const baseline=scenes.find(s=>s.id===id&&s.window===o.id)
   const times=new Set([0,still,300,900,950,1260,1510,1690,1780,2010,2160,2450,3000])
   const q={id,frames:0,layerRestores:0,worstMAE:0,worstUI:0,minPSNR:100}
   for(const low of [false,true])for(const ms of times){
    const a=sample(true,clip,ms,low,before),b=sample(false,clip,ms,low,after)
    assert.deepEqual(b,a)
    if(id==='peak'&&ms===1510)assert.equal(b.stats.ticketSum,8160)
    const delta=compare(before,after,o)
    assert(delta.mae<3&&delta.ui<2.25&&delta.psnr>30,JSON.stringify(delta))
    q.worstMAE=Math.max(q.worstMAE,delta.mae);q.worstUI=Math.max(q.worstUI,delta.ui);q.minPSNR=Math.min(q.minPSNR,delta.psnr)
    q.frames++;q.layerRestores+=b.plateCalls-1
    if(ms===still&&(!low||id==='peak'))write('proofs/'+id+(low?'-low':'')+'-'+o.id+'.png',sideBySide(before,after).toBuffer('image/png'))
   }
   row.clips.push(q)
   const prior=baseline.previewRGBA8+baseline.scratchRGBA8
   tests.push([id,o.id,baseline.previewBytes,baseline.previewBytes-e.beforeBytes+e.bytes,prior,prior-e.beforeRGBA8+e.rgba8,e.beforeRGBA8-e.rgba8,q.frames,q.worstMAE,q.worstUI,q.minPSNR])
  }
  reports.push(row)
  console.log(o.id,group,row.base,row.clips.map(v=>[v.id,v.worstMAE,v.worstUI,v.minPSNR]))
 }
}
async function main(){
 fs.mkdirSync(file('proofs'),{recursive:true})
 await verifyTextures();await scene('six','B04/v0.0.1/pressure');await scene('night','B06/v0.0.1/night')
 const files=Object.values(m.files),summary={entries:m.entries.length,textures:files.length,shared:files.filter(t=>t.file.includes('/shared_')).length,frames:sum(reports.flatMap(r=>r.clips),'frames'),bytesBefore:sum(m.entries,'beforeBytes'),bytesAfter:sum(files,'bytes'),rgbaBefore:sum(m.entries,'beforeRGBA8'),rgbaAfter:sum(files,'rgba8')}
 assert.equal(summary.entries,8);assert.equal(summary.shared,16);assert.equal(summary.textures,48)
 write('checks.json',JSON.stringify({summary,reports},null,2)+'\n')
 const fields=['场景','窗口','原预览场景文件字节','替换底图后文件字节','原解码与缓存字节','替换底图后解码与缓存字节','少用解码字节','对照帧数','最大平均绝对通道差','挂牌和底栏最大平均绝对通道差','最低 PSNR dB']
 write('cost.csv','\ufeff'+[fields,...tests].map(row=>row.map(v=>'"'+v+'"').join(',')).join('\r\n')+'\r\n')
 console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
