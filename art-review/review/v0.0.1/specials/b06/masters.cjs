'use strict'
// Source pixels stay in the cropped layers. Text and interactive states are authored in JS.
const Zip=require('jszip')
const {assert,local,json,save,sharp,createCanvas,loadImage,proof,prefix,hash}=require('./common.cjs')
const {load,frame,entry,draw,diff,m,scenes}=require('./render.cjs')
const kit=require(local(prefix('B01')+'foundation/source/kit.cjs'))
const sections=[
 ['themes','四大主题营业窗',[['promo-five','电商大促',850],['fresh-twin','同城鲜活',860],['night-open','夜市潮玩',1260],['mega-arrival','超级云仓',860]]],
 ['shelves','从四列到双带',[['promo-four','美妆发货'],['promo-dense','食品急件'],['fresh-single','鲜活上架'],['fresh-lower','下带饮品']]],
 ['peak','扫码与末关',[['promo-reveal','数码揭面'],['night-scan','盲盒扫码'],['night-rush','收摊警报'],['mega-finale','末关六列']]],
 ['daily','每日挑战',[['modes-night_rush','星夜加固'],['modes-scan_mystery','夜市盲盒'],['modes-heavy_express','年货称重'],['modes-return_storm','售后退货']]],
 ['relax','解压三档与双带',[['modes-easy','社区悠闲'],['modes-mild','大促舒缓'],['modes-brisk','云仓轻快'],['modes-dual_turbo','双带鲜活']]],
 ['cards','模式卡与弹窗',[['modes-easy','悠闲入口',0,'entry'],['modes-mild','舒缓暂停',1370,'pause'],['modes-brisk','轻快结束',3400,'end'],['modes-heavy_express','年货入口',0,'entry']]]
]
async function crop(c,key){
 const px=c.data(),w=c.width,h=c.height
 let x=w,y=h,r=-1,b=-1
 for(let v=0,m=3;v<h;v++)for(let u=0;u<w;u++,m+=4)if(px[m]){
  x=Math.min(x,u);r=Math.max(r,u);y=Math.min(y,v);b=v
 }
 if(r<x||b<y)return null
 const {data,info}=await sharp(c.toBuffer('image/png')).extract({left:x,top:y,width:r-x+1,height:b-y+1}).png().toBuffer({resolveWithObject:true})
 return {data,info,x,y}
}
const header='<?xml version="1.0" encoding="UTF-8"?>'
async function master([n,label,ms=scenes[n].ms,stage='play'],g,col){
 const e=entry(n,1),a=scenes[n],roles=draw.titles,w=e.W*2,h=e.H*2
 const title=label+' · '+ms+' ms'
 const paint=hide=>frame(n,1,2,{ms,stage,hide})
 const zip=new Zip(),names=[],rows=[],xml=[],rebuild=createCanvas(w,h)
 const complete=frame(n,1,2,{ms,stage,order:names})
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 for(const [j,key]of names.entries()){
  const part=await crop(frame(n,1,2,{ms,stage,only:j}),key)
  if(!part)continue
  const {data,info,x,y}=part
  const src='data/'+j+'-'+key+'.png',title=roles[key]
  assert(info.width>0&&info.height>0&&x>=0&&y>=0&&x+info.width<=w&&y+info.height<=h)
  const pic=await loadImage(data)
  rebuild.getContext('2d').drawImage(pic,x,y)
  rows.push({key,title,src,x,y,width:info.width,height:info.height,sha256:hash(data)})
  zip.file(src,data)
  xml.unshift('<layer name="'+String(rows.length).padStart(2,'0')+' '+title+'" src="'+src+'" x="'+x+'" y="'+y+'" visibility="visible" opacity="1.0" composite-op="svg:src-over"/>')
 }
 const stack=header+'<image name="'+title+'" version="0.0.3" w="'+w+'" h="'+h+'"><stack>'+xml.join('')+'</stack></image>'
 zip.file('stack.xml',stack);zip.file('mergedimage.png',rebuild.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',await sharp(rebuild.toBuffer('image/png')).resize({height:256}).png().toBuffer())
 const bytes=await zip.generateAsync({type:'nodebuffer'})
 const checked=await Zip.loadAsync(bytes,{checkCRC32:true}),again=createCanvas(w,h)
 assert.equal(await checked.file('mimetype').async('string'),'image/openraster')
 for(const r of rows){
  const buf=await checked.file(r.src).async('nodebuffer')
  assert.equal(hash(buf),r.sha256)
  again.getContext('2d').drawImage(await loadImage(buf),r.x,r.y)
 }
 assert(Buffer.from(again.data()).equals(Buffer.from(rebuild.data())))
 const delta=diff(rebuild,complete)
 console.log(n,rows.length,delta.mae)
 assert(delta.mae<.2&&!delta.alpha)
 const name='masters/'+n+(stage==='play'?'':'-'+stage)+'.ora'
 save(name,bytes)
 const x=24+col*410
 kit.label(g,title,x,92,20,'heading','#ffda8b','left')
 kit.label(g,rows.length+' 层',x+390,92,17,'heading','#ace9ce','right')
 const bare=e.parts.map(draw.role)
 const stages=[bare.filter(k=>!['signs'].includes(k)),[...bare,'signs','labels','actor','scale','bin'],names]
 for(const [j,visible] of stages.entries()){
  const clip=paint(Object.fromEntries(names.filter(k=>!visible.includes(k)).map(k=>[k,true])))
  if(j<2){
   const top=j?2*(e.o.shelfEnd-22):2*(e.o.sy-(e.o.twin?144:116))
   g.drawImage(clip,0,top,w,424,x,118+j*224,390,212)
  }else g.drawImage(clip,x,566,390,845)
 }
 return {file:name,case:n,ms,stage,window:e.window,title,width:w,height:h,bytes:bytes.length,sha256:hash(bytes),layers:rows,delta}
}
async function main(){
 const {execFileSync}=require('node:child_process')
 const {get}=require('./common.cjs')
 if(!process.argv[2]){
  const all=[]
  for(const [key]of sections){
   execFileSync(process.execPath,[__filename,key],{stdio:'inherit',windowsHide:true})
   all.push(...get('masters/'+key))
  }
  assert.equal(all.length,24)
  json('masters/index',all)
  return
 }
 await load()
 const rows=[]
 for(const [key,title,samples]of sections){
  if(key!==process.argv[2])continue
  const page=createCanvas(1668,1478),g=page.getContext('2d')
  g.fillStyle='#10352f';g.fillRect(0,0,page.width,page.height)
  kit.label(g,'驿站不慌   /   '+title,24,39,28,'heading','#f4fbf7','left')
  kit.label(g,'390 × 845　·　局部与全景',1644,39,19,'heading','#ace9ce','right')
  for(const [i,item]of samples.entries())rows.push(await master(item,g,i))
  kit.label(g,'上排看传送带与空柜，中排看工作台，下排看双倍像素母稿的缩览。',24,1444,18,'heading','#ace9ce','left')
  proof(key,page)
 }
 json('masters/'+process.argv[2],rows)
}
main().catch(e=>{console.error(e);process.exitCode=1})
