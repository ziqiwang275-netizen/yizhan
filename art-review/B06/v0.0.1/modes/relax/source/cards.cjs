'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out}=require('./build.cjs')
const {files,draw}=require('./card.js')
const expected={easy:['悠闲','社区片区','2 列，每列 3 格','region'],mild:['舒缓','电商大促','3 列，每列 4 格','promo'],brisk:['轻快','超级云仓','3 列，每列 4 格','mega']}
const im={}
const luminance=rgb=>rgb.reduce((n,v,i)=>n+[.2126,.7152,.0722][i]*(v<=10?v/3294.6:((v/255+.055)/1.055)**2.4),0)
const render=(id,w)=>{
 const board=canvas(w,w*180/312),g=board.getContext('2d')
 draw(g,im,{id,w})
 return board
}
// Rerender an empty paper face. Sample actual paper under the measured
// typographic boxes, not the antialiased edges of the letters themselves.
function inspect(id,w){
 const scale=w/312,H=Math.round(w*180/312)
 const c=canvas(w,H),target=c.getContext('2d'),lines=[],pictures=[]
 const g=new Proxy(target,{get(o,k){
  if(k==='strokeText')return ()=>{}
  if(k==='fillText')return (word,x,y)=>{
   const m=o.measureText(word)
   const size=Number(o.font.match(/([0-9.]+)px/)[1])
   const X=x-(o.textAlign==='right'?m.width:0)
   lines.push({word,size,ink:o.fillStyle,left:X,right:X+m.width,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent})
  }
  if(k==='drawImage')return (p,...coords)=>{
   if(coords.length===4)pictures.push(Object.keys(im).find(s=>im[s]===p))
   o.drawImage(p,...coords)
  }
  const v=o[k];return typeof v==='function'?v.bind(o):v
 },set(o,k,v){o[k]=v;return true}})
 draw(g,im,{id,w})
 const [name,theme,slots,badge]=expected[id]
 assert.deepEqual(pictures,['badge_'+badge,'pace_'+id])
 assert.deepEqual([lines[0].word,lines[3].word,lines[2].word],[name,theme,slots])
 const pixels=target.getImageData(0,0,w,H).data
 const alpha=(x,y)=>pixels[(y*w+x)*4+3]
 for(const x of [0,w-1])for(const y of [0,H-1])assert.equal(alpha(x,y),0)
 let contrast=100
 for(const [i,r]of lines.entries()){
  const ink=luminance((r.ink.slice(1).match(/../g)).map(s=>parseInt(s,16)))
  assert(r.size*scale>=14)
  assert(r.left>=18&&r.right<=294&&r.top>=15&&r.bottom<=160,JSON.stringify(r))
  if(i<=1)assert(r.right<=195&&r.bottom<=114)
  if(i===2)assert(r.right<lines[3].left-6)
  for(let y=Math.floor(r.top*scale);y<Math.ceil(r.bottom*scale);y++)for(let x=Math.floor(r.left*scale);x<Math.ceil(r.right*scale);x++){
   const j=(y*w+x)*4
   assert(alpha(x,y)>=250)
   contrast=Math.min(contrast,(luminance([pixels[j],pixels[j+1],pixels[j+2]])+.05)/(ink+.05))
  }
 }
 assert(contrast>=4.5,id+' '+contrast)
 return {id,w,height:H,pictures,words:lines.map(r=>r.word),minTextPx:+(scale*16).toFixed(2),minContrast:+contrast.toFixed(2)}
}
async function build(){
 const table={...files}
 for(const [,,,k]of Object.values(expected))table['badge_'+k]='../../badges/mobile/'+k+'.png'
 for(const [key,file]of Object.entries(table))im[key]=await loadImage(fs.readFileSync(path.resolve(__dirname,file)))
 const report=[]
 const c=canvas(1040,604),g=c.getContext('2d')
 const title=(s,x,y,n=17,col='#9ce7c8',a='center')=>label(g,s,x,y,n,n>=20?'heading':'body',col,a,960)
 rect(g,0,0,1040,604,0,'#14312c')
 title('驿站不慌    /    解压三档',26,42,27,'#fffdf4','left')
 title('B06e    ·    ENV-07    /    以 100% 查看原大',1013,42,17,'#9ce7c8','right')
 title('入场与暂停共用    ·    312 × 180 px',26,96,18,'#ffe294','left')
 title('窄幅灰阶    ·    280 × 162 px',26,359,18,'#ffe294','left')
 for(const [i,id]of Object.keys(expected).entries()){
  const x=26+i*338
  for(const w of [280,312,338,372])report.push(inspect(id,w))
  const master=render(id,936)
  out('cards/'+id+'.png',master.toBuffer('image/png'))
  draw(g,im,{id,x,y:119,w:312})
  const small=render(id,280),q=small.getContext('2d'),f=q.getImageData(0,0,280,162)
  for(let k=0;k<f.data.length;k+=4){
   const p=f.data;p[k]=p[k+1]=p[k+2]=.213*p[k]+.715*p[k+1]+.072*p[k+2]
  }
  q.putImageData(f,0,0)
  g.drawImage(small,x+16,389)
 }
 out('proof.png',c.toBuffer('image/png'))
 out('cards.json',JSON.stringify(report,null,2)+'\n')
 console.log('Card layouts',report.length,'minimum text contrast',Math.min(...report.map(r=>r.minContrast)))
}
module.exports={build}
