'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),Zip=require('jszip')
const {label,rect}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {load,layout,draw,themes}=require('./build.cjs')
const windows=require('../../source/layout.cjs')
const src=p=>path.resolve(__dirname,'..',p),out=(p,b)=>fs.writeFileSync(src(p),b)
const names={region:'社区片区',promo:'电商大促',fresh:'同城鲜活',night:'夜市潮玩',mega:'超级云仓'}
const motif={region:'街坊小车',promo:'纸箱和胶带',fresh:'花束与保温箱',night:'弦月和摩天轮',mega:'高窗取货臂'}
function render(o,theme,layer){
 const c=createCanvas(o.W*3,o.H*3),g=c.getContext('2d')
 g.scale(3,3);draw(g,o,theme,layer)
 return c
}
function geometry(o,theme,pic){
 const W=pic.width,H=pic.height,raw=pic.data()
 for(let i=3;i<raw.length;i+=4)if(raw[i]!==255)throw Error('transparent pixel at '+i)
 const {s,wx,dy,positions,wide,gridEnd,gridY}=o,d=layout(o)
 assert.equal(W,o.W*3);assert.equal(H,o.H*3)
 // Bound the main object groups in source pixels, with extra room for the
 // delivery scooter, plus the common avatar. Ambient glass may sit under UI.
 const right={promo:702,fresh:708,night:705,mega:688}
 const floor={promo:206,fresh:214,night:232,mega:227}
 const objectRight=theme==='region'?209:180+(right[theme]-540)*Math.max(356/1080,d.shelf/floor[theme])
 const clearance=Math.min(wx[0],dy[0])-Math.max(objectRight,d.headX+d.headW/2)*s
 assert(clearance>5,theme+' menu conflict')
 const maxY=(d.shelf+8)*s
 assert(maxY<o.inset+43&&[o.prev,o.next,o.title].every(b=>b[1]>=maxY))
 assert([o.back,o.status].every(([,y])=>y>=d.end*s))
 assert(Math.abs(d.top*s-gridY+7*s)<.001&&Math.abs(d.end*s-gridEnd-7*s)<.001)
 const safe=[...positions,wide]
 for(const [x,y,w,h]of safe){
  assert(x>=10*s&&x+w<=o.W-10*s&&y>=gridY-.01&&y+h<=gridEnd+.01)
  for(const a of [x+w*.1,x+w*.5,x+w*.9])for(const b of [y+h*.1,y+h*.5,y+h*.9]){
   const i=4*(Math.round(a*3)+W*Math.round(b*3))
   assert(raw[i+1]>raw[i]+18&&raw[i+1]>raw[i+2],theme+' non-green writing surface')
  }
 }
 return {id:o.id,theme,opaque:true,menuClearance:+clearance.toFixed(2),board:[d.top*s,d.end*s].map(v=>+v.toFixed(2)),slots:safe.length}
}
async function archive(o){
 const zip=new Zip(),entries=[],W=o.W*3,H=o.H*3
 const save=(name,b)=>zip.file(name,b,{date:new Date('2026-12-12T00:00:00Z'),compression:'STORE'})
 save('mimetype','image/openraster')
 const rows=[['wood','木纹前景'],...themes.map(t=>['windowView',names[t],t]),['frame','篷边与窗沿'],['helper','阿柴与搭爪'],['rail','原木包边'],['cushion','薄荷板面']]
 for(const [k,n,t] of rows){
  const f='data/'+(t||k)+'.png',visible=!t||t==='region'
  save(f,render(o,t||'region',k).toBuffer('image/png'))
  entries.unshift('<layer name="'+n+'" src="'+f+'" x="0" y="0" visibility="'+(visible?'visible':'hidden')+'" opacity="1.0" composite-op="svg:src-over"/>')
 }
 const stack='<image name="选关台" w="'+W+'" h="'+H+'" version="0.0.3"><stack>'+entries.join('')+'</stack></image>'
 save('stack.xml',stack)
 const merged=createCanvas(W,H),g=merged.getContext('2d')
 g.imageSmoothingEnabled=false
 for(const [,file]of [...stack.matchAll(/src="([^"]+)"[^>]*?visibility="visible"/g)].reverse())g.drawImage(await loadImage(await zip.file(file).async('nodebuffer')),0,0)
 save('mergedimage.png',merged.toBuffer('image/png'))
 const thumb=createCanvas(117,254);thumb.getContext('2d').drawImage(merged,0,0,117,254)
 save('Thumbnails/thumbnail.png',thumb.toBuffer('image/png'))
 out('source/room.ora',await zip.generateAsync({type:'nodebuffer'}))
 const read=await Zip.loadAsync(fs.readFileSync(src('source/room.ora')))
 const doc=await read.file('stack.xml').async('string')
 const layers=[]
 for(const [,name,file,visible] of [...doc.matchAll(/name="([^"]+)" src="([^"]+)"[^>]*?visibility="([^"]+)"/g)].reverse()){
  const image=await loadImage(await read.file(file).async('nodebuffer'))
  assert.deepEqual([image.width,image.height],[W,H])
  layers.push({name,visible,file,image})
 }
 assert.equal(layers.length,10)
 const checks=[]
 for(const theme of themes){
  const pic=createCanvas(W,H),p=pic.getContext('2d')
  p.imageSmoothingEnabled=false
  for(const l of layers)if(!Object.values(names).includes(l.name)||l.name===names[theme])p.drawImage(l.image,0,0)
  if(theme==='region'){
   const standard=await loadImage(await read.file('mergedimage.png').async('nodebuffer'))
   g.drawImage(standard,0,0)
   assert.equal(Buffer.compare(merged.data(),pic.data()),0)
  }
  const a=pic.data(),b=render(o,theme).data()
  let sum=0
  for(let j=0;j<a.length;j++)sum+=Math.abs(a[j]-b[j])
  const mae=sum/a.length
  assert(mae<.25,theme+' composition drift '+mae)
  checks.push({theme,rgbaMAE:+mae.toFixed(4)})
 }
 return {width:W,height:H,layers:layers.length,defaultCompositeExact:true,checks}
}
async function main(){
 await load()
 const featured=windows.find(o=>o.W===390),test=[],examples=[]
 const c=createCanvas(1350,1000),g=c.getContext('2d')
 const title=(word,x,y,size,color='#fffdf4',side='left')=>label(g,word,x,y,size,size>=20?'heading':'body',color,side)
 rect(g,0,0,c.width,c.height,0,'#16362e')
 title('驿站不慌    /    选关台',28,42,28)
 title('B07    ·    配送单底板与五种高窗',1322,42,18,'#b7ddd0','right')
 rect(g,28,79,c.width-56,1,0,'#46705e')
 for(const o of windows)for(const theme of themes){
  const pic=render(o,theme)
  test.push(geometry(o,theme,pic))
  if(o.id!==featured.id)continue
  if(theme==='region')g.drawImage(pic,28,108,o.W,o.H)
  const i=themes.indexOf(theme),y=119+i*170
  title(names[theme],452,y+18,22,'#ffe28f')
  title(motif[theme],452,y+57,17,'#b7ddd0')
  const h=(o.inset+43),w=650
  g.drawImage(pic,0,0,pic.width,h*3,663,y,w,w*h/o.W)
  examples.push({theme,motif:motif[theme],cropHeight:h})
 }
 title('390 × 845    ·    环境原大',28,977,16,'#b7ddd0')
 title('右侧放大上沿，保留平台胶囊区的环境底色。',452,977,16,'#b7ddd0')
 out('proof.png',c.toBuffer('image/png'))
 const source=await archive(featured)
 const report={windows:test.length,slots:test.reduce((n,r)=>n+r.slots,0),minMenuClearance:Math.min(...test.map(r=>r.menuClearance)),source,examples,test}
 out('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.windows,report.slots,report.minMenuClearance,source)
}
main().catch(e=>{console.error(e);process.exitCode=1})
