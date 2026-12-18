'use strict'
// node <本目录>/build.cjs <sample.cjs 临时目录>
// 同帧对照。项目内仅输出独立评审画布；原画幅及验证用中间图均保存在临时目录。
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const frame=require(path.resolve('assets/resources/clay/frames.json'))
const molds=require('./parts.cjs')
const src=process.argv[2],out=__dirname,images={},ink='#432715',pine='#104f41',paper='#fff7df'
const sizes=['360x640','390x845','430x932','360x840']
const canvas=(w,h,fn)=>{const a=createCanvas(w,h),c=a.getContext('2d');c.imageSmoothingQuality='high';if(fn)fn(c);return a}
const save=(dir,name,im)=>fs.writeFileSync(path.join(dir,name+'.png'),im.toBuffer('image/png'))
const rect=(c,x,y,w,h,r,col)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()}
function fit(c,name,x,y,w,h=w,angle=0){
 const q=images[name],k=Math.min(w/q.width,h/q.height)
 c.save();c.translate(x,y);c.rotate(angle);c.drawImage(q,-q.width*k/2,-q.height*k/2,q.width*k,q.height*k);c.restore()
}
function relief(c,f,d=2){
 c.save();c.shadowColor='#52230655';c.shadowOffsetY=d;c.shadowBlur=d*1.25;f();c.restore()
}
function plate(c,x,y,w,h,key='cream'){
 // 与游戏九宫格同一套陶片，四角按短边约束。
 const p=images[key],a=p.width,b=p.height,l=Math.round(Math.min(a,b)*.36),t=Math.round(b*.38)
 const r=Math.min(h*.37,w*.3,16)
 for(const [u,s,dx,dw] of [[0,l,x,r],[l,a-2*l,x+r,w-r*2],[a-l,l,x+w-r,r]])
 for(const [v,z,dy,dh] of [[0,t,y,r],[t,b-2*t,y+r,h-2*r],[b-t,t,y+h-r,r]])
 c.drawImage(p,u,v,s,z,dx,dy,dw+.16,dh+.16)
}
// 项目子集字体缺字会留空，离线导出时对照 TTF 的 BMP 字符映射。
const fontMap=key=>{
 const raw=fs.readFileSync('assets/resources/clay/'+key+'.ttf')
 const u=i=>raw.readUInt16BE(i),long=i=>raw.readUInt32BE(i)
 for(let i=12;i<12+u(4)*16;i+=16){
  if(raw.toString('ascii',i,i+4)!=='cmap')continue
  const root=long(i+8)
  for(let p=root+4;p<root+4+8*u(root+2);p+=8){
   const a=root+long(p+4)
   if(u(a)!==4)continue
   const count=u(a+6)/2,seen=new Set()
   for(let j=0;j<count;j++){
    const b=a+16+count*2+j*2,start=u(b),end=u(a+14+j*2),rd=b+4*count,offset=u(rd)
    for(let t=start;t<=end;t++){
     const glyph=offset?u(rd+offset+2*(t-start)):t
     if((!offset||glyph)&&((glyph+u(b+2*count))&65535))seen.add(String.fromCharCode(t))
    }
   }
   return seen
  }
 }
 throw Error('没有找到字体映射 '+key)
}
const covers={Round:fontMap('round'),Digits:fontMap('score')}
let active=null,small=100
function text(c,str,x,y,size,color=ink,max=1e4,font='Round',align='center'){
 str=String(str)
 const family=font==='heading'?'bold @px "Hiragino Sans GB","PingFang SC",sans-serif':'@px '+font
 const set=n=>{c.font=family.replace('@',n)}
 set(size)
 const s=Math.min(size,max*size/Math.max(c.measureText(str).width,.1))
 set(s)
 c.textBaseline='middle';c.textAlign=align;c.fillStyle=color
 if(active){
   for(const ch of str)assert(covers[font].has(ch),'缺字 '+font+' '+ch+' '+str)
   assert(s>=11.95,active.key+' '+str+' '+s)
   assert(!/[一-龥]/.test(str)||active.lang==='zh',str)
   const len=c.measureText(str).width,left=x-(align==='center'?len/2:align==='left'?0:len)
   assert(left>=0&&left+len<=active.w&&y>s/2&&y+s/2<active.h)
   small=Math.min(small,s)
 }
 c.fillText(str,x,y)
}
function perforate(c,x,y,h){
 c.save();c.strokeStyle='#ae764899';c.lineWidth=1.2;c.beginPath();c.setLineDash([2,2.5]);c.moveTo(x,y-h/2);c.lineTo(x,y+h/2);c.stroke();c.restore()
}
const warm='#73371f',wine='#902d20',mint='#dcffdc'
const left=(c,v,x,y,s,color,max)=>text(c,v,x,y,s,color,max,'Round','left')
function outline(c,x,y,w,h,r,col,thick=1.5){
 c.beginPath();c.roundRect(x,y,w,h,r);c.lineWidth=thick;c.strokeStyle=col;c.stroke()
}
function disk(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()}
function keycap(c,x,y,w,h,col='cream'){
 relief(c,()=>plate(c,x,y,w,h,col),3)
}
function bevel(c,x,y,w,h,r,colors){
 const g=c.createLinearGradient(x,y,x+w*.12,y+h)
 colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a))
 rect(c,x,y+1.6,w,h-1.6,r,'#49220d77')
 rect(c,x,y,w,h-2.5,r,g)
 outline(c,x+1.3,y+1,w-2.6,h-5,r-1,'#ffffeb88',1)
}
function chip(c,x,y,w,h,str,bg=pine,fg=paper,s=14){
 rect(c,x-w/2,y-h/2,w,h,Math.min(h/2,8),bg)
 text(c,str,x,y,s,fg,w-6)
}
async function init(){
 for(const [name,key] of [['Round','round'],['Digits','score']])assert(GlobalFonts.registerFromPath('assets/resources/clay/'+key+'.ttf',name))
 for(const [group,list] of Object.entries({
   common:'cream coral mint teal sky apricot shelf clear flame clock breath cup helper rack_check rack_rivet cash star heart upgrade book play next back',
   tickets:'video crown sweep reset stop retry flag'
 })){
   const tex=await loadImage(atlasPath(group))
   for(const key of list.split(' ')){
    const [x,y,w,h]=frame[group][key]
    images[key]=canvas(w,h,c=>c.drawImage(tex,x,y,w,h,0,0,w,h))
   }
 }
 for(const [key,make]of Object.entries(molds))images[key]=make()
}
const right=(c,v,x,y,s,col,max,font='Round')=>text(c,v,x,y,s,col,max,font,'right')
function dash(c,x,y,w,col='#b37b46'){
 c.save();c.setLineDash([3,3]);c.strokeStyle=col;c.lineWidth=1
 c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke();c.restore()
}
function button(c,area,word,icon,style='cream',small=false){
 const [x,y,w,h,disabled]=area,cx=x+w/2,cy=y+h/2-1
 const size=Math.min(h*.53,27)
 if(disabled){
   rect(c,x+1,y+2,w-2,h-4,13,'#e9d7b4')
   outline(c,x+1,y+2,w-2,h-4,13,'#cfb98f',1)
 }else if(style==='coral'){
   relief(c,()=>rect(c,x,y+.5,w,h-1,h/2,'#be7040'),2)
   rect(c,x,y,w,h-2,h/2,'#ffe099')
   const gradient=c.createLinearGradient(0,y+4,0,y+h-5)
   for(const [o,v]of [[0,'#ffb57c'],[.12,'#ff9460'],[.78,'#fc7346'],[1,'#d95126']])gradient.addColorStop(o,v)
   rect(c,x+4,y+3.5,w-8,h-9,h/2,gradient)
 }else if(style==='quiet'){
   rect(c,x+1,y+3,w-2,h-7,12,'#f6e6c8')
   outline(c,x+1,y+3,w-2,h-7,12,'#d2ae79',1.2)
 }else keycap(c,x,y,w,h,style)
 if(icon){
   const ix=x+(small?19:26)
   if(style==='coral'&&!disabled&&['play','retry','next'].includes(icon)){
     disk(c,ix,cy,Math.min(15,h*.295),'#763019')
     if(icon==='retry'){
       c.save();c.strokeStyle=paper;c.lineWidth=2.2;c.lineCap='round'
       c.beginPath();c.arc(ix,cy,6.6,-2.48,2.82);c.stroke()
       c.beginPath();c.moveTo(ix-5,cy-9);c.lineTo(ix-8,cy-3);c.lineTo(ix-2,cy-3);c.stroke();c.restore()
     }else fit(c,'play',ix+1,cy,h*.316)
   }else fit(c,icon,ix,cy,small?21:size)
 }
 const inset=icon?(small?36:48):10
 text(c,word,cx+(inset-10)/2,cy,small?16:style==='coral'?20:17,disabled?'#705137':style==='quiet'?warm:ink,w-inset-10)
}
function toggle(c,box,label,open){
 const [x,y,w,h]=box,cy=y+21
 rect(c,x,y+3,w,36,18,open?'#c1dcc2':'#e0ead1')
 outline(c,x+1,y+3,w-2,36,18,'#91b89b',1)
 text(c,label,x+w/2-10,cy,16,pine,w-45)
 const mx=x+w-27,dir=open?-1:1
 c.lineJoin=c.lineCap='round';c.lineWidth=2.4;c.strokeStyle=pine
 c.beginPath();c.moveTo(mx-4,cy-dir*1.5);c.lineTo(mx,cy+dir*2.5);c.lineTo(mx+4,cy-dir*1.5);c.stroke()
}
function actions(m){
 const groups=new Map()
 for(const [k,word] of m.labels){
   if(k==='copy'||['dailySettle','settle','relaxSettle'].includes(k))continue
   if(!groups.has(k))groups.set(k,[])
   groups.get(k).push(word)
 }
 assert.equal(groups.size,m.buttons.length,m.key)
 return Array.from(groups.entries(),([k,a],i)=>({k,box:m.buttons[i],a}))
}
function resultActions(c,m){
 const list=actions(m)
 for(const {k,box,a}of list){
  let [x,y,w,h]=box
  if(k==='detail')toggle(c,box,a[0],m.detail)
  else if(k==='up'){
    keycap(c,x,y,w,h,'mint')
    fit(c,'upgrade',x+21,y+h*.5,27)
    text(c,a[0],x+w/2+13,y+h*.28,16,ink,w-41)
    text(c,a[1],x+w/2+13,y+h*.697,13,pine,w-41)
  }else if(k==='video')button(c,box,a[0],'video','mint',true)
  else{
    const primary=['next','again','board'].includes(k)&&w>m.w*.7&&y<m.buttons.at(-2)[1]
    const icon=({next:'play',again:'retry',levels:'back',home:'back',board:'crown'})[k]
    button(c,box,a[0],icon,primary?'coral':'cream',w<m.w*.6)
  }
 }
}
function cut(c,x,y,w){
 dash(c,x+11,y,w-22)
 for(const sx of [x,x+w])disk(c,sx,y,5,'#165348')
}
function credit(c,m,words,top,bottom){
 const {w}=m,b=w-54,h=bottom-top
 cut(c,14,top-4,w-28)
 if(!words.length)return
 const x=27,n=words.length-1,dy=(h-4)/n
 assert(n>0&&dy>15,m.key+' '+dy)
 rect(c,x,top,b,h,10,'#ffdf99')
 const first=top+2+dy/2
 const span=b*.48
 fit(c,'cash',x+18,first,Math.min(26,dy+3))
 left(c,words[0],x+35,first,m.short?16:19,pine,span-30)
 right(c,words[1],w-x-10,first,m.short?14:16,warm,b-span-16)
 for(const [i,word]of words.slice(2).entries()){
   const cy=first+dy*(i+1)
   if(!i&&dy>23)dash(c,x+9,cy-dy/2,b-18,'#d89c55')
   text(c,word,w/2,cy,m.short?14:15,i?wine:ink,b-14)
 }
}
function stats(c,m,words,y,end){
 const {w}=m,step=(w-54)/3,h=end-y
 const keys=m.mode==='daily'?['clock','crown','star']:['shelf','clear','flame']
 for(const [i,k]of keys.entries()){
   const cx=w/2+step*(i-1),x=cx-step/2+2.5,fw=step-5
   rect(c,x,y,fw,h,12,'#f6e4be')
   rect(c,x+1,y+1,fw-2,h-4,11,'#fff8e7')
   const size=Math.min(52,h*.355),tiny=h<100
   relief(c,()=>fit(c,k,cx,y+h*.255,size),2.5)
   text(c,words[i*2],cx,y+h*.537,tiny?14:16,'#674431',fw-6)
   const v=words[i*2+1]
   text(c,v,cx,y+h*.774,tiny?20:25,pine,fw-8,/^\d+$/.test(v)?'Digits':'Round')
 }
}
function details(c,m,words,y,end){
 const {w}=m,rows=m.mode==='daily'?5:6,h=(end-y)/rows
 assert(words.length===4*rows||words.length===4*rows-1)
 const leftGap=29,span=(w-2*leftGap-14)/2
 for(let i=0;i<rows;i++){
   const cy=y+(i+.5)*h
   if(i%2===0)rect(c,24,cy-h/2,w-48,h,5,'#f5e3c1')
   for(const j of [0,1]){
     const x=leftGap+(span+14)*j
     const [a,b]=words.slice(i*4+2*j)
     if(!b){text(c,a,x+span/2,cy,14,pine,span);continue}
     const pt=Math.min(16,h*.81)
     c.font=pt+'px Round'
     const vb=Math.min(span*.545,c.measureText(b).width+1)
     left(c,a,x,cy,pt,'#5c402b',span-vb-3)
     right(c,b,x+span,cy,pt,pine,vb)
   }
 }
 perforate(c,w/2,(end+y)/2,end-y)
}
function result(c,m){
 const {mode,w,nav,key,detail,buttons}=m
 const daily=mode==='daily',rest=mode==='relax',bad=['overflow','time','burst'].includes(key)
 const t=Math.max(0,Math.min(1,(m.bottom-8-nav-538)/170)),wide=Math.max(0,Math.min(1,(m.bottom-8-nav-708)/81))
 const start=nav+103+54*t+26*wide+(rest?28+30*t:0),bottom=buttons[0][1]-11,ty=buttons.at(-1)[1]
 const words=m.labels.filter(x=>x[0]===m.labels[0][0]).slice(daily||rest?4:3)
 const receipt=words.filter(a=>a[2]>ty+41).map(a=>a[1])
 const body=words.filter(a=>a[2]<ty).map(a=>a[1])
 const hint=body.shift(),panelH=bottom-start
 keycap(c,14,start,w-28,panelH)
 let badge=bad?key==='time'?'clock':'overflow':key==='gate'?'star':daily?'crown':rest?'cup':'medal'
 const titleH=m.short?(detail?28:35):47,head=start+(m.short&&detail?5:8)
 const fill=bad?'#9f3926':key==='gate'?'#85431c':daily?'#1e5871':pine
 rect(c,25,head,w-50,titleH,12,fill)
 const badgeSz=titleH+3
 relief(c,()=>fit(c,badge,33+badgeSz/2,head+titleH*.47,badgeSz),3)
 const width=w-69-badgeSz
 text(c,hint,(w+badgeSz+5)/2,head+titleH*.5,m.short?16:19,paper,width)
 let y=head+titleH+(detail?3:5)
 if(daily){
  const lineH=m.short?18:23
  text(c,body.shift(),w/2,y+lineH*.4,m.short?14:16,warm,w-56)
  y+=lineH
  if(detail){text(c,body.shift(),w/2,y+lineH*.4,14,warm,w-56);y+=lineH}
 }else if(detail){
  const h=m.short?17:26
  if(rest)text(c,body.shift(),w/2,y+h*.4,15,pine,w-60)
  else for(let i=0;i<3;i++)text(c,body.shift(),w/2+(i-1)*(w-51)/3,y+h*.4,m.short?14:15,warm,(w-62)/3)
  y+=h
 }
 if(detail)details(c,m,body,y,ty-4)
 else{assert.equal(body.length,6,key);stats(c,m,body,y+2,ty-5)}
 if(!rest)credit(c,m,receipt,ty+51,bottom-9)
 resultActions(c,m)
}

