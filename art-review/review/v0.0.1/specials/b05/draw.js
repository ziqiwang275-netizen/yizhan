'use strict'
;(function(root){
 const titles={transom:'上窗',window:'街景',canopy:'遮阳篷',display:'窗边陈列',worktop:'工作台',board:'台前板',upperRail:'上带',lowerRail:'下带',headers:'列牌底座',shelves:'空柜',signs:'列名图案',contact:'值班投影',tape:'胶带座',stamp:'印章',dock0:'喘息底板',dock1:'清仓底板',dock2:'帮手底板',labels:'道具读数',
 meter:'仪表读数',motion:'带面滚轮',arrivals:'带上来件',actor:'值班阿柴',notice:'工位提示',receipt:'结果与签条',stock:'在柜库存',lock:'锁列标记',guide:'教学与落点',held:'提起与回带',placed:'转入与落位',scale:'称重台',bin:'异常箱',parcel:'特殊件',tools:'道具状态',event:'事件标记',crew:'店员与帮手',panel:'救场面板'}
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
  return Object.fromEntries([...new Set([...e.parts.map(role),'labels',...e.passes])].map(k=>[k,titles[k]]))
 }
 function render(engines,m,files,e,s,t,low,g,opt={}){
  const {o,group}=e,im={},hide=opt.hide||{},original=opt.old
  const order=opt.order
  let active=true,index=-1,current
  const mark=k=>{
   if(!titles[k])throw Error(k)
   current=k;if(order)order.push(k)
   index++
   active=opt.only==null?!hide[k]:index===opt.only
  }
  im.mark=mark
  for(const [k,f]of Object.entries(m.keys[group]))Object.defineProperty(im,k,{get:()=>files[f],enumerable:true})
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
   if(!front&&!desk){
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
  im[e.key]=original?files[e.source]:front=>paint(front,false)
  if(original&&e.desk)im['desk'+o.id]=files[e.desk]
  im.desk=()=>paint(false,true)
  const ctx=opt.ink?screen(g,()=>{if(current)opt.ink.add(current);return true}):opt.only!=null||Object.values(hide).some(Boolean)?screen(g,()=>active):g
  const q=group==='wrap'?m.data.wrap.tracks.clips[s.id]:s.id
  return engines[group].render(ctx,im,o,q,t,low)
 }
 root.DispatchArt={titles,role,render,roles}
})(globalThis)
