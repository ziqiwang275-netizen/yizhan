'use strict'
// Static review, per-layer export and the touch rehearsal all use the same scene coordinates.
;(function(root){
 const base={window:'窗景与木墙',transom:'配送气窗',canopy:'薄荷篷',cooler:'花束与保温箱',worktop:'柜台与前沿',upperRail:'上带与进出口',lowerRail:'下带与进出口',headers:'挂牌底座',shelves:'空柜与抽屉',signs:'列名与图标'}
 const station={actor:'值班阿柴',tape:'胶带座',stamp:'爪印章',scale:'磅秤',bin:'异常箱',dock0:'喘息底板',dock1:'清仓底板',dock2:'帮手底板',labels:'名称与次数'}
 const moving={parcels:'柜内件与接触影',meter:'仪表与读数',motion:'滚轮与带面',upper:'上带来件',lower:'下带来件',
  target:'落点提示',held:'手中包裹',glint:'提起亮点',path:'教学路径',hand:'教学手势',note:'教学纸条',result:'松手回执'}
 function role(p){
  if(/^ink|^symbols/.test(p.role))return 'signs'
  if(['tier','foot'].includes(p.role))return 'shelves'
  if(p.role==='board')return 'worktop'
  return p.role.replace('empty','dock')
 }
 function include(p,s){
  const k=p.role
  if(['glint','hand','note','target'].includes(k))return !!s.hero
  if(/^(dock|empty)/.test(k))return k.startsWith('empty')===s.empty.includes(+k.at(-1))
  return true
 }
 function keys(e,s){
  const want=new Set(e.parts.filter(p=>include(p,s)).map(role))
  for(const t of ['labels','meter'])want.add(t)
  if(!s.vacant){want.add('parcels');want.add('upper');if(e.o.twin)want.add('lower')}
  if(s.hero&&e.level===1)want.add('path')
  if(s.hero&&e.level===2)want.add('held')
  if(e.o.twin){want.add('scale');want.add('bin')}
  if(s.live)want.add('motion')
  if(s.event==='hover'){want.add('target');want.add('held')}
  if(['correct','wrong','teach'].includes(s.event))want.add('result')
  return Object.fromEntries(Object.entries({...base,...station,...moving}).filter(([k])=>want.has(k)))
 }
 function sprite(g,im,p){
  if(p.clip){g.save();g.beginPath();g.rect(...p.clip);g.clip()}
  g.drawImage(im[p.file],...p.src,...p.dst)
  if(p.clip)g.restore()
 }
 function heads(g,e,im){
  g.save();g.imageSmoothingQuality='high'
  for(const p of e.parts)if(['headers','signs'].includes(role(p)))sprite(g,im,p)
  g.restore()
 }
 function labels(g,e,s){
  g.save();g.lineJoin=g.lineCap='round';g.textBaseline='alphabetic';g.textAlign='left'
  for(const [i,t]of e.o.dock.entries()){
   const off=s.empty.includes(i)
   for(const a of e.labels[off?'empty':'normal'].filter(a=>a.key===t.id)){
    const word=a.amount?String(off?0:t.amount):t.name+(off?'用尽':'')
    g.font=a.font;g.strokeStyle=g.fillStyle=a.color;g.lineWidth=a.line
    g.strokeText(word,a.x,a.y);g.fillText(word,a.x,a.y)
   }
  }
  g.restore()
 }
 function box(g,o,im,i,x,y,w,angle=0,shadow=true){
  const h=w*(o.twin?321/360:988/1109)
  if(shadow)g.drawImage(im.contact,x-w*.5675,y+h*.492-w*.057,w*1.135,w*.114)
  g.save();g.translate(x,y);g.rotate(angle)
  g.drawImage(im[(o.twin?'fresh_':'region_')+i],-w/2,-h/2,w,h);g.restore()
 }
 function contents(g,o,im){
  const {cells,boxW:w}=o.layout
  for(const [i,n]of o.rack.counts.entries())for(const [x,y,a,b]of cells[i].slice(0,n)){
   box(g,o,im,i,x+a/2,y+b-w*321/360*.497,w)
  }
 }
 function lane(g,o,im,s,j){
  const l=o.lanes[j]
  for(const [i,col]of l.order.entries()){
   if(s.event==='hover'&&j===s.lane&&s.index===i)continue
   const x=l.positions[i]*o.W-(s.travel||0)
   box(g,o,im,col,x,l.cy,l.boxW)
  }
 }
 // Match the original 3x typography in a single small strip. Never allocate a full-frame buffer.
 const buffers=new WeakMap()
 function strip(g,o,y,h,run){
  if(g.getTransform().a>=3)return run(g)
  const w=o.W*3,height=3*Math.max(o.hud.h,o.deskH)
  let tile=buffers.get(g)
  if(!tile){
   tile=typeof document==='undefined'?require('@napi-rs/canvas').createCanvas(w,height):document.createElement('canvas')
   buffers.set(g,tile)
  }
  if(tile.width!==w||tile.height!==height){tile.width=w;tile.height=height}
  const t=tile.getContext('2d',{willReadFrequently:true})
  t.resetTransform();t.clearRect(0,0,w,height)
  t.setTransform(3,0,0,3,0,-y*3);t.imageSmoothingQuality='high'
  run(t)
  g.drawImage(tile,0,0,w,h*3,0,y,o.W,h)
 }
 function paint(g,e,s,im,opt={}){
  const {o}=e,{hide={},mode='full',original}=opt
  const reference=mode==='original',ui=im.ui
  g.save()
  try{
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   if(reference){
    if(!original)throw Error('Missing original '+e.id)
    g.drawImage(original,0,0,o.W,o.H)
    return
   }
   const part=k=>{for(const p of e.parts)if(role(p)===k&&include(p,s))sprite(g,im,p)}
   for(const k in base)if(!hide[k])part(k)
   if(mode==='base')return
   for(const k in station)if(!hide[k]){
    if(k==='labels')labels(g,e,s)
    else if(k==='scale'||k==='bin'){
     if(o.twin)strip(g,o,o.shelfEnd,o.deskH,t=>(k==='scale'?root.WeighFX:root.ReturnFX).draw(t,ui,{rect:o.hits.find(t=>t.id===k).rect,ms:-1,count:0,locked:false,reduced:true}))
    }else part(k)
   }
   if(!hide.parcels&&!s.vacant)contents(g,o,ui)
   if(!hide.meter){
    const hud={...o.hud,reduced:opt.reduced??!!s.low,playback:opt.playback??(s.live?{paused:!s.travel,press:s.press||0}:undefined)}
    strip(g,o,o.hud.y,o.hud.h,t=>root.MeterFX.draw(t,ui,hud))
   }
   if(opt.backdrop)return
   if(s.live&&!hide.motion)root.BeltFX.draw(g,ui,{o,travel:s.travel||0,stopped:!s.travel,reduced:!!s.low})
   if(!s.vacant){
    if(!hide.upper)lane(g,o,ui,s,0)
    if(o.twin&&!hide.lower)lane(g,o,ui,s,1)
   }
   if(s.hero&&!o.twin){
    if(!hide.target)part('target')
    if(o.level===1){
     if(!hide.path)root.B03Cues.guidePath(g,o,o.layout.cells)
     if(!hide.hand)part('hand')
     if(!hide.note)part('note')
    }else{
     const {cells,boxW:w}=o.layout,[x,y,b,h]=cells[0][2]
     if(!hide.held)box(g,o,ui,0,x+b/2,y+h*.369,w*.954,-.145,false)
     if(!hide.glint)part('glint')
    }
   }
   if(s.event){
    const l=o.lanes[s.lane],col=l.order[s.index],cell=o.layout.cells[s.to][o.rack.counts[s.to]]
    const fx=root.B03Cues.feedback(g,o,!!s.low)
    if(s.event==='hover'){
     // Show the settled parcel above its fingertip. Keep the finger on this receiving column.
     const [x,y,w,h]=cell,[,top,,height]=o.layout.targets[s.to]
     const lift=Math.max(35,Math.min(45,l.boxW*1.07*.75))
     const pose=fx.heldPose({lane:l},x+w/2,Math.min(top+height-1,y+h*.5+lift),s.low?0:-Math.PI/45,1)
     const held=()=>{if(!hide.held)box(g,o,ui,col,pose.cx,pose.cy,pose.w,pose.angle,false)}
     if(o.twin)held()
     if(!hide.target)fx.rim(cell,1)
     if(!o.twin)held()
    }else if(!hide.result)fx.stamp(s.event,s.to,90)
   }
  }finally{g.restore()}
 }
 function bind(q,id,i,loaded){
  const s=q.samples.find(a=>a.id===id),r=q.routes[id+'_'+i],e=q.entries[r.entry],im={ui:{}}
  for(const f of r.files){
   if(!loaded[f])throw Error('Missing '+f)
   im[f]=loaded[f]
  }
  for(const [k,f]of Object.entries(r.ui))im.ui[k]=im[f]
  return {e,s,ui:im.ui,render:(g,opt)=>paint(g,e,s,im,opt),heads:g=>heads(g,e,im)}
 }
 const api={base,station,moving,keys,include,role,bind,paint}
 if(typeof module==='object')module.exports=api
 else root.SortLayers=api
})(globalThis)
