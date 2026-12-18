'use strict'
// node <本目录>/build.cjs <sample.cjs 临时目录>
// 同帧对照。项目内仅输出独立评审画布；原画幅及验证用中间图均保存在临时目录。
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const frame=require(path.resolve('assets/resources/clay/frames.json'))
const {map,rush,tea}=require('./parts.cjs')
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
   assert(s>=11.95,active.page+' '+str+' '+s)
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
const keys=['home','levels','tasks','sign','upgrades','book','daily','first','final']
const captions=['首页与经营入口','选关配送票','每日任务','每日签到','驿站升级','包裹图鉴','今日榜','首次进入','终章选关']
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
  home:'dot mode_gold mode_sky mode_mint',common:'teal cream coral sky apricot mint lock upgrade shelf conveyor scanner packTable clerk basket rack_check rack_rivet task flame calendar book heart cash star clock grade_S grade_A grade_B play pkg_desk',tickets:'flag crown full empty scan_mystery',book:Object.keys(frame.book).join(' ')
 })){
  const tex=await loadImage(atlasPath(group))
  for(const key of list.split(' ')){
    const [x,y,w,h]=frame[group][key]
    images[key]=canvas(w,h,c=>c.drawImage(tex,x,y,w,h,0,0,w,h))
  }
 }
 images.map=map();images.rush=rush();images.tea=tea()
}
function storefront(c,m){
 const {buttons,nodes,short}=m
 for(const [i,key] of ['clock','flame','cup'].entries()){
  const [x,y,w,h]=buttons[i],cx=x+w/2,s=h*.65
  const top=y+4,bh=h-7
  relief(c,()=>c.drawImage(images[['mode_gold','mode_sky','mode_mint'][i]],x,top,w,bh),4)
  const cy=y+h*.32
  relief(c,()=>fit(c,['map','rush','tea'][i],cx,cy,s,s,i===0?-.09:i===1?.055:0),3)
  const ax=x+w-13,ay=top+13
  disk(c,ax,ay,8,'#ffffeee0')
  c.beginPath();c.moveTo(ax-1.5,ay-3);c.lineTo(ax+1.6,ay);c.lineTo(ax-1.5,ay+3)
  c.lineCap=c.lineJoin='round';c.strokeStyle=pine;c.lineWidth=2.15;c.stroke()
  text(c,nodes[key].title,cx,y+h*.756,short?16:18.5,ink,w-10)
 }
 for(const [i,key] of ['upgrade','book','task','calendar'].entries()){
   const [x,y,w,h]=buttons[i+4],cx=x+w/2,ih=h*.674
   const env=nodes[key]
   relief(c,()=>fit(c,key,cx,y+h*.33,ih,ih,(i%2?1:-1)*.06),4)
   const ty=y+h*.823
   bevel(c,x,ty-12,w,26,10,['#fffde6','#ffe6b1','#f4c078'])
   text(c,env.title,cx,ty-1,short?14.5:16,ink,w-7)
   if(env.dot){
    const nx=cx+ih*.45,ny=y+7
    relief(c,()=>disk(c,nx,ny,8.3,'#fff8da'))
    fit(c,'dot',nx,ny,14)
   }
 }
}
function levels(c,m){
 const {labels,buttons,tiny}=m
 for(const [i,[x,y,w,h,locked]] of buttons.slice(3).entries()){
  const id=(m.page==='levels'?51:91)+i,wide=id===99
  const [title,sec,goal,status,condition]=labels.filter(a=>a[0]==='go'+id).map(a=>a[1])
  const selected=status&&!locked,b=wide?102:tiny?56:65,sep=x+w-b,cx=x+(w-b)/2,rx=sep+b/2
  const txtW=w-b-11,cy=y+h/2
  if(locked)bevel(c,x,y,w,h,12,['#d9ead7','#c3dac9','#9dc6b4'])
  else keycap(c,x,y,w,h,selected?'apricot':'cream')
  if(selected){
   outline(c,x+.7,y+.8,w-1.4,h-2.4,13,'#ffda65',3)
   outline(c,x+3.5,y+3.4,w-7,h-8.3,10,'#9e411a',1.6)
   rect(c,sep+2,y+6,b-8,h-14,8,'#fff1c5')
  }else rect(c,sep+3,y+5,b-8,h-12,9,locked?'#6faa983d':'#e2aa5635')
  perforate(c,sep,cy,h-11)
  for(const py of [y,y+h-1])disk(c,sep,py,3.8,'#1f6356')
  if(selected){
   const ht=tiny?22:27
   rect(c,x+7,y+h*.239-ht/2,w-b-11,ht,7,'#8b3217')
   disk(c,x+19.5,y+h*.239,9,'#ffe6a0')
   fit(c,'flag',x+19.5,y+h*.239,15)
   text(c,title,cx+10,y+h*.239,wide?19:17,paper,txtW-21)
   const r=Math.min(21,h*.208)
   if(wide)relief(c,()=>fit(c,'crown',rx-1,y+h*.34,Math.min(55,h*.49)))
   else{
    disk(c,rx-1,y+h*.34,r,'#79351e')
    fit(c,'play',rx+.2,y+h*.34,r*1.08)
   }
   chip(c,rx-1,y+h*.73,Math.min(70,b-13),tiny?19:22,status,pine,paper,14)
  }else{
   text(c,title,cx,y+h*.224,19,locked?'#234438':ink,txtW)
   if(locked){
    fit(c,'lock',rx,y+h*.266,Math.min(33,h*.338))
    text(c,status,rx,y+h*.57,13.5,pine,b-8)
    text(c,condition,rx,y+h*.788,14,ink,b-7)
   }else{
    relief(c,()=>fit(c,'grade_S',rx,y+h*.346,Math.min(45,h*.485)),2)
    const d=Math.min(17.5,(b-8)/3)
    for(let j=-1;j<=1;j++)fit(c,'full',rx+d*j,y+h*.745,d)
   }
  }
  text(c,sec,cx,y+h*.507,15,locked?'#395444':warm,txtW)
  const targetW=Math.min(txtW,wide?145:120)
  if(!locked)rect(c,cx-targetW/2,y+h*.748-10.5,targetW,21,7,selected?'#fff2c9':'#c5e6c595')
  text(c,goal,cx,y+h*.748,16,pine,targetW-3)
 }
}

