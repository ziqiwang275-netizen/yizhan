'use strict'
const assert=require('node:assert/strict')
const {load,frame,layouts,tracks,png}=require('./render.cjs')
const {rect,label,canvas}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const ink='#fafffc',mint='#93eccb',muted='#b5d4c8'
const text=(g,t,x,y,size,color=ink,side='left')=>label(g,t,x,y,size,size>15?'heading':'body',color,side)
function strip(file,title,detail,rows){
 const width=20+rows.reduce((sum,[c])=>sum+c.width+20,0)
 const height=120+Math.max(...rows.map(([c])=>c.height))
 const sheet=canvas(width,height,g=>{
   rect(g,0,0,width,height,0,'#14312c')
   text(g,'驿站不慌   /   '+title,20,30,22)
   text(g,detail,width-20,30,15,muted,'right')
   rect(g,20,55,width-40,1,0,'#42665e')
   g.imageSmoothingEnabled=false
   let x=20
   for(const [c,name,note] of rows){
     const a=text(g,name,x,79,17,mint)
     const b=text(g,note,x+c.width,79,14,muted,'right')
     assert(a+b+10<=c.width,'overlapping captions')
     g.drawImage(c,x,100);x+=c.width+20
   }
 })
 png(file,sheet)
 console.log(file+'.png',width,height)
}
async function main(){
 await load()
 const rush=layouts[tracks.rush.scene].map((o,i)=>{
   const {c,s,stats}=frame(o,'rush',1560)
   assert(s.alarm&&stats.tickets===1&&s.chain===3)
   return [c,['短屏','基准屏','宽屏','长屏'][i],o.W+' × '+o.H]
 })
 strip('overview','警报中的三连包','第 56 关    ·    同一时刻 1.56 秒    /    1×',rush)
 const options=[
   ['rush',1560,'三列连发',(_,stats)=>'合并计分  +'+stats.ticketSum],
   ['stop',6400,'喘息与急件',s=>'停带 '+Math.ceil(s.pauseLeft)+' 秒    ·    狂热 '+Math.ceil(s.flowLeft)+' 秒'],
   ['loss',1920,'急件超时',s=>'扣 '+s.events.at(-1).cost+' 分    ·    已爆仓'],
   ['wave',1890,'每日换波',s=>'第 '+s.wave+' 波    ·    高峰提速']
 ]
 const rows=options.map(([id,t,title,caption],i)=>{
   const {c,s,stats}=frame(layouts[tracks[id].scene][0],id,t)
   assert(c.width===360&&c.height===640)
   if(id==='loss')assert(s.failed&&s.events.at(-1).kind==='timeout')
   if(id==='wave')assert(s.boost)
   return [c,'0'+(i+1)+'   '+title,caption(s,stats)]
 })
 strip('story','高峰与计时','B04    ·    短屏原大    /    360 × 640',rows)
}
main().catch(e=>{console.error(e);process.exitCode=1})
