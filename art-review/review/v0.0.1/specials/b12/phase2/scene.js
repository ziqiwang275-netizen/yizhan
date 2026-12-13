// Offline B12 / phase 2. The ambient clock never advances the B06 parcel clock.
;(function(root){
 'use strict'
 const {waits,danger,envelope,level:strength}=root.ShopFocus
 const {period}=root.ShopWind
 const scenes={
  five:['promo','第 36 关 · 五列礼盒'],
  dense:['promo','第 33 关 · 食品急件'],
  four:['promo','第 21 关 · 美妆发货'],
  night_rush:['promo','每日 · 星夜双十一潮'],
  twin:['fresh','第 56 关 · 双带六列'],
  lower:['fresh','第 51 关 · 下带来件'],
  single:['fresh','第 42 关 · 生鲜发货'],
  dual_turbo:['fresh','每日 · 双带鲜活狂飙夜']
 }
 const beats={
  promo:[[0,'静帧'],[1780,'掀起'],[2190,'回卷'],[7720,'微风']],
  fresh:[[0,'静帧'],[2430,'前片'],[2940,'后片'],[4320,'回稳']]
 }
 const peaks={promo:1780,fresh:2680}
 async function open(data,win,id,load,make){
  const [theme,title]=scenes[id],o=data.layouts[id].find(d=>d.id===win)
  const night=!!o.sample,group=night?'daily':theme
  const art=data.under[theme+(night?'Night':'')][win]
  const fx=night?root.ModesFX:theme==='promo'?root.PromoFX:root.FreshFX
  const refs={...data.actors[group],[o.plate]:o.file,background:art.file}
  const im={}
  await Promise.all(Object.entries(refs).map(async([key,f])=>{
   if(night&&key!=='promoSymbol1'&&(/^(promo|fresh)/.test(key)||key.startsWith('badge_'))&&!key.includes(theme))return
   if(night&&theme==='fresh'&&/^frag|^rush/.test(key))return
   im[key]=await load(f)
  }))
  if(night)fx.prepare(im,make)
  else fx.unpack(im,data.sheets[group],make)
  const layer=root.ShopWind.layer(theme,art,im.background,make)
  const peak=peaks[theme],row=night?o.sample:fx.rows[id]
  const q=night?{start:1000,land:1750,duration:o.duration}:fx.timing(id)
  const zone=theme==='fresh'&&!night?row.item>>2:row.z
  const pack=row.stock[zone]+1===o.rack.rows
  const alarm=danger(o.hud)
  const urgent=id==='dense'||night&&!!row.mix.urgent&&!o.twin
  const label=night?row.title:theme==='promo'?row.name:data.items[row.item]
  const first=q.start,lastBeat=q.land+(night?waits.daily:pack?waits.pack:waits.land)
  const replaySteps=[[0,'来件'],[q.start,'拿起'],[q.land,'入列'],[q.land+300,pack?'压章':'回执']]
  function frame(ms,{pass=false,low=false,level=1,risk=alarm}={}){
   const t=pass?ms:night?0:q.start
   const at=pass?peak+ms-q.start:ms
   const action=pass?envelope(t,first,lastBeat):1
   const amount=strength(level*action,low,alarm||risk,urgent)
   return {t,at,amount}
  }
  function draw(g,ms,opt={}){
   const {pass=false,low=false,live={},risk=alarm,playback}=opt
   const {t,at,amount}=frame(ms,opt)
   let changed=false
   const input={interactive:!night&&!pass,...live,playback,
    windowLayer(ctx){if(amount>0)changed=layer.draw(ctx,at,amount)}}
   // A stress test can add a warning, but never clear a real one.
   const view=risk&&!alarm?{...o,hud:{...o.hud,overflow:o.hud.limit-1}}:o
   const state=fx.render(g,im,view,id,opt.actionTime??t,low,input,playback)
   return {state,at,amount,changed,risk:alarm||risk}
  }
  return {id,title,o,theme,peak,night,zone,pack,alarm,urgent,fx,label,q,first,beats:beats[theme],replaySteps,
   draw,frame,plate:im[o.plate],layer,im}
 }
 root.ShopReview={scenes,beats,peaks,open,period}
})(globalThis)
