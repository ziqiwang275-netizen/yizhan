'use strict'
// node <本目录>/build.cjs <sample.cjs 临时目录>
// 同帧对照。项目内仅输出独立评审画布；原画幅及验证用中间图均保存在临时目录。
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const frame=require(path.resolve('assets/resources/clay/frames.json'))
const {parcelStack,van,leaf}=require('./parts.cjs')
const src=process.argv[2],out=__dirname,images={},ink='#432715',pine='#104f41',paper='#fff7df'
const sizes=['360x640','390x845','430x932','360x840']
const daily=['night_rush','scan_mystery','heavy_express','return_storm','dual_turbo','wave']
const relax=['easy','mild','brisk'],events=['urge','stall','group','alarm']
const keys=[...events,...daily,...relax]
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
function text(c,str,x,y,size,color=ink,max=1e4,font='Round'){
 str=String(str)
 const family=font==='heading'?'bold @px "Hiragino Sans GB","PingFang SC",sans-serif':'@px '+font
 const set=n=>{c.font=family.replace('@',n)}
 set(size)
 const s=Math.min(size,max*size/Math.max(c.measureText(str).width,.1))
 set(s)
 c.textBaseline='middle';c.textAlign='center';c.fillStyle=color
 if(active){
   for(const ch of str)assert(covers[font].has(ch),'缺字 '+font+' '+ch+' '+str)
   assert(s>=13,active.key+' '+str+' '+s)
   assert(!/[一-龥]/.test(str)||active.lang==='zh',str)
   assert(x-c.measureText(str).width/2>=0&&x+c.measureText(str).width/2<=active.w)
   small=Math.min(small,s)
 }
 c.fillText(str,x,y)
}
function perforate(c,x,y,h){
 c.save();c.strokeStyle='#ae764899';c.lineWidth=1.2;c.beginPath();c.setLineDash([2,2.5]);c.moveTo(x,y-h/2);c.lineTo(x,y+h/2);c.stroke();c.restore()
}
async function init(){
 for(const [name,key] of [['Round','round'],['Digits','score']])assert(GlobalFonts.registerFromPath('assets/resources/clay/'+key+'.ttf',name))
 for(const [group,list] of Object.entries({
 common:'cream teal mint sky apricot cup flame shelf packTable breath rack_beauty rack_digital seal_body star clock',
 daylight:'event_bell promoBadge freshBadge megaBadge nightBadge regionBadge',
 tickets:'heavy_express return_storm night_rush scan_mystery dual_turbo stop flag'})){
  const tex=await loadImage(atlasPath(group))
  for(const key of list.split(' ')){
    const [x,y,w,h]=frame[group][key]
    images[key]=canvas(w,h,c=>c.drawImage(tex,x,y,w,h,0,0,w,h))
  }
 }
 const part=(n,k)=>loadImage(path.join(out,'../../B'+n+'/r01/parts/'+k+'.png'))
 for(const k of ['carton','large','cup','ticket','corners','mask','weight','dial'])images['p_'+k]=await part(44,k)
 images.returns=await part(41,'return_pouch')
 for(const [key,badge,last] of [['big','large'],['glass','corners','cup'],['heavy','weight','dial'],['mystery','mask']]){
  images[key]=canvas(256,256,c=>{
    for(const k of ['carton',badge])fit(c,'p_'+k,128,128,256)
    if(key==='mystery')return
    fit(c,'p_ticket',128,128,256)
    fit(c,key==='heavy'?'rack_digital':'rack_beauty',128,141,124)
    if(last)fit(c,'p_'+last,128,128,256)
  })
 }
 images.bulk=parcelStack();images.van=van()
 for(const [i,key] of relax.entries())images[key]=leaf(i+1)
}
function header(c,m){
 const {top,right,title,key,theme,mode,lang}=m,en=lang==='en',y=top+22
 const dd=mode==='daily',calm=mode==='relax',alert=key==='urge',stop=key==='stall'||key==='alarm'
 const w=dd||calm?(en?79:96):(en?72:80),x=9+w+4,a=right-x
 plate(c,8,y-18,w,36,dd||calm?'teal':'mint')
 const badge=dd?'flame':calm?'cup':theme+'Badge'
 fit(c,badge,25,y-1,25)
 text(c,title,8+(w+25)/2,y-1,16,dd||calm?paper:pine,w-32)
 if(key==='wave'){
   const split=x+(en?94:78)
   plate(c,x,y-18,split-x-2,36,'sky')
   fit(c,'breath',x+13,y-1,17)
   text(c,(en?'Freeze ':'停带')+m.stop+'s',(x+split)/2+9,y-1,14,'#0c485a',split-x-26)
   plate(c,split,y-18,right-split,36,'apricot')
   text(c,'×2 '+m.flow+'s',(split+right)/2,y-1,16,'#752412',right-split-6)
 }else if(alert||stop){
   plate(c,x,y-18,a,36,alert?'apricot':'sky')
   relief(c,()=>fit(c,alert?'event_bell':'van',x+18,y-1,29,29,alert?-.15:0))
   const timer=alert?m.caption.match(/\d+s$/)[0]:m.stop+'s',width=alert?40:35
   const label=alert?m.caption.replace(/\s*\d+s$/,''):en?'Breakdown':'货车抛锚'
   text(c,label,x+33+(a-37-width)/2,y-1,16,alert?'#682b10':'#103948',a-width-43)
   rect(c,right-width-4,y-13,width,24,8,alert?'#953417':'#154f66')
   text(c,timer,right-4-width/2,y-1,17,paper,width-3)
 }else{
   plate(c,x,y-18,a,36,key==='group'?'mint':'cream')
   const art=calm?key:dd?(key==='return_storm'?'returns':key):'bulk'
   relief(c,()=>fit(c,art,x+18,y-1,27))
   text(c,m.caption,x+(a+26)/2,y-1,calm?19:16,calm||!dd?pine:ink,a-37)
 }
 if(key==='group'){
    const [x,w,sy]=m.rack[0],u=x+w/2,t=sy+7
    assert(m.gain==='+200'&&m.hidden.includes('receipt'))
    relief(c,()=>rect(c,x+2,t,w-4,49,7,'#edaa48'))
    rect(c,x+3,t+1,w-6,46,6,paper)
    rect(c,x+4,t+2,w-8,20,5,pine)
    text(c,en?'Sent':'已发货',u,t+12,13.5,paper,w-11)
    text(c,m.gain,u,t+35,18,ink,w-10,'Digits')
 }
}
const hints={
 night_rush:['易碎件上架后点列加固','Tap the shelf to wrap','glass'],
 scan_mystery:['点问号扫码，再按商品归类','Tap ? to scan, then sort','mystery'],
 heavy_express:['超重件先称重','Weigh first','heavy'],
 return_storm:['退货投异常箱','Use Returns','returns'],
 dual_turbo:['留心上下两条传送带','Watch both belts','dual_turbo']
}
function dailyDesk(c,m){
 const {w,lang,key,desk,station,nav,hud}=m,en=lang==='en',side=['heavy_express','return_storm'].includes(key)
 const q=hints[key==='wave'?'dual_turbo':key]
 const mid=nav+hud/2+13
 const sx=Math.round((w-58)*.358)
 rect(c,16,mid-9,sx-27,18,8,pine)
 text(c,m.detail,(sx+5)/2,mid,14.5,paper,sx-32)
 const width=side?station[1]:Math.min(w-28,369),x=side?(key==='return_storm'?station[0]:w/2+4):(w-width)/2
 const h=m.h<760?48:56
 assert(m.hidden.includes('dailyTheme')&&m.hidden.includes('dailySeed')&&m.hidden.includes('target'))
 plate(c,x,desk-h/2,width,h)
 const iw=side?38:Math.min(h-6,46)
 relief(c,()=>fit(c,q[2],x+iw/2+7,desk-1,iw,iw,-.075))
 if(side){
  const cx=x+(width+iw+6)/2
  text(c,q[+en],cx,desk-10,16,pine,width-iw-17)
  text(c,en?m.tag:'种子 '+m.tag,cx,desk+9,14,ink,width-iw-17)
 }else{
  const divider=x+width-72
  perforate(c,divider,desk-1,h-16)
  const start=x+iw+7
  const cx=(start+divider)/2,room=divider-start-9
  if(key==='night_rush'&&en){
   text(c,'Fragile items',cx,desk-11,15,ink,room)
   text(c,'Tap the shelf to wrap',cx,desk+7,16,pine,room)
  }else{
   const phrase=key==='wave'?(en?'Twin belts':'双带鲜活狂飙夜'):q[+en]
   text(c,phrase,cx,desk-1,16.5,pine,room)
  }
  text(c,en?'Seed':'种子',divider+36,desk-10,13,'#7a4827')
  text(c,m.tag,divider+36,desk+8,16,ink,65)
 }
}
function relaxDesk(c,m){
 const {w,lang,key,end,bottom,placed,packs}=m,en=lang==='en',h=m.h<760?104:132
 const mid=(end+bottom)/2,top=mid-h/2,cy=top+h*.30
 assert(m.hidden.includes('relaxCard'))
 const [zh,eng,icon]={
   easy:['慢慢来，轻松整理','Take your time','cup'],
   mild:['留心大件包裹','Watch for big boxes','big'],
   brisk:['易碎件上架后点列加固','Tap shelf to wrap fragile boxes','glass']
 }[key]
 plate(c,12,top,w-24,h)
 const s=h*.49
 relief(c,()=>fit(c,icon,28+s/2,cy,s,s,-.10),4)
 text(c,en?eng:zh,(w+s+10)/2,cy,21,pine,w-s-62)
 const y=top+h*.735,sw=(w-62)/2
 for(const [i,caption,n,k] of [[0,en?'Sorted':'已上架',placed,'shelf'],[1,en?'Shipped':'已打包',packs,'packTable']]){
   const x=27+i*(sw+8)
   rect(c,x,y-17,sw,34,11,'#e6bb80')
   rect(c,x,y-15.5,sw,33,10,'#fff3cc')
   fit(c,k,x+19,y,27)
   text(c,caption,x+sw*.44,y,15,ink,sw*.41)
   text(c,n,x+sw*.80,y,23,pine,sw*.31,'Digits')
 }
}

