'use strict'
const {json}=require('./base.cjs')
const windows=require('../../../../B01/v0.0.1/mobile/source/measurements.json').windows
function plan({width:W,height:H,inset,bottom,wx,dy,id}){
 const short=H/W<1.95,tall=H/W>2.25,s=W/360,px=n=>Math.round(n*s)
 const gridY=short?150:inset+43+px(92)+(tall?18:0)
 const gridEnd=H-bottom-(short?72:px(92)),pad=px(14),gap=px(10)
 const w=(W-2*pad-gap)/2,h=(gridEnd-gridY-4*gap)/5
 const positions=Array.from({length:10},(_,i)=>[pad+(w+gap)*(i%2),gridY+Math.floor(i/2)*(h+gap),w,h])
 const wide=[pad,positions[8][1],W-2*pad,h]
 const signH=Math.min(px(76),gridY-inset-53)
 const side=px(48),signY=gridY-10*s-signH,cy=signY+signH/2
 const title=[pad+side+px(5),signY,W-2*(pad+side+px(5)),signH]
 const prev=[pad,cy-side/2,side,side],next=[W-pad-side,cy-side/2,side,side]
 const footerY=(gridEnd+7*s+H-bottom)/2
 const back=[pad,footerY-px(24),px(119),px(48)]
 const status=[pad+px(129),footerY-px(24),W-pad*2-px(129),px(48)]
 return {id,W,H,wx,dy,inset,bottom,short,tall,s,gridY,gridEnd,positions,wide,prev,next,title,back,status}
}
const layouts=windows.map(plan)
module.exports=layouts
if(require.main===module)json('source/layouts.json',layouts)

