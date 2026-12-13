'use strict'
// Repaint only the station geometry. The two windows, transom and dog use the B07 phone layers.
const {assert,fs,local,rel,file,save,json,get,prefix,hash,sharp,unique,createCanvas,D,layouts,sources}=require('./common.cjs')
const room=require(local(prefix('B07')+'levels/room/source/build.cjs'))
const prior=get('../b07/manifest'),textures={},entries=[],pad=2
const known=new Map(Object.entries(prior.textures).map(([f,t])=>[t.sha256,f]))
const {round,floor,ceil}=Math
function reuse(id){
 const t=prior.textures[id]
 if(t){
  assert.equal(hash(fs.readFileSync(local(id))),t.sha256)
  textures[id]={...t,origin:'B07'}
 }
 assert(textures[id])
}
function paint(o,k){
 const c=createCanvas(o.W*3,o.H*3),g=c.getContext('2d')
 g.scale(3,3);room.draw(g,o,'region',k)
 return c
}
async function exportPiece(o,role,c,dst,ratio,quality){
 const [x,y,w,h]=dst,iw=round(w*ratio),ih=round(h*ratio)
 assert(dst.every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=o.W&&y+h<=o.H)
 const raw=Buffer.from(c.getContext('2d').getImageData(3*x,3*y,3*w,3*h).data)
 const buf=await sharp(raw,{raw:{width:w*3,height:h*3,channels:4}}).resize(iw,ih,{fit:'fill'})
  .extend({left:pad,top:pad,right:pad,bottom:pad,extendWith:'copy'})
  .webp({quality,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer()
 const sha256=hash(buf)
 let id=known.get(sha256)
 if(id)reuse(id)
 else{
  const name='textures/'+o.id+'/'+role+'.webp'
  id=rel(file(name))
  const width=iw+2*pad,height=ih+2*pad
  assert(Math.max(width,height)<=2048)
  textures[id]={width,height,bytes:buf.length,rgba8:width*height*4,sha256,quality,origin:'B08'}
  known.set(sha256,id)
  save(name,buf)
 }
 return {role,file:id,src:[pad,pad,iw,ih],dst}
}
async function build(o){
 const {W,H,s,id}=o,{top,end,shelf}=room.layout(o)
 const a=floor(top*s),b=ceil(end*s),l=ceil(16*s),u=a+l,v=b-l,start=floor((shelf-3)*s)
 const wood=paint(o,'wood'),rail=paint(o,'rail'),felt=paint(o,'cushion')
 const head=await exportPiece(o,'timberTop',wood,[0,start,W,u-start],1.25,90)
 const foot=await exportPiece(o,'timberFoot',wood,[0,v,W,H-v],1.25,90)
 // Keep all of the drop shadow. The opening is covered by a separate stitched cushion.
 const y=Math.max(0,a-ceil(10*s)),bottom=Math.min(H,b+ceil(14*s))
 const parts=[
  await exportPiece(o,'rimTop',rail,[0,y,W,u-y],1.75,93),
  await exportPiece(o,'rimLeft',rail,[0,u,l,v-u],1.75,93),
  await exportPiece(o,'rimRight',rail,[W-l,u,l,v-u],1.75,93),
  await exportPiece(o,'rimFoot',rail,[0,v,W,bottom-v],1.75,93),
  await exportPiece(o,'felt',felt,[floor(6*s),a+floor(3*s),W-2*floor(6*s),b-a-floor(7*s)],1.25,93)
 ]
 const row=sources.find(r=>r[1].endsWith('/'+id+'.webp')),src=fs.readFileSync(local(row[1]))
 assert.equal(src.length,+row[7])
 const windows={}
 for(const key of ['region',D.sortTheme]){
  const e=prior.entries.find(e=>e.group==='levels'&&e.key===key&&e.window===id)
  const pick=role=>e.parts.find(p=>p.role===role)
  windows[key]=pick('window')
  assert.equal(windows[key].dst[2],W)
  for(const p of [windows[key],pick('transom'),pick('helper')])reuse(p.file)
  if(key==='region')parts.unshift(pick('transom'),pick('helper'))
  else for(const p of parts.slice(0,2))assert.deepEqual(p,pick(p.role))
 }
 const entry={window:id,source:row[1],sha256:hash(src),beforeBytes:+row[7],beforeRGBA8:+row[8],W,H,
  safe:{inset:o.inset,bottom:o.bottom,wx:o.wx,dy:o.dy},fill:'#d59663',parts:[head,foot,{role:'window'},...parts],
  windows,light:[12*s,o.gridY,W-24*s,o.gridEnd-o.gridY],sets:{}}
 for(const [theme,win] of Object.entries(windows)){
  const files=unique(entry.parts.map(p=>(p.role==='window'?win:p).file))
  const cost=k=>files.reduce((n,f)=>n+textures[f][k],0)
  entry.sets[theme]={files,bytes:cost('bytes'),rgba8:cost('rgba8')}
 }
 entries.push(entry)
 console.log(id,row[7],entry.sets.region.bytes,entry.sets[D.sortTheme].bytes,entry.sets.region.rgba8)
}
async function main(){
 await room.load()
 for(const o of layouts)await build(o)
 json('manifest',{version:'v0.0.1',status:'B08 独立分层候选，待美术评审',pad,
  units:'仓库相对路径，左上原点，src 纹理像素，dst 手机逻辑像素。均为 x、y、宽、高。window 按主题二选一，最后绘制 light。',
  daily:D.sortTheme,textures,entries})
 console.log(Object.keys(textures).length,Object.values(textures).filter(t=>t.origin==='B08').length)
}
main().catch(e=>{console.error(e);process.exitCode=1})
