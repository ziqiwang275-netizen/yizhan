'use strict'
globalThis.Frame38=(()=>{
 function frame(g,im,id,key,t=0,mode='idle',previous=false){
  const {W,H,inset}=B38.screens[id],a=B38.cases[key]
  g.save()
  g.clearRect(0,0,W,H)
  if(previous)g.drawImage(im['old'+key],0,0,W,H)
  else{
   Room38.paint(g,im,a.theme,W,inset,t,a.pressure?'risk':mode)
   g.drawImage(im[id+key],0,0,W,H)
  }
  g.restore()
 }
 const sample=(k,type)=>type==='light'?k+'Light':type==='risk'?k+'Busy':'lv'+Room38.themes[k][2]
 return {frame,sample}
})()
