'use strict'
const fs=require('node:fs')
const path=require('node:path')
const slots=require('../../../../B04/v0.0.1/source/slot.js')
const belt=require('../../../../B04/v0.0.1/belt/belt.js')
const frame=require('../../rules/game.json').clips.teach.frames[0]
const {position}=require('../../source/scene.js')
const sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const layouts=require('../../source/layouts.json')
const teaching=require('../teach.js')
const parcel=require('../../fragile/parcel.js')
const root=path.resolve(__dirname,'..')
const im={}
const px=2
function canvas(w,h,draw) {
  const c=createCanvas(Math.ceil(w*px),Math.ceil(h*px))
  const g=c.getContext('2d')
  g.scale(px,px)
  draw(g)
  return c
}
async function load() {
  for(const [service,dir] of [[teaching,'.'],[parcel,'../fragile'],[belt,'../../../B04/v0.0.1/belt']]) {
    for(const [id,file] of Object.entries(service.files)) {
      const bytes=await sharp(path.resolve(root,dir,file)).resize({width:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
      im[id]=await loadImage(bytes)
    }
  }
  for(const o of layouts)im[o.id]=await loadImage(path.resolve(root,'../plates/base'+o.id+'.webp'))
}
function cellBox(o,i) {
  const [x,y,w,h]=o.layout.cells[0][i], bw=o.layout.boxW
  return {x:x+w*.5,y:y+h-1-bw*.891*.5,w:bw,h:bw*.891}
}
function beltBox(o,i) {
  return position(o,frame.boxes[i])
}
function props(o,step,t,opt={}) {
  return {o,step,zone:0,t,box:step==='drag'?beltBox(o,1):cellBox(o,3),...opt}
}
function crate(g,p,zone) {
  g.drawImage(im['fragZone'+zone],p.x-p.w*.5,p.y-p.h*.5,p.w,p.h)
}
// This sheet isolates TeachFX on the level-4 background. No HUD, masks or live hit testing.
function stage(o,step,t,opt={}) {
  return canvas(o.W,o.H,g=>{
    g.drawImage(im[o.id],0,0,o.W,o.H)
    belt.draw(g,im,{o,stopped:true})
    for(const i of [0,2])crate(g,beltBox(o,i),o.lanes[0].order[i])
    for(const i of [0,1,2])crate(g,cellBox(o,i),0)
    const p=props(o,step,t,opt)
    parcel.draw(g,im,p.box)
    if(step==='drag')slots.rim(g,o.layout.cells[0].at(-1))
    teaching.draw(g,im,p)
  })
}
function sheet() {
  const W=1164,H=1076
  const sheet=canvas(W,H,g=>{
    g.fillStyle='#18463f'
    g.fillRect(0,0,W,H)
    const title=(str,x,y,sz=16,c='#fff9e8')=>{
      g.fillStyle=c
      g.font='bold '+sz+'px "Microsoft YaHei",sans-serif'
      g.fillText(str,x,y)
    }
    title('易碎件教学',25,44,28)
    title('第 4 关  /  东区',195,43,16,'#ace5c5')
    title('手势与提示牌分解',979,42,17,'#ace5c5')
    const o=layouts[0]
    for (const [row,step,frames] of [[0,'drag',[80,540,880]],[1,'tap',[90,260,520]]]) {
      const y=70+row*214
      title(row?'②  点货架':'①  拖到空位',25,y+20,18,'#ffe093')
      for(let i=0;i<3;i++){
        const x=25+i*377
        title(frames[i]+' ms',x+294,y+20,14)
        const cropX=0, cropY=step==='drag'?163:233
        const source=stage(o,step,frames[i])
        g.drawImage(source,cropX*px,cropY*px,360*px,166*px,x,y+31,360,166)
      }
    }
    title('步骤一',25,527,18,'#ffe093')
    title('步骤二',566,527,18,'#ffe093')
    let top=544
    for(const v of layouts){
      const {W,shelfEnd,tray}=v, h=tray-shelfEnd
      for(const [x,step,odd] of [[25,'drag',false],[566,'tap',false]]){
        const s=stage(v,step,250,{retry:odd})
        g.drawImage(s,0,shelfEnd*px,W*px,h*px,x,top,W,h)
      }
      title(v.id.replace('x',' × '),25,top+h+16,12,'#ace5c5')
      top+=h+26
    }
    title('放偏后重试',25,top+19,18,'#ffe093')
    title('点偏后重试',566,top+19,18,'#ffe093')
    for (const [x,step] of [[25,'drag'],[566,'tap']]) {
      const s=stage(o,step,250,{retry:true})
      g.drawImage(s,0,o.shelfEnd*px,o.W*px,o.deskH*px,x,top+32,o.W,o.deskH)
    }
  })
  return sheet
}
async function main(){
  await load()
  const c=sheet()
  fs.writeFileSync(path.resolve(root,'proof.png'),await sharp(c.toBuffer('image/png')).resize(1164).png().toBuffer())
}
module.exports={canvas,load,props,beltBox,cellBox,im,px,layouts,teaching}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
