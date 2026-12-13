'use strict'
// B11 · Home. Reuse HomePress' contact deformation. Only the texture adapter and
// surface response are specific to the B13 parts. No cached full-screen front.
globalThis.B11Home=async function(data,win,load){
 const o=data.windows[win]
 if(!o)throw Error('Missing home layout '+win)
 const {width:W,targets,parts}=o,s=W/360
 const dog={},images={},route={challenge:'进入选关',daily:'打开今日榜',relax:'直接进入解压'}
 const modes={challenge:parts.challenge,daily:parts.dailyRank,relax:parts.relax}
 const urls=new Set(Object.values(parts).flat().map(p=>p.url))
 await Promise.all([...Object.entries(data.actors).map(async([id,f])=>{dog[id]=await load(f)}),
   ...Array.from(urls,async f=>{images[f]=await load(f)})])
 let mode='challenge',since=-Infinity,note='点选模式，再按开始分拣'
 const front=parts.front.filter(p=>!['modes','navigation'].includes(p.key))
 const cards=parts.front.filter(p=>!front.includes(p)).concat(parts.alerts)
 function confirm(id,ms,low){
  const target=targets.find(t=>t.id===id)
  if(!target)return
  if(modes[id]){
   if(mode!==id)since=low?-Infinity:ms
   mode=id
  }
  note=(modes[id]||id==='start')?target.name+' · '+route[mode]:'打开'+target.name
 }
 // The depressed clay receives an inner bevel. The navigation icons have no
 // physical backing, so compress their contact shadows instead of inventing a tile.
 function surround(g,index,depth,low){
  const [x,y,w,h]=targets[index].rect
  g.save()
  if(index>=4&&!low){
   g.beginPath()
   g.ellipse(x+w/2,y+h*.705,w*(.30-.035*depth),h*.039,0,0,2*Math.PI)
   g.fillStyle='rgba(103,52,19,'+(.25*depth)+')';g.fill()
  }else{
   const main=index===3,nav=index>=4
   const pad=nav?2*s:main?4*s:2.6*s
   const left=x+pad,top=y+pad
   const height=nav?h*.71-pad:(h-2*pad-(main?3*s:0))
   g.beginPath();g.roundRect(left,top,w-2*pad,height,main?height/2:nav?11*s:16*s)
   if(low){
    g.strokeStyle='#1c5047';g.lineWidth=2.5*s
   }else{
    const bevel=g.createLinearGradient(0,top,0,top+height)
    bevel.addColorStop(0,'rgba(98,49,21,.44)')
    bevel.addColorStop(.54,'rgba(98,49,21,.17)')
    bevel.addColorStop(1,'rgba(255,244,177,.64)')
    g.strokeStyle=bevel;g.lineWidth=2.1*s;g.globalAlpha=depth
   }
   g.stroke()
  }
  g.restore()
 }
 function draw(g,ms,low,depths=new Map()){
  const seconds=low?0:ms/1000
  function paint(list,src=null,dx=0,dy=0){
   for(const {src:[sx,sy],dest:[x,y,w,h],url} of list){
    const [a,b,c,d]=src||[x,y,w,h],left=Math.max(x,a),top=Math.max(y,b)
    const width=Math.min(x+w,a+c)-left,height=Math.min(y+h,b+d)-top
    if(width>0&&height>0)g.drawImage(images[url],sx+left-x,sy+top-y,width,height,left/2+dx,top/2+dy,width/2,height/2)
   }
  }
  paint(parts.back)
  const [x,y,w,h]=o.frames.leaf.rect,px=x+w*.08,py=y+h*.08
  g.save();g.translate(px,py);g.rotate(1.7*Math.PI/180*Math.sin(2*Math.PI*seconds/5.4))
  paint(parts.leaf,null,-px,-py);g.restore()
  globalThis.AchaiIdle.draw(g,dog,...o.actor,seconds,low)
  paint(front);paint(parts.normal)
  const [mark,caption]=modes[mode]
  paint([caption])
  const hold=low?0:(1-Math.min(1,Math.max(0,(ms-since)/98)))**3
  function badge(src){
   // A single badge seats at its final destination. No faded second label or check.
   if(!hold){paint([mark],src);return}
   const [x,y,w,h]=mark.dest,cx=(x+w/2)/2,cy=(y+h/2)/2
   g.save();g.translate(cx,cy);g.scale(1-.22*hold,1-.22*hold)
   g.translate(-cx,-cy);g.globalAlpha=1-.35*hold;paint([mark],src);g.restore()
  }
  const active=new Map([...depths].filter(([id,v])=>v>0&&targets.some(t=>t.id===id)))
  const moving=low?new Map():active
  const ids=targets.map(t=>t.id)
  const moved=ids.filter(id=>id!=='start'&&moving.has(id))
  let next=0
  function blit(image,...args){
   if(image===parts.start){
    paint(parts.start)
    if(moving.has('start'))surround(g,3,moving.get('start'),false)
    return
   }
   const src=args.length===8?args.slice(0,4):null
   if(src){
    const id=moved[next++],i=ids.indexOf(id)
    if(i>=4)surround(g,i,moving.get(id),false)
    paint(cards,src);badge(src)
    if(i<3)surround(g,i,moving.get(id),false)
   }else{paint(cards);badge(null)}
  }
  const proxy=new Proxy(g,{get(ctx,key){
   if(key==='drawImage')return blit
   const v=ctx[key];return typeof v==='function'?v.bind(ctx):v
  }})
  // Draw behind the unattached icons so the small red reminders stay intact.
  if(low)for(const id of active.keys())if(ids.indexOf(id)>=4)surround(g,ids.indexOf(id),1,true)
  globalThis.HomePress.draw(proxy,o,cards,parts.start,moving,false)
  if(low)for(const id of active.keys())if(ids.indexOf(id)<4)surround(g,ids.indexOf(id),1,true)
 }
 return {
  targets:()=>targets.map(({id,name,rect})=>({id,label:name,rect,...(modes[id]?{selected:mode===id}:{})})),
  status:()=>({phase:mode,note}),confirm,draw
 }
}
