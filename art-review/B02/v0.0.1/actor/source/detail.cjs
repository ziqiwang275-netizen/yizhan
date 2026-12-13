// Pose details from the same rig and the same clock values as the home screen.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const idle=require('../idle.js')
const dir=path.resolve(__dirname,'..'),a={}
const before=path.join(dir,'motion-before.png')
const keys=[
  [1.86,293,151,'眨眼','眼睑合拢，光点随遮挡消失'],
  [6.995,287,653,'扶箱','左下角受力，右侧离开台面'],
  [7.62,118,560,'回稳','纸箱落稳后，卷尾轻抬一次']
]
const cw=408,ch=244,padding=22,W=cw*3+padding*4
function strip(){
  const canvas=createCanvas(W,ch),g=canvas.getContext('2d')
  g.imageSmoothingQuality='high'
  for(const [i,[t,dx,dy]]of keys.entries()){
    const x=padding+i*(cw+padding)
    g.save()
    g.beginPath();g.roundRect(x,0,cw,ch,14);g.clip()
    g.fillStyle='#dcefe7';g.fillRect(x,0,cw,ch)
    g.drawImage(a.wood,x-30,789-dy,515,152)
    idle.draw(g,a,x-dx,-dy,1000,t)
    g.restore()
  }
  return canvas
}
async function main(){
  for(const [k,p] of Object.entries(idle.files))a[k]=await loadImage(path.join(dir,p))
  a.wood=await loadImage(path.join(dir,'../../../B01/v0.0.1/foundation/lighting/png/counter.png'))
  const now=strip()
  if(process.argv[2]==='--capture'){
    // One historical sample only. Never replace it on a routine review.
    fs.writeFileSync(before,now.toBuffer('image/png'),{flag:'wx'})
    return
  }
  const old=await loadImage(before)
  assert.equal(old.width,W);assert.equal(old.height,ch)
  const board=createCanvas(W,714),g=board.getContext('2d')
  const text=(s,x,y,size=18,color='#fff8ef')=>{
    g.font='bold '+size+'px "Microsoft YaHei","Noto Sans SC",sans-serif'
    g.fillStyle=color;g.fillText(s,x,y)
  }
  g.fillStyle='#14332e';g.fillRect(0,0,W,board.height)
  text('驿站不慌   /   阿柴的柜台待机',22,42,26)
  text('B02    ·    同时刻对照    /    母版局部',954,41,18,'#bcead6')
  const mint='#a9edd0'
  for(const [i,[t,,,title,caption]] of keys.entries()){
    const x=padding+i*(cw+padding)
    text('返修前    /    '+title,x,93)
    text(t.toFixed(3)+' s',x+cw-95,93,17,mint)
    text('返修后    /    '+title,x,393,18,mint)
    text(caption,x,686,18)
  }
  g.drawImage(old,0,110);g.drawImage(now,0,410)
  fs.writeFileSync(path.join(dir,'motion.png'),board.toBuffer('image/png'))
}
main().catch(e=>{console.error(e);process.exitCode=1})
