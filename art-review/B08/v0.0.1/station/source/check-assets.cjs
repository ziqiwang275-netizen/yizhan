'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp'),Zip=require('jszip')
const {src,out}=require('./build.cjs'),{names}=require('./design.cjs'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const {A,C,D,im,layouts,load,frame}=require('./render.cjs')
const bytes=f=>fs.readFileSync(src(f))
const pixels=c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)
async function checkPiece(k){
 const isRoom=k==='station',w=isRoom?780:512,h=isRoom?1690:512
 const zip=await Zip.loadAsync(bytes('source/'+k+'.ora')),xml=await zip.file('stack.xml').async('string')
 assert.equal(await zip.file('mimetype').async('string'),'image/openraster')
 assert(xml.includes('w="'+w+'" h="'+h+'"'))
 const c=createCanvas(w,h),g=c.getContext('2d'),layers=[]
 if(!isRoom)g.imageSmoothingQuality='high'
 for(const [,name,f]of [...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)"/g)].reverse()){
  const layer=await loadImage(await zip.file(f).async('nodebuffer'))
  assert(layer.width===w&&layer.height===h)
  layers.push(name);g.drawImage(layer,0,0)
 }
 const raw=await zip.file('mergedimage.png').async('nodebuffer')
 const cmp=createCanvas(w,h)
 cmp.getContext('2d').imageSmoothingEnabled=false
 cmp.getContext('2d').drawImage(await loadImage(raw),0,0)
 assert(pixels(c).equals(pixels(cmp)),'ORA merge '+k)
 const result={layers,exactRecomposition:true}
 if(!isRoom){
  assert(raw.equals(bytes('png/'+k+'.png')))
  assert(bytes('mobile/'+k+'.png').equals(await zip.file('Thumbnails/thumbnail.png').async('nodebuffer')))
  for(const [f,n]of [['mobile',192],['png',512]]){
   const p=bytes(f+'/'+k+'.png'),m=await sharp(p).metadata()
   assert(m.width===n&&m.height===n&&m.hasAlpha&&m.space==='srgb')
   const pix=await sharp(p).raw().toBuffer()
   let l=n,r=n,t=n,b=n
   for(let i=0;i<n*n;i++)if(pix[i*4+3]){
    const x=i%n,y=i/n|0
    l=Math.min(l,x);r=Math.min(r,n-1-x);t=Math.min(t,y);b=Math.min(b,n-1-y)
   }
   const pad=[l,t,r,b]
   assert(Math.min(...pad)>=2&&Math.max(...pad)<n/3,k+' '+pad.join('/'))
   result[f]={width:n,pad,bytes:p.length}
  }
 }
 return result
}
function sheet(){
 const c=createCanvas(1200,749),g=c.getContext('2d')
 C.round(g,0,0,1200,749,0,'#123c38')
 C.text(g,'驿站设施    /    各等级共用母版',24,34,24,650,'#fff9df','left')
 C.text(g,'24 · 32 · 48 逻辑像素   /   彩色 + 灰阶',1176,34,18,480,'#c5e6d6','right')
 C.text(g,'每日段位    /    结算与每日榜共用',24,403,24,720,'#fff9df','left')
 function card(id,x,y,w){
  C.round(g,x-w/2+5,y,w-10,289,17,'#fff7e6')
  C.icon(g,im[id],x,y+78,132)
  C.text(g,names[id],x,y+162,18,w-24)
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
   g.save()
   if(j)g.filter='grayscale(1)'
   C.icon(g,im[id],x+(i-1)*54,y+208+j*50,[24,32,48][i])
   g.restore()
  }
 }
 D.facilities.forEach((f,i)=>card(f.id,110+i*196,67,196))
 D.tiers.forEach((f,i)=>card(f.id,128+i*236,436,236))
 out('proofs/pieces.png',c.toBuffer('image/png'))
}
function interaction(){
 const sample=A.init(D,'start')
 for(const f of D.facilities){
  for(let i=0;i<f.maxLevel;i++)assert(A.apply(D,sample,f.id))
  assert(!A.apply(D,sample,f.id))
 }
 assert.equal(sample.cash,0);assert.equal(D.total,37337)
 assert.deepEqual(D.boards.map(b=>b.playerRank),[null,11,4,1])
 for(const b of D.boards){assert.equal(b.rows.length,10);assert.equal(b.rows.filter(r=>r.isPlayer).length,[1,4].includes(b.playerRank)?1:0)}
 for(const r of D.rewards){
  const s=A.init(D,'checkin'),n=s[r.currency]
  s.day=r.day
  assert(A.apply(D,s,'sign'));assert(!A.apply(D,s,'sign'));assert.equal(s[r.currency]-n,r.amount)
 }
 const plan=[['upgrades','shelf'],['tasks','claim0'],['checkin','sign'],['seventh','sign']]
 const steps=[-100,0,83,167,267,530],r=createCanvas(6*370+108,4*194+62),g=r.getContext('2d')
 C.round(g,0,0,r.width,r.height,0,'#123c38')
 steps.forEach((ms,j)=>C.text(g,ms<0?'按下前':ms===0?'松手  0 ms':'+'+ms+' ms',284+j*370,32,21,280,'#fff8d8'))
 for(const [i,[id,act]]of plan.entries()){
  const s=A.init(D,id),before=structuredClone(s),fx=A.apply(D,s,act),o=layouts[0]
  const [x,y,w,h]=id==='seventh'?[0,377,360,182]:id==='checkin'?[0,80,360,175]:[0,80,360,i===0?124:164]
  C.text(g,['升级','领奖','签到','第七日'][i],52,159+i*194,21,94,'#b4e9d7')
  const canvas=createCanvas(360,640),q=canvas.getContext('2d')
  const frame=(ms,low=false)=>{A.draw(q,im,o,D,s,{ms,fx,low});return pixels(canvas)}
  const a=frame(530)
  assert(a.equals(frame(200,true)))
  assert(!a.equals(frame(105)))
  steps.forEach((ms,j)=>{
   if(ms<0)A.draw(q,im,o,D,before)
   else frame(ms)
   g.drawImage(canvas,x,y,w,h,104+j*370,159+i*194-h/2,w,h)
  })
 }
 out('proofs/beats.png',r.toBuffer('image/png'))
 return {totalCost:D.total,levels:sample.levels,rewards:D.rewards.length,ranks:D.boards.map(b=>b.playerRank),beats:steps,normalLowFinalEqual:plan}
}
async function main(){
 const assets={}
 for(const k of [...Object.keys(names),'station'])assets[k]=await checkPiece(k)
 for(const o of layouts){
  const img=await sharp(bytes('plates/'+o.id+'.webp')).metadata()
  assert.equal(img.width,o.W*2);assert.equal(img.height,o.H*2)
 }
 await load();sheet()
 const state=interaction()
 // Reference the full B07 plate independently of the strip packed into B08.
 state.windows=[]
 for(const o of layouts){
  const header=c=>Buffer.from(c.getContext('2d').getImageData(0,0,o.W,o.inset+43).data)
  const full=createCanvas(o.W,o.H)
  full.getContext('2d').drawImage(await loadImage(bytes('../../../B07/v0.0.1/levels/plates/'+D.sortTheme+'_'+o.id+'.webp')),0,0,o.W,o.H)
  const daily=header(full),community=header(frame(o,'upgrades'))
  assert(!daily.equals(community))
  for(const id of ['dailyBoard','first','outside','unplayed'])assert(daily.equals(header(frame(o,id))),o.id+' '+id)
  for(const id of ['tasks','checkin'])assert(community.equals(header(frame(o,id))),o.id+' '+id)
  state.windows.push({id:o.id,theme:D.sortTheme,daily:4,community:3})
 }
 // Upgrade name, cash and price move with their common button. Reduced motion fixes all three.
 state.press=layouts.map(o=>{
  const g=createCanvas(o.W,o.H).getContext('2d'),fill=g.fillText.bind(g),image=g.drawImage.bind(g)
  let marks
  const at=(x,y)=>{const t=g.getTransform();return (t.b*x+t.d*y+t.f)/o.s}
  g.fillText=function(word,x,y,w){
   if(word==='升级'&&!marks.caption)marks.caption=at(x,y)
   if(word==='800')marks.cost=at(x,y)
   fill(word,x,y,w)
  }
  g.drawImage=function(img,...args){
   if(img===im.stCash&&args[2]===19&&!marks.cash)marks.cash=at(args[0],args[1]+args[3]/2)
   image(img,...args)
  }
  const measure=(shelf,low=false)=>{
   marks={};A.draw(g,im,o,D,A.init(D,'upgrades'),{low,depth:{shelf}});return marks
  }
  const rest=measure(0),pressed=measure(1),travel={}
  assert.deepEqual(measure(1,true),rest)
  for(const key of ['caption','cash','cost']){
   travel[key]=pressed[key]-rest[key]
   assert(travel[key]>1.25&&travel[key]<2.1,o.id+' '+key+' '+travel[key])
  }
  return {id:o.id,travel,low:0}
 })
 out('checks/assets.json',JSON.stringify({assets,state},null,2)+'\n')
 console.log('ORA',Object.keys(assets).length,'layers',Object.values(assets).reduce((n,v)=>n+v.layers.length,0),state)
}
main().catch(e=>{console.error(e);process.exitCode=1})

