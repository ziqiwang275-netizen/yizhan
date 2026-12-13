'use strict'
globalThis.B11Pressure=async function({layouts,track,imgs},win,load){
 const fx=globalThis.B11PressureFX,o=layouts.find(r=>r.id===win)
 if(!o)throw Error('Unknown screen '+win)
 const im={}
 await Promise.all(Object.entries(imgs).map(async([k,url])=>{
  if(!k.startsWith('six-')||k===o.key)im[k]=await load(url)
 }))
 return {
  o,duration:track.duration,steps:[[900,'警报'],[1210,'首列'],[1410,'三列'],[1510,'落章'],[1610,'避让'],[1690,'跨带'],[2170,'上架'],[3180,'再放']],
  render:(g,t,low,probe=null,playback=null)=>fx.render(g,im,o,track,t,low,probe,playback),
  target:(x,y)=>fx.target(o,x,y),pick:(s,x,y)=>fx.pick(o,s,x,y),px:p=>fx.px(o,p)
 }
}