function banner(c,m,task){
 const {w,tiny,nav,rh,lines}=m,x=12,y=nav+rh+5,h=task?(tiny?63:89):(tiny?61:85),i=task?6:5
 keycap(c,x,y,w-24,h,'mint')
 const sz=Math.min(h*.85,73)
 relief(c,()=>fit(c,task?'task':'calendar',49,y+h*.47,sz*.85,sz*.85,-.11),3)
 fit(c,'pkg_desk',w-48,y+h*.5,sz)
 left(c,lines[i],85,y+h*.32,tiny?17:20,pine,w-166)
 left(c,lines[i+1],85,y+h*.661,14,ink,w-163)
 return y+h+8
}
function tasks(c,m){
 const {w,foot,lines,tiny}=m,top=banner(c,m,true),h=(foot-top-24)/3
 for(let i=0;i<3;i++){
  const y=top+i*(h+8),[label,progress,amount,state]=lines.slice(8+i*4),[x,by,b,bh]=m.buttons[i+2],cy=by+bh/2
  const [current,max]=progress.split('/').map(Number),done=i===2,ready=i===0
  keycap(c,12,y,w-24,h)
  const height=Math.min(52,h*.36)
  const symbol=['clock','flame','rack_check'][i]
  const ty=y+h*.254
  disk(c,46,ty,height*.54,['#ffde95','#ffe2b3','#c6e7c3'][i])
  relief(c,()=>fit(c,symbol,46,ty,height*.83),2)
  left(c,label,78,ty,tiny?17:19,pine,x-85)
  const rw=85
  rect(c,x,ty-16,rw,32,10,'#ffe3a4')
  fit(c,'cash',x+17,ty,24)
  text(c,amount,x+54,ty,19,ink,rw-31,'Digits')
  const tw=x-44,cx=28+tw/2
  const th=tiny?22:25
  rect(c,27,cy-th/2,tw+2,th,th/2,'#7e522e')
  rect(c,29,cy-th/2+2,tw-2,th-3,th/2,'#a47650')
  const len=(tw-2)*current/max
  rect(c,29,cy-th/2+2,len,th-3,th/2,done?'#39705e':ready?'#086647':'#127582')
  rect(c,36,cy-th/2+3,len-14,2,1,'#ffffff48')
  text(c,progress,cx,cy,16,'#fffceb',tw-8,'Digits')
  if(ready)keycap(c,x,by,b,bh,'coral')
  else rect(c,x,by+3,b,bh-6,12,done?'#cde6c1':'#eddec1')
  if(done)fit(c,'rack_check',x+15,cy,17)
  text(c,state,x+b/2+(done?10:0),cy-1,ready?18:15,done?pine:ink,b-(done?28:9))
 }
}
function sign(c,m){
 const {w,foot,lines,tiny}=m,top=banner(c,m,false),h=(foot-top-80)/3,b=(w-40)/3
 let at=7
 for(let i=0;i<7;i++){
  const x=12+i%3*(b+8),y=top+Math.floor(i/3)*(h+8),cx=x+b/2
  const day=lines[at++],sum=lines[at++],done=i<3,today=i===3,last=i===6
  const status=done||today||last?lines[at++]:null
  if(last){
   keycap(c,12,y,w-24,h,'cream')
   relief(c,()=>fit(c,'heart',x+(w-24)*.17,y+h*.49,Math.min(84,h*.75),h*.74,-.12),4)
   text(c,day,w*.45,y+h*.29,18,ink,94)
   text(c,sum,w*.45,y+h*.637,23,wine,w*.327)
   chip(c,w-75,y+h*.49,101,27,status,pine,paper,14)
   continue
  }
  keycap(c,x,y,b,h,done?'mint':today?'apricot':'cream')
  if(today)outline(c,x+2,y+2,b-4,h-5,12,'#9a4218',2)
  const sy=y+h*.196,ht=Math.min(28,h*.25)
  rect(c,x+5,sy-ht/2,b-10,ht,6,today?'#8d2b17':done?'#145e49':'#eed2a3')
  for(const sx of [x+16,x+b-16]){
    rect(c,sx-2.7,y-1,5.4,12,2.5,'#82502a')
    rect(c,sx-1.8,y-1,3.6,10,2,'#ffcc6b')
  }
  text(c,day,cx,sy,16,done||today?paper:ink,b-26)
  const ay=y+h*(status?.512:.615)
  fit(c,'cash',cx-24,ay,Math.min(34,h*.31))
  text(c,sum,cx+15,ay,21,ink,47,'Digits')
  if(status){
    if(done)fit(c,'rack_check',cx-25,y+h*.77,19)
    if(today)chip(c,cx,y+h*.77,b-22,Math.min(25,h*.234),status,'#fff1c4',wine,15)
    else text(c,status,cx+9,y+h*.77,15,pine,b-44)
  }
 }
}
function upgrades(c,m){
 const {w,nav,rh,foot,tiny,lines}=m,top=nav+rh+(tiny?28:36),h=(foot-top-48)/6
 let at=5
 for(const [i,k] of ['shelf','conveyor','scanner','packTable','clerk','basket'].entries()){
   const [x,by,b,bh,off]=m.buttons[i+1],y=top+i*(h+8),cy=y+h/2
   const title=lines[at++],lv=lines[at++],now=lines[at++],next=lines[at++],cost=i?lines[at++]:null,action=lines[at++]
   keycap(c,12,y,w-24,h)
   const s=tiny?42:50,tx=s+23,room=x-tx-5
   const ix=18+s/2
   rect(c,18,cy-s/2,s,s,10,['#c7e7b9','#ffe1a6','#c5e6f2','#ffdeb5','#cee8da','#ccdff0'][i])
   relief(c,()=>fit(c,k,ix,cy-1,s*.92),2)
   left(c,title,tx,y+h*.204,17,ink,room-52)
   chip(c,x-30,y+h*.204,49,17,lv,i?'#e7d1a7':pine,i?ink:paper,13)
   left(c,now,tx,y+h*.49,14,'#684536',room)
   const ty=y+h*.756
   rect(c,tx-2,ty-9,room+2,18,5,'#d9ebc8')
   left(c,next,tx+1,ty,14,pine,room-3)
   if(!off)keycap(c,x,by,b,bh,'coral')
   else rect(c,x,by,b,bh,10,i?'#f3dfb9':'#cce8bb')
   if(cost){
     fit(c,'cash',x+17,cy-bh*.21,22)
     text(c,cost,x+b*.605,cy-bh*.21,17,ink,b-34,'Digits')
     text(c,action,x+b/2,cy+bh*.19,16,off?wine:ink,b-6)
   }else{
     fit(c,'rack_check',x+b/2,cy-bh*.18,19)
     text(c,action,x+b/2,cy+bh*.21,16,pine,b-4)
   }
 }
}
function book(c,m){
 const ids=['n_box','n_doc','n_soft','n_shoe','n_gift','n_book','n_cloth','n_misc','s_furniture','s_fresh','s_china','s_pet']
 for(const [i,id] of ids.entries()){
  let [x,y,w,h]=m.buttons[5+i]
  const name=m.labels.filter(a=>a[0]===id).map(a=>a[1]).join(''),chosen=id==='n_gift',cx=x+w/2,cy=y+h/2
  if(name){
   keycap(c,x,y,w,h,chosen?'apricot':'cream')
   if(chosen)outline(c,x+1,y+1,w-2,h-3,12,'#ffdc5c',2.6)
   const side=h<76
   const art=side?Math.min(37,h-12):h-31
   relief(c,()=>fit(c,'card_'+id,side?x+23:cx,side?cy-1:y+art/2+2,art),3)
   if(!side){
     chip(c,cx,y+h-16,w-14,21,name,chosen?pine:'#f0d5a6',chosen?paper:ink,15)
   }else if(name.length>4&&m.lang==='zh'){
     for(const j of [0,1])text(c,name.slice(j*3,j*3+3),x+w*.685,y+h*(.34+j*.32),14,pine,w-49)
   }else text(c,name,x+w*.686,cy,15,ink,w-52)
  }else{
   rect(c,x,y,w,h,11,'#0e433b')
   rect(c,x+1.4,y+2,w-2.8,h-3,10,'#82b6a2')
   rect(c,x+4,y+5,w-8,h-9,8,'#b5d3b9')
   const z=Math.min(w*.57,h*.7)
   fit(c,'lock_'+id,cx-5,cy,z)
   disk(c,x+w-15,y+15,10,'#fff3c9')
   fit(c,'lock',x+w-15,y+14,15)
  }
 }
}

