'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const {loadImage}=require('@napi-rs/canvas'),Zip=require('jszip')
const {src,out,art}=require('./build.cjs')
const {rect,label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {files,draw}=require('./card.js'),im={}
const context={}
vm.runInNewContext(fs.readFileSync(src('source/card.js'),'utf8'),context)
assert.deepEqual({...context.DailyCard.files},files)
assert(Object.keys(files).every(k=>k.startsWith('day')))
const text=fs.readFileSync(src('../../../../../assets/scripts/core/daily.ts'),'utf8')
const ids=['night_rush','scan_mystery','heavy_express','return_storm','dual_turbo']
const rows=[...text.matchAll(/id: '([^']+)',\s+title: '([^']+)',[\s\S]*?belts: (\d),\s+sortTheme: '([^']+)',\s+packageMix: \{([^}]+)\}/g)].map(([,id,title,belts,badge,mix])=>({id,title,belts:+belts,badge,mix}))
assert.deepEqual(rows.map(r=>r.id),ids)
const phones=[[360,640,312],[390,845,338],[430,932,373],[360,840,312]]
const full=(id,w,layer)=>art(w,Math.round(w*180/312),g=>draw(g,im,{id,w,layer}))
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
const L=(r,g,b)=>[r,g,b].reduce((q,v,i)=>q+[.2126,.7152,.0722][i]*(v<=10?v/3294.6:((v/255+.055)/1.055)**2.4),0)
function check(row,w){
 const {id,badge,belts,mix,title}=row
 const z=w/312,H=Math.round(180*z),lines=[]
 let info
 const withoutText=art(w,H,g=>{
  const spy=new Proxy(g,{get(o,k){
   if(k==='strokeText')return ()=>{}
   if(k==='fillText')return (word,x,y,limit)=>{
    const m=o.measureText(word)
    assert(m.width<=limit+.1,word+' overflow '+m.width)
    const left=x-(o.textAlign==='center'?m.width/2:0)
    lines.push({word,x:left,y:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent,
     right:left+m.width,ink:o.fillStyle,size:parseFloat(o.font.split(' ')[1])})
   }
   const v=o[k];return typeof v==='function'?v.bind(o):v
  },set(o,k,v){o[k]=v;return true}})
  info=draw(spy,im,{id,w})
 })
 assert.equal(info.title,title);assert.equal(info.badge,badge)
 assert.equal(info.device,mix.includes('overweight:')?'scale':mix.includes('return:')?'bin':null)
 assert.equal(info.icons.includes('scale'),mix.includes('overweight:'))
 assert.equal(info.icons.includes('bin'),mix.includes('return:'))
 assert.equal(info.icons.includes('heavy'),mix.includes('overweight:'))
 assert.equal(info.icons.includes('mail'),mix.includes('return:'))
 assert.equal(info.icons.filter(k=>k==='belt').length,belts===2?2:0)
 const rgba=pixels(withoutText)
 for(const a of [0,w-1,w*(H-1),w*H-1])assert.equal(rgba[a*4+3],0)
 const records=[]
 for(const line of lines){
  const {x,y,right,bottom,size,ink,word}=line
  assert(x>=17&&right<=295&&y>=10&&bottom<=159&&size*z>=14,word)
  if(word===title)assert(right<=232&&bottom<59)
  const dark=L(...ink.slice(1).match(/../g).map(a=>parseInt(a,16)))
  let contrast=99
  for(let v=Math.floor(y*z);v<Math.ceil(bottom*z);v++)for(let u=Math.floor(x*z);u<Math.ceil(right*z);u++){
   const i=4*(v*w+u)
   assert(rgba[i+3]>=250)
   const light=L(rgba[i],rgba[i+1],rgba[i+2])
   contrast=Math.min(contrast,(light+.05)/(dark+.05))
  }
  assert(contrast>=4.5,word+' contrast '+contrast)
  records.push({word,px:+(size*z).toFixed(2),contrast:+contrast.toFixed(2)})
 }
 const a=full(id,w),b=art(w,H,g=>context.DailyCard.draw(g,im,{id,w}))
 assert(Buffer.from(pixels(a)).equals(Buffer.from(pixels(b))),id+' browser API')
 return {id,badge,device:info.device,icons:info.icons,w,H,records}
}
const layers={wood:'木框',paper:'纸卡',window:'主题窗景',props:'包裹与设备',device:'设备标签',badge:'主题章',title:'每日题头',hint:'动作提示'}
async function archive({id,title}){
 const zip=new Zip(),nodes=[],slices=[],w=624,h=360
 const add=(name,b)=>zip.file(name,b,{date:new Date('2026-12-12T00:00:00Z'),compression:'STORE'})
 add('mimetype','image/openraster')
 for(const [k,name]of Object.entries(layers)){
  const layer=full(id,w,k)
  if(!pixels(layer).some((v,i)=>i%4===3&&v>0))continue
  const file='data/'+k+'.png'
  slices.push(layer)
  add(file,layer.toBuffer('image/png'))
  nodes.unshift('<layer name="'+name+'" src="'+file+'" x="0" y="0" visibility="visible" opacity="1.0" composite-op="svg:src-over"/>')
 }
 add('stack.xml','<image name="'+title+'" w="624" h="360" version="0.0.3"><stack>'+nodes.join('')+'</stack></image>')
 const merge=images=>art(w,h,g=>{g.imageSmoothingEnabled=false;images.forEach(p=>g.drawImage(p,0,0))})
 const c=merge(slices),png=c.toBuffer('image/png')
 add('mergedimage.png',png)
 add('Thumbnails/thumbnail.png',art(234,135,g=>g.drawImage(c,0,0,234,135)).toBuffer('image/png'))
 out('source/'+id+'.ora',await zip.generateAsync({type:'nodebuffer'}));out('png/'+id+'.png',png)
 const rebuilt=await Zip.loadAsync(fs.readFileSync(src('source/'+id+'.ora')))
 const stack=await rebuilt.file('stack.xml').async('string'),pics=[]
 for(const [,file]of [...stack.matchAll(/src="([^"]+)"/g)].reverse())pics.push(await loadImage(await rebuilt.file(file).async('nodebuffer')))
 assert.equal(pics.length,nodes.length)
 const a=pixels(merge(pics)),b=pixels(merge([await loadImage(fs.readFileSync(src('png/'+id+'.png')))]))
 assert(Buffer.from(a).equals(Buffer.from(b)),id+' ORA')
 assert((await rebuilt.file('mergedimage.png').async('nodebuffer')).equals(png))
 const target=pixels(full(id,w))
 let delta=0
 for(let k=0;k<a.length;k++)delta+=Math.abs(a[k]-target[k])
 const mae=delta/a.length
 assert(mae<.25,id+' runtime drift '+mae)
 return {id,title,layers:pics.length,runtimeRgbaMAE:+mae.toFixed(4),recomposed:true}
}
const paper='#14312c',ink='#fffdf4',mint='#9ce7c8',gold='#ffe294'
const type=(g,t,x,y,n,col=ink,side='left')=>label(g,t,x,y,n,n>=20?'heading':'body',col,side)
function page(w,h,note,fn){
 return art(w,h,g=>{
  rect(g,0,0,w,h,0,paper)
  type(g,'驿站不慌    /    每日主题卡',26,39,27)
  type(g,note,w-26,39,18,mint,'right')
  rect(g,26,74,w-52,1,0,'#41675c')
  fn(g)
 })
}
function proofs(){
 const c=page(1344,1240,'B06e    ·    每日无尽    /    五项挑战',g=>{
  for(const [i,id]of ids.entries())draw(g,im,{id,x:32+656*(i%2),y:96+380*(i>>1),w:624})
  type(g,'主题章与窗景',716,922,26,gold)
  for(const [i,[key,word,row]]of [['promo','电商大促',0],['night','夜市潮玩',1],['mega','超级云仓',2],['fresh','同城鲜活',4]].entries()){
   const y=984+62*i
   g.drawImage(im['badge_'+key],716,y-26,52,52)
   type(g,word,793,y,20)
   g.drawImage(im.dayView,4,4+146*row,556,138,914,y-25,202,50)
   if(!i)g.drawImage(im.dayView,4,4+146*3,556,138,1125,y-23,184,46)
  }
 })
 out('proof.png',c.toBuffer('image/png'))
 const grid=page(1640,1296,'B06e    ·    四档手机    /    卡面按 1× 排列',g=>{
  let x=20
  for(const [W,H,w]of phones){
   type(g,W+' × '+H,x+W/2,108,20,gold,'center')
   type(g,'卡面宽 '+w+' px',x+W/2,140,17,mint,'center')
   for(const [j,id]of ids.entries())draw(g,im,{id,x:x+(W-w)/2,y:163+225*j,w})
   x+=W+20
  }
 })
 out('sizes.png',grid.toBuffer('image/png'))
}
async function main(){
 const refs={...files}
 for(const row of rows)refs['badge_'+row.badge]='../../badges/mobile/'+row.badge+'.png'
 for(const [k,f]of Object.entries(refs))im[k]=await loadImage(fs.readFileSync(path.resolve(__dirname,f)))
 const sizes=[],masters=[]
 for(const row of rows){
  for(const [W,H,w]of phones)sizes.push({phone:[W,H],...check(row,w)})
  masters.push(await archive(row))
 }
 proofs()
 const report={phoneCases:sizes.length,stacks:masters.length,layers:masters.reduce((n,m)=>n+m.layers,0),
  minContrast:Math.min(...sizes.flatMap(s=>s.records.map(r=>r.contrast))),
  minTextPx:Math.min(...sizes.flatMap(s=>s.records.map(r=>r.px)))}
 out('checks.json',JSON.stringify({report,masters,sizes},null,2)+'\n')
 console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
