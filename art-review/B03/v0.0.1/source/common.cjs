'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas')
const k=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const hud=require('../hud/draw.cjs'),shelf=require('../shelf/draw.cjs')
const {canvas,im,scaled,label,rect,put,center,ellipse,ink,cocoa,block,fade,shade,nine}=k
const root=path.join(__dirname,'..'),b2=path.resolve(root,'../../B02/v0.0.1')
const out=(n,b)=>{const f=path.join(root,n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b)}
const save=(n,c)=>out(n+'.png',c.toBuffer('image/png'))
const json=(n,a)=>out(n+'.json',JSON.stringify(a,null,2)+'\n')
const spec=[[360,640,28,20],[390,845,48,34],[430,932,54,34],[360,840,37,28]]
const ver=['短屏','基准屏','宽屏','长屏'],items=['fish','tea','pill','tulip','donut','noodles'],props=['breath','clear','helper']
const region=['东区','西区','南区','北区'],fresh=['生鲜','饮品','医药','鲜花','烘焙','热食']
const round=x=>Math.round(x*100)/100,clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const img={},symbols=[]
async function load(){
 await k.load()
 Object.assign(k.definitions,require('../../../B01/v0.0.1/foundation/source/components.json'))
 for(const key of k.files('png'))im[key.slice(0,-4)]=await loadImage(path.join(k.base,'png',key))
 await hud.load();await shelf.load()
 for(const f of ['belt/track','belt/arrow','belt/wheel','belt/hood','belt/tread',...items.map(n=>'samples/'+n),...props.map(n=>'props/'+n),'props/hand','props/stamp','props/sole','actor/desk','actor/small','actor/avatar','actor/small_left','actor/avatar_left']){
 img[f.split('/')[1]]=await loadImage(path.join(root,f+'.png'))
 }
 for(const n of ['scene/van_far','scene/leaves','tokens/png/flowers','tokens/png/tape','scene/vine'])img[n.split('/').at(-1)]=await loadImage(path.join(b2,n+'.png'))
 img.street=await loadImage(path.join(b2,'source/art/street.png'))
 symbols.splice(0,symbols.length,...items.map(n=>img[n]))
}
function icon(g,a,cx,cy,w,h=w,z=0){
 const pic=typeof a==='string'?img[a]:a
 const scale=Math.min(w/pic.width,h/pic.height),paint=()=>center(g,pic,cx,cy,pic.width*scale,pic.height*scale)
 if(z)shade(g,z*1.6,z,paint,'#64260660',z*.23)
 else paint()
}
function stand(g,key,cx,bottom,w,h,drop=true){
 const a=img[key],s=Math.min(w/a.width,h/a.height)
 if(drop)center(g,im.contact,cx,bottom-1,a.width*s*1.03,Math.max(5,s*a.width*.115))
 put(g,a,cx-s*a.width/2,bottom-s*a.height,s*a.width)
}
function board(g,x,y,w,h,bg,rad=10,depth=4,shadow=2){
 const c=k.panel(bg,Math.round(w*3),Math.round(h*3),Math.round(rad*3),Math.round(depth*3))
 if(shadow)shade(g,shadow*1.5,shadow,()=>put(g,c,x,y,w,h),'#6e2a0965')
 else put(g,c,x,y,w,h)
}
function chip(g,text,x,y,w,h,color='cream',size=13){
 board(g,x-w/2,y-h/2,w,h,color,h/2,2,1.5)
 label(g,text,x,y-1,size,'heading',ink,'center',w-4)
}
function panel(shots,titles,title,sub='局内分拣',margin=20){
 const w=shots.reduce((n,c)=>n+c.width+margin,margin),h=Math.max(...shots.map(a=>a.height))+112
 return canvas(w,h,g=>{
 rect(g,0,0,w,h,0,'#f4f9f6')
 label(g,'驿站不慌',margin,28,22,'title',ink,'left')
 label(g,'B03   /   '+title,margin+118,28,17,'heading','#12624f','left')
 if(w>775)label(g,sub+'    ·    v0.0.1',w-margin,28,15,'body',cocoa,'right')
 rect(g,margin,51,w-2*margin,1,0,'#c5d8d2')
 let x=margin
 shots.forEach((c,i)=>{
 label(g,titles[i],x,70,16,'heading','#12624f','left')
 label(g,c.width+' × '+c.height,x+c.width,70,14,'body',cocoa,'right')
 shade(g,8,3,()=>put(g,c,x,90,c.width),'#41362133')
 x+=c.width+margin
 })
 })
}
function config([W,H,inset,bottom],level=2){
 const s=W/360,short=H/W<1.95,tall=H/W>2.25,twin=level===56
 const wx=[W-99,inset+6,90,32],dy=[W-112,inset+5,102,34]
 const hy=inset+43,hh=short?77:Math.round(88*s),work=hy+hh
 const trayH=short?(twin?58:76):Math.round((twin?83:91)*s)
 const tray=H-bottom-trayH
 const deskH=short?(twin?53:57):Math.round((twin?66:tall?89:76)*s)
 const shelfEnd=tray-deskH
 const sy=work+(short?(twin?109:93):Math.round((twin?153:tall?147:121)*s))
 const cols=twin?6:level===1?2:3,rows=twin?6:3
 const rack={x:4*s,y:sy,w:W-8*s,h:shelfEnd-sy,cols,rows,labels:twin?fresh:region.slice(0,cols),counts:twin?[5,2,1,3,1,2]:level===1?[2,0]:[2,1,2]}
 const score=level===1?0:twin?48630:1560,goal=level===1?200:twin?85300:8700
 const hud={width:W,y:hy,h:hh,mode:'challenge',level,score,goal,combo:twin?9:level===1?0:8,packed:level===1?0:twin?13:1,seconds:twin?24:level===1?30:28,limit:3,overflow:twin?2:0}
 const boxW=twin?40*s:(short?53:61*s),beltH=twin?(short?29:39*s):(short?41:51*s)
 const last=sy-(twin?1:3)*s-beltH*.56-boxW*.445
 const dyL=twin?(short?54:69*s):0
 const lanes=Array.from({length:twin?2:1},(_,i)=>{
 const cy=last-(twin&&!i?dyL:0)
 const order=twin?(i?[3,0,4,1]:[2,5,1,0]):level===1?[1,0]:[1,2,0]
 // Stagger the two sample rows by half a cell on the short screen.
 const positions=twin&&short?order.map((_,j)=>.105+(j+(i?0:.5))*(940/1080)/4):twin?(i?[.115,.338,.565,.79]:[.166,.39,.616,.84]):level===1?[.32,.663]:[.215,.47,.721]
 return {cy,boxW,beltH,foot:cy+boxW*.445,order,positions,seconds:twin?4.04:level===1?10.85:9.1}
 })
 return {id:W+'x'+H,W,H,inset,bottom,wx,dy,level,s,short,tall,twin,work,tray,trayH,deskH,sy,shelfEnd,hud,rack,lanes}
}
module.exports={fs,path,assert,k,hud,shelf,canvas,scaled,im,ink,cocoa,label,rect,fade,ellipse,block,center,put,nine,shade,root,b2,out,save,json,spec,ver,items,props,region,fresh,round,clamp,img,symbols,load,icon,stand,board,chip,panel,config}
