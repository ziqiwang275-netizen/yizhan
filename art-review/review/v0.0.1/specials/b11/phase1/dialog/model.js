'use strict'
;(function(root){
 const notes={board:'点右上角暂停，或试按左下角「喘息」',pause:'试按继续分拣，滑出松手可撤销',
  prop:'当前好评不足。点模拟视频，观察次数变化',waiting:'等待结果，尚未扣次。可点「中止模拟」',
  cancelled:'模拟已取消，仍可使用 2 次',done:'喘息已生效，本局次数由 2 变为 1'}
 const sheet=root.B11Sheet,enterMs=220
 // Source hit regions are fixed. Only repaint the inset button surface; the
 // surrounding wood, meter and neighboring tools stay at their original anchors.
 function boardPress(g,img,b,id,d,low){
  if(!d)return
  const pause=id==='pause',s=b.s
  let [x,y,w,h]=pause?b.pause:b.dock[0].rect
  if(pause){
   const edge=Math.min(37,Math.max(48,Math.round(b.hud.h*.61))*.65)
   x+=(w-edge)*.5;y+=(h-edge)*.5;w=h=edge
  }
  const r=pause?w*.39:Math.min(18*s,h*.27)
  g.save()
  if(!pause){
   // The counter is inventory, not a contact indicator. Leave the paper disk
   // and its number untouched, even where they overlap the top-right corner.
   const d=Math.min(24*s,h*.38)
   g.beginPath();g.rect(x-12,y-12,w+24,h+24)
   g.arc(x+w-.53*d,y+.37*d,d*.6,0,Math.PI*2)
   g.clip('evenodd')
  }
  g.beginPath()
  if(low){
   const inset=pause?1.6:2.1
   g.roundRect(x+inset,y+inset,w-2*inset,h-2*inset,r-inset*.6)
   g.lineWidth=2.35;g.strokeStyle='#174940';g.stroke()
  }else{
   g.roundRect(x,y,w,h,r);g.clip()
   const cx=x+w/2,cy=y+h/2
   g.fillStyle=pause?'#22574e':'#356779';g.globalAlpha=.56*d;g.fillRect(x,y,w,h);g.globalAlpha=1
   g.translate(cx,cy+1.7*s*d);g.scale(1-.012*d,1-.025*d);g.translate(-cx,-cy)
   g.drawImage(img,x*2,y*2,w*2,h*2,x,y,w,h)
  }
  g.restore()
 }
 root.B11Dialog=async function(data,win,load){
  const o=data.layouts.find(v=>v.id===win)
  const base=data.boards.challenge.find(v=>v.id===win)
  const im={}
  await Promise.all(Object.entries(data.imgs).filter(([k])=>!k.includes('_')||k.startsWith('secondary_')||k.endsWith('_'+win))
   .map(async([k,url])=>{im[k]=await load(url)}))
  const boardKeys=[{id:'pause',label:'暂停分拣',rect:base.pause},{id:'breath',label:'喘息救场',rect:base.dock[0].rect}]
  let phase='board',started=0,m=null,settled=true,note=notes.board,scene,live
  function go(next,ms,low){
   phase=next;started=ms;note=notes[phase]
   const open=phase==='pause'||phase==='prop'
   settled=!open||low
   scene=phase==='pause'?'challenge':'poor'
   live={stage:open?'open':phase,method:open?'':'video'}
   m=phase==='board'?null:sheet.model(o,data,scene,live)
  }
  function targets(){
   if(phase==='board')return boardKeys
   return m.targets.map(t=>({id:t.act,rect:t.rect,label:t.label,disabled:!settled||!t.enabled}))
  }
  function tick(ms,low){
   if(phase==='waiting'&&ms-started>=sheet.waitMs)go('done',ms,low)
   if(!settled&&(low||ms-started>=enterMs))settled=true
  }
  function confirm(id,ms,low){
   tick(ms,low)
   if(!targets().some(x=>x.id===id&&!x.disabled))return
   if(id==='pause')go('pause',ms,low)
   else if(id==='breath'||id==='again')go('prop',ms,low)
   else if(id==='video')go('waiting',ms,low)
   else if(id==='cancel'&&phase==='waiting')go('cancelled',ms,low)
   else{
    go('board',ms,low)
    note=({resume:'已恢复分拣，分数与时间保持不变',back:'去向为关卡列表，校样停在本局',
     retry:'去向为重开本关，校样停在本局',cancel:'已收起道具，未扣次数'})[id]
   }
  }
  function draw(g,ms,low,depths=new Map()){
   if(phase==='board'){
    const img=im['challenge_'+win]
    g.drawImage(img,0,0,o.W,o.H)
    for(const t of boardKeys)boardPress(g,img,base,t.id,depths.get(t.id),low)
    return
   }
   const elapsed=Math.max(0,ms-started)
   const age=live.stage==='open'&&settled?Math.max(enterMs,elapsed):elapsed
   sheet.render(g,im,o,data,scene,{...live,ms:age,low,depths})
  }
  function interrupt(ms,low){if(phase==='waiting')go('cancelled',ms,low)}
  const status=()=>({phase,note})
  return {targets,tick,confirm,draw,status,interrupt}
 }
})(globalThis)
