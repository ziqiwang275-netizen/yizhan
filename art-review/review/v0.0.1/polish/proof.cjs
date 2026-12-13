'use strict'
// Same camera and event ages for both versions. Rebuild only the current row.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {folder}=require('../alignment/measure.cjs')
const {label,rect}=require(path.join(folder('B01'),'foundation/source/kit.cjs'))
const seal=require(path.join(folder('B04'),'seal/proof.cjs'))
const at=n=>path.join(__dirname,n+'.png')
const save=(n,c)=>fs.writeFileSync(at(n),c.toBuffer('image/png'))
const columns=[
 ['拉带','216 ms',216,{}],['单次发货','368 ms',368,{chain:1}],
 ['二连包','368 ms',368,{chain:2}],['四连包','389 ms',389,{chain:4,strong:true}]
]
const pitch=256
function row(){
 const s=seal.sample(1,2),size=236,c=createCanvas(columns.length*pitch,size),g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 for(const [i,[,,t,opts]]of columns.entries()){
  const image=seal.frame(s,t,opts),d=image.width
  g.drawImage(image,0,image.height-d,d,d,i*pitch+10,0,size,size)
 }
 return c
}
async function main(){
 await seal.setup()
 const current=row()
 // The original capture includes a fifth, unchanged group receipt. Compare only the four seal crops.
 const previous=await loadImage(at('baseline'))
 const c=createCanvas(current.width+24,744),g=c.getContext('2d')
 rect(g,0,0,c.width,c.height,0,'#14332e')
 const title=(s,x,y,sz,col='#fff5df',align='left')=>label(g,s,x,y,sz,'heading',col,align)
 title('驿站不慌     /     封箱与连续发货',24,35,26)
 title('同帧放大对照    ·    第 2 关三格货架',c.width-24,36,17,'#b7dcd1','right')
 rect(g,24,68,c.width-48,1,0,'#477369')
 for(const [i,[s,t]]of columns.entries()){
  title(s,i*pitch+24,97,19,'#acf0ce')
  title(t,(i+1)*pitch,97,15,'#bfdace','right')
 }
 title('返修前',24,133,16)
 assert(previous.width>=current.width&&previous.height===current.height)
 g.drawImage(previous,0,0,current.width,current.height,12,154,current.width,current.height)
 title('返修后',24,420,16,'#acf0ce')
 g.drawImage(current,12,441)
 for(const [i,t]of ['胶带卷边投下短影','单次只出纸屑','增加两颗小星','扫光沿金边走一遍'].entries())title(t,12+(i+.5)*pitch,709,17,'#b7dcd1','center')
 save('dispatch',c)
}
main().catch(e=>{console.error(e);process.exitCode=1})
