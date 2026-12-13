'use strict'
// Proof boards only. Original art and Chrome captures keep their aspect ratios.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {folder,root}=require('../alignment/measure.cjs')
const {label,rect}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const path=require('node:path'),fs=require('node:fs')
const mint='#a9edd0',paper='#fff5df'
function board(width,height,title,subtitle){
 const c=createCanvas(width,height),g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 rect(g,0,0,width,height,0,'#14332e')
 label(g,title,24,35,26,'heading',paper,'left')
 label(g,subtitle,width-24,37,17,'body','#c9e5dc','right')
 rect(g,24,68,width-48,1,0,'#53756a')
 return {g,save:name=>fs.writeFileSync(path.join(__dirname,name+'.png'),c.toBuffer('image/png'))}
}
async function reference(){
 const {g,save}=board(1548,820,'驿站不慌    /    造型与氛围','确认图等比缩放     ·     当前校样 360 × 640 原大')
 const ref=name=>path.join(root,'docs/美术预览/v0.0.1',name+'.png')
 const sources=[['01   首页确认图',ref('01-游戏首页')],['首页  ·  手机校样',path.join(folder('B02'),'screens/360x640.png')],
 ['02   局内确认图',ref('02-局内分拣')],['第 2 关  ·  手机校样',path.join(folder('B03'),'screens/L2/360x640.png')]]
 for(const [i,[t,p]]of sources.entries()){
  const im=await loadImage(p),k=Math.min(360/im.width,640/im.height)
  const w=Math.round(im.width*k),h=Math.round(im.height*k),x=24+380*i+(i>1?0:-8)
  label(g,t,x,96,18,'heading',i%2?mint:paper,'left')
  g.drawImage(im,x+(360-w)/2,120+(640-h)/2,w,h)
 }
 label(g,'保留阿柴、挂牌、薄荷篷与柜台。资源栏下移，为手机菜单留出空间。',16,788,16,'body',mint,'left')
 label(g,'同一工作台近景。面单、下一空格和倒计时优先，设备出现时移开摆件。',784,788,16,'body',mint,'left')
 save('reference')
}
async function changes(){
 const {g,save}=board(1540,1510,'驿站不慌    /    风格返修','360 × 640    ·    Chrome 离线首屏    ·    减弱动效')
 const keys=[['interaction',5,'双带高峰','鲜活门头、图文牌和实体设备'],['themes',4,'每日挑战','木牌、薄荷边框和单层遮罩'],['themes',8,'驿站经营','设施牌、纸卡和立体升级键'],['themes',9,'包裹图鉴','凸起筛选键、状态勾和纸卡']]
 for(const [j,t]of ['返修前','返修后'].entries()){
  const sources={}
  for(const [i,[k,n,item,note]]of keys.entries()){
   if(!sources[k])sources[k]=await loadImage(path.join(__dirname,j?'../readiness/'+k+'.png':k+'-before.png'))
   const w=k==='themes'?5:4,x=20+i*380,y=112+j*700
   label(g,t+'   /   '+item,x,y-23,17,'heading',j?mint:paper,'left')
   g.drawImage(sources[k],20+n%w*380,112+Math.floor(n/w)*700,360,640,x,y,360,640)
   if(j)label(g,note,x+180,y+30+640,16,'body',mint)
  }
 }
 save('changes')
}
reference().then(changes).catch(e=>{console.error(e);process.exitCode=1})
