'use strict'
// All amounts and dates come from B08's original offline fixtures.
const {b8,assert,local,prefix,loadImage,layouts,D,get,createCanvas}=require('./common.cjs')
const station=b8('station/source/render.cjs'),book=b8('catalog/source/render.cjs')
const {A}=station,draw=require('./draw.js')
globalThis.CatalogFX=book.fx
const samples=[],catalog=book.data,manifest=get('manifest')
const q={entries:manifest.entries,layouts,D,samples,catalog,routes:{}}
function business(id,from,title,view={},act){
 const state=A.init(D,from)
 if(act){
  const fx=A.apply(D,state,act)
  assert(fx?.delta,id)
  view={...view,fx}
 }
 const group=state.page
 if(group==='tasks')view.showLocks=true
 samples.push({id,from,group,title,state,view})
}
for(const [k,name]of Object.entries(A.scenes))business(k,k,name.split(' · ')[1]||name)
for(const f of D.facilities)business('gain-'+f.id,'start',f.name+' · 成功',{ms:115},f.id)
business('shelfAfter','upgrades','货架 · 升级后',{ms:520},'shelf')
business('shelfGain','upgrades','货架 · 扣款中',{ms:115},'shelf')
business('cashLong','upgrades','六位余额')
Object.assign(samples.at(-1).state,{cash:999999,praise:999999})
for(const [from,key,name]of [['upgrades','shelf','货架'],['tasks','claim0','领奖'],['seventh','sign','第七日'],['dailyBoard','challenge','再战']]){
 for(const low of [false,true])business(from+(low?'Low':'Hold'),from,name+(low?' · 低动效按住':' · 按住'),{depth:{[key]:1},low})
}
for(const [from,act]of [['tasks','claim0'],['checkin','sign'],['seventh','sign']]){
 const label=from==='tasks'?'任务一':from==='seventh'?'第七天':'第三天'
 business(from+'Wait',from,label+' · 等待',{pending:act,ms:130})
 business(from+'Quiet',from,label+' · 低动效等待',{pending:act,ms:130,low:true})
 business(from+'Gain',from,label+' · 到账中',{ms:110},act)
 business(from+'Done',from,label+' · 已到账',{ms:520},act)
}
for(const i of [1,2])business('claim'+i,'claim','任务'+(i+1)+' · 已领取',{ms:520},'claim'+i)
function page(id,title,view={}){
 samples.push({id,group:'catalog',title,view})
}
page('mixed','混合收集')
page('middle','总览 · 第二页',{profile:'all',page:1})
page('last','总览 · 末页六件',{profile:'all',page:2})
page('none','全部未收集',{profile:'none'})
page('all','已收集 · 六位余额',{profile:'all',long:true})
for(const k of ['normal','special','weird'])page(k,book.fx.names[k]+'分类',{filter:k,profile:'all'})
const fresh=catalog.profiles.new.fresh
const focus={profile:'new',page:1,detail:true,reveal:true,selected:fresh}
page('reveal','新收录 · 揭开中',{...focus,ms:180})
page('still','新收录 · 低动效',{...focus,low:true,ms:180})
page('turn','翻到第二页',{page:1,turn:1,ms:60})
page('cardHold','卡片 · 按住',{press:catalog.entries[0].id,push:1})
page('cardLow','卡片 · 低动效按住',{press:catalog.entries[0].id,push:1,low:true})
for(const e of catalog.entries)for(const unlocked of [true,false]){
 const name=String(e.no).padStart(2,'0')+'　'+e.name+(unlocked?' · 已收集':' · 锁定')
 page((unlocked?'open-':'lock-')+e.id,name,{profile:unlocked?'all':'none',page:Math.floor((e.no-1)/12),selected:e.id,detail:true})
}
assert.equal(new Set(samples.map(v=>v.id)).size,samples.length)
const idMap=Object.fromEntries(samples.map(s=>[s.id,s]))
function render(id,i,scale,paint,opt){
 const o=layouts[i],c=createCanvas(o.W*scale,o.H*scale),g=c.getContext('2d')
 g.scale(scale,scale)
 return {c,targets:paint(g,opt)}
}
function aim(ts){return ts.map(({act,rect,label,enabled})=>({act,rect,label,enabled}))}
async function originals(){
 await station.load();await book.load()
 for(const [k,n]of [['wait','waiting'],['lock','lock']])station.im[k]=await loadImage(local(prefix('B01')+'foundation/icons/png/'+n+'.png'))
}
function oldPainter(s,i){
 const o=layouts[i]
 return g=>s.group==='catalog'?book.fx.render(g,book.im,o,catalog,s.view).targets:A.draw(g,station.im,o,D,s.state,s.view)
}
module.exports={q,draw,station,book,manifest,samples,idMap,aim,originals,oldPainter,render}
