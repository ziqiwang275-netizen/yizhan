'use strict'
// Source pixels stay in the cropped layers. Text and interactive states are authored in JS.
const Zip=require('jszip')
const {assert,local,json,save,sharp,createCanvas,loadImage,proof,prefix,hash}=require('./common.cjs')
const {draw}=require('./samples.cjs'),{diff}=require('./audit.cjs')
const q=globalThis.StationGallery,kit=require(local(prefix('B01')+'foundation/source/kit.cjs'))
const samples=['shelfGain','tasks','seventhDone','dailyBoard','open-w_fish']
async function crop(c,key){
 const px=c.data(),w=c.width,h=c.height
 let x=w,y=h,r=-1,b=-1
 for(let v=0,m=3;v<h;v++)for(let u=0;u<w;u++,m+=4)if(px[m]){
  x=Math.min(x,u);r=Math.max(r,u);y=Math.min(y,v);b=v
 }
 assert(r>=x&&b>=y,key+' has no ink')
 const {data,info}=await sharp(c.toBuffer('image/png')).extract({left:x,top:y,width:r-x+1,height:b-y+1}).png().toBuffer({resolveWithObject:true})
 return {data,info,x,y}
}
const header='<?xml version="1.0" encoding="UTF-8"?>'
async function master(n,g,col){
 const files=q.routes[n+'_1'].files,inputs={},a=q.samples.find(s=>s.id===n),roles=draw.layers(a)
 for(const f of files)inputs[f]=await loadImage(local(f))
 const paintScene=draw.bind(q,n,1,inputs),e=q.entries[1],w=e.W*2,h=e.H*2
 const title=draw.groupNames[a.group]+' · '+a.title
 const paint=hide=>{
  const c=createCanvas(w,h),ctx=c.getContext('2d')
  ctx.scale(2,2);paintScene(ctx,{hide})
  return c
 }
 const zip=new Zip(),names=Object.keys(roles),rows=[],xml=[],rebuild=createCanvas(w,h)
 const complete=paint({}),off=Object.fromEntries(names.map(k=>[k,true]))
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 for(const [j,key]of names.entries()){
  const {data,info,x,y}=await crop(paint({...off,[key]:false}),key)
  const src='data/'+key+'.png',title=roles[key]
  assert(info.width>0&&info.height>0&&x>=0&&y>=0&&x+info.width<=w&&y+info.height<=h)
  const pic=await loadImage(data)
  rebuild.getContext('2d').drawImage(pic,x,y)
  rows.push({key,title,src,x,y,width:info.width,height:info.height,sha256:hash(data)})
  zip.file(src,data)
  xml.unshift('<layer name="'+String(j+1).padStart(2,'0')+' '+title+'" src="'+src+'" x="'+x+'" y="'+y+'" visibility="visible" opacity="1.0" composite-op="svg:src-over"/>')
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
 console.log(a.group,rows.length,delta)
 assert(delta.mae<.2&&!delta.alpha)
 const name='masters/'+a.group+'.ora'
 save(name,bytes)
 const x=24+col*332
 kit.label(g,draw.groupNames[a.group],x,92,20,'heading','#ffda8b','left')
 kit.label(g,names.length+' 层',x+312,92,17,'heading','#ace9ce','right')
 const stages=[Object.keys(draw.hall),[...Object.keys(draw.hall),'title','wallet','paper','tabs','counts','objects'],names]
 for(const [j,visible] of stages.entries()){
  const clip=paint(Object.fromEntries(names.filter(k=>!visible.includes(k)).map(k=>[k,true])))
  if(j<2){
   const top=j?2*q.layouts[1].gridY-8:0
   g.drawImage(clip,0,top,w,358,x,118+j*154,312,143)
  }else g.drawImage(clip,x,426,312,676)
 }
 return {file:name,case:n,window:e.window,title,width:w,height:h,bytes:bytes.length,sha256:hash(bytes),layers:rows,delta}
}
async function main(){
 const page=createCanvas(1688,1170),g=page.getContext('2d'),rows=[]
 g.fillStyle='#10352f';g.fillRect(0,0,page.width,page.height)
 kit.label(g,'驿站不慌   /   驿站经营分层',24,39,28,'heading','#f4fbf7','left')
 kit.label(g,'390 × 845　·　局部与全景',1664,39,19,'heading','#ace9ce','right')
 for(const [i,n]of samples.entries())rows.push(await master(n,g,i))
 kit.label(g,'从上到下看高窗、纸张与物件、完整画面。每日榜单独换上云仓窗景，图鉴保留遮罩下的整页卡片。',24,1136,18,'heading','#ace9ce','left')
 proof('layers',page);json('masters/index',rows)
}
main().catch(e=>{console.error(e);process.exitCode=1})
