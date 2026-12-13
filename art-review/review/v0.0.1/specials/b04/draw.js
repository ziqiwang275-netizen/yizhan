'use strict'
;(function(root){
 const names={transom:'上窗',window:'街景',canopy:'薄荷篷',cooler:'花束与保温箱',worktop:'台面',board:'前沿',upperRail:'上带',lowerRail:'下带',headers:'列牌底座',shelves:'柜体',signs:'列名图案',contact:'值班投影',tape:'胶带',stamp:'印章',scale:'磅秤',bin:'异常箱',dock0:'喘息',dock1:'清仓',dock2:'帮手',labels:'道具读数',chrome:'仪表底板',
 meter:'即时读数',motion:'带面滚轮',arrivals:'带上来件',actor:'阿柴',receipt:'封箱与发货签',stock:'在柜包裹',notice:'拒绝与停带提示',held:'手中件与指引'}
 function key(k){return /^ink|symbols/.test(k)?'signs':/tier|foot/.test(k)?'shelves':k}
 function roles(e){
  const keys=[...e.parts.map(p=>key(p.role)),'labels',...(
   e.group==='first'?['meter','motion','arrivals','actor','receipt','stock','notice','held']:
   ['motion','arrivals','meter','stock','receipt',...(e.o.actor?['actor']:[]),'notice','held'])]
  return Object.fromEntries(keys.map(k=>[k,names[k]]))
 }
 function base(g,e,files,hide,front){
  g.save();g.imageSmoothingQuality='high'
  for(const p of e.parts){
   const k=key(p.role)
   if(hide[k]||(front&&k!=='headers'&&k!=='signs'))continue
   if(p.clip){g.save();g.beginPath();g.rect(...p.clip);g.clip()}
   g.drawImage(files[p.file],...p.src,...p.dst)
   if(p.clip)g.restore()
  }
  if(!front&&!hide.labels){
   g.lineJoin=g.lineCap='round';g.textBaseline='alphabetic';g.textAlign='left'
   for(const [i,d]of e.dock.entries())if(hide.isolate||!hide['dock'+i])for(const a of e.labels.filter(t=>t.key===d.id)){
    const word=a.amount?String(d.amount):d.name
    g.font=a.font;g.strokeStyle=g.fillStyle=a.color;g.lineWidth=a.line
    g.strokeText(word,a.x,a.y);g.fillText(word,a.x,a.y)
   }
  }
  g.restore()
 }
 function render(engine,m,files,e,id,t,low,g,hide={},original=null){
  const {o}=e,first=e.group==='first',im={hide}
  const keys=first?m.keys.standard:m.keys.pressure
  for(const [k,f]of Object.entries(keys))Object.defineProperty(im,k,{get:()=>files[f],enumerable:true})
  im[o.key||o.id]=original||((ctx,front)=>base(ctx,e,files,hide,front))
  if(first){
   const fx=engine.SortFX
   return fx.render(g,im,fx.snapshot(o,id,t,low),t,low)
  }
  return engine.B11PressureFX.render(g,im,o,m.tracks[id],t,low).stats
 }
 root.DispatchArt={render,roles,base}
})(globalThis)
