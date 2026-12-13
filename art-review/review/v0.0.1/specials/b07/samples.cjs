'use strict'
const {assert,local,read,b07,createCanvas,loadImage,windows}=require('./common.cjs')
const ui=Object.fromEntries(['levels','dialogs','results'].map(k=>[k,b07(k+'/source/render.cjs')]))
const board=b07('dialogs/board/source/render.cjs'),{groups,layouts}=b07('dialogs/board/source/layout.cjs')
const draw=require('./draw.js'),manifest=read('manifest')
const gallery=[]
const add=(group,id,name,live={},chapter)=>gallery.push({group,id,name,live,chapter})
const chapters=['route','gate','promo','perfect','fresh','perfect','night','perfect','perfect','final']
for(const [i,ch] of ui.levels.data.chapters.entries())add('levels',chapters[i],'第 '+ch.n+' 章 · '+ch.name,{},ch.n)
add('levels','exact','第二章 · 刚好达标',{},2)
add('levels','new','首章 · 初次开业',{},1)
add('levels','perfect','终章 · 全关满星',{},10)
for(const [id,d] of Object.entries(ui.dialogs.data.cases))add('dialogs',id,d.title)
const dialog=(id,name,stage,selected,extra)=>add('dialogs',id,name,{stage,method:'video',selected,...extra})
dialog('clear','清仓 · 选列','pick')
dialog('clear','清仓 · 点到空架','pick',1,{empty:true})
for(const [n,k] of [[0,'美妆'],[2,'数码'],[3,'服饰']])dialog('clear','清仓成功 · '+k,'done',n)
dialog('stock','喘息 · 使用库存后','done',undefined,{method:'stock'})
dialog('helper','帮手 · 成功回执','done')
dialog('revive','挑战 · 复活停带','done')
dialog('dailyRevive','每日 · 复活停带','done')
dialog('revive','挑战 · 未复活','settled')
for(const [k,s] of [['waiting','等待'],['failed','失败'],['cancelled','取消']])dialog('clear','清仓视频 · '+s,k,0,{ms:600})
dialog('double','钞票 · 双倍确认','done')
for(const [id,d] of Object.entries(ui.results.data))add('results',id,({win:'首次',again:'再次',gate:'缺星',burst:'挑战',timeout:'挑战',finale:'终章',relax:'解压'}[id]||d.tier)+' · '+d.title)
add('results','win','双倍 · 等待回执',{claim:'pending'})
add('results','win','双倍 · 仅钞票到账',{claim:'claimed',creditAge:160})
add('results','win','重看 · 奖励静止',{revisit:true,claim:'claimed'})
// Keep the moving and pressed samples last so the 60 standing preset IDs stay stable.
add('levels','route','第 7 关 · 已选回执',{notice:'lv7',noticeMs:85},1)
add('levels','promo','翻章 · 70 ms',{from:2,pageMs:70},3)
add('levels','final','第 99 关 · 低动效按住',{press:'lv99',push:1,low:true},10)
add('dialogs','stock','兑换 · 按住',{press:'buy',push:1})
add('dialogs','stock','兑换 · 低动效按住',{press:'buy',push:1,low:true})
add('dialogs','revive','复活 · 面单入场',{ms:260})
add('results','win','通关 · 展单 120 ms',{t:120})
add('results','win','通关 · 落奖 750 ms',{t:750})
add('results','win','通关 · 低动效按住',{low:true,press:'next',push:1})
const data={},screen={}
for(const [k,r] of Object.entries(ui)){data[k]=r.data;screen[k]=r.layouts||r.screens}
const chart={}
for(const k of Object.keys(groups))for(const i of windows.keys()){
 const key=k+'_'+windows[i]
 chart[key]={o:groups[k][i],d:layouts[k][i]}
}
function route(a,i){
 const {group:k,id,chapter,live}=a,o=screen[k][i],p=ui[k],key=k==='levels'?p.data.chapters[chapter-1].theme:
  k==='dialogs'?p.fx.model(o,p.data,id,live).board:p.data[id].theme
 const e=manifest.entries.find(t=>t.group===k&&t.window===o.id&&t.key===key)
 assert(e,key)
 return {e,o,p,state:k==='dialogs'?chart[key+'_'+o.id]:null}
}
const art={}
async function init(){
 for(const r of Object.values(ui))await r.load()
 await board.load()
}
async function open(i){
 for(const k in art)delete art[k]
 const files=new Set(manifest.entries.filter(e=>e.window===windows[i]).flatMap(e=>e.parts.map(p=>p.file)))
 for(const f of files)art[f]=await loadImage(local(f))
}
function inspect(a,i,scale=1,hide={},target){
 const {group:k,id,chapter,live}=a,{e,o,p,state}=route(a,i)
 const assets={art,stock:(e.set==='challenge'?board.promo:board.modes).im}
 const c=target||createCanvas(o.W*scale,o.H*scale),g=c.getContext('2d')
 g.setTransform(scale,0,0,scale,0,0)
 const run=(im,h)=>k==='levels'?p.fx.render(g,im,o,p.data,id,chapter,live,h):
  k==='dialogs'?p.fx.render(g,im,o,p.data,id,live,h):p.fx.render(g,im,o,p.data[id],live,h)
 const result=hide.baseOnly?{info:{},passes:1}:draw.frame(g,e,assets,state,p.im,run,hide)
 if(hide.baseOnly)draw.backdrop(g,e,assets,state,hide)
 return {c,e,...result}
}
function reference(a,i,scale=1,target){
 const {group:k,id,chapter,live}=a,{p,o}=route(a,i)
 return k==='levels'?p.frame(o,id,chapter,live,scale,target):p.frame(o,id,live,scale,target)
}
module.exports={ui,board,draw,manifest,gallery,chart,screen,data,route,init,open,art,inspect,reference}
