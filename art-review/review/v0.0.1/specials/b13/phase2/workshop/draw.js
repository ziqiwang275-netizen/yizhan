'use strict'
// Stable canvas coordinates. The clipped re-draw during a drag touches only the shelf header.
;(function(root){
 function draw(g,entry,images,o,header=false){
  g.save()
  try{
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   for(const p of entry.parts){
    if(header&&p.role!=='headers')continue
    const img=images[p.file]
    if(!img)throw Error('Missing layer '+p.file)
    g.drawImage(img,...p.src,...p.dst)
   }
   if(header)return
   g.lineJoin='round';g.lineCap='round';g.textBaseline='alphabetic';g.textAlign='left'
   for(const v of entry.labels){
    const state=o.dock.find(s=>s.id===v.key)
    const txt=v.amount?String(state.amount):state.name
    g.font=v.font;g.fillStyle=g.strokeStyle=v.color;g.lineWidth=v.line
    const center=v.amount?v.x+g.measureText('8').width/2:state.rect[0]+state.rect[2]/2
    const x=center-g.measureText(txt).width/2
    g.strokeText(txt,x,v.y);g.fillText(txt,x,v.y)
   }
  }finally{g.restore()}
 }
 function bind(d,entry,images,marker){
  const {o}=d
  if(entry.key!==o.sample.id||entry.window!==o.id)throw Error('Wrong daily backdrop')
  return (g,t,low,live)=>{
   const previous=g.drawImage
   let calls=0
   g.drawImage=function(pic,...args){
    if(pic!==marker)return previous.call(g,pic,...args)
    if(args.length!==4||args[0]||args[1]||args[2]!==o.W||args[3]!==o.H)throw Error('Unexpected plate transform')
    draw(g,entry,images,o,++calls>1)
   }
   try{
    const result=d.render(g,t,low,live)
    if(!calls)throw Error('Backdrop was not drawn')
    return result
   }finally{g.drawImage=previous}
  }
 }
 const api={draw,bind}
 root.DailyBackdrop=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
