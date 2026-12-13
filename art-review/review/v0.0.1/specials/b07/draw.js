'use strict'
// Offline drawing contract. The same painter serves verification, proofs and the local viewer.
;(function(root){
 const names={timberTop:'wood',timberFoot:'wood',rimTop:'rim',rimFoot:'rim',rimLeft:'rim',rimRight:'rim',
  dock0:'dock',dock1:'dock',dock2:'dock',rail0:'track',upper:'shelves',middle:'shelves',lower:'shelves',
  ink0:'signs',ink1:'signs',clerk:'actor'}
 function background(g,e,images,d,hide={}){
  g.save()
  try{
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   if(e.fill&&!hide.wood){g.fillStyle=e.fill;g.fillRect(0,0,e.W,e.H)}
   for(const p of e.parts){
    if(hide[names[p.role]||p.role])continue
    if(!images[p.file])throw Error(p.file)
    g.drawImage(images[p.file],...p.src,...p.dst)
   }
   if(!e.labels.length||hide.labels)return
   g.lineCap=g.lineJoin='round';g.textBaseline='alphabetic';g.textAlign='left'
   for(const a of e.labels){
    const item=d.dock.find(s=>s.id===a.key)
    const text=a.amount?String(item.amount):item.name+(item.state==='empty'?'用尽':'')
    g.font=a.font;g.lineWidth=a.line;g.strokeStyle=g.fillStyle=a.color
    const center=a.amount?a.x+g.measureText('8').width*.5:item.rect[0]+item.rect[2]*.5
    const x=center-g.measureText(text).width*.5
    g.strokeText(text,x,a.y);g.fillText(text,x,a.y)
   }
  }finally{g.restore()}
 }
 function center(g,p,x,y,w,h=w){g.drawImage(p,x-w/2,y-h/2,w,h)}
 function piece(g,im,pic,{x,y,w,h},shade=true){
  if(shade)center(g,im.contact,x,y+h/2,w*1.12,w*.14)
  g.save();g.translate(x,y);center(g,pic,0,0,w,h);g.restore()
 }
 const stamps=new WeakMap()
 function signs(g,o,im,i,theme,challenge,word){
  const r=o.layout.heads[i]
  const paint=t=>challenge?root.PromoSign.draw(t,im,r,i,word):root.FreshSign.draw(t,im[theme+'Signs'],r,i,word)
  if(g.getTransform().a>=2)return paint(g)
  // Match the 2x lettering of the master at 1x, using just one header-size surface.
  const [x,y,w,h]=r,X=Math.floor(x)-1,Y=Math.floor(y)-1,W=Math.ceil(w)+3,H=Math.ceil(h)+3
  let tile=stamps.get(g)
  if(!tile){
   tile=typeof document==='undefined'?require('@napi-rs/canvas').createCanvas(2*W,2*H):document.createElement('canvas')
   stamps.set(g,tile)
  }
  if(tile.width!==2*W||tile.height!==2*H){tile.width=2*W;tile.height=2*H}
  const t=tile.getContext('2d')
  t.resetTransform();t.clearRect(0,0,2*W,2*H)
  t.imageSmoothingQuality='high';t.setTransform(2,0,0,2,-2*X,-2*Y)
  paint(t)
  g.drawImage(tile,X,Y,W,H)
 }
 // The modal pauses the underlying composition. Use t=0 for the four B06e snapshots.
 // Each occupied cell owns its contact shadow. A cleared lane owns no residual shadow.
 function stock(g,e,o,d,im,hide={}){
  const {W,s,lanes:[l],layout:L,sample}=o,relax=d.mode==='relax',challenge=d.mode==='challenge'
  const start=e.board.queue==='sample',theme=challenge?'promo':sample.theme
  const pic=(i,j)=>challenge?im['parcel'+i]:im[theme+'Parcel'+(['region','promo'].includes(theme)?i:4*i+j%4)]
  const hud=start?{...o.hud,waveAge:-1000,reduced:false,playback:{press:0}}:d.hud
  g.save()
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  if(!hide.meter){
   root.MeterFX.draw(g,im,hud)
   if(!challenge){
    const edge=Math.min(46*s,o.hud.y-o.inset-2)
    g.drawImage(im['badge_'+theme],9*s,o.hud.y-edge-1,edge,edge)
    if(relax){
     const ph=Math.max(48,Math.round(o.hud.h*.61))
     center(g,im['pace_'+d.sampleId],W*.67+18*s,o.hud.y+ph+3+(o.hud.h-ph-5)/2,Math.min(31*s,o.hud.h-ph-1))
    }
   }
  }
  const alarm=!relax&&d.overflow>=d.limit-1
  if(!hide.track)root.BeltFX.draw(g,im,{o,travel:0,alarm,stopped:d.revived})
  if(challenge&&!hide.actor)root.ShiftFX.draw(g,im,{...o.actor,t:0,look:.33,alarm})
  for(const [i,n] of d.counts.entries()){
   if(!hide.signs&&theme!=='region')signs(g,o,im,i,theme,challenge,d.labels[i])
   if(!hide.parcels)for(let j=0;j<n;j++){
    const [x,y,w,h]=L.cells[i][j],width=L.boxW,height=width*.891
    piece(g,im,pic(i,j+[1,0,2,1][i]),{x:x+w*.5,y:y+h-.65-.5*height,w:width,h:height})
   }
  }
  const w=l.boxW,h=w*.891,y=l.cy
  if(!hide.queue&&start){
   const advance=W*940/1080/l.seconds,delta=relax?.282:.248
   for(const [at,i,j]of [[.5-delta,1,2],[.5+delta,sample.cols-1,2],...relax?[]:[[.5+2*delta,0,0],[.5+3*delta,2,3]]]){
    const x=W*at+advance
    if(x>-w/2&&x<W+w/2)piece(g,im,pic(i,j),{x,y,w,h})
   }
   const p={x:W/2+advance,y,w,h,angle:0,zone:sample.z,reduced:false}
   center(g,im.contact,p.x,l.foot,w*1.12,w*.14)
   if(sample.kind==='obscured')root.ScanFX.draw(g,im,{...p,ms:-300})
   else if(sample.kind==='large')root.LargeFX.draw(g,im,p)
   else if(sample.kind==='fragile')root.FragileFX.draw(g,im,p)
   else piece(g,im,pic(sample.z,0),p,false)
  }else if(!hide.queue&&!d.revived){
   const line=challenge?[1,3,2,0,1]:[1,3,null,0,2]
   for(const [j,i]of line.entries()){
    const p={x:(.5+(j-2)*.169)*W,y,w,h}
    if(i!==null)piece(g,im,pic(i,j+1),p)
    else{
     center(g,im.contact,p.x,l.foot,w*1.12,w*.14)
     root.ScanFX.draw(g,im,{...p,ms:-1})
    }
   }
  }
  g.restore()
 }
 function backdrop(g,e,assets,state,hide){
  background(g,e,assets.art,state?.d,hide)
  if(state)stock(g,e,state.o,state.d,assets.stock,hide)
 }
 // The old UI asks for the board twice on "clear": once beneath the scrim, then
 // only the occupied columns above it. Clip a repaint, never allocate a full-screen texture.
 function frame(g,e,assets,state,ui,run,hide={}){
  const token={},key=e.key+'_'+e.window,draw=g.drawImage
  let passes=0
  g.drawImage=function(pic,...a){
   if(pic!==token)return draw.call(g,pic,...a)
   passes++
   g.save()
   try{
    if(a.length===8){
     const r=a.slice(4)
     if(e.group!=='dialogs'||r.some((v,i)=>Math.abs(2*v-a[i])>.00001))throw Error('Unexpected column crop')
     g.beginPath();g.rect(...r);g.clip()
    }else if(a.length!==4||a[0]||a[1]||a[2]!==e.W||a[3]!==e.H)throw Error(key+' viewport')
    backdrop(g,e,assets,state,hide)
   }finally{g.restore()}
  }
  try{
   const info=run({...ui,[key]:token},hide)
   if(!passes)throw Error('Missing plate '+key)
   return {info,passes}
  }finally{g.drawImage=draw}
 }
 const api={background,stock,backdrop,frame,names}
 if(typeof module==='object')module.exports=api
 else root.B07Draw=api
})(globalThis)
