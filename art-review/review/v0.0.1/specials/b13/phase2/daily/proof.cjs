'use strict'
// Use the same B06e 2× decoded plate on both sides to isolate the daily texture change.
const {manifest,load}=require('./load.cjs')
const {embedded,reference,save}=require('./trace.cjs')
const {createCanvas}=require('@napi-rs/canvas')
async function main(){
 const {im}=await reference(embedded())
 const c=createCanvas(1452,1284),g=c.getContext('2d')
 const color='#153634',ink='#fff8e7',mint='#9ae4cd',gold='#ffc47b'
 g.fillStyle=color;g.fillRect(0,0,c.width,c.height)
 function label(text,x,y,size,col=ink,align='left'){
  g.fillStyle=col;g.textAlign=align;g.textBaseline='middle'
  g.font='700 '+size+'px "Microsoft YaHei","Noto Sans SC",sans-serif'
  g.fillText(text,x,y)
 }
 label('B13    /    每日挑战 · 按题取用',22,36,27)
 label('360 × 640    /    原大对照    ·    不含底图与暂停',1430,36,18,mint,'right')
 const pos=[22,370,718,1088]
 for(const [i,s]of ['原入场卡','拆分后入场卡','原传送带','手机分件重组'].entries())label(s,pos[i],84,18,i%2?mint:gold)
 const entries=manifest.scenes.filter(e=>e.window==='360x640')
 for(const [i,e] of entries.entries()){
  const titleY=120+i*230,y=titleY+21,d=await load(e.id,e.window,im[e.key+'_'+e.window],false),o=d.o
  label(o.sample.title,pos[0],titleY,17)
  const mb=n=>(n/1000000).toFixed(2)
  label(mb(e.originalCoreBytes)+' MB   →   '+mb(e.coreBytes)+' MB  ·  '+e.coreFiles.length+' 张',1430,titleY,16,mint,'right')
  for(let j=0;j<4;j++){
   const old=j%2===0,entry=j<2,source=createCanvas(o.W,o.H),ctx=source.getContext('2d')
   const live={stage:entry?'entry':'play'},ms=entry?0:780
   if(old)globalThis.ModesFX.render(ctx,im,o,e.key,ms,false,live)
   else d.render(ctx,ms,false,live)
   const w=entry?324:344,h=190,x=entry?18:8,top=entry?222:115
   g.drawImage(source,x,top,w,h,pos[j],y,w,h)
  }
 }
 save('comparison.png',c.toBuffer('image/png'))
}
main().catch(e=>{console.error(e);process.exitCode=1})
