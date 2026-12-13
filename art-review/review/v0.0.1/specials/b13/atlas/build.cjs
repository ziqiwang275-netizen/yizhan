'use strict'
// Read-only inputs from B03, B06, B07 and the B09 mobile sampling report.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const sharp=require('sharp'), crypto=require('node:crypto')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {root}=require('../../../alignment/measure.cjs')
const b=n=>'art-review/B0'+n+'/v0.0.1/'
const local=f=>path.resolve(root,f), rel=(base,f)=>path.posix.join(base,f)
const data=f=>JSON.parse(fs.readFileSync(local(f),'utf8'))
const write=(name,value)=>fs.writeFileSync(path.join(__dirname,name),value)
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex')
const csv=(name,rows)=>write(name,'\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const b09=require('../../b09-atlas/checks.json')
const p3=b(3),p6=b(6),p7=b(7)+'levels/'
const pages=[]
const center=[.5,.5],foot=[.5,1],start=[0,0]
const home='局内通用'
const rect=(id,[x,y,w,h],source,usage,pivot,anchorSource,meta={})=>({
 id,key:id,x,y,w,h,source,sourceKind:source?'分件':'绘制配方',inputs:[],usage,pivot,anchorSource,...meta
})

function play(){
 const metadata=p3+'mobile/atlas.json',m=data(metadata)
 const shelf=data(p3+'shelf/inventory.json').files
 const bench=p3+'source/bench.cjs',belt=b(4)+'belt/belt.js'
 const slices=Object.entries(m.parts).map(([id,box])=>{
  const source=p3+id+'.png'
  if(id.startsWith('shelf/')){
   const f=shelf.find(v=>v.id===path.posix.basename(source))
   assert(f)
   return rect(id,box,source,id.includes('plaque_')?'列名挂牌':id.includes('_small_')?'紧凑面单':'常规面单',
    f.anchor,p3+'shelf/inventory.json',{nineSliceSource:f.slice,displayWidth:f.displayWidth})
  }
  if(id.startsWith('actor/'))return rect(id,box,source,'阿柴台面形态',foot,bench)
  if(id==='props/stamp')return rect(id,box,source,'台面印章',foot,bench)
  if(id==='belt/track')return rect(id,box,source,'固定带面',start,bench,{sourceCutsX:[0,207,1522,1729]})
  if(id==='belt/tread')return rect(id,box,source,'循环带纹',start,belt,{sourceRepeatX:[36,133]})
  if(id==='belt/wheel')return rect(id,box,source,'滚轮旋转中心',[.5,.308/.592],belt)
  if(id==='belt/hood')return rect(id,box,source,'入口罩',start,bench)
  if(id.startsWith('samples/'))return rect(id,box,source,'鲜活面单试读',center,p3+'source/mobile.cjs')
  const caption={'props/hand':'引导手','props/breath':'喘息图标','props/helper':'帮手图标','props/clear':'清仓图标','belt/arrow':'带面方向'}
  assert(caption[id])
  return rect(id,box,source,caption[id],center,bench)
 })
 pages.push({path:p3+'mobile/atlas.webp',theme:home,metadata,recipe:p3+'source/mobile.cjs',
  compression:'WebP Q94',pad:m.stats.pad,slices})
}

function themes(){
 for(const [sub,theme] of [['','电商大促'],['fresh/market/','同城鲜活'],['night/','夜市潮玩'],['mega/','超级云仓']]){
  const dir=p6+sub,metadata=dir+'mobile/atlas.json',m=data(metadata)
  const cfg=dir+'source/parts.json',parts=data(cfg)
  const sign=p6+(sub?'fresh/market/':'')+'source/sign.js'
  const slices=Object.entries(m.sprites).map(([id,box])=>{
   if(id==='carton')return rect(id,box,p6+'parts/carton.png','包裹底箱',null,null,{unpacked:false})
   const [,kind,num]=id.match(/^(symbol|plaque|parcel|paper)(\d+)$/)
   const row=kind==='parcel'&&parts.items?parts.items[num]:parts.sources[num]
   const key=row.key, meta={key,catalogId:row.id,label:row.name||row.label,unpacked:kind!=='paper'}
   if(kind==='parcel'){
    const zone=parts.sources[row.zone]
    const insert=parts.items?row.dir+'/png/'+row.key+'.png':row.icon
    return rect(id,box,dir+'packages/'+key+'.png','整件包裹',parts.beltPivot,cfg,
     {...meta,rackPivot:parts.rackPivot,inputs:[p6+'parts/carton.png',rel(dir,zone.paper),rel(dir,insert)]})
   }
   if(kind==='symbol')return rect(id,box,rel(dir,row.icon.replace('png/','mobile/')),'类目图标',start,sign,meta)
   if(kind==='paper')return rect(id,box,rel(dir,row.paper),'面单纸底',null,null,meta)
   return rect(id,box,rel(dir,row.plaque||row.base),'列牌底板',start,sign,meta)
  })
  pages.push({path:dir+'mobile/'+m.file,theme,metadata,recipe:dir+'source/parts.cjs',
   compression:'WebP 无损',pad:m.extrude,slices})
 }
}

function daily(){
 const dir=p6+'modes/daily/',metadata=dir+'source/card.js',recipe=dir+'source/build.cjs'
 const m=require(local(metadata)).slices, code=fs.readFileSync(local(metadata),'utf8')
 const views=[['night_rush','星夜双十一潮','modes/source/evening.cjs'],
  ['scan_mystery','盲盒潮玩夜市','night/source/window.ora'],
  ['heavy_express','超级云仓年货潮','mega/source/window.ora'],
  ['return_storm','电商售后退货潮','afternoon/source/afternoon.ora'],
  ['dual_turbo','双带鲜活狂飙夜','modes/source/evening.cjs']]
 const windows=views.map(([id,title,origin],i)=>{
  const entry=code.split('\n').find(line=>line.trimStart().startsWith(id+":["))
  assert(entry.includes("'"+title+"'")&&entry.includes("',"+i+","),id)
  return rect(id,m.windows[i],null,title,start,metadata,{inputs:[p6+origin,b(1)+'foundation/png/plaque.png']})
 })
 const png=(n,...names)=>names.map(f=>b(n)+f+'.png')
 const props=[
  ['large','大件',null,[...png(5,'large/parts/shell'),...png(6,'parts/paper_beauty','goods/png/beauty')]],
  ['fragile','易碎',null,[...png(6,'packages/food'),...png(5,'fragile/parts/corners','fragile/parts/cup')]],
  ['blindbox','盲盒',png(6,'night/packages/blindbox')[0]],
  ['question','问号',png(5,'scan/png/scanning')[0]],
  ['heavy','超重',png(5,'weigh/png/heavy')[0]],
  ['mail','退货袋',null,png(5,'returns/parts/body','returns/parts/flap','returns/parts/turn_badge')],
  ['scale','磅秤',null,png(5,'weigh/parts/deck','weigh/parts/pan','weigh/parts/dial','weigh/parts/hand')],
  ['bin','异常箱',null,png(5,'returns/parts/bin','returns/parts/lid','returns/parts/front','returns/parts/turn')],
  ['belt','传送带',png(3,'belt/track')[0]],
  ...[['fish','鱼','fish'],['tea','奶茶','milk_tea'],['rose','玫瑰','rose'],['capsule','胶囊','capsule']]
   .map(([id,label,k])=>[id,label,png(6,'fresh/market/packages/'+k)[0]])
 ].map(([id,label,source,inputs=[]],i)=>{
  assert(code.includes(id+':['+m.props[i].join(',')+']'),id)
  return rect(id,m.props[i],source,label,foot,metadata,{inputs,rotationPivot:center})
 })
 for(const [key,slices] of Object.entries({windows,props}))pages.push({path:dir+'mobile/'+key+'.webp',
  theme:'每日入场'+(key==='windows'?'窗景':'道具'),metadata,recipe,compression:'WebP 无损',pad:2,slices})
}

function levels(){
 const metadata=p7+'source/atlas.json',layouts=data(p7+'source/layouts.json')
 for(const [size,p]of Object.entries(data(metadata))){
  const o=layouts.find(l=>l.id===size)
  const shapes={station:o.title,nav:o.next,off:o.prev,back:o.back,status:o.status}
  const names={station:'站牌',nav:'翻页',off:'禁用翻页',back:'返回',status:'门槛提示',passed:'已通过',current:'当前关',level:'条件锁',chapter:'章节锁'}
  const slices=Object.entries(p.rects).map(([id,box])=>{
   const key=id.replace(/^wide_/,''),wide=id!==key
   const [,,w,h]=shapes[key]||(wide?o.wide:o.positions[0])
   assert.deepEqual(box.slice(2),[Math.round(w*2),Math.round(h*2)])
   const inputs=[p7+'source/layouts.json',b(1)+'foundation/source/kit.cjs']
   if(key==='station')inputs.push(...['png/rivet.png','lighting/png/counter_top.png'].map(f=>b(1)+'foundation/'+f))
   return rect(id,box,null,(wide?'加宽':'')+names[key],start,p7+'source/scene.js',
    {inputs,logicalSize:[w,h],reference390:p7+'source/masters/'+id+'.ora'})
  })
  pages.push({path:p7+'mobile/'+size+'.webp',theme:'选关 '+size,size,metadata,
   recipe:p7+'source/skins.cjs',compression:'WebP 无损',pad:p.extrude,slices})
 }
}

const outRect=(a,b)=>Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)
const crop=(rgba,width,{x,y,w,h})=>{
 const block=Buffer.alloc(w*h*4)
 for(let row=0;row<h;row++){
  const off=((y+row)*width+x)*4
  rgba.copy(block,row*w*4,off,off+w*4)
 }
 return block
}
const bytes=p=>fs.readFileSync(local(p))
const clearHidden=buf=>{
 for(let i=0;i<buf.length;i+=4)if(!buf[i+3])buf.writeUInt32LE(0,i)
 return buf
}
function checkPad(rgba,width,s,pad){
 const {x,y,w,h}=s
 for(let j=-pad;j<h+pad;j++)for(let i=-pad;i<w+pad;i++){
  if(i>=0&&i<w&&j>=0&&j<h)continue
  const sx=x+Math.max(0,Math.min(i,w-1)),sy=y+Math.max(0,Math.min(j,h-1))
  const off=((y+j)*width+x+i)*4,edge=(sy*width+sx)*4
  assert.equal(rgba[off+3],rgba[edge+3],s.id+' edge alpha')
  if(!s.lossy&&rgba[off+3])assert.equal(rgba.readUInt32LE(off),rgba.readUInt32LE(edge),s.id+' edge color')
 }
}
async function inspect(page){
 const {path:f,pad,slices}=page,webp=bytes(f),meta=await sharp(webp).metadata()
 const {width,height}=meta
 assert(meta.format==='webp'&&meta.space==='srgb'&&Math.max(width,height)<=2048)
 const m=b09.reports.find(r=>b(+r.batch.slice(1))+r.file===f)
 assert(m&&m.scales.every(a=>!a.errors)&&!m.maxAlpha&&!m.exposed)
 const gap=Math.min(...slices.flatMap(s=>slices.filter(t=>t!==s).map(t=>outRect(s,t))))
 assert.deepEqual([width,height,pad,slices.length,gap],[m.width,m.height,m.pad,m.sprites,m.minGap])
 assert(gap>=2*pad+2)
 const rgba=await sharp(webp).ensureAlpha().raw().toBuffer()
 let usedPixels=0,paddedPixels=0,previewCopyBytes=0
 for(const s of slices){
  const {x,y,w,h}=s
  assert([x,y,w,h].every(Number.isInteger)&&w>0&&h>0&&x>=pad&&y>=pad&&x+w+pad<=width&&y+h+pad<=height)
  for(const name of [page.metadata,page.recipe,s.source,...s.inputs,s.anchorSource,s.reference390].filter(Boolean))
   assert(/^art-review\//.test(name)&&!name.includes('..')&&fs.statSync(local(name)).isFile(),name)
  checkPad(rgba,width,{...s,lossy:page.theme===home},pad)
  const pix=clearHidden(crop(rgba,width,s))
  s.rgbaSha256=hash(pix)
  s.rgba8=pix.length
  usedPixels+=w*h
  paddedPixels+=(w+pad*2)*(h+pad*2)
  if(s.unpacked)previewCopyBytes+=pix.length
  if(s.source){
   const raw=bytes(s.source),source=await sharp(raw).metadata()
   s.sourceSize=[source.width,source.height]
   if(page.theme===home||s.unpacked!==undefined){
    const resize=page.theme===home?{width:Math.max(w,h),height:Math.max(w,h),fit:'inside',withoutEnlargement:true}:{width:w,height:h,fit:'fill'}
    const rebuilt=clearHidden(await sharp(raw).resize(resize).ensureAlpha().raw().toBuffer())
    assert.equal(rebuilt.length,pix.length,s.source)
    if(page.theme===home){
     for(let i=3;i<pix.length;i+=4)assert.equal(rebuilt[i],pix[i],s.source)
     s.verified='Alpha'
    }else{
     assert(rebuilt.equals(pix),s.source+' decoded pixels changed')
     s.verified='RGBA'
    }
   }else{
    // Match Skia's sampling phase at the original page coordinates.
    const canvas=createCanvas(width,height),g=canvas.getContext('2d')
    g.imageSmoothingQuality='high'
    g.drawImage(await loadImage(raw),x,y,w,h)
    const rebuilt=await sharp(canvas.toBuffer('image/png')).extract({left:x,top:y,width:w,height:h}).ensureAlpha().raw().toBuffer()
    assert(clearHidden(rebuilt).equals(pix),s.source+' daily sprite changed')
    s.verified='RGBA'
   }
  }else s.verified='配方路径'
 }
 Object.assign(page,{sha256:hash(webp),bytes:webp.length,width,height,rgba8:width*height*4,origin:'top-left xywh',minGap:gap,freeGap:gap-2*pad,
  usedPixels,paddedPixels,coverage:+(usedPixels/(width*height)).toFixed(5),previewCopyBytes})
}
function emit(){
 const index=new Map()
 for(const p of pages)for(const s of p.slices){
  const k=s.w+'x'+s.h+' '+s.rgbaSha256
  if(!index.has(k))index.set(k,[])
  index.get(k).push({path:p.path,id:s.id,bytes:s.rgba8,source:s.source})
 }
 const groups=[...index.values()].filter(v=>v.length>1)
 const total=key=>pages.reduce((n,p)=>n+p[key],0)
 const all=pages.flatMap(p=>p.slices)
 const summary={atlasCount:pages.length,sliceCount:all.length,bytes:total('bytes'),rgba8:total('rgba8'),
  sourceImages:all.filter(s=>s.source).length,pivots:all.filter(s=>s.pivot).length,
  duplicateGroups:groups.length,occurrences:groups.flat().length,
  duplicateRgba8:groups.reduce((n,g)=>n+(g.length-1)*g[0].bytes,0)}
 assert.equal(summary.atlasCount,11)
 assert.equal(summary.sliceCount,236)
 assert.equal(new Set(pages.map(p=>p.path)).size,11)
 const dup=new Map(Array.from(index).filter(([,g])=>g.length>1).map(([k],i)=>[k,'R'+String(i+1).padStart(2,'0')]))
 const rows=[['图集路径','主题与档位','切片 ID','语义键','目录编号','名称','用途','X','Y','宽','高','框外扩边 px','左上为零的归一化锚点','入柜锚点','原稿九宫格','来源类型','直接分件','构图输入','绘制脚本','锚点依据','坐标依据','溯源复核','同像素组','切片 RGBA8 字节（不重复累加）','切片可见像素 SHA256']]
 const atlasRows=[['主题与档位','图集路径','编码','宽','高','压缩字节','RGBA8 字节','切片数','有效矩形占比','扩边 px','最小框距 px','扣除扩边后最小间隔 px','主题预览另建切片 Canvas 字节','坐标文件','绘制脚本','图集 SHA256']]
 for(const p of pages){
  atlasRows.push([p.theme,p.path,p.compression,p.width,p.height,p.bytes,p.rgba8,p.slices.length,(100*p.coverage).toFixed(2)+'%',p.pad,p.minGap,p.freeGap,p.previewCopyBytes,p.metadata,p.recipe,p.sha256])
  for(const s of p.slices){
   s.duplicateGroup=dup.get(s.w+'x'+s.h+' '+s.rgbaSha256)||null
   rows.push([p.path,p.theme,s.id,s.key,s.catalogId,s.label,s.usage,s.x,s.y,s.w,s.h,p.pad,s.pivot||'未单独绘制',s.rackPivot,s.nineSliceSource,s.sourceKind,s.source,s.inputs.join(' | '),p.recipe,s.anchorSource,p.metadata,s.verified,s.duplicateGroup,s.rgba8,s.rgbaSha256])
  }
 }
 write('atlases.json',JSON.stringify({version:'v0.0.1',summary,atlases:pages,duplicateGroups:groups},null,2)+'\n')
 csv('atlases.csv',atlasRows)
 csv('slices.csv',rows)
 console.log(summary)
}
async function main(){
 play();themes();daily();levels()
 for(const p of pages)await inspect(p)
 emit()
}
main().catch(e=>{console.error(e);process.exitCode=1})
