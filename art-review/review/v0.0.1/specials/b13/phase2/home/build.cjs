'use strict'
// Reuse the approved 2× source, with a single resize from the 3× master for lossy pieces.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('sharp'),hash=buf=>require('node:crypto').createHash('sha256').update(buf).digest('hex')
const root=path.resolve(__dirname,'../../../../../../..'),base='art-review/B02/v0.0.1/'
const windows=require(path.join(root,base,'source/windows.json'))
const html=fs.readFileSync(path.join(root,base,'index.html'),'utf8')
const data=JSON.parse(html.split('<script id="data" type="application/json">')[1].split('</script>')[0])
const bytes=src=>Buffer.from(src.split(',')[1],'base64')
const isNumber=k=>['normal','large','zero'].includes(k)
const visible=(a,b)=>{
 assert.equal(a.length,b.length)
 for(let i=0;i<a.length;i+=4)if(a[i+3]!==b[i+3]||a[i+3]&&(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]))return false
 return true
}
function bands(pix,w,h,gap=12){
 const groups=[]
 for(let y=0;y<h;y++){
  let left=w,right=-1
  for(let x=0;x<w;x++)if(pix[(y*w+x)*4+3]){left=Math.min(left,x);right=x}
  if(right<0)continue
  if(!groups.length||groups.at(-1).bottom+gap<y)groups.push({left,right,top:y,bottom:y})
  const p=groups.at(-1)
  p.left=Math.min(p.left,left);p.right=Math.max(p.right,right);p.bottom=y
 }
 return groups.map(({left,right,top,bottom})=>[left,top,right-left+1,bottom-top+1])
}
function pieces(k,win,pix,w,h){
 if(k==='back'){
  // Keep adjacent real rows across each join instead of extending the interior edge.
  const {table,navY,navH}=win.panel
  const y1=Math.floor((table-win.width/72)*2/16)*16,y2=Math.floor((navY+.53*navH)*2/16)*16
  return [['shop',[0,0,w,y1]],['counter',[0,y1,w,y2-y1]],['base',[0,y2,w,h-y2]]]
 }
 if(k==='leaf'||k==='start')return [[k,[0,0,w,h]]]
 const ranges=bands(pix,w,h)
 assert.equal(ranges.length,k==='front'?4:k==='quiet'?0:k==='alerts'?1:2,k+' row groups')
 const result=[]
 for(const [i,rect]of ranges.entries()){
  if((k==='front'&&i===1)||k==='alerts'){
   // Cut around actual nontransparent pixels, not guessed decoration or dot centres.
   const [x,y,a,b]=rect,mid=x+Math.floor(a/2)
   for(const [idx,l,r]of [[0,x,mid],[1,mid,x+a]]){
    let left=r,right=l,top=y+b,bottom=y
    for(let j=y;j<y+b;j++)for(let z=l;z<r;z++)if(pix[(j*w+z)*4+3]){
     left=Math.min(left,z);right=Math.max(right,z);top=Math.min(top,j);bottom=Math.max(bottom,j)
    }
    assert(left<right&&top<bottom&&(!idx?right<mid-1:left>mid))
    result.push([k==='alerts'?['task','checkin'][idx]:['flowers','tape'][idx],[left,top,right-left+1,bottom-top+1]])
   }
  }else result.push([k==='front'?['wallet','props','modes','navigation'][i]:isNumber(k)?['wallet','footer'][i]:['mark','caption'][i],rect])
 }
 return result
}
const raw=(buffer,width,height)=>sharp(buffer,{raw:{width,height,channels:4}})
// Same 3× geometry as B02/source/home.cjs, exported in two draw passes.
// Keep the caption independent so the CTA can be pressed without a full foreground cache.
async function button(win,w,h){
 const {loadImage}=require('@napi-rs/canvas')
 const {canvas,shade,center,ink}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
 const {letter}=require('../../../../../../shared/v0.0.1/clay.cjs')
 const cta=await loadImage(path.join(root,'art-review/B01/v0.0.1/mobile/parts/button.png'))
 const play=await loadImage(path.join(root,'art-review/B01/v0.0.1/png/parts/play.png'))
 const s=win.width/360,[,ay,aw,ah]=win.targets[3].rect
 const width=aw/.968,height=ah/.764,cx=win.width/2,cy=ay+ah*.5
 const face=canvas(width*3,height*3,(p,c)=>{
  const cap=Math.round(182*c.height/360)
  const dx=[0,cap,c.width-cap,c.width],sx=[0,182,898,1080]
  for(let i=0;i<3;i++)p.drawImage(cta,sx[i],0,sx[i+1]-sx[i],360,dx[i],0,dx[i+1]-dx[i],c.height)
 })
 async function layer(draw){
  const c=canvas(w*1.5,h*1.5,g=>{
   g.scale(3,3);g.translate(0,-win.layers.start.rect[1]);draw(g)
  })
  return sharp(c.toBuffer('image/png')).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer()
 }
 const start=await layer(g=>shade(g,5*s,3*s,()=>center(g,face,cx,cy,width,height),'#70330858'))
 const caption=await layer(g=>{
  const size=win.short?28:31*s,tx=cx-size*.62,y=cy-2.1*s
  const len=letter(g,'开始分拣',tx,y,size*1.01,ink)
  const scale=size*1.01/Math.max(play.width,play.height),depth=1.7*s
  shade(g,depth*1.65,depth,()=>center(g,play,tx+len/2+size*.74,y,play.width*scale,play.height*scale),'#72300861',depth*.26)
 })
 return {start,caption}
}
const memo=new Map()
async function emit(win,k,frame){
 const prior=bytes(frame.src),original=await sharp(prior).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {data:pix,info:{width:w,height:h}}=original
 const [x0,y0,rw,rh]=frame.rect
 assert.deepEqual([w,h],[rw*2,rh*2])
 const source=base+win.layers[k].src
 const lossy=k==='back'||k==='front'
 const input=lossy?await sharp(path.join(root,source)).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer():pix
 const parts=[],buttonLayers=k==='start'?await button(win,w,h):null
 const layout=buttonLayers?Object.entries(buttonLayers).map(([key,b])=>{
  const bounds=bands(b,w,h);assert.equal(bounds.length,1);return [key,bounds[0]]
 }):pieces(k,win,pix,w,h)
 for(const [key,rect] of layout){
  // Align the origin to the source WebP chroma grid on the colourful foreground.
  if(k==='front'){
   rect[2]+=rect[0]%2;rect[0]-=rect[0]%2
   rect[3]+=rect[1]%2;rect[1]-=rect[1]%2
  }
  const [x,y,a,b]=rect,copy=k==='leaf'
  const pad=copy?0:2
  let buffer,src=[pad,pad,a,b]
  if(copy)buffer=prior
  else if(k==='back'){
   const top=Math.max(y-2,0),bottom=Math.min(y+b+2,h)
   src=[0,y-top,a,b]
   buffer=await raw(input,w,h).extract({left:0,top,width:a,height:bottom-top})
     .webp({quality:94,smartSubsample:true,effort:6}).toBuffer()
  }else{
   const block=raw(buttonLayers?.[key]||input,w,h).extract({left:x,top:y,width:a,height:b})
     .extend({left:2,right:2,top:2,bottom:2,extendWith:'copy'})
   buffer=await block.webp(lossy||key==='start'?{quality:94,alphaQuality:100,smartSubsample:true,effort:6}:{lossless:true,effort:6}).toBuffer()
  }
  const {width,height}=await sharp(buffer).metadata()
  assert(Math.max(width,height)<=2048)
  const sha256=hash(buffer),file=memo.get(sha256)||'parts/'+win.id+'/'+k+'_'+key+'.webp'
  if(!memo.has(sha256)){
   fs.mkdirSync(path.dirname(path.join(__dirname,file)),{recursive:true})
   fs.writeFileSync(path.join(__dirname,file),buffer)
   memo.set(sha256,file)
  }
  parts.push({key,file,width,height,src,dest:[x0*2+x,y0*2+y,a,b],offset:[x,y],bytes:buffer.length,rgba8:width*height*4,sha256})
 }
 const unique=[...new Map(parts.map(p=>[p.file,p])).values()]
 const item={source,window:win.id,key:k,rect:frame.rect,width:w,height:h,beforeBytes:prior.length,beforeRGBA8:w*h*4,
  afterBytes:total(unique,'bytes'),afterRGBA8:total(unique,'rgba8'),parts}
 item.savedRGBA8=item.beforeRGBA8-item.afterRGBA8
 return item
}
function total(rows,k){return rows.reduce((s,r)=>s+r[k],0)}
async function main(){
 const entries=[],actors=[],budget=[]
 for(const [key,url]of Object.entries(data.actor)){
  const file=base+'mobile/actor/'+key+'.webp',buf=fs.readFileSync(path.join(root,file)),prev=bytes(url)
  const pixels=b=>sharp(b).ensureAlpha().raw().toBuffer()
  assert(visible(await pixels(prev),await pixels(buf)),key)
  const {width,height}=await sharp(buf).metadata()
  actors.push({key,file,width,height,beforeBytes:prev.length,bytes:buf.length,rgba8:width*height*4,sha256:hash(buf)})
 }
 const baseline=require('../../scenes/scenes.json').scenes.filter(r=>r.id==='home')
 const defaultKeys=['back','leaf','front','normal','challenge','alerts','start']
 for(const win of windows){
  const screen=data.screens.find(s=>s.id===win.id)
  for(const [k,f] of Object.entries(screen.frames)){
   assert.deepEqual(f.rect,win.layers[k].rect)
   entries.push(await emit(win,k,f))
  }
  const row=baseline.find(s=>s.window===win.id),set=entries.filter(e=>e.window===win.id&&defaultKeys.includes(e.key))
  const normal=set.find(e=>e.key==='normal')
  const unique=[...new Map(set.flatMap(s=>s.parts).map(p=>[p.file,p])).values()]
  const beforeBytes=total(set,'beforeBytes')+total(actors,'beforeBytes'),afterBytes=total(unique,'bytes')+total(actors,'bytes')
  const beforeTextureRGBA8=total(set,'beforeRGBA8')+total(actors,'rgba8'),afterRGBA8=total(unique,'rgba8')+total(actors,'rgba8')
  const beforeRGBA8=beforeTextureRGBA8+row.scratchRGBA8
  assert.equal(beforeBytes,row.previewBytes)
  assert.equal(beforeTextureRGBA8,row.previewRGBA8)
  const info={window:win.id,beforeBytes,afterBytes,beforeTextureRGBA8,beforeCacheRGBA8:row.scratchRGBA8,beforeRGBA8,afterCacheRGBA8:0,
    afterRGBA8,savedRGBA8:beforeRGBA8-afterRGBA8,normalSavedRGBA8:normal.savedRGBA8,defaultParts:unique.length+actors.length}
  console.log(info.window,info.beforeBytes,info.afterBytes,info.beforeRGBA8,info.afterRGBA8,info.normalSavedRGBA8)
  budget.push(info)
 }
 const manifest={version:'v0.0.1',scale:2,defaultKeys,actors,entries,windows:budget}
 fs.writeFileSync(path.join(__dirname,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={data,base,root,windows,bytes,visible}

