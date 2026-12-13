// B12 / 03. Local study. The ambient clock never advances B06's parcel clock.
;(function(root){
 'use strict'
 const {waits,danger,envelope,level:strength}=root.ShopFocus
 const {period}=root.ShopWind
 const scenes={
  open:['night','第 61 关 · 盲盒上架'],
  scan:['night','第 70 关 · 扫码揭面'],
  rush:['night','第 80 关 · 收摊警报'],
  scan_mystery:['night','每日 · 盲盒潮玩夜市'],
  arrival:['mega','第 81 关 · 云仓来件'],
  finale:['mega','第 99 关 · 临界发货'],
  brisk:['mega','轻快 · 单带三列'],
  heavy_express:['mega','每日 · 超级云仓年货潮']
 }
 const beats={
  night:[[0,'静景'],[1520,'轻摆'],[2790,'回摆'],[7550,'余风']],
  mega:[[0,'静景'],[1800,'下探'],[2680,'稳住'],[3920,'收回']]
 }
 const peaks={night:1520,mega:2680}
 async function open(data,win,id,load,make){
  const [theme,title]=scenes[id],o=data.layouts[id].find(d=>d.id===win)
  const daily=!!o.sample,group=daily?'daily':theme
  const art=data.under[theme][win]
  const fx=daily?root.ModesFX:theme==='night'?root.NightFX:root.MegaFX
  const refs={...data.actors[group],[o.plate]:o.file,background:art.file,...data.moving[theme]}
  const im={}
  await Promise.all(Object.entries(refs).map(async([key,f])=>{
   if(daily){
    if(/^(night|mega|badge_)/.test(key)&&!key.includes(theme))return
    if(theme==='night'&&/^(weigh|rush)/.test(key)||theme==='mega'&&/^scan/.test(key))return
   }
   im[key]=await load(f)
  }))
  if(daily)fx.prepare(im,make)
  else fx.unpack(im,data.sheets[group],make)
  const layer=root.ShopWind.layer(theme,art,im,make)
  const peak=peaks[theme],row=daily?o.sample:fx.rows[id]
  const q=daily?{start:1000,land:1750,duration:o.duration,scan:300,reveal:900}:fx.timing(id)
  const zone=daily?row.z:row.item>>2,pack=daily?!!row.bonus.packed:row.stock[zone]+1===o.rack.rows
  const scan=id==='scan'||row.kind==='obscured',weight=!!row.scale
  const alarm=danger(o.hud)
  const urgent=daily&&!!row.mix.urgent&&!o.twin
  const label=daily?row.title:data.items[theme][row.item]
  const first=scan?q.scan:q.start,lastBeat=q.land+(weight?800:0)+(daily?waits.daily:pack?waits.pack:waits.land)
  const replaySteps=[[0,'来件'],...(scan?[[q.scan,'扫码'],[q.reveal,'揭面']]:[]),[q.start,'拿起'],
   [q.land,weight?'上秤':'入列'],[q.land+(weight?800:300),pack?'压章':'回执']]
  function frame(ms,{pass=false,low=false,level=1,risk=alarm}={}){
   const t=pass?ms:daily?0:scan?q.scan:q.start
   const at=pass?peak+ms-first:ms
   const action=pass?envelope(t,first,lastBeat):1
   const amount=strength(level*action,low,alarm||risk,urgent)
   return {t,at,amount}
  }
  function draw(g,ms,opt={}){
   const {pass=false,low=false,live={},risk=alarm,playback}=opt
   const {t,at,amount}=frame(ms,opt)
   let changed=false
   const input={interactive:!daily&&!pass,...live,playback,
    windowLayer(ctx){if(amount>0)changed=layer.draw(ctx,at,amount)}}
   // A comparison can add pressure, but never suppress an original alarm.
   const view=risk&&!alarm&&o.hud.mode!=='relax'?{...o,hud:{...o.hud,overflow:o.hud.limit-1}}:o
   const state=fx.render(g,im,view,id,opt.actionTime??t,low,input,playback)
   return {state,at,amount,changed,risk:alarm||risk}
  }
  return {id,title,o,theme,peak,daily,zone,pack,alarm,urgent,fx,label,q,first,scan,weight,beats:beats[theme],
   replaySteps,draw,frame,plate:im[o.plate],layer,im}
 }
 root.ShopReview={scenes,beats,peaks,open,period}
})(globalThis)
