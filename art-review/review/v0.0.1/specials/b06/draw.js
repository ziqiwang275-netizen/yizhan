'use strict'
;(function(root){
 const titles={transom:'上窗',window:'街景',canopy:'遮阳篷',display:'窗边陈列',worktop:'工作台',board:'弹窗底板',badge:'识别章',shade:'遮罩',card:'模式插画',buttons:'操作按钮',heading:'标题牌',hint:'说明',wind:'营业动效',pack:'封箱',wheel:'摩天轮',frame:'窗框',lantern:'暖灯串',baskets:'周转筐',arm:'取货臂',upperRail:'上带',lowerRail:'下带',headers:'列牌底座',shelves:'空柜',signs:'列名图案',contact:'值班投影',tape:'胶带座',stamp:'印章',dock0:'喘息底板',dock1:'清仓底板',dock2:'帮手底板',labels:'道具读数',
 meter:'仪表读数',motion:'带面滚轮',arrivals:'带上来件',actor:'值班阿柴',notice:'工位提示',receipt:'结果与签条',stock:'在柜库存',lock:'锁列标记',guide:'教学与落点',held:'提起与回带',placed:'转入与落位',scale:'称重台',bin:'异常箱',parcel:'当前包裹',tools:'道具状态',event:'事件标记',crew:'店员与帮手',panel:'救场面板'}
 const role=p=>p.role.startsWith('ink')?'signs':p.role
 const strokes=new Set(['drawImage','fillText','strokeText','stroke','fill','strokeRect','fillRect','clearRect','putImageData'])
 function screen(g,on){
  const calls={}
  return new Proxy(g,{
   get(o,k){
    const f=o[k]
    if(typeof f!=='function')return f
    return calls[k]??=(strokes.has(k)?(...args)=>{if(on())return f.apply(o,args)}:f.bind(o))
   },set(o,k,v){o[k]=v;return true}
  })
 }
 function roles(e){
  return Object.fromEntries([...new Set([...e.parts.map(role),...(e.dock.length?['labels']:[]),...e.passes])].map(k=>[k,titles[k]]))
 }
 const caches=new WeakMap()
 function setup(engines,m,files,e,make,old){
  let cache=caches.get(files)
  if(!cache){cache=new Map();caches.set(files,cache)}
  const k=e.source+'-'+!!old
  if(cache.has(k))return cache.get(k)
  const im={},group=e.group,fx=engines[group]
  for(const [key,f]of Object.entries(m.keys[group]))Object.defineProperty(im,key,{get:()=>files[f],enumerable:true})
  if(group!=='modes')fx.unpack(im,m.data[group].atlas,make)
  else if(old)fx.prepare(im,make)
  else{
   // Mirror ModesFX.prepare, resolving only the signs and special faces in this sample.
   if(e.o.sample.kind==='large'){
    const paper=make(264,220),ctx=paper.getContext('2d')
    ctx.drawImage(im.foodPaper,0,0,264,220)
    ctx.drawImage(im.promoSymbol1,132-91.5,107-91.5,183,183)
    im.bigFace1=paper
   }
   Object.defineProperties(im,{scanZone2:{get:()=>im.nightParcel10},fragZone0:{get:()=>im.promoParcel0},fragZone2:{get:()=>im.megaParcel9}})
   const signs=im[e.theme+'Signs']={}
   for(let j=0;j<4;j++)for(const name of ['Symbol','Plaque']){
    Object.defineProperty(signs,name.toLowerCase()+j,{get:()=>im[e.theme+name+j]})
   }
  }
  const state={im}
  if(e.wind&&!old&&!engines['wind'+e.wind.phase].ShopFocus.danger(e.o.hud)){
   state.wind=()=>{
    const {phase,anchor,refs}=e.wind
    const lib=engines['wind'+phase]
    const sprites=Object.fromEntries(Object.entries(refs).map(([key,f])=>[key,files[f]]))
    return lib.ShopWind.layer(e.theme,anchor,phase===2?sprites.background:sprites,make)
   }
   state.focus=engines['wind'+e.wind.phase].ShopFocus
  }
  cache.set(k,state);return state
 }
 function render(engines,m,files,e,s,t,low,g,opt={}){
  const {o,group}=e,hide=opt.hide||{},original=opt.old
  const state=setup(engines,m,files,e,opt.make||root.makeSceneCanvas,original)
  const {im,focus}=state
  const order=opt.order
  let active=true,index=-1,current
  const mark=k=>{
   if(!titles[k])throw Error(k)
   current=k;if(order)order.push(k)
   index++
   active=opt.only==null?!hide[k]:index===opt.only
  }
  im.mark=mark;im.hide=hide
  function paint(front,desk){
   const before=active
   if(front&&!before)return
   g.save()
   for(const p of e.parts){
    if(!!p.desk!==desk)continue
    const k=role(p)
    if(front){
     if(!['headers','signs'].includes(k)||hide[k])continue
    }else{mark(k);if(!active)continue}
    if(p.clip){g.save();g.beginPath();g.rect(...p.clip);g.clip()}
    g.drawImage(files[p.file],...p.src,...p.dst)
    if(p.clip)g.restore()
   }
   if(!front&&!desk&&e.dock.length){
    mark('labels')
    if(active){
     g.lineJoin=g.lineCap='round';g.textBaseline='alphabetic';g.textAlign='left'
     for(const [i,d]of e.dock.entries())if(!hide['dock'+i])for(const a of e.labels.filter(t=>t.key===d.id)){
      const word=a.amount?String(d.amount):d.name
      g.font=a.font;g.strokeStyle=g.fillStyle=a.color;g.lineWidth=a.line
      g.strokeText(word,a.x,a.y);g.fillText(word,a.x,a.y)
     }
    }
   }
   g.restore()
  }
  im[e.key]=original?files[e.source]:front=>{
   paint(front,false)
   if(!front&&focus&&opt.wind!==false&&(!opt.stage||opt.stage==='play')){
    mark('wind')
    const zone=opt.item!=null?opt.item>>2:s.item!=null?s.item>>2:s.z
    const wait=o.sample?focus.waits.daily:s.stock[zone]+1===o.rack.rows?focus.waits.pack:focus.waits.land
    const through=s.land+(o.sample?.scale?800:0)+wait
    const amount=focus.level(focus.envelope(t,s.first,through),low,focus.danger(o.hud),s.urgent)
    if(active&&amount>0&&!['window','transom','display','canopy','lantern','arm','baskets'].some(k=>hide[k])){
     const layer=state.layer??=state.wind()
     if(layer.draw(g,e.wind.peak+t-s.first,amount))opt.ink?.add('wind')
    }
   }
  }
  const ctx=opt.ink?screen(g,()=>{if(current)opt.ink.add(current);return true}):opt.only!=null||Object.values(hide).some(Boolean)?screen(g,()=>active):g
  return engines[group].render(ctx,im,o,s.id,t,low,{item:opt.item,stage:opt.stage||'play'})
 }
 root.DispatchArt={titles,role,render,roles}
})(globalThis)
