'use strict'
// Sample the printed background under the actual glyph core at phone density.
const {fx,data,layouts,im,load}=require('./render.cjs')
const {createCanvas}=require('@napi-rs/canvas'),{out}=require('./base.cjs'),assert=require('node:assert/strict')
const lin=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
const Y=(p,i)=>.2126*lin[p[i]]+.7152*lin[p[i+1]]+.0722*lin[p[i+2]]
function run(o,l){
 const c=createCanvas(o.W*2,o.H*2),g=c.getContext('2d')
 const mask=createCanvas(620,120),q=mask.getContext('2d')
 const report={id:o.id,scene:l,count:0,min:Infinity,limit:Infinity}
 const fill=g.fillText.bind(g)
 g.fillText=function(word,x,y,w){
  const m=g.getTransform(),fontsize=+g.font.match(/([.\d]+)px/)[1]
  const x0=m.a*x+m.c*y+m.e,y0=m.b*x+m.d*y+m.f
  const sign=g.textAlign==='right'?-1:g.textAlign==='left'?1:0
  const ox=Math.round(x0-310+sign*Math.min(w,g.measureText(word).width)*m.a/2),oy=Math.round(y0-60)
  const p=g.getImageData(ox,oy,620,120).data
  q.resetTransform();q.clearRect(0,0,620,120);q.setTransform(m.a,m.b,m.c,m.d,m.e-ox,m.f-oy)
  q.font=g.font;q.textAlign=g.textAlign;q.textBaseline=g.textBaseline;q.fillStyle=g.fillStyle
  q.fillText(word,x,y,w)
  const mask=q.getImageData(0,0,620,120).data
  let min=Infinity
  for(let j=3;j<mask.length;j+=4)if(mask[j]>=224){
   const a=Y(mask,j-3),b=Y(p,j-3)
   const contrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
   if(contrast<min)min=contrast
  }
  if(min<report.min){report.min=min;report.worst=word}
  report.limit=Math.min(report.limit,fontsize)
  report.count++
  fill(word,x,y,w)
 }
 g.scale(2,2)
 fx.render(g,im,o,data,l)
 return report
}
async function main(){
 await load()
 const all=[]
 for(const o of layouts){
  for(const profile of ['none','mixed','all']){
   for(let page=0;page<3;page++)all.push(run(o,{profile,page,long:true}))
   for(const filter of ['normal','special','weird'])all.push(run(o,{profile,filter}))
  }
  for(const e of data.entries){
   all.push(run(o,{profile:'all',filter:e.category,detail:true,selected:e.id}))
  }
  all.push(run(o,{profile:'none',selected:'s_furniture',detail:true}))
  all.push(run(o,{profile:'new',page:1,detail:true,selected:'w_fish',reveal:true}))
 }
 const worst=all.sort((a,b)=>a.min-b.min)[0]
 console.log('minimum',worst,'failures',all.filter(a=>a.min<4.5).slice(0,6))
 assert(worst.min>=4.5);assert(all.every(a=>a.limit>=12))
 out('checks/type.json',JSON.stringify({measurement:'2x Node canvas, glyph opacity >= 224/255, foreground vs sampled substrate, normal text',worst,samples:all},null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
