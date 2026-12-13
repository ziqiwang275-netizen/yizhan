'use strict'
const {k,load,config,spec,shade,canvas,rect,scaled,put,icon,im,label,ink,cocoa,img,props,items,save,json}=require('./common.cjs')
const {desk,station,dock}=require('./bench.cjs')
const {draw}=require('./play.cjs')
const sharp=require('sharp'),path=require('node:path')
function row(c,y,title,p){
 const g=c.getContext('2d')
 label(g,title,20,y,15,'heading','#12624f','left')
 put(g,p,20,y+16,360,p.height/3)
}
function card(h,title){
 return canvas(400,h,g=>{
 rect(g,0,0,400,h,0,'#f2f8f6')
 label(g,'B03    /    '+title,20,26,19,'title',ink,'left')
 rect(g,20,47,360,1,0,'#c6dbd2')
 })
}
function dockProof(){
 save('props/breath_clay',require('./breath.js').skin(require('../../../shared/v0.0.1/clay.cjs').tile))
 const a=card(996,'工作台布局 · 360 宽'),b=card(815,'道具状态 · 360 宽')
 const records={}
 for(const [i,kind] of ['none','scale','bin','both','relax'].entries()){
 const o=config(spec[0],kind==='both'?56:2)
 const c=canvas(1080,477,g=>{
 g.scale(3,3);g.translate(0,159-o.H+o.bottom)
 if(kind==='relax'){o.tray+=50;o.deskH+=50}
 rect(g,0,o.tray-162,360,200,0,'#f5ce9a')
 desk(g,o)
 const targets=station(g,o,kind)
 if(kind!=='relax')targets.push(...dock(g,o))
 records[kind]=targets
 })
 const top=kind==='relax'?391:477
 const cut=canvas(1080,top,g=>g.drawImage(c,0,0))
 save('states/'+kind,cut)
 row(a,71+i*188,['常规 · 柜台陈设','仅磅秤 · 左侧投放','仅异常箱 · 右侧投放','双设备 · 取消角色和摆件','解压模式 · 隐藏道具'][i],cut)
 }
 const states=['normal','empty','hint',['active','normal','normal'],['normal','active','normal'],['normal','normal','active']]
 const captions=['基础库存 · 2 / 1 / 2','用尽 · 保留道具名和剩余次数','提示态 · 只强调当前建议','喘息使用中 · 显示停带剩余秒数','清仓待选列 · 确认前不扣次数','帮手工作中 · 右上角为库存，下方为待处理件数']
 for(const [i,status] of states.entries()){
 const o=config(spec[0],2)
 const c=canvas(1080,252,g=>{
 g.scale(3,3);g.translate(0,4-o.tray)
 rect(g,0,o.tray-4,360,84,0,'#f2c897')
 records['mode'+i]=dock(g,o,i===2?['hint','normal','normal']:status)
 })
 save('states/mode_'+i,c);row(b,70+i*122,captions[i],c)
 }
 json('source/dock',records)
 save('workbench',a);save('tools',b)
}
function icons(){
 const keys=[...props,'stamp','sole','hand',...items]
 const names=['喘息','清仓','帮手','发货章','章底','教学手势','鲜鱼','奶茶','胶囊','郁金香','甜甜圈','拉面']
 const c=card(800,'道具与单品试读')
 const g=c.getContext('2d')
 label(g,'大小对照 · 逻辑像素     /     浅底与深底',20,66,14,'heading',cocoa,'left')
 for(const [i,key] of keys.entries()){
 const y=84+i*58,wide=i<3?50:i<6?42:23,small=i<3?25:i<6?30:17.64
 label(g,names[i],20,y+19,15,'heading',ink,'left')
 label(g,wide+' / '+small,20,y+39,12,'body',cocoa,'left')
 for(const [j,bg] of ['#fff6de','#253837'].entries()){
 const x=100+142*j
 rect(g,x,y,138,56,1,bg)
 for(const [q,sz] of [wide,small].entries())icon(g,key,x+38+65*q,y+28,sz*(key==='helper'?1.36:1),sz)
 }
 }
 save('parts',c)
}
async function main(){
 await load();await require('../../../shared/v0.0.1/chapters.cjs').loadDevices();dockProof();icons()
 const a=[]
 for(const w of require('./windows.json').filter(w=>w.level===56)){
 const file=path.resolve(__dirname,'../screens/L56/'+w.id+'.png')
 const bytes=await sharp(file).greyscale().png().toBuffer()
 const full=await require('@napi-rs/canvas').loadImage(bytes)
 require('./common.cjs').out('gray/'+w.id+'.png',bytes);a.push(full)
 }
 save('gray',require('./common.cjs').panel(a,['短屏','基准屏','宽屏','长屏'],'第 56 关 · 灰度试读'))
}
main().catch(e=>{console.error(e);process.exitCode=1})
