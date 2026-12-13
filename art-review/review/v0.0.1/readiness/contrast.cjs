'use strict'
// Sample composited backing at actual glyph positions. Disable text painting
// only in the target draw call. Do not sample anti-aliased font edge pixels.
const fs=require('node:fs'),assert=require('node:assert/strict')
const modes=require('../../../B06/v0.0.1/modes/source/render.cjs')
const dlg=require('../../../B07/v0.0.1/dialogs/source/render.cjs')
const dispatch=require('../../../B05/v0.0.1/dispatch/source/render.cjs')
const {createCanvas}=dlg
const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16))
const lum=([r,g,b])=>[r,g,b].reduce((sum,v,i)=>{
 const u=v/255
 return sum+[.2126,.7152,.0722][i]*(u<=.04045?u/12.92:((u+.055)/1.055)**2.4)
},0)
const ratio=(a,b)=>Math.max((a+.05)/(b+.05),(b+.05)/(a+.05))
const rows=[]
function sample(scene,o,label,paint,low,held){
 const c=createCanvas(o.W*2,o.H*2),g=c.getContext('2d'),mask=createCanvas(c.width,c.height).getContext('2d')
 g.setTransform(2,0,0,2,0,0)
 let fg
 const ctx=new Proxy(g,{set(target,k,value){target[k]=value;return true},get(target,k){
  if(k==='fillText')return (...args)=>{
   if(args[0]!==label)return target.fillText(...args)
   fg=target.fillStyle;mask.setTransform(target.getTransform())
   for(const opt of ['font','textAlign','textBaseline'])mask[opt]=target[opt]
   mask.fillStyle='#ffffff';mask.fillText(...args)
  }
  const v=target[k]
  return typeof v==='function'?v.bind(target):v
 }})
 paint(ctx)
 assert(fg,scene+' '+label)
 const glyph=mask.getImageData(0,0,c.width,c.height).data,back=g.getImageData(0,0,c.width,c.height).data
 let min=100,count=0
 const Y=lum(rgb(fg))
 for(let k=3;k<glyph.length;k+=4)if(glyph[k]>=128){
  const val=ratio(Y,lum(back.subarray(k-3,k)))
  if(val<min)min=val
  count++
 }
 assert(count>30)
 rows.push({scene,id:o.id,label,fg,low,held,count,ratio:+min.toFixed(3)})
}
async function main(){
 await modes.load();await dlg.load();await dispatch.load()
 for(const low of [false,true])for(const held of [false,true]){
  for(const id of ['rescue','daily'])for(const o of dispatch.layouts[dispatch.fx.family(id)]){
   sample('dispatch/'+id,o,'模拟复活',g=>dispatch.fx.render(g,dispatch.im,o,id,1270,low,{push:{yes:Number(held)}}),low,held)
  }
  for(const [id,list]of Object.entries(modes.layouts))for(const o of list)for(const stage of ['entry','pause',...(o.sample.mode==='relax'?['end']:[])]){
   const button=modes.fx.cardLayout(o,stage).buttons[0]
   sample('modes/'+id+'/'+stage,o,button.text,g=>modes.fx.render(g,modes.im,o,id,0,low,{stage,press:button.act,push:Number(held)}),low,held)
  }
  for(const o of dlg.layouts)for(const id of Object.keys(dlg.data.cases)){
   const t=dlg.fx.model(o,dlg.data,id).targets.find(t=>t.style==='main')
   if(t)sample('dialogs/'+id,o,t.label,g=>dlg.fx.render(g,dlg.im,o,dlg.data,id,{low,press:t.act,push:Number(held)}),low,held)
  }
 }
 rows.sort((a,b)=>a.ratio-b.ratio)
 console.log(rows.length,rows[0],rows.filter(r=>r.ratio<4.5).length)
 assert(rows.every(r=>r.fg.toLowerCase()==='#35251f'&&r.ratio>=4.5))
 fs.writeFileSync(__dirname+'/contrast.json',JSON.stringify({min:rows[0].ratio,tests:rows.length,rows},null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