function daily(c,m){
 const {w,nav,rh,foot,tiny,lines}=m,top=nav+rh+5,h=tiny?111:157
 keycap(c,12,top,w-24,h)
 relief(c,()=>fit(c,'scan_mystery',43,top+h*.23,Math.min(h*.4,49)),3)
 left(c,lines[6],74,top+h*.15,21,pine,w-171)
 left(c,lines[8],74,top+h*.344,14,ink,w-94)
 chip(c,w-57,top+h*.162,69,22,lines[7])
 for(let i=0;i<3;i++){
  const b=(w-48)/3,dx=20+i*(b+4)
  rect(c,dx,top+h*.49,b,h*.435,9,i===1?'#ffe0ad':'#dfebca')
  text(c,lines[9+i*2],dx+b/2,top+h*.61,14,ink,b-5)
  text(c,lines[10+i*2],dx+b/2,top+h*.811,tiny?18:22,i===1?wine:pine,b-5)
 }
 const y0=top+h+4,bottom=foot-8,hh=tiny?23:33,step=(bottom-y0-hh-(tiny?24:36))/10
 const coords=[w*.101,w*.313,w*.532,w*.682,w*.843],limits=[35,w*.264,51,44,w*.185]
 for(const [i,label]of lines.slice(15,20).entries())text(c,label,coords[i],y0+hh/2,14,paper,limits[i])
 let at=20
 for(let i=0;i<10;i++){
   const y=y0+hh+i*step,cy=y+(step-2)/2
   const podium=i<3
   rect(c,12,y,w-24,step-2,6,podium?['#ffe7a8','#deece7','#f8d2aa'][i]:i%2?'#105344':'#134c41')
   if(!i)fit(c,'crown',coords[0],cy,Math.min(27,step-2))
   else if(podium){
    const r=Math.min(12,(step-3)/2)
    disk(c,coords[0],cy,r,i===1?'#597379':'#9d5123')
    disk(c,coords[0],cy,r-1.5,i===1?'#f0faf9':'#ffe6b7')
   }
   for(let j=i?0:1;j<5;j++){
     const val=lines[at++],s=tiny?(j===4?15:14):16
     const fg=podium?(j===4?'#753511':ink):j===4?'#ffe18f':paper
     if(j===1)left(c,val,w*.181,cy,s,fg,limits[j])
     else text(c,val,j===4?w-23:coords[j],cy,s,fg,limits[j],j===4?'Digits':'Round',j===4?'right':'center')
   }
 }
 assert(at===lines.length-1)
 rect(c,12,bottom-hh,w-24,hh,7,'#0c4235')
 text(c,lines[at],w/2,bottom-hh/2,15,'#ffdf87',w-34)
}
const functions={home:storefront,first:storefront,levels,final:levels,tasks,sign,upgrades,book,daily}
const heading=(g,v,x,y,s,fg)=>text(g,v,x,y,s,fg,1500,'heading')
function compare(m,before,after){
 const {w,h,page,lang}=m,W=w*4+92,H=h*2+177
 const board=canvas(W,H,c=>{
   rect(c,0,0,W,H,0,'#f8efdc')
   rect(c,0,0,W,83,0,pine)
   rect(c,32,18,104,46,23,'#ffd177')
   heading(c,'B47',84,41,29,ink)
   heading(c,captions[keys.indexOf(page)],W/2,41,36,paper)
   heading(c,w+' × '+h+'   /   '+lang.toUpperCase(),W-161,41,25,'#ffdc90')
   for(const [i,im] of [before,after].entries()){
     const x=32+i*(2*w+28),y=149
     heading(c,i?'改版后':'改版前',x+w,116,30,i?pine:warm)
     rect(c,x-2,y-2,w*2+4,h*2+4,24,i?'#30836a':'#c29862')
     c.save();c.beginPath();c.roundRect(x,y,w*2,h*2,22);c.clip()
     c.drawImage(im,x,y);c.restore()
   }
 })
 save(out,'compare-'+page,board)
}
function menuBoard(rows){
 const width=1270,drawW=550,dx=drawW/390,baseY=158
 const clips=[
  ['任务','tasks',230,174],['签到','sign',382,157],['升级','upgrades',164,196],
  ['图鉴','book',299,191],['今日榜','daily',133,300]
 ]
 const H=baseY+clips.reduce((n,[,,,h])=>n+Math.round(h*dx)+19,0)
 const im=canvas(width,H,c=>{
   rect(c,0,0,width,H,0,'#f8efdc');rect(c,0,0,width,80,0,pine)
   rect(c,24,17,104,46,23,'#ffd177')
   heading(c,'B47',76,40,28,ink);heading(c,'常用菜单',width/2,40,32,paper)
   heading(c,'390 × 845   /   中文',width-152,40,23,'#ffdf90')
   let y=baseY
   for(const [title,key,top,h]of clips){
     const dh=Math.round(h*dx)
     heading(c,title,65,y+dh/2,24,pine)
     for(const [i,img] of rows[key].entries()){
       const x=121+i*573
       if(y===baseY)heading(c,i?'改版后':'改版前',x+drawW/2,119,27,i?pine:warm)
       c.save();rect(c,x-2,y-2,drawW+4,dh+4,16,i?'#30836a':'#c29862')
       c.beginPath();c.roundRect(x,y,drawW,dh,14);c.clip()
       c.drawImage(img,0,top*2,780,h*2,x,y,drawW,dh);c.restore()
     }
     y+=dh+19
   }
 })
 save(out,'menus',im)
}
async function run(){
 await init()
 let count=0,rows={}
 for(const size of sizes)for(const lang of ['zh','en'])for(const page of keys){
  const file=path.join(src,size,lang+'-'+page),m=require(file+'.json')
  m.lines=m.labels.map(a=>a[1])
  m.tiny=m.foot-m.nav<585;m.rh=m.tiny?30:m.res
  const {w,h}=m
  for(const [i,[x,y,b,d]]of m.buttons.entries()){
    assert(x>=0&&y>=0&&b>=43.99&&d>=43.99&&x+b<=w+.01&&y+d<=h+.01,page)
    for(const [a,e,f,g] of m.buttons.slice(i+1))assert(x+b<=a+.01||a+f<=x+.01||y+d<=e+.01||e+g<=y+.01,page)
  }
  const base=await loadImage(file+'-base.png')
  assert(base.width===w*2&&base.height===h*2)
  active=m
  const after=canvas(w*2,h*2,c=>{
    c.drawImage(base,0,0);c.scale(2,2);functions[page](c,m)
  })
  active=null
  if((page==='first'||page==='final')?size==='360x640'&&lang==='en':size==='390x845'&&lang==='zh'){
    const before=await loadImage(file+'.png')
    compare(m,before,after);rows[page]=[before,after]
  }
  if(size==='360x640')save(path.dirname(file),lang+'-'+page+'-after',after)
  count++
 }
 menuBoard(rows)
 console.log(count,'pairs, minimum text',small)
}
run().catch(e=>{console.error(e);process.exitCode=1})

