'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {data,scripts}=require('./bundle.cjs')
for(const script of scripts)new Function(script)()
const file=f=>path.resolve(__dirname,f)
const load=src=>loadImage(src.startsWith('data:')?src:fs.readFileSync(file('../'+src)))
const rows=[]
const write=(name,c)=>fs.writeFileSync(file(name+'.png'),c.toBuffer('image/png'))
function count(a,b,rect,pad=0){
 const {width:W,height:H}=a,[x,y,w,h]=rect
 const ua=a.getContext('2d').getImageData(0,0,W,H).data,ub=b.getContext('2d').getImageData(0,0,W,H).data
 let inside=0,outside=0
 for(let i=0;i<W*H;i++){
  const pos=i*4
  if(ua[pos]===ub[pos]&&ua[pos+1]===ub[pos+1]&&ua[pos+2]===ub[pos+2]&&ua[pos+3]===ub[pos+3])continue
  const l=(i%W+.5)/2,t=(Math.floor(i/W)+.5)/2
  if(l>=x-pad&&l<x+w+pad&&t>=y-pad&&t<y+h+pad)inside++
  else outside++
 }
 return {inside,outside}
}
function montage(W,H,slides,cols){
 const c=createCanvas(16+(W+12)*cols,12+Math.ceil(slides.length/cols)*(H+45)),g=c.getContext('2d')
 g.fillStyle='#153630';g.fillRect(0,0,c.width,c.height)
 for(const [i,[title,img]]of slides.entries()){
  const x=14+i%cols*(W+12),y=Math.floor(i/cols)*(H+45)+29
  g.fillStyle='#fcf6df';g.font='bold 17px "Microsoft YaHei",sans-serif'
  g.fillText(title,x,y,W)
  g.drawImage(img,x,y+10,W,H)
 }
 return c
}
async function check(o,low){
 const {W,H,id}=o
 const model=await B11Dialog(data,id,load)
 const r={id,low,keys:{},verified:[]}
 const render=(ms,held='',amount=1)=>{
  model.tick(ms,low)
  const c=createCanvas(W*2,H*2),g=c.getContext('2d');g.scale(2,2)
  model.draw(g,ms,low,new Map([[held,amount]]))
  return c
 }
 const is=phase=>assert.equal(model.status().phase,phase)
 const press=(key,ms,phase)=>{model.confirm(key,ms,low);is(phase)}
 function checkKeys(ms,keys){
  const before=render(ms),ts=model.targets()
  assert.deepEqual(ts.map(t=>t.id),keys)
  for(const k of ts){
   const [x,y,w,h]=k.rect
   assert(w>=44&&h>=44&&x>=0&&x+w<=W&&y>=o.inset&&y+h<=H-o.bottom)
   const held=render(ms,k.id)
   assert.deepEqual(ts,model.targets())
   const diff=count(before,held,k.rect,k.id==='resume'||k.id==='video'?10:7)
   assert.equal(diff.outside,0,JSON.stringify({id,k,diff}))
   if(k.disabled)assert.equal(diff.inside,0)
   else assert(diff.inside>60,k.id+' invisible')
   if(k.id==='breath'){
    const d=Math.min(24*o.s,h*.38)
    assert.equal(count(before,held,[x+w-.93*d,y-.03*d,.8*d,.8*d]).inside,0)
   }
   r.keys[model.status().phase+'/'+k.id]={...diff,rect:k.rect,disabled:!!k.disabled}
  }
  r.verified.push(model.status().phase)
 }
 checkKeys(0,['pause','breath'])
 const hud=render(70,'pause'),tool=render(90,'breath')
 press('pause',100,'pause')
 if(!low){assert(model.targets().every(t=>t.disabled));press('resume',319,'pause')}
 checkKeys(320,['resume','retry','back'])
 const pause=render(420,'resume')
 press('resume',460,'board')
 press('breath',600,'prop')
 checkKeys(820,['buy','video','cancel'])
 press('buy',900,'prop')
 const off=render(920),pressed=render(950,'video')
 press('video',1000,'waiting')
 checkKeys(1350,['cancel'])
 const waiting=render(1470)
 press('video',1600,'waiting')
 press('cancel',1800,'cancelled')
 checkKeys(2130,['again','cancel'])
 const cancelled=render(2600)
 press('again',2800,'prop')
 press('video',3060,'waiting')
 model.interrupt(3130,low);is('cancelled')
 model.tick(5000,low);is('cancelled')
 press('cancel',5100,'board')
 press('breath',5210,'prop')
 press('video',5460,'waiting')
 model.tick(5700,!low);is('waiting')
 model.tick(6659,low);is('waiting')
 model.tick(6660,low);is('done')
 checkKeys(7000,[])
 const result=render(7600)
 press('video',8000,'done')
 const ref=data.boards.challenge.find(o=>o.id===id),next=data.boards.breathUsed.find(o=>o.id===id)
 assert.deepEqual([ref.dock[0].amount,next.dock[0].amount],[2,1])
 const before=await load(data.imgs['challenge_'+id]),after=await load(data.imgs['breathUsed_'+id])
 function verifyBoard(sheet,img){
  const c=createCanvas(W*2,H*2),g=c.getContext('2d');g.scale(2,2)
  g.drawImage(img,0,0,W,H);g.drawImage(awaitScrim,0,0,W,H)
  const [x,y,w,h]=ref.dock[0].rect
  const a=sheet.getContext('2d').getImageData(2*x,2*y,2*w,2*h).data
  const b=g.getImageData(2*x,2*y,2*w,2*h).data
  assert.deepEqual(a,b)
 }
 const awaitScrim=await load(data.imgs.scrim)
 verifyBoard(off,before);verifyBoard(waiting,before);verifyBoard(cancelled,before);verifyBoard(result,after)
 rows.push(r)
 return {hud,pause,tool,off,pressed,waiting,cancelled,result}
}
async function main(){
 for(const o of data.layouts){
  const {W,H,id}=o,a=await check(o,false),b=await check(o,true)
  write(id,montage(W,H,[
   ['暂停按下',a.hud],['继续分拣按下',a.pause],['喘息按下',a.tool],['好评不足 · 禁用',a.off],
   ['模拟按下',a.pressed],['等待 · 仍可取消',a.waiting],['中止 · 未扣次',a.cancelled],['完成 · 只扣一次',a.result],
   ['减弱动效 · 暂停',b.hud],['减弱动效 · 继续',b.pause],['减弱动效 · 喘息',b.tool],['减弱动效 · 模拟',b.pressed]
  ],4))
  if(W===360&&H===640)write('overview',montage(W,H,[['常规 · 松手前',a.pressed],['减弱动效 · 松手前',b.pressed],
   ['等待 · 仍可取消',b.waiting],['中止 · 未扣次',b.cancelled],['完成 · 只扣一次',a.result]],5))
 }
 fs.writeFileSync(file('checks.json'),JSON.stringify({groups:rows.length,rows},null,2)+'\n')
 console.log(rows.length,'scenarios')
}
main().catch(e=>{console.error(e.message.slice(0,260),e.stack.split('\n').slice(-5));process.exitCode=1})
