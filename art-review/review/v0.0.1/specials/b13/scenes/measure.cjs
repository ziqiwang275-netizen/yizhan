'use strict'
// Trace the dependencies of sampled drawings. Never write to a source batch or the game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const project=path.resolve(__dirname,'../../../../../..')
const dir=b=>path.join(project,'art-review',b,'v0.0.1')
const src=(...p)=>path.join(dir(p.shift()),...p)
const relative=f=>path.relative(project,f).replaceAll('\\','/')
const save=(file,body)=>fs.writeFileSync(path.join(__dirname,file),body)
const csv=(file,rows)=>save(file,'\uFEFF'+rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const add=(rows,key)=>rows.reduce((n,r)=>n+r[key],0)
const geometry=(w,h)=>w*h*4
const windows=require(src('B02','source/windows.json'))
const scenes=[]
function embedded(base,marker){
 const html=fs.readFileSync(path.join(base,'index.html'),'utf8')
 const begin=html.indexOf(marker),end=html.indexOf('</script>',begin)
 assert(begin>=0&&end>begin,marker)
 return JSON.parse(html.slice(begin+marker.length,end).trim().replace(/;$/,''))
}
function record(file,image,webp){
 const name=relative(file)
 assert(/^art-review\/B0[1-8]\/v0\.0\.1\/.+\.(png|webp)$/.test(name),name)
 assert(webp.startsWith('data:image/webp;base64,'),name)
 return {path:name,width:image.width,height:image.height,bytes:fs.statSync(file).size,
  rgba8:geometry(image.width,image.height),webp,
  role:/\/plates\/.+\.webp$/.test(name)?'合成底图':/\/layers\//.test(name)?'首页分层':/\/mobile\/.*\.webp$/.test(name)?'图集':'分件'}
}
async function decode(rows){
 for(const r of new Set(rows)){
  const data=Buffer.from(r.webp.slice(r.webp.indexOf(',')+1),'base64'),m=await sharp(data).metadata()
  assert(m.format==='webp'&&m.width>0&&m.height>0)
  r.previewWidth=m.width;r.previewHeight=m.height
  r.previewBytes=data.length;r.previewRGBA8=geometry(m.width,m.height)
  delete r.webp
 }
}
// A renderer may prepare sub-canvases. Retain their source textures as dependencies,
// counting an atlas once even when several sprites and aliases are drawn.
function trace(w,h,dependencies){
 const canvas=createCanvas(w,h),g=canvas.getContext('2d'),draw=g.drawImage.bind(g)
 const touched=new Set(),union=new Map(),slices=new Map()
 let maxFrame,frames=0
 g.drawImage=function(image,...args){
  const info=dependencies.get(image)
  assert(info,'unknown drawImage source')
  for(const r of info.rows){
   touched.add(r.path);union.set(r.path,r)
   if(info.slice||info.atlas){
    const key=info.slice||args.slice(0,4).join(',')
    assert(info.slice||args.length===8)
    if(!slices.has(r.path))slices.set(r.path,new Set())
    slices.get(r.path).add(key)
   }
  }
  return draw(image,...args)
 }
 function sample(ms,state,low,paint){
  touched.clear();g.clearRect(0,0,w,h)
  const info=paint(canvas,g)
  const frame=[...touched].map(n=>union.get(n)),previewRGBA8=add(frame,'previewRGBA8')
  if(!maxFrame||previewRGBA8>maxFrame.previewRGBA8)
   maxFrame={ms,state,low,previewRGBA8,files:[...touched].sort()}
  frames++
  return info
 }
 function finish(id,title,window,scratchRGBA8){
  const files=[...union.keys()].sort(),rows=files.map(f=>union.get(f))
  const base=rows.filter(r=>r.role==='合成底图')
  if(id!=='home')assert.equal(base.length,1)
  for(const f of files)assert(!/\d{3}x\d{3}/.test(f)||f.includes(window),f)
  const atlases=[...slices].map(([file,set])=>({file,slices:[...set].sort()}))
  const row={id,title,window,frames,files,bytes:add(rows,'bytes'),rgba8:add(rows,'rgba8'),
   previewBytes:add(rows,'previewBytes'),previewRGBA8:add(rows,'previewRGBA8'),scratchRGBA8,
   maxFrame,atlases,plate:base[0]?.path||null}
  assert(row.previewRGBA8>=maxFrame.previewRGBA8&&row.previewRGBA8>0)
  scenes.push(row)
  for(const r of rows)references.push([id,window,r.role,r.path,r.width,r.height,r.bytes,r.rgba8,r.previewWidth,r.previewHeight,r.previewBytes,r.previewRGBA8,
   maxFrame.files.includes(r.path)?'是':'否',atlases.find(a=>a.file===r.path)?.slices.join(' | ')||''])
 }
 return {sample,finish}
}
async function home(){
 const base=dir('B02'),rig=require(path.join(base,'actor/idle.js')),press=require(path.join(base,'source/press.js'))
 const data=embedded(base,'<script id="data" type="application/json">')
 for(const win of windows){
  const {id,width:w,height:h}=win,screen=data.screens.find(a=>a.id===id)
  const im={},dog={},dependencies=new Map(),rows=[]
  async function read(file,url){
   const f=path.resolve(base,file),image=await loadImage(f),r=record(f,image,url)
   dependencies.set(image,{rows:[r]});rows.push(r);return image
  }
  for(const k of ['back','leaf','front','normal','challenge','alerts','start'])
   im[k]=await read(win.layers[k].src,screen.frames[k].src)
  for(const [k,f] of Object.entries(rig.files))dog[k]=await read('actor/'+f,data.actor[k])
  await decode(rows)
  // Match the independent viewer's default foreground cache and press routine.
  const ui=createCanvas(w*2,h*2),u=ui.getContext('2d'),layers=['front','normal','challenge','alerts']
  u.scale(2,2)
  for(const k of layers)u.drawImage(im[k],...win.layers[k].rect)
  dependencies.set(ui,{rows:layers.flatMap(k=>dependencies.get(im[k]).rows)})
  const t=trace(w,h,dependencies)
  for(const ms of [0,1880,3100,6950,7620])t.sample(ms,'challenge',false,(_,g)=>{
   g.drawImage(im.back,...win.layers.back.rect);g.drawImage(im.leaf,...win.layers.leaf.rect)
   rig.draw(g,dog,...win.actor,ms/1000,false)
   press.draw(g,screen,ui,im.start,new Map(ms===6950?[['start',1]]:[]),false)
  })
  t.finish('home','首页挑战默认态',id,geometry(ui.width,ui.height))
 }
}
async function loadScene(type){
 const base={pressure:src('B04','pressure'),night:src('B06','night'),modes:src('B06','modes')}[type]
 const r=require(path.join(base,'source/render.cjs')),seen=new WeakMap()
 const html=embedded(base,'<script>const '+(type==='pressure'?'PRESSURE':'DATA')+'=')
 let refs={}
 if(type==='pressure'){
  refs=require(path.join(base,'source/bake.cjs')).parts()
  for(const o of Object.values(r.layouts).flat())refs[o.key]=path.join(base,'plates',o.key+'.webp')
  await r.load()
 }else{
  // Resolve the actual paths passed by each proof's private loader, including aliases.
  // Buffer identity is intentional. Matching by filename or hash loses equal-file variants.
  const read=fs.readFileSync
  try{
   fs.readFileSync=function(p,...args){
    const bytes=read(p,...args)
    if(Buffer.isBuffer(bytes))seen.set(bytes,p)
    return bytes
   }
   await r.load()
  }finally{fs.readFileSync=read}
  for(const k of Object.keys(html.keys||html.imgs)){
   const file=seen.get(r.im[k].src)
   assert(file,'unresolved source '+type+' '+k)
   refs[k]=file
  }
 }
 const byPath=new Map(),dependencies=new Map()
 for(const [key,f] of Object.entries(refs)){
  const img=r.im[key],file=relative(f),url=html.imgs[html.keys?.[key]||key]
  if(!byPath.has(file))byPath.set(file,record(f,img,url))
  else assert.equal(byPath.get(file).webp,url)
  dependencies.set(img,{rows:[byPath.get(file)],atlas:['dayProps','dayView'].includes(key)})
 }
 await decode(byPath.values())
 let scratchRGBA8=0
 if(type==='night'){
  const atlas=require(path.join(base,'mobile/atlas.json'))
  assert.deepEqual(html.atlas.sprites,atlas.sprites)
  for(const [key,[,,w,h]] of Object.entries(atlas.sprites)){
   if(!/^(symbol|plaque|parcel)/.test(key))continue
   const image=r.im[key]
   assert.equal(image.width,w);assert.equal(image.height,h)
   dependencies.set(image,{rows:dependencies.get(r.im.atlas).rows,slice:key})
   scratchRGBA8+=geometry(w,h)
  }
 }else if(type==='modes'){
  const face=r.im.bigFace1
  dependencies.set(face,{rows:[r.im.foodPaper,r.im.promoSymbol1].flatMap(i=>dependencies.get(i).rows)})
  scratchRGBA8=geometry(face.width,face.height)
 }
 return {r,dependencies,scratchRGBA8}
}
const scenarios={
 pressure:[['six','peak','第 56 关六列双带常规放件'],['peak','rush','第 56 关三连包']],
 night:[['night','rush','第 80 关夜市双带']],
 modes:['heavy_express','night_rush','scan_mystery','return_storm','dual_turbo'].map((key,i)=>[i?'daily_'+key:'daily',key])
}
async function game(type){
 const {r,dependencies,scratchRGBA8}=await loadScene(type)
 for(const [id,key,title] of scenarios[type]){
  const track=r.tracks?.[key]
  for(const o of r.layouts[track?.scene||key]){
   const t=trace(o.W,o.H,dependencies)
   const duration=track?.duration||o.duration
   const times=new Set([0,duration])
   for(let ms=0;ms<duration;ms+=50)times.add(ms)
   if(track)for(const e of track.events)for(const delta of [-1,0,32,96,180,300])if(e.t+delta<=duration)times.add(e.t+delta)
   if(id==='peak')times.add(1510)
   for(const low of [false,true]){
    if(type==='modes')t.sample(0,'entry',low,c=>r.frame(o,key,0,low,1,c,{stage:'entry'}))
    for(const ms of [...times].sort((a,b)=>a-b)){
     const frame=t.sample(ms,'play',low,c=>r.frame(o,key,ms,low,1,c))
     if(id==='peak'&&ms===1510)assert.equal(frame.stats.ticketSum,8160)
    }
   }
   t.finish(id,title||'每日直进 · '+o.sample.title,o.id,scratchRGBA8)
  }
 }
}
const references=[['场景','窗口','资源类型','源文件','源宽','源高','源文件字节','源解码字节','预览宽','预览高','预览WebP字节','预览解码字节','最大采样帧引用','切片键或x,y,w,h']]
async function main(){
 await home()
 for(const type of Object.keys(scenarios))await game(type)
 assert.equal(new Set(scenes.map(s=>s.id+'/'+s.window)).size,36)
 for(const s of scenes){
  if(s.id==='night')assert.equal(s.atlases.length,1)
  if(s.id.startsWith('daily'))assert.equal(s.atlases.length,2)
  if(s.id==='home')assert.equal(s.files.length,16)
 }
 save('scenes.json',JSON.stringify({version:'v0.0.1',scenes},null,2)+'\n')
 csv('references.csv',references)
 csv('scenes.csv',[['场景','名称','窗口','采样帧数','去重源文件','源文件字节','源解码字节','预览WebP字节','预览解码字节','最大采样帧预览解码字节','该帧时刻ms','该帧状态','该帧低动效','额外离屏合成字节','预览解码加合成字节','图集数','合成底图'],
 ...scenes.map(s=>[s.id,s.title,s.window,s.frames,s.files.length,s.bytes,s.rgba8,s.previewBytes,s.previewRGBA8,s.maxFrame.previewRGBA8,s.maxFrame.ms,s.maxFrame.state,s.maxFrame.low?'是':'否',s.scratchRGBA8,s.previewRGBA8+s.scratchRGBA8,s.atlases.length,s.plate||''])])
 console.log(scenes.length,'scenes,',add(scenes,'frames'),'frames,',references.length-1,'file references')
}
main().catch(e=>{console.error(e);process.exitCode=1})
