'use strict'
// FLOW-01/02/03. Anchor every reading and touch target in phone coordinates.
// The artwork may compress, but hit testing always uses the fixed model.
;(function(root){
 const {min,max,PI,sin}=Math
 const unit=n=>min(1,max(0,n)),out=n=>1-(1-unit(n))**3
 const types={tutorial:'教学',normal:'普通',rush:'冲分',boss:'Boss'}
 const chips={tutorial:['#b5e1c8','#194d42'],normal:['#efdabb','#614027'],rush:['#ffbd8b','#742b1c'],boss:['#673447','#fff6df']}
 const ink='#35251f',wood='#694838',cool='#334955'
 function rect(g,x,y,w,h,r,color){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()
 }
 function icon(g,im,key,x,y,w,h=w){g.drawImage(im[key],x-w/2,y-h/2,w,h)}
 function sprite(g,im,o,key,x,y,w,h,depth=0){
  g.save()
  if(depth){
   const k=g.getTransform().a
   g.shadowColor='#351d1573';g.shadowBlur=k*2.2;g.shadowOffsetY=depth*k;g.shadowOffsetX=.35*k
  }
  g.drawImage(im[o.id],...im.atlas[o.id].rects[key],x,y,w,h)
  g.restore()
 }
 function type(g,word,x,cy,size,limit,ink,align='center',heavy=0){
  g.save()
  g.font=(heavy?800:700)+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
  g.textAlign=align;g.textBaseline='alphabetic';g.lineJoin='round'
  const m=g.measureText(word),base=cy+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  if(heavy){g.lineWidth=size*heavy;g.strokeStyle=ink;g.strokeText(word,x,base,limit)}
  g.fillStyle=ink;g.fillText(word,x,base,limit);g.restore()
  return m.width
 }
 function model(o,data,profile,n){
  const p=data.profiles[profile],page=p.pages[n-1],ch=data.chapters[n-1],last=data.chapters.length
  const targets=[
   {act:'prev',label:'上一章',rect:o.prev,enabled:n>1},
   {act:'next',label:'下一章',rect:o.next,enabled:n<last}
  ]
  const cards=page.cards.map((st,i)=>{
   const lv=ch.levels[i],wide=i===page.cards.length-1&&page.cards.length%2===1
   const rect=wide?o.wide:o.positions[i],act='lv'+lv.id
   const reason=st.state==='chapter'?'本章还差 '+page.gap+' 星章':st.state==='level'?'先通过第 '+(lv.id-1)+' 关':
    st.state==='passed'?st.grade+' 级，'+st.stars+' 星':'当前关'
   const label='第 '+lv.id+' 关，'+(wide?'终极总 Boss':types[lv.type])+'，'+lv.duration+' 秒，目标 '+lv.targetScore+'，'+reason
   targets.push({act,rect,enabled:st.enabled,label})
   return {...st,...lv,wide,act,rect}
  })
  targets.push({act:'back',label:'返回主界面',rect:o.back,enabled:true})
  return {p,page,ch,cards,targets}
 }
 function push(g,o,target,live){
  const [x,y,w,h]=target.rect,depth=target.enabled&&live.press===target.act?unit(live.push||0):0
  const d=live.low?0:depth
  g.save()
  g.translate(x+w/2,y+h/2+d*1.74*o.s)
  g.scale((1-d*.012)*o.s,(1-d*.025)*o.s)
  g.translate(-w/(2*o.s),-h/(2*o.s))
  return depth
 }
 function release(g,w,h,depth,live){
  if(depth&&live.low){
   g.strokeStyle='#155850';g.lineWidth=2.5
   g.beginPath();g.roundRect(2,2,w-4,h-5,11);g.stroke()
  }
  g.restore()
 }
 function grade(g,im,grade,stars,x,top,bottom,diameter,d){
  // Independent inputs. No letter-to-star conversion in the renderer.
  icon(g,im,grade,x,top,diameter)
  for(let i=0;i<3;i++)icon(g,im,i<stars?'full':'empty',x+(i-1)*(d+.45),bottom,d)
 }
 function ticket(g,im,o,item,live){
  const {state,wide,id,act,enabled,rect:area}=item
  const w=area[2]/o.s,h=area[3]/o.s,face=h-4.4,depth=push(g,o,item,live)
  const seam=w-(wide?77:60),cx=(w+seam)/2
  const locked=!enabled,current=state==='current',tag=types[item.type]
  const active=live.notice===act&&enabled&&(live.noticeMs||0)<1400
  const y=face*.255,mid=face*.552,foot=face*.801
  const dark=locked?cool:ink,soft=locked?'#3c545b':wood
  sprite(g,im,o,(wide?'wide_':'')+(state==='unpassed'?'passed':state),0,0,w,h,locked?.7:1.8-depth)
  let numberWidth,targetWidth
  if(wide){
   const crown=min(face*.72,57)
   icon(g,im,'crown',37,face*.47,crown)
   numberWidth=type(g,'99',94,face*.47,35,51,dark,'center',.034)
   type(g,'终极总 Boss',137,face*.27,17.5,112,dark,'left',.012)
   icon(g,im,'clock',144,face*.56,15.5)
   type(g,item.duration+' 秒',156,face*.56,13.5,82,soft,'left')
   targetWidth=type(g,'目标 '+item.targetScore,136,face*.8,15,109,dark,'left')
  }else{
   const size=min(30,h*.35)
   numberWidth=type(g,String(id),28,y,size,40,dark,'center',.042)
   const [bg,fg]=locked?['#b0c6ca','#293e46']:chips[item.type]
   const th=min(21,h*.254)
   rect(g,51,y-th/2,40,th,6,bg)
   type(g,tag,71,y,12.5,36,fg)
   icon(g,im,'clock',20,mid,15.5)
   type(g,item.duration+' 秒',32,mid,13,58,soft,'left')
   targetWidth=type(g,'目标 '+item.targetScore,12,foot,14,84,dark,'left')
  }
  const top=face*.334,bottom=face*.772
  if(state==='passed'){
   grade(g,im,item.grade,item.stars,cx,top,bottom,min(face*.49,wide?41:37),wide?19:16.6)
  }else if(state==='unpassed'){
   // Standalone proof of the unpassed slip only. No such record is persisted.
   type(g,'未过',cx,top,15,48,wood)
   for(let i=0;i<3;i++)icon(g,im,'empty',cx+(i-1)*17.05,bottom,16.6)
  }else if(current){
   const size=min(face*.555,wide?45:39)
   icon(g,im,'flag',cx,top,size)
   type(g,'当前',cx,bottom,14,48,'#813315','center',.018)
  }else{
   icon(g,im,'lock',cx,top,min(32,face*.44))
   type(g,state==='chapter'?'本章未开':'先过'+(id-1)+'关',cx,bottom,12,55,cool)
  }
  if(active){
   const ms=live.noticeMs||0,alpha=1-unit((ms-970)/365)
   g.save();g.globalAlpha*=alpha
   g.beginPath();g.roundRect(2.3,2.4,w-4.6,h-8.6,10)
   g.lineWidth=2.8;g.strokeStyle='#12624f';g.stroke()
   g.restore()
  }
  release(g,w,h,depth,live)
  return {id,numberWidth,targetWidth,wide,stub:cx,seam,y,mid,foot}
 }
 function control(g,im,o,b,live){
  const w=b.rect[2]/o.s,h=b.rect[3]/o.s,back=b.act==='back'
  const depth=push(g,o,b,live)
  sprite(g,im,o,b.enabled?(back?'back':'nav'):'off',0,0,w,h,b.enabled?1.5-depth:0)
  if(back){
   icon(g,im,'back',20,h/2-2,19)
   type(g,'返回首页',w*.58,h/2-2,16.5,78,'#213f36','center',.018)
  }else{
   if(!b.enabled)g.globalAlpha=.34
   icon(g,im,b.act,w/2,h/2-(b.enabled?2:1),25)
  }
  release(g,w,h,depth,live)
 }
 function title(g,im,o,m,turn){
  const {p,ch}=m,[x,y,W,H]=o.title,w=W/o.s,h=H/o.s
  g.save();g.translate(x+W/2,y);g.scale(o.s,o.s*(1-turn*.071))
  g.translate(-w/2,0)
  sprite(g,im,o,'station',0,0,w,h,1.8)
  icon(g,im,ch.theme,35,h*.46,45)
  const heading='第 '+ch.n+' 章 · '+ch.name
  const width=type(g,heading,58,h*.316,16.4,w-71,ink,'left',.021)
  type(g,ch.topic,58,h*.675,13.4,64,wood,'left')
  rect(g,124,h*.675-10,w-142,20,10,'#ecd3a6')
  icon(g,im,'full',137,h*.675,18.5)
  type(g,'星章 '+p.total,149,h*.675,12.6,w-172,ink,'left')
  g.restore()
  return width
 }
 function note(g,im,o,m,live){
  const {ch,page,cards}=m,[x,y,W,H]=o.status,w=W/o.s,h=H/o.s
  const action=live.notice,b=action&&m.targets.find(q=>q.act===action&&q.enabled)
  const t=live.noticeMs||0,show=b&&t<1400
  const prev=page.open&&cards.every(c=>!c.enabled)
  g.save();g.translate(x,y);g.scale(o.s,o.s)
  sprite(g,im,o,'status',0,0,w,h,1.2)
  if(show){
   const iconSize=live.low?25:25*(1+.115*sin(PI*unit(t/170)))
   icon(g,im,'check',24,h*.46,iconSize)
   const message=action==='back'?'返回主界面':'已选第 '+action.slice(2)+' 关'
   type(g,message,42,h*.46,16,w-52,'#135345','left')
  }else if(!page.open||prev){
   const reason=!page.open?'还差 '+page.gap+' 星章':'请先通过第 '+(cards[0].id-1)+' 关'
   const hint=!page.open?'本章需累计 '+ch.need+' 星章':'本章星章已达标'
   icon(g,im,'lock',24,h*.46,26)
   type(g,reason,45,14,15.2,w-53,'#892f1d','left')
   type(g,hint,45,33,12.5,w-53,wood,'left')
  }else{
   type(g,'本章进度',14,15,14,86,ink,'left')
   type(g,page.passed+' / '+cards.length,w-15,15,16,80,'#155541','right',.015)
   const pitch=(w-25)/cards.length
   for(let i=0;i<cards.length;i++){
    const x=14+i*pitch,done=cards[i].state==='passed'
    rect(g,x,28,pitch-3,8,3,done?'#12634f':'#bc986f')
    rect(g,x+.8,29,pitch-4.6,5.6,2.5,done?'#43b286':'#e7d1ae')
   }
  }
  g.restore()
  return show?action:null
 }
 function render(g,im,o,data,profile,n,live={},hide={}){
  const m=model(o,data,profile,n),{W,H,s}=o
  const {page,ch,cards,targets}=m
  const turn=!live.low&&live.from&&live.from!==n&&live.pageMs>=0?1-out(live.pageMs/220):0
  const direction=live.from<n?1:-1
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(im[ch.theme+'_'+o.id],0,0,W,H)
  const titleWidth=hide.title?0:title(g,im,o,m,turn)
  if(!hide.controls)for(const b of [targets[0],targets[1],targets.at(-1)])control(g,im,o,b,live)
  const feedback=hide.status?null:note(g,im,o,m,live)
  const boxes=[]
  if(!hide.cards)for(const item of cards){
   g.save()
   if(turn){
    const fraction=1-unit(live.pageMs/220)
    const k=turn*(1-.3*(item.id%2))
    g.translate(3.8*direction*s*k,0)
    g.globalAlpha*=1-.16*fraction*fraction
   }
   boxes.push(ticket(g,im,o,item,live))
   g.restore()
  }
  g.restore()
  return {chapter:n,profile,theme:ch.theme,open:page.open,gap:page.gap,feedback,targets,boxes,titleWidth}
 }
 const api={render,model,ticket,grade,types}
 root.ChapterArt=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

