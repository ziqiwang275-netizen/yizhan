'use strict'
;(function(root){
 // Only this view owns the atlas crops. Release the view on a screen or state change.
 function bind(q,n,i,loaded,make){
  const a=q.gallery[n],r=q.renderSets[n+'_'+i],e=q.entries[r.entry],o=q.screen[a.group][i]
  const crops=new Map()
  function collect(keys){
   const im={}
   for(const k of keys){
    const {file,src,compose}=q.inputs[k]
    if(compose)continue
    const path=k.split('/')[1].split('.')
    const dic=path.length===1?im:(im[path[0]]??={})
    let pic=loaded[file]
    if(!pic)throw Error('Missing input '+k)
    if(src){
     const id=file+'#'+src
     if(!crops.has(id)){
      const tile=make(src[2],src[3])
      tile.getContext('2d').drawImage(pic,...src,0,0,tile.width,tile.height)
      crops.set(id,tile)
     }
     pic=crops.get(id)
    }
    dic[path.at(-1)]=pic
   }
   if(keys.some(k=>q.inputs[k].compose==='food')){
    const face=make(264,220),ctx=face.getContext('2d')
    ctx.drawImage(im.foodPaper,0,0,264,220)
    ctx.drawImage(im.promoSymbol1,40.5,15.5,183,183)
    im.bigFace1=face
   }
   return im
  }
  const ui=collect(r.ui),stock=collect(r.stock),state=q.chart[e.key+'_'+e.window]
  if(a.group==='levels')ui.atlas=q.atlas
  const assets={stock,art:loaded}
  function render(g,opt={}){
   const {hide={},mode='full',reference}=opt,{group,id,live,chapter}=a,data=q.data[group]
   const run=(im,h)=>group==='levels'?root.ChapterArt.render(g,im,o,data,id,chapter,live,h):
    group==='dialogs'?root.DialogFX.render(g,im,o,data,id,opt.live??live,h):root.ResultSheet.render(g,im,o,data[id],live,h)
   if(mode==='original')return {info:run({...ui,[e.key+'_'+e.window]:reference},{}),passes:1}
   if(mode==='base'){root.B07Draw.backdrop(g,e,assets,state,hide);return {info:null,passes:1}}
   return root.B07Draw.frame(g,e,assets,state,ui,run,hide)
  }
  return {a,e,o,render}
 }
 function files(q,n,i){
  const r=q.renderSets[n+'_'+i]
  return [...new Set([...q.entries[r.entry].parts.map(p=>p.file),...[...r.ui,...r.stock].map(k=>q.inputs[k].file).filter(Boolean)])]
 }
 const api={bind,files}
 if(typeof module==='object')module.exports=api
 else root.B07Candidate=api
})(globalThis)
