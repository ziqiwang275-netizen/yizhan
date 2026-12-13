'use strict'
// Only the level 33 artwork is loaded. No game or scoring code.
const path=require('node:path'),fs=require('node:fs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {plate,root,save}=require('./build.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const lanes=require('../../../../B04/v0.0.1/belt/belt.js')
const meter=require('../../../../B04/v0.0.1/meter/meter.js')
const rush=require('../parcel.js')
const layouts=require('../../stations/source/layouts.json').rush
const im={},total=4.552
async function load(){
  const refs={}
  for(const [api,dir] of [[rush,'.'],[lanes,'../../../B04/v0.0.1/belt'],[meter,'../../../B04/v0.0.1/meter']]){
    for(const [id,file] of Object.entries(api.files))refs[id]=path.resolve(root,dir,file)
  }
  for(const o of layouts)refs[o.id]=path.resolve(root,'../stations/plates/rush'+o.id+'.webp')
  for(const n of [0,1,2,3])refs[n]=path.resolve(root,'../stations/promo/box'+n+'.png')
  for(const [key,file] of Object.entries(refs))im[key]=await loadImage(file)
}
function sample(o,extra={}){
  const l=o.lanes[0]
  return {o,x:o.W*l.positions[1],y:l.cy,w:l.boxW,h:l.boxW*.891,pic:im[1],left:3.503,total,...extra}
}
function scene(o,opts={}){
  const {W,H,lanes:[l]}=o
  return plate(W,H,g=>{
    g.drawImage(im[o.id],0,0,W,H)
    meter.draw(g,im,{...o.hud,seconds:107.09})
    lanes.draw(g,im,{o,stopped:true})
    const p=sample(o,opts)
    for(const index of [0,2])g.drawImage(im[l.order[index]],l.positions[index]*W-p.w/2,p.y-p.h/2,p.w,p.h)
    rush.draw(g,im,p)
  })
}
const paper='#14312c',ink='#fafffc',mint='#93eccb',muted='#b7d9ce',gold='#ffe399',edge='#42665e'
const write=(g,t,x,y,size,color=ink,side='left',max=Infinity)=>label(g,t,x,y,size,size>17?'heading':'body',color,side,max)
const states=[
  ['normal',3.503,'教学时停','初始读数 4s'],
  ['boundary',1.5932,'正好 35%','2s，保留棕色'],
  ['critical',1.5931,'略低于 35%','2s，转红并露出双刻线'],
  ['last',.001,'最后一瞬','不足一秒仍显示 1s']
]
function still(p){
  const scale=5,side=48
  return plate(side*scale,68*scale,g=>{
    g.scale(scale,scale)
    g.translate(side/2-p.x,46-p.y)
    rush.draw(g,im,p)
  })
}
function proof(){
  const o=layouts[0],width=1160,height=830
  const c=plate(width,height,g=>{
    rect(g,0,0,width,height,0,paper)
    write(g,'第 33 关   /   急件',24,36,27)
    write(g,'总时长 4.552 秒     ·     倒计时向上取整',width-24,36,17,muted,'right')
    rect(g,24,64,width-48,1,0,edge)
    for(const [i,[name,left,title,caption]] of states.entries()){
      const x=155+284*i,p=sample(o,{left,stopped:i===0})
      const image=still(p)
      save('png/'+name+'.png',image)
      write(g,title,x,103,23,mint,'center')
      g.drawImage(image,x-120,119)
      write(g,left+' 秒',x,488,21,gold,'center')
      write(g,caption,x,522,17,ink,'center')
    }
    rect(g,24,554,width-48,1,0,edge)
    write(g,'手中超时',24,590,23)
    write(g,'箱体与秒牌立即撤回，断开的时钟在原地消散',width-24,590,17,muted,'right')
    const times=[[-1,false,'超时前'],[0,false,'0 ms'],[90,false,'90 ms'],[180,false,'180 ms'],[35,true,'低动效    35 ms']]
    for(const [i,[expired,reduced,caption]] of times.entries()){
      const x=24+i*226,cy=683
      const p=sample(o,{x:o.W*.69,y:o.layout.cells[2][2][1]+12,left:expired<0?.001:0,dragging:true,angle:.065,expired,reduced})
      const tile=plate(208,156,h=>{
        h.scale(2,2)
        h.translate(52-p.x,48-p.y)
        h.drawImage(im[o.id],0,0,o.W,o.H)
        rush.draw(h,im,p)
      })
      g.drawImage(tile,x,cy-64,208,156)
      write(g,caption,x+104,802,17,i===4?mint:ink,'center')
    }
  })
  save('proof.png',c)
}
function phones(){
  const width=1640,gap=20
  const heights=layouts.map(o=>Math.ceil(o.layout.heads[0][1]+o.layout.heads[0][3]+5-o.hud.y))
  const crop=Math.max(...heights),height=105+2*(crop+61)
  const c=plate(width,height,g=>{
    g.imageSmoothingEnabled=false
    rect(g,0,0,width,height,0,paper)
    write(g,'第 33 关   /   急件与相邻件',gap,31,24)
    write(g,'手机逻辑原大    ·    传送带局部    /    1×',width-gap,31,17,muted,'right')
    let x=gap
    for(const [i,o] of layouts.entries()){
      write(g,o.id.replace('x',' × '),x,81,18,ink)
      write(g,'箱宽 '+o.lanes[0].boxW.toFixed(2),x+o.W,81,16,muted,'right')
      for(const [k,left] of [1.5932,1.5931].entries()){
        const y=103+k*(crop+61)
        const src=scene(o,{left,stopped:true})
        g.drawImage(src,0,o.hud.y,o.W,heights[i],x,y,o.W,heights[i])
        const a=g.getImageData(x,y,o.W,heights[i]).data
        const b=src.getContext('2d').getImageData(0,o.hud.y,o.W,heights[i]).data
        if(Buffer.compare(Buffer.from(a),Buffer.from(b)))throw Error('Unexpected scale '+o.id)
        write(g,k?'1.5931 秒    /    临界双刻线':'1.5932 秒    /    正好 35%',x,y+heights[i]+24,16,k?gold:mint)
      }
      x+=o.W+gap
    }
  })
  save('phones.png',c)
}
async function main(){
  await load()
  proof()
  phones()
  for(const file of ['proof.png','phones.png']){
    const pic=await loadImage(fs.readFileSync(path.join(root,file)))
    console.log(file,pic.width,pic.height)
  }
}
module.exports={load,layouts,im,rush,total,sample,scene}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