function dialog(c,m){
 const {kind,key,w,buttons,short}=m,rev=kind==='reviveOverlay',pause=kind==='pauseOverlay'
 const [x,y,b,bh]=buttons[0],ctr=w/2
 const info=rev?(short?136:160):pause?58:88,base=y-info-18
 const top=base-(short?88:103),bt=buttons.at(-1)[1]+bh+(short?26:26)
 const list=m.labels.filter(a=>a[0]==='copy').map(a=>a[1])
 const [title,sub,action]=list
 const badge=rev?'buoy':pause?'pause':key==='clear'?'clear':key==='helper'?'helper':'breath'
 const brand=rev?'#9f3825':pause?pine:'#185b71',pale=rev?'#ffdcc1':pause?'#d8eed7':'#d6ebef'
 const stripe=rev?'#f07840':pause?'#2a9276':'#549fbd'
 const hh=base-top-12
 relief(c,()=>rect(c,22,top,w-44,bt-top,22,'#754121'),7)
 plate(c,22,top,w-44,bt-top,'cream')
 rect(c,27,top+4,w-54,hh,15,stripe)
 rect(c,27,top+7,w-54,hh-3,15,brand)
 const bx=x+(short?28:34),by=top+hh*.5+4,r=short?32:38
 disk(c,bx,by+1,r,'#d7ac6a')
 disk(c,bx,by-1,r,'#fff3d4')
 relief(c,()=>fit(c,badge,bx,by-1,r*1.71,r*1.71,rev?-.12:pause?-.08:0),3)
 const edge=bx+r+8,cx=(edge+w-x)/2,room=w-x-edge
 text(c,title,cx,by-hh*.153,short?22:24,paper,room)
 text(c,sub,cx,by+hh*.185,short?14:16,'#fff0be',room)
 if(rev){
  rect(c,x,base,b,info,14,'#fff5db')
  text(c,action,ctr,base+16,short?16:17,wine,b-4)
  const sy=base+34,h=info-64
  for(const [i,k]of ['sweep','reset','stop'].entries()){
   const fw=(b-12)/3,l=x+i*(fw+6)
   rect(c,l,sy,fw,h,10,['#ffe6ad','#d8efcd','#d4ecf5'][i])
   relief(c,()=>fit(c,k,l+fw/2,sy+h*.351,Math.min(h*.56,47)),2)
   text(c,list[i+3],l+fw/2,sy+h*.791,14,ink,fw-5)
  }
  text(c,list[6],ctr,base+info-10,14,pine,b-3)
 }else if(pause){
   rect(c,x,base,b,info+3,12,pale)
   text(c,action,ctr,base+17,18,key==='relaxPause'?wine:pine,b-15)
   text(c,list[3],ctr,base+42,15,ink,b-12)
 }else{
   const boost=['poor','buy','empty'].includes(key)
   if(boost){
    for(const [i,k]of ['stop','flame'].entries()){
     const cell=(b-6)/2,l=x+i*(cell+6)
     rect(c,l,base,cell,53,10,i?'#ffe4a7':pale)
     if(m.lang==='en'){
      fit(c,k,l+cell/2,base+15,24)
      text(c,list[i+2],l+cell/2,base+39,14,ink,cell-5)
     }else{
      fit(c,k,l+21,base+26,29)
      text(c,list[i+2],l+cell/2+16,base+26,16,ink,cell-40)
     }
    }
   }else{
    rect(c,x,base,b,55,10,pale)
    text(c,action,ctr,base+15,17,pine,b-10)
    text(c,list[3],ctr,base+38,15,ink,b-10)
   }
   rect(c,x,base+60,b,31,9,'#ffdfc5')
   text(c,list[4],ctr,base+75,15,wine,b-11)
 }
 let first=true
 for(const {k,box,a}of actions(m)){
    const quiet=['quit','cancel','back','end'].includes(k)
    const type=quiet?'quiet':first?'coral':'mint'
    const icon=({video:'video',buy:'heart',resume:'play',again:'retry',tier:'retry',back:'back'})[k]
    button(c,box,a[0],icon,type)
    if(!box[4])first=false
 }
}
const heading=(g,v,x,y,s,fg)=>text(g,v,x,y,s,fg,1800,'heading')
const featured={
 win:'通关与奖励到账',time:'时间到 · 分数不足',overflow:'爆仓 · 溢出满格',gate:'通关后补星章',
 'win-detail':'分数与操作明细',finish:'解压分拣 · 收工',today:'今日爆单 · 个人成绩',rescue:'爆仓后复活',
 pause:'暂停与重开',buy:'好评兑换与视频',poor:'好评不足',clear:'清仓打包',helper:'帮手无人机',
 burst:'爆仓 · 长分数',daily:'今日爆单 · 长余额',end:'终章结算',empty:'道具视频次数用尽'
}
const shortList=['burst','daily','end','empty']
function compare(m,before,after,title){
 const {w,h,key,lang}=m,W=w*4+92,H=h*2+177
 const board=canvas(W,H,c=>{
   rect(c,0,0,W,H,0,'#f8efdc');rect(c,0,0,W,83,0,pine)
   rect(c,32,18,104,46,23,'#ffd177')
   heading(c,'B48',84,41,29,ink);heading(c,title,W/2,41,36,paper)
   heading(c,w+' × '+h+'   /   '+lang.toUpperCase(),W-161,41,25,'#ffdc90')
   for(const [i,im] of [before,after].entries()){
     const x=32+i*(2*w+28),y=149
     heading(c,i?'改版后':'改版前',x+w,116,30,i?pine:warm)
     rect(c,x-2,y-2,w*2+4,h*2+4,24,i?'#30836a':'#c29862')
     c.save();c.beginPath();c.roundRect(x,y,w*2,h*2,22);c.clip()
     c.drawImage(im,x,y);c.restore()
   }
 })
 save(out,'compare-'+key+(m.detail?'-detail':''),board)
}
async function overview(name,title,keys,y,h){
 const pairs=[],dir=path.join(src,'390x845')
 for(const k of keys)pairs.push(await Promise.all(['','-after'].map(t=>loadImage(path.join(dir,'zh-'+k+t+'.png')))))
 const width=1200,iw=563,ih=Math.round(h*iw/390),height=144+(ih+18)*keys.length
 save(out,name,canvas(width,height,c=>{
   rect(c,0,0,width,height,0,'#f8efdc')
   rect(c,0,0,width,78,0,pine);rect(c,24,16,94,45,22,'#ffd177')
   heading(c,'B48',71,39,27,ink);heading(c,title,width/2,39,31,paper)
   heading(c,'390 × 845   /   中文',width-151,39,22,'#ffdf90')
   for(const [j,pair]of pairs.entries())for(const [i,img]of pair.entries()){
     const x=25+i*587,top=140+j*(ih+18)
     if(!j)heading(c,i?'改版后':'改版前',x+iw/2,110,26,i?pine:warm)
     c.save();rect(c,x-2,top-2,iw+4,ih+4,17,i?'#30836a':'#c29862')
     c.beginPath();c.roundRect(x,top,iw,ih,15);c.clip()
     c.drawImage(img,0,y*2,780,h*2,x,top,iw,ih);c.restore()
   }
 }))
}
async function run(){
 await init()
 let count=0
 const temp=new Set(process.argv.slice(3))
 for(const size of sizes){
   const dir=path.join(src,size)
   const json=fs.readdirSync(dir).filter(f=>f.endsWith('.json'))
   for(const f of json){
    const m=require(path.join(dir,f)),{lang,w,h,key,detail}=m
    const name=key+(detail?'-detail':''),file=path.join(dir,lang+'-'+name)
    if(temp.size&&!temp.has(name))continue
    const show=featured[name]&&(shortList.includes(name)?size==='360x640'&&lang==='en':size==='390x845'&&lang==='zh')
    if(process.env.CHECK_ONLY){
      active=m
      const g=canvas(w,h).getContext('2d')
      ;(m.kind==='result'?result:dialog)(g,m);count++
      continue
    }
    const base=await loadImage(file+'-base.png')
    assert(base.width===2*w&&base.height===2*h)
    for(const [i,[x,y,b,d]]of m.buttons.entries()){
     assert(x>=0&&y>=0&&b>=43.99&&d>=43.99&&x+b<=w+.01&&y+d<=h+.01,name)
     for(const [a,e,f,g]of m.buttons.slice(i+1))assert(x+b<=a+.01||a+f<=x+.01||y+d<=e+.01||e+g<=y+.01,name)
    }
    if(detail){
     const normal=require(path.join(dir,lang+'-'+key+'.json'))
     assert.deepEqual(m.buttons,normal.buttons);assert.equal(m.cash,normal.cash);assert.equal(m.praise,normal.praise)
    }
    active=m
    const after=canvas(2*w,2*h,c=>{
      c.drawImage(base,0,0);c.scale(2,2);(m.kind==='result'?result:dialog)(c,m)
    })
    active=null
    if(show)compare(m,await loadImage(file+'.png'),after,featured[name])
    if(size==='360x640'||size==='390x845'&&lang==='zh')save(dir,lang+'-'+name+'-after',after)
    count++
   }
 }
 if(!temp.size&&!process.env.CHECK_ONLY){
   await overview('failures','时间到、爆仓与过关后补星章',['time','overflow','gate'],91,223)
   await overview('dialogs','复活与道具兑换',['rescue','poor'],172,488)
 }
 console.log(count,'pairs, min type size',small)
}
run().catch(e=>{console.error(e);process.exitCode=1})

