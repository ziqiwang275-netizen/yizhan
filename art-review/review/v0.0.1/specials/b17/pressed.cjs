'use strict'
const {load,render,createCanvas,json}=require('./source.cjs'),assert=require('node:assert/strict')
const sample=createCanvas(900,175),mask=sample.getContext('2d')
const gamma=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
const lum=(p,j)=>.05+.2126*gamma[p[j]]+.7152*gamma[p[j+1]]+.0722*gamma[p[j+2]]
const items=[['home','start'],['home','challenge'],['daily','challenge'],['props','breath'],['breath','ad'],['breath','praise'],['clear','cancel'],['win','next'],['win','stats'],['tasks','claim0'],['checkin','sign'],['upgrades','shelf'],['pause','resume'],['revive','video'],['detail','close']]
async function sampleKey(i,id,k){
 const v=await load(id,i)
 render(v).width=1
 const r=v.targets.find(a=>a.id===k).rect,stats=[]
 for(const mode of ['idle','pressed','low']){
  v.low=mode==='low';v.depths=new Map(mode==='idle'?[]:[[k,1]])
  v.sampleBacking=true
  let min=22,letters=0
  v.trace=(g,str,x,y,w)=>{
   const m=g.getTransform(),px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f
   if(!UI17.contains(r,px/2,py/2))return
   const left=Math.floor(2*r[0]),top=Math.floor(2*r[1]),W=Math.ceil(2*r[2]),H=Math.ceil(2*r[3])
   const bg=g.getImageData(left,top,W,H).data
   mask.resetTransform();mask.clearRect(0,0,W,H)
   mask.setTransform(m.a,m.b,m.c,m.d,m.e-left,m.f-top)
   mask.font=g.font;mask.textAlign=g.textAlign;mask.textBaseline=g.textBaseline;mask.fillStyle=g.fillStyle
   if(!w)mask.fillText(str,x,y);else mask.fillText(str,x,y,w)
   const fg=mask.getImageData(0,0,W,H).data
   for(let j=0;j<fg.length;j+=4)if(fg[j+3]>=246){
    const ratio=lum(fg,j)/lum(bg,j)
    min=Math.min(min,Math.max(ratio,1/ratio));letters++
   }
  }
  render(v).width=1
  assert(letters>40,id+' / '+k+' / '+mode)
  stats.push(Math.floor(100*min)/100)
 }
 return {id,k,win:v.win,stats}
}
;(async()=>{
 const rows=[]
 for(const i of OpeningData.windows.keys())for(const [id,k]of items){
  rows.push(await sampleKey(i,id,k));global.gc?.()
 }
 const minimum=Math.min(...rows.flatMap(r=>r.stats)),bad=rows.filter(r=>Math.min(...r.stats)<4.5)
 console.log(rows.length,minimum,bad.slice(0,6))
 assert.deepEqual(bad,[]);json('pressed',{modes:['idle','pressed','low'],minimum,rows})
})().catch(e=>{console.error(e);process.exitCode=1})
