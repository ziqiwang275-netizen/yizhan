'use strict'
// The unmodified B06e drawing code addresses two large atlases. Only intercept those
// two lookups. All other drawImage calls, including shelf foregrounds, pass through.
;(function(root){
 function bind(entry,o,images,plate){
  if(!entry||o.sample.id!==entry.key||o.id!==entry.window)throw Error('Layout does not match daily manifest')
  const im={[o.plate]:plate},markers=new Map()
  for(const [key,file] of Object.entries(entry.keys))if(images[file])im[key]=images[file]
  for(const key of ['dayView','dayProps'])markers.set(im[key]={},key)
  const theme=o.sample.theme
  const signs=im[theme+'Signs']={}
  for(let n=0;n<4;n++){
   signs['symbol'+n]=im[theme+'Symbol'+n]
   signs['plaque'+n]=im[theme+'Plaque'+n]
  }
  im.scanZone2=im.nightParcel10
  im.fragZone0=im.promoParcel0
  im.fragZone2=im.megaParcel9
  function render(g,t,low=false,live={}){
   const previous=g.drawImage
   g.drawImage=function(img,...args){
    const key=markers.get(img)
    if(!key)return previous.call(g,img,...args)
    const id=[key,...args.slice(0,4)].join('/')
    const file=entry.clips[id]
    if(!images[file])throw Error('Missing card texture '+id)
    return previous.call(g,images[file],2,2,args[2],args[3],...args.slice(4))
   }
   try{return root.ModesFX.render(g,im,o,entry.key,t,low,live)}
   finally{g.drawImage=previous}
  }
  return {entry,o,im,render}
 }
 const api={bind}
 root.DailyBundle=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