const pairs={}
async function render(size,lang,key){
 const name=lang+'-'+key,file=path.join(src,size,name)
 const m=require(file+'.json'),{w,h}=m
 const [old,base]=await Promise.all([file+'.png',file+'-base.png'].map(p=>loadImage(p)))
 assert(old.width===w*2&&old.height===h*2&&base.width===old.width&&base.height===old.height)
 active=m
 const after=canvas(w*2,h*2,c=>{
   c.drawImage(base,0,0);c.scale(2,2)
   header(c,m)
   if(m.mode==='daily')dailyDesk(c,m)
   if(m.mode==='relax')relaxDesk(c,m)
 })
 active=null
 if(size==='360x640'||size==='390x845')pairs[size+name]={m,old,after}
}
const heading=(g,a,x,y,s,col)=>text(g,a,x,y,s,col,1900,'heading')
function board(name,title,sub,rows){
 const w=1200,h=158+rows.reduce((n,[,height])=>n+height+18,0)
 const im=canvas(w,h,c=>{
  rect(c,0,0,w,h,0,'#f7eedc');rect(c,0,0,w,86,0,pine)
  rect(c,24,20,100,45,21,'#ffd176');heading(c,'B46',74,43,26,ink)
  heading(c,title,390,44,30,paper)
  heading(c,sub,960,44,21,'#ffe2ab')
  heading(c,'改版前',350,119,24,'#8b552d');heading(c,'改版后',910,119,24,pine)
  let y=151
  for(const [caption,ht,lang,key,section,size='360x640'] of rows){
   const {m,old,after}=pairs[size+lang+'-'+key]
   const a=section==='head'?[0,m.top-2,248,45]:section==='desk'?[0,m.desk-37,m.w,74]:
    section==='event'?[0,m.top-4,m.w,m.nav+m.hud-m.top+8]:section==='calm'?[0,m.end+3,m.w,m.bottom-m.end-6]:
    section==='full'?[0,0,m.w,m.h]:section==='sign'?[0,m.rack[0][3]-5,195,157]:[0,0,m.w,m.h]
   const [x0,y0,rw,rh]=a
   const lines=caption.split('|')
   for(const [i,t] of lines.entries())heading(c,t,53,y+ht/2+(i-(lines.length-1)/2)*26,i?15:18,i?'#8c643e':pine)
   for(const [i,img]of [old,after].entries()){
     const x=85+555*i,width=540
     c.save();rect(c,x-2,y-2,width+4,ht+4,15,i?'#3e896d':'#c59967')
     c.beginPath();c.roundRect(x,y,width,ht,13);c.clip()
     c.drawImage(img,x0*2,y0*2,rw*2,rh*2,x,y,width,ht);c.restore()
   }
   y+=ht+18
  }
 })
 save(out,name,im)
}
async function run(){
 await init()
 let count=0
 for(const size of sizes)for(const lang of ['zh','en'])for(const key of keys){
   await render(size,lang,key);count++
 }
 console.log('pairs',count,'smallest',small)
 board('events','营业事件与倒计时','催件  /  抛锚  /  团购发货',[
 ['催件','zh','urge'],['催件','en','urge'],['抛锚','zh','stall'],['抛锚','en','alarm'],['团购','zh','group'],['团购','en','group']
 ].map(([name,lang,key])=>[name+'|'+lang.toUpperCase(),165,lang,key,'event']))
 board('daily','今日爆单与双语排版','五个题目  /  题号与操作提示',daily.slice(0,5).flatMap((k,i)=>['zh','en'].map(lang=>[['星夜','盲盒','云仓','退货','双带'][i]+'|'+lang.toUpperCase(),111,lang,k,'desk'])))
 board('relax','解压分拣与整理统计','三个档位  /  操作提示与计数',relax.flatMap((k,i)=>['zh','en'].map(lang=>[['悠闲','舒缓','轻快'][i]+'|'+lang.toUpperCase(),204,lang,k,'calm'])))
 board('wave','今日爆单 · 停带与加倍','360 × 640    /    英文短屏',[['双带|EN',960,'en','wave','full']])
 board('modes','模式与主题标记','题目、档位与波次   /   短屏',[
  ['星夜','zh','night_rush'],['盲盒','en','scan_mystery'],['停带','zh','wave'],['停带','en','wave'],['悠闲','zh','easy'],['舒缓','en','mild'],['轻快','zh','brisk']
 ].map(([name,lang,key])=>[name+'|'+lang.toUpperCase(),165,lang,key,'event']))
 board('order','团购发货 · 单列回执','390 × 845    /    中文常规屏',[['团购|ZH',1170,'zh','group','full','390x845']])
}
run().catch(err=>{console.error(err);process.exitCode=1})

