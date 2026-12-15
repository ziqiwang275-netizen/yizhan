'use strict'
const {createCanvas,load}=require('./source.cjs')
const assert=require('node:assert/strict')
const lum=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
function light(a,i){return .05+.2126*lum[a[i]]+.7152*lum[a[i+1]]+.0722*lum[a[i+2]]}
// Render the lettering separately and compare opaque strokes to the actual surface.
// Exclude decorative highlights, the pale start arrow and the extruded title shadow.
function inspect(v,t,low,stats,press){
 const [w,h]=v.win.split('x').map(x=>2*x)
 const c=createCanvas(w,h),mask=createCanvas(w,h),g=c.getContext('2d'),k=mask.getContext('2d')
 const caption=B16HomeData.windows[v.win].parts.start[1].src
 g.scale(2,2)
 const paint=g.drawImage,fill=g.fillText
 const id=v.scene.id
 if(id==='home')g.drawImage=function(img,...args){
  if(args.length===8&&args[2]===caption[2]&&args[3]===caption[3]&&args[5]>.6*h/2){
   k.setTransform(g.getTransform());k.drawImage(img,...args)
  }else paint.call(g,img,...args)
 }
 g.strokeText=()=>{}
 g.fillText=function(s,...args){
  const ink=g.fillStyle.toLowerCase()
  if(ink==='#552521')return
  const check=id==='props'?/^(喘息|清仓|帮手)$/.test(s):
    v.scene.trial?['#492614','#50331f','#765037','#482c1b','#fffbed'].includes(ink):
    ['#ffe490','#fffbdd','#fff9e5'].includes(ink)
  if(!check)return fill.call(g,s,...args)
  k.setTransform(g.getTransform());k.font=g.font;k.textAlign=g.textAlign;k.textBaseline=g.textBaseline
  k.fillStyle=ink;k.fillText(s,...args)
 }
 const a0=press?B16.trial(v):null
 if(a0)a0.depths=new Map([[press,1]])
 B16.draw(g,v,t,low,true,a0?{a:a0}:null)
 const a=c.data(),b=mask.data()
 let ratio=22,n=0
 for(let i=0;i<b.length;i+=4){
  if(b[i+3]<254||id==='home'&&b[i]>110)continue
  const q=light(a,i)/light(b,i)
  ratio=Math.min(ratio,Math.max(q,1/q));n++
 }
 assert(n>200,[id,t,n])
 const key=id+(t===0?'Idle':low?'Reduced':'Normal')
 stats[key]=Math.min(stats[key]||22,Math.floor(ratio*100)/100)
 c.width=mask.width=1
}
async function contrast(){
 const stats={}
 for(let i=0;i<4;i++)for(const id of ['home','props','breath','clear','helper','boss','rush','final']){
  const v=await load(id,i)
  if(id==='home'||v.scene.trial)inspect(v,0,false,stats)
  for(const low of [false,true]){
   if(v.scene.trial)for(const [key]of PropArt.controls(v.art,B16.trial(v)))inspect(v,700,low,stats,key)
   else inspect(v,v.scene.poster,low,stats)
  }
  global.gc?.()
 }
 console.log(stats);return stats
}
if(require.main===module)contrast()
module.exports=contrast
