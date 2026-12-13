'use strict'
const {k,im,img,canvas,label,rect,block,fade,ellipse,ink,cocoa,shade,put,center,nine,board,chip,icon,stand,props,clamp}=require('./common.cjs')
const {tile}=require('../../../shared/v0.0.1/clay.cjs')
const breath=require('./breath.js')
function timber(g,x,y,w,h,vert=false){
 g.save();g.translate(x,y)
 if(vert){g.translate(w,0);g.rotate(Math.PI/2);[w,h]=[h,w]}
 rect(g,0,0,w,h,0,'#f3bc87')
 g.globalAlpha=.58
 put(g,im.counter_top,0,0,w,h)
 g.restore()
}
function wall(g,o,lighting){
 const {W,H,s,hud,sy,shelfEnd,tray,trayH}=o
 timber(g,0,0,W,H,true)
 for(let x=0;x<W;x+=W/9){
 rect(g,x,0,W/9,H,0,fade(g,0,H,'#fdb87526','#d0946085','#ffc7851d'))
 rect(g,x,0,1.4*s,H,0,'#8e4a1e0e')
 }
 const glassStart=hud.y+hud.h*.35, glassEnd=sy-21*s
 rect(g,0,0,W,glassStart,0,fade(g,0,glassStart,'#b4683c44','#fff9c72a','#a3451f77'))
 // A glazed transom extends the shop above the playable area on tall phones.
 g.save()
 g.beginPath();g.rect(10*s,0,W-20*s,hud.y-17*s);g.clip()
 put(g,img.street,-W*.10,0,W*1.20)
 rect(g,0,0,W,hud.y,0,fade(g,0,hud.y,'#fbf3db4c','#fffce612','#4524132a'))
 // Night lighting belongs on the far side of the shop window.
 lighting?.transom?.(g,o,0,hud.y-17*s)
 for(const xi of [W*.315,W*.684])shade(g,2,1,()=>block(g,xi,0,7*s,hud.y,2,'wood',2,true))
 g.restore()
 put(g,im.counter,0,-8*s,W,14*s)
 const rimH=Math.round(16*s)
 put(g,im.counter,-1,hud.y-19*s,W+2,rimH)
 rect(g,0,hud.y-4*s,W,22*s,0,fade(g,hud.y-4*s,22*s,'#75361b5A','#c98b4100'))
 rect(g,1,glassEnd+5*s,W,shelfEnd-glassEnd+6*s,0,fade(g,glassEnd,shelfEnd-glassEnd,'#6f381aaa','#a6572566','#632a1c35'))
 rect(g,0,tray-8*s,W,trayH+o.bottom+8*s,0,fade(g,tray-8*s,trayH+o.bottom,'#7b391a80','#d1874177','#ffce8e55'))
}
function street(g,o,lighting){
 const {W,s,hud,work,sy,short,twin}=o
 const a=hud.y+hud.h*.35,b=sy-23*s
 const bh=b-a
 g.save();g.beginPath();g.rect(0,a,W,bh+4);g.clip()
 // The road sits behind the window; a truck only appears when its wheel line is visible.
 const horizon=work+(sy-work)*.396
 const lane=o.lanes[0],boxTop=lane.cy-lane.boxW*.45
 const bottom=twin?horizon:Math.min(horizon,boxTop-2*s)
 const vanW=(short?36:49)*s
 const distance=k.scaled(img.street,Math.round(W*(twin?.46:.64)))
 put(g,distance,0,bottom-.739*W,W)
 if(!twin)stand(g,'van_far',W*.802,bottom-4*s,vanW,vanW)
 rect(g,0,a,W,bh,0,fade(g,a,bh,'#fff4cd26','#ffefd81a',twin?'#ffeed697':'#fff6e340'))
 lighting?.street?.(g,o,a,b)
 g.restore()
 for(const [x,w] of [[-5,21],[W*.216,6],[W-16,23]]){
 shade(g,3,2,()=>block(g,x,a,w,bh,3,'wood',3,true),'#573a1955')
 }
 rect(g,0,a+4,W,13*s,0,fade(g,a,16*s,'#56310470','#ab885600'))
 block(g,0,b-6*s,W,22*s,3*s,'wood',5*s,true)
 if(!twin)stand(g,'flowers',W*.062,b-9*s,short?35:45*s,short?40:53*s)
 const leafW=W*.295
 shade(g,5*s,3*s,()=>put(g,img.leaves,-12*s,-5*s,leafW),'#70402049')
 shade(g,2,1,()=>put(g,img.vine,-17*s,a-17*s,65*s),'#57302228')
}
function track(g,o,l){
 const W=o.W,s=o.s,h=l.beltH,y=l.foot-h*.44
 const width=W-8*s,cap=h*.73,x=4*s
 const rail=canvas(width*3,h*3,(p,pic)=>{
 const left=Math.round(cap*3),a=[0,207,1522,1729],b=[0,left,pic.width-left,pic.width]
 for(let i=0;i<3;i++)p.drawImage(img.track,a[i],0,a[i+1]-a[i],292,b[i],0,b[i+1]-b[i],pic.height)
 })
 const hoodW=h*(o.twin?1.63:1.95)
 // The right edge crops the housing. The open side stays below the label.
 const hoodX=W-(o.twin?29:47)*s
 shade(g,2,1,()=>put(g,img.hood,hoodX,y+h*.71-hoodW*.89,hoodW),'#6c351854')
 shade(g,4*s,3*s,()=>put(g,rail,x,y,width,h),'#642f1480')
 icon(g,'arrow',W*.426,y+h*.7,h*.46,h*.4,1)
 // Open end with a recessed overflow slit and three red notches.
 const notch=x+h*.64
 rect(g,notch,y+h*.58,h*.53,h*.245,h*.096,'#456358')
 for(let i=0;i<3;i++){
 g.save();g.translate(notch+(.105+i*.156)*h,y+h*.692);g.rotate(.36)
 rect(g,-.046*h,-.089*h,.092*h,.174*h,.022*h,i===0?'#ff7e5a':'#ffda75')
 g.restore()
 }
}
function desk(g,o){
 const {W,s,tray,shelfEnd,deskH}=o
 const t=tray-19*s
 rect(g,0,shelfEnd,W,deskH,0,fade(g,shelfEnd,deskH,'#76331478','#a65d2100','#a65d2100'))
 shade(g,4*s,3*s,()=>put(g,im.counter,-1,t,W+2,27*s),'#52230b88')
}
function stationRects(o,kind){
 const {W,s,tray,shelfEnd,deskH}=o
 const h=Math.min(52*s,deskH-7),y=tray-5-h,w=W*450/1080
 const a=[]
 if(['both','scale'].includes(kind))a.push({name:'磅秤',id:'scale',rect:[W/18,y,w,h]})
 if(['both','bin'].includes(kind))a.push({name:'异常箱',id:'bin',rect:[W*570/1080,y,w,h]})
 return a
}
function station(g,o,kind){
 const {W,s,short,tray,deskH,shelfEnd}=o
 const y=tray-8*s
 const slots=stationRects(o,kind)
 if(kind==='none'||kind==='relax'){
 const limit=kind==='relax'?deskH-4:deskH+1.5*s
 stand(g,short?'small':'desk',W*.155,y,101*s,Math.min(limit,deskH+13*s))
 stand(g,'tape',W*.783,y,61*s,Math.min(55*s,deskH-12))
 stand(g,'stamp',W*.902,y+1,39*s,Math.min(59*s,deskH-11))
 }
 if(kind==='scale')stand(g,'small_left',W*.829,y,79*s,deskH-8)
 if(kind==='bin')stand(g,'avatar',W*.157,y,67*s,deskH-8)
 for(const slot of slots)require('../../../shared/v0.0.1/chapters.cjs').device(g,slot)
 return slots
}
function dock(g,o,status='normal'){
 const {W,H,tray,short,trayH,s,bottom}=o
 const off=short&&o.twin
 const y=tray+(off?4:6)*s,h=trayH-(off?8:13)*s,margin=(off?9:14)*s
 const space=10*s,w=(W-margin*2-space*2)/3
 board(g,4*s,tray,W-8*s,trayH-1,'cream',Math.min(23*s,trayH*.299),4*s,2*s)
 const cards=[]
 for(const [i,key] of props.entries()){
 const x=margin+(w+space)*i,cx=x+w*.5
 const state=Array.isArray(status)?status[i]:status
 const name=['喘息','清仓','帮手'][i]
 const active=state==='active',empty=state==='empty',hint=state==='hint'
 const amount=empty?0:[2,1,2][i]-(active&&i!==1?1:0)
 if(i===0&&active){
  breath.draw(g,{icon:img.breath,clay:breath.skin(tile)},[x,y,w,h],s,{seconds:8,amount})
  cards.push({id:key,name,rect:[x,y,w,h],amount,state})
  continue
 }
 const card=tile(empty?'grey':['sky','apricot','mint'][i],w,h,Math.min(18*s,h*.27))
 if(hint||active){
 g.save();g.beginPath();g.roundRect(x-1,y-1,w+2,h+2,h*.23);g.strokeStyle=hint?'#ffa210':'#167961';g.lineWidth=3;g.stroke();g.restore()
 }
 shade(g,2*s,2*s,()=>put(g,card,x,y,w,h),'#7134114e')
 const cy=y+h*.328,sz=off?25:Math.min(49*s,h*.555)
 g.save()
 if(empty)g.globalAlpha=.52
 icon(g,key,cx-(i===2&&active?8:off?4:1)*s,cy,sz*1.36,sz,1.7*s)
 g.restore()
 const t=active?(i===1?'选一列':'自动 4 件'):empty?name+'用尽':name
 const size=empty||active?Math.min(15.5*s,h*.275):Math.min(18*s,h*.287)
 label(g,t,cx,y+h*.762,size,'title',ink,'center',w-6)
 const d=Math.min(24*s,h*.38),bx=x+w-d*.53,by=y+d*.37
 if(active){
 const bw=d+12*s
 shade(g,1.6*s,1.1*s,()=>block(g,x+w-bw,by-d*.5,bw,d,d/2,'cream',2*s),'#64300966')
 label(g,amount+'次',x+w-bw*.5,by-.5*s,12.5*s,'heading',ink,'center',bw-3)
 }else{
 shade(g,1.5*s,1.3*s,()=>center(g,im.count,bx,by,d),'#64300977')
 label(g,String(amount),bx,by-.5*s,Math.max(12*s,d*.664),'score')
 }
 if(hint)icon(g,im.alert,x+11*s,y+12*s,18*s)
 cards.push({id:key,name,rect:[x,y,w,h],amount,state})
 }
 return cards
}
function guidePath(g,o,cells){
 const {W,s,lanes}=o,l=lanes[0]
 const x=l.positions[1]*W,y=l.cy
 const [a,b,w,h]=cells[0][2],tx=a+w*.52,ty=b+h*.57
 g.save();g.strokeStyle='#fff588';g.lineWidth=3;g.shadowColor='#fc8600';g.shadowBlur=4*s
 g.beginPath();g.roundRect(x-l.boxW*.555,y-l.boxW*.513,l.boxW*1.11,l.boxW*1.045,11*s);g.stroke()
 // Pass through the divider so that neither the moving label nor the column header is covered.
 g.strokeStyle='#fff6bf';g.lineCap='round';g.lineWidth=3*s;g.setLineDash([4*s,6*s])
 g.beginPath();g.moveTo(x-7*s,y+l.boxW*.47);g.bezierCurveTo(x-10*s,y+l.boxW*.91,W*.5,o.sy-22*s,W*.5,o.sy+20*s)
 g.bezierCurveTo(W*.5,ty,W*.44,ty,tx+10*s,ty);g.stroke()
 g.setLineDash([]);g.beginPath();g.moveTo(tx+18*s,ty-8*s);g.lineTo(tx+9*s,ty);g.lineTo(tx+18*s,ty+8*s);g.stroke();g.restore()
}
function guide(g,o,cells,part='all'){
 const {W,s,lanes,short}=o,l=lanes[0]
 const x=l.positions[1]*W,y=l.cy
 if(part==='all')guidePath(g,o,cells)
 if(part!=='note'){
  const gloveH=short?38:51*s
  icon(g,'hand',x+23*s,y+l.boxW*.375+gloveH*.397,gloveH,gloveH,2)
 }
 if(part==='hand')return
 const [bx,by,bw,bh]=cells[1][1]
 const cx=bx+bw*.5,cy=by+bh*.49
 const tw=Math.min(bw-5,151*s),th=short?55:65*s
 board(g,cx-tw/2,cy-th/2,tw,th,'paper',12,4,3)
 label(g,'教学中 · 已暂停',cx,cy-th*.24,12*s,'heading','#12624f','center',tw-6)
 label(g,'拖到「东区」',cx,cy+th*.127,17*s,'title',ink,'center',tw-6)
}
module.exports={wall,street,track,desk,station,dock,guide,guidePath}
