'use strict'
const {assert,local,prefix,proof,get,createCanvas,loadImage,layouts}=require('./common.cjs')
const {render,draw}=require('./samples.cjs'),kit=require(local(prefix('B01')+'foundation/source/kit.cjs'))
require('./gallery.js')
const q=StationGallery,d=get('delivery'),files={}
const cases=[
 ['upgrades','tasks','checkin','dailyBoard','mixed'],
 ['shelfGain','tasksGain','seventhGain','first','reveal'],
 ['full','tasksWait','seventh','outside','last'],
 ['poor','claimed','seventhDone','unplayed','open-w_fish']
]
function page(w,h,title,desc){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,w,h)
 const label=(t,x,y,size=19,color='#ffda8b',align='left')=>kit.label(g,t,x,y,size,'heading',color,align)
 label(title,24,37,26,'#f4fbf7');label(desc,w-24,37,18,'#ace9ce','right')
 return {g,c,label}
}
const paint=(n,i=0,scale=1)=>render(n,i,scale,draw.bind(q,n,i,files)).c
function board(o,i){
 const {c,g,label}=page(o.W*5+4*20+48,o.H+142,'驿站不慌   /   驿站经营','手机逻辑尺寸   '+o.W+' × '+o.H)
 for(const [j,n]of cases[i].entries()){
  const s=q.samples.find(t=>t.id===n),x=24+j*(o.W+20)
  label(draw.groupNames[s.group],x,89)
  label(s.title,x+o.W,89,16,'#ace9ce','right')
  g.drawImage(paint(n,i),x,116)
 }
 proof(o.id,c)
}
function parts(){
 const {c,g,label}=page(1248,604,'驿站不慌   /   设施与段位','原分件对照   ·   6 件设施   /   5 枚徽章')
 function list(items,y){
  const w=1200/items.length
  g.fillStyle='#8edbbd';g.fillRect(24,y,1200,148)
  for(const [i,item]of items.entries()){
   const f=d.inputs[item.id],img=files[f],x=24+w*(i+.5)
   assert(f&&img)
   g.drawImage(img,x-58,y+16,116,116)
   label(item.name,x,y+178,20,'#f4fbf7','center')
   label(img.width+' × '+img.height,x,y+208,16,'#ace9ce','center')
  }
 }
 list(q.D.facilities,82);list(q.D.tiers,331)
 label('白银与黄金仅在此核对，原榜单样例沿用既有分数与段位。',24,575,17,'#ace9ce')
 proof('parts',c)
}
function feedback(){
 const {c,g,label}=page(1548,906,'驿站不慌   /   操作与回执','360 × 640   ·   局部原大   ·   本地样例')
 const lines=[
  [['upgradesHold','货架按住'],['upgradesLow','低动效按住'],['shelfGain','扣款中'],['shelfAfter','升级后']],
  [['tasksHold','领取按住'],['tasksWait','等待到账'],['tasksGain','钞票到账中'],['tasksDone','已领取']],
  [['seventh','第七日可领'],['seventhWait','等待签到'],['seventhGain','好评到账中'],['seventhDone','已签满']]
 ]
 for(const [row,ids]of lines.entries())for(const [col,[n,t]]of ids.entries()){
  const x=24+380*col,y=86+[0,204,448][row],src=paint(n)
  label(t,x,y)
  const h=[135,176,63][row]
  g.drawImage(src,0,69,360,h,x,y+21,360,h)
  if(row===2)g.drawImage(src,0,379,360,183,x,y+88,360,183)
 }
 label('每行从左向右阅读。签到行上下对照余额与大奖区。标注为到账中的数字保留在计数过程。',24,862,18,'#ace9ce')
 proof('feedback',c)
}
async function main(){
 for(const f of Object.keys(d.assets))files[f]=await loadImage(local(f))
 layouts.forEach(board);parts();feedback()
}
main().catch(e=>{console.error(e);process.exitCode=1})
