'use strict'
require('../../B35/r01/boards.cjs');require('../../B36/r01/data.js');require('../../B36/r01/model.js');require('../../B36/r01/paint.js')
require('../../B37/r01/data.js');require('../../B37/r01/model.js');require('../../B37/r01/paint.js')
require('../../B38/r01/setup.cjs');require('../../B38/r01/data.js')
globalThis.conveyor=require('../../B30/r01/conveyor.js')
require('../../../../../../art-review/B05/v0.0.1/crown/art.js')
require('./data.js');require('./time.js');require('./paint.js')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('node:path'),fs=require('node:fs')
const {canvas,rect,text}=require('../../B38/r01/boards.cjs')
const im={}
function save(k,g){fs.writeFileSync(path.join(__dirname,k+'.png'),g.canvas.toBuffer('image/png'))}
async function load(){
 for(const [k,p] of Object.entries(B39.files))im[k]=await loadImage(path.resolve(__dirname,p))
 im.evening=Day39.evening(im,(w,h)=>createCanvas(w,h))
 return im
}
function phone(k,t=B39.samples[k].focus,low=false,id='390x845',audit){
 const {W,H}=B38.screens[id],g=canvas(W,H)
 Day39.render(g,im,id,Time39.read(k,t),low,audit)
 return g.canvas
}
const jade='#114e40',paper='#fbf0d8',gold='#ffdc85'
function board(name,title,sub,cases,id='390x845',w=360){
 const {W,H}=B38.screens[id],h=w*H/W,g=canvas((w+14)*cases.length+14,h+160)
 const bw=g.canvas.width/2
 rect(g,0,0,bw,h+160,paper);rect(g,0,0,bw,92,jade)
 text(g,'驿站不慌   /   '+title,bw/2,30,28,paper,bw-36);text(g,'B39   ·   '+sub,bw/2,66,17,gold,bw-36)
 cases.forEach(([label,k,t,low],i)=>{
  const x=14+i*(w+14)
  text(g,label,x+w/2,117,19,jade,w-6);g.drawImage(phone(k,t,low,id),x,143,w,h)
 })
 save(name,g)
}
async function boards(){
 await load()
 board('events','三类营业事件','指定列催件、抛锚冻结急件、团购按实际发货落章',[['第 7 关   ·   西区催件','urge'],['第 99 关   ·   抛锚停带','stall'],['第 99 关   ·   团购 +200','group']])
 board('daily','每日爆单   /   同题重开','五组固定日期  ·  保留题名、种子与波次',Object.values(B39.samples).filter(a=>a.date&&a.key!=='wave').map(a=>[a.date+'   '+a.tag,a.key]),'390x845',286)
 board('relax','解压分拣','三档使用实际列数和来件速度，收起倒计时、溢出和救场道具',[['悠闲   ·   2 列','easy'],['舒缓   ·   3 列','mild'],['轻快   ·   3 列','brisk']])
 board('group','同一时刻，三种货架','第 99 关   ·   团购只处理有包裹且未锁的列',[['有货   ·   落章','group'],['空列   ·   跳过','empty'],['锁列   ·   跳过','locked'],['解锁后   ·   不补发','locked',1720]],'360x640',321)
 board('wave','停带跨波','双带鲜活狂飙夜   ·   加倍与停带分别计时，停带期间不显示加速',[['第一波   ·   加速','wave',200],['停带   ·   得分 ×2','wave',700],['进入第二波   ·   继续停带','wave',2550],['停带结束   ·   急件继续走','wave',11200]],'360x640',320)
 board('motion','团购发货   /   同一帧对照','第 99 关   ·   普通落章与低动效短印同为 +200',[['普通   ·   200 ms','group',800],['低动效   ·   200 ms','group',800,true]],'390x845',390)
}
module.exports={load,im,phone,canvas,text,rect,save}
if(require.main===module)boards()
