'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
require('../opening/gallery.js');require('../opening/painters.js');require('../opening/opening.js')
require('../b12/rhythm.js');require('../b12/return.js');require('./fixtures.js');require('./motion.js');require('./draw.js')
const local=f=>path.join(__dirname,f),save=(f,data)=>fs.writeFileSync(local(f),data)
const root=local('../../../../../')
async function load(id,i){
 const c=SortMotion.prepare(id,i),files={}
 await Promise.all(c.paths.map(async p=>files[p]=await loadImage(path.resolve(root,p))))
 return SortMotion.bind(c,files,createCanvas)
}
async function proof(i){
 const win=OpeningData.windows[i],[W,H]=win.split('x').map(Number)
 const c=createCanvas((W+16)*3+16,(H+52)*2+68),g=c.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,c.width,c.height)
 const caption=(s,x,y,size=18,color='#ffda8b')=>label(g,s,x,y,size,'heading',color,'left')
 caption('连续分拣    /    回带、加固与发货',16,32,25,'#fff9ec')
 caption('B15     '+win+'     ·     触点示意',c.width-290,32,18,'#ace9ce')
 for(const [j,[id,t,name]]of [[2,890,'错列回弹'],[47,960,'急件跨列'],[73,1020,'团购遇锁'],[56,1510,'三连包落章'],[80,1940,'临界停带'],[99,12900,'复驶后团购']].entries()){
  const v=await load(id,i),f=SortMotion.frame(v,t,false)
  const x=16+j%3*(W+16),y=104+Math.floor(j/3)*(H+52)
  caption('第 '+id+' 关    '+name,x,y-22)
  caption((t/1000).toFixed(2)+' s',x+W-78,y-22,16,'#ace9ce')
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,W,H);g.clip();SortPaint.draw(g,v,f);g.restore()
 }
 save(win+'.png',c.toBuffer('image/png'))
}
module.exports={load,save,local,createCanvas,label}
if(require.main===module)(async()=>{for(let i=0;i<4;i++){await proof(i);global.gc?.()}})()
