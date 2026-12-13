'use strict'
// Capture controls in their own logical coordinates. Existing reference frames are immutable.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const basic=require('../../../B04/v0.0.1/source/render.cjs')
const busy=require('../../../B04/v0.0.1/pressure/source/render.cjs')
const {label,rect}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const file=n=>path.join(__dirname,n+'.png')
function trial(o,mark){
 const {fx,im}=basic,m=fx.controls(o,'manual')
 const c=createCanvas(o.W*2,o.H*2),g=c.getContext('2d')
 g.scale(2,2)
 const [x,y,w,h]=o.layout.heads[1]
 fx.grab(m,2,0)
 fx.move(m,300,mark==='hud'?o.W-37:x+w/2,mark==='hud'?o.hud.y+50:y+h*.65+35)
 fx.render(g,im,m,410,false)
 return c
}
async function sample(){
 await basic.load();await busy.load()
 const o=basic.layouts[0],six=busy.layouts.six[0]
 return [
 ['top','上拖到计时牌','手中件避让暂停键与时间',trial(o,'hud'),[0,65,360,136]],
 ['head','划过西区','挂牌保留在前，空格只显示虚线',trial(o,'head'),[0,238,360,144]],
 ['wrong','松手放错','指出下一步该放哪一列',basic.frame(o,'wrong',1440,false,2).c,[0,232,360,139]],
 ['rush','三列同时发货','合计只标共同加成，保留皇冠',busy.frame(six,'rush',1560,false,2).c,[0,240,360,145]],
 ['urgent','手中急件','读秒、末段刻线与落点',busy.frame(six,'rush',1940,false,2).c,[0,263,360,171]]
 ]
}
async function main(){
 const cases=await sample()
 const capture=process.argv[2]==='baseline'
 if(capture)fs.mkdirSync(path.join(__dirname,'before'),{recursive:true})
 const z=2,w=1540,h=158+cases.reduce((n,r)=>n+r[4][3]*z+74,0)
 const c=createCanvas(w,h),g=c.getContext('2d')
 const note=(s,x,y,color='#f4faf7',size=27,align='left')=>label(g,s,x,y,size,'heading',color,align)
 rect(g,0,0,w,h,0,'#12312d')
 note('驿站不慌   /   从拿起到发货',32,42,'#f9fffa',36)
 note('360 × 640   ·   局部 2×',w-32,42,'#bed8cf',25,'right')
 rect(g,32,81,w-64,1,0,'#42665e')
 note('调整前',32,117,'#bbd7cd')
 note('调整后',w/2+18,117,'#96efd3')
 let y=141
 for(const [id,name,desc,src,[a,b,d,e]] of cases){
  const crop=createCanvas(d*z,e*z),cg=crop.getContext('2d')
  cg.imageSmoothingEnabled=false
  cg.drawImage(src,a*z,b*z,d*z,e*z,0,0,d*z,e*z)
  const prev=file('before/'+id)
  if(capture){fs.writeFileSync(prev,crop.toBuffer('image/png'),{flag:'wx'});continue}
  const before=await loadImage(prev)
  assert.equal(before.width,d*z);assert.equal(before.height,e*z)
  note(name,32,y+27,'#ffdb92')
  note(desc,w-32,y+27,'#d6eae3',25,'right')
  g.imageSmoothingEnabled=false
  g.drawImage(before,32,y+54);g.drawImage(crop,w/2+18,y+54)
  y+=e*z+74
 }
 if(!capture)fs.writeFileSync(file('compare'),c.toBuffer('image/png'))
}
main().catch(e=>{console.error(e);process.exitCode=1})

