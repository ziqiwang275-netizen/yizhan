'use strict'
const {im,load,phone,canvas,rect,text}=require('./boards.cjs')
const fs=require('node:fs'),{spawn}=require('node:child_process'),path=require('node:path')
const jade='#114e40',paper='#fbf0d8',gold='#ffdc80'
async function run(){
 await load()
 const {keys,themes}=Room38,g=canvas(1440,960,1)
 const encoder=spawn(process.argv[2],[process.argv[3]||path.join(__dirname,'five.mp4')],{stdio:['pipe','inherit','inherit']})
 encoder.on('exit',code=>process.exitCode=code||0)
 const held=keys.map(k=>phone(k+'Busy','360x640')),v=canvas(390,845)
 for(let i=0;i<432;i++){
  const t=i*1000/30,stop=i>=324
  rect(g,0,0,1440,960,paper);rect(g,0,0,1440,92,jade)
  text(g,'驿站不慌    /    B38     '+(stop?'临界警报':'五景上窗'),42,46,32,paper,666,'left')
  text(g,stop?'溢出余量 1 格     ·     远景停动':'10.8 秒原速循环     ·     右侧为第 78 关原大对照',1390,46,24,gold,680,'right')
  if(!stop){
   keys.forEach((k,j)=>{
    const y=125+j*156
    g.drawImage(im['pin'+k],36,y+8,58,58)
    text(g,themes[k][0],105,y+36,25,jade,145,'left')
    text(g,themes[k][1],42,y+96,20,'#654431',190,'left')
    g.save();g.translate(255,y);g.scale(1.86,1.86);Room38.paint(g,im,k,390,54,t);g.restore()
    rect(g,36,y+136,940,1,'#d4b78c')
   })
   Frame38.frame(v,im,'390x845','lv78',t)
   g.drawImage(v.canvas,1015,103,390,845)
   rect(g,36,913,800,7,'#e1c297',4);rect(g,36,913,800*i/324,7,'#267c61',4)
   text(g,(t/1000).toFixed(2)+' 秒',913,914,22,jade)
  }else{
   held.forEach((c,j)=>{
    const x=20+j*282,k=keys[j]
    text(g,themes[k][0],x+136,171,30,jade)
    text(g,'第 '+themes[k][2]+' 关',x+136,218,22)
    g.drawImage(c,x,268,272,483.56)
   })
   text(g,'短屏   /   360 × 640',720,810,25,jade)
   text(g,'警报期间保留常亮灯芯和静止夹爪。来件与读数固定，便于比较。',720,866,24)
  }
  if(!encoder.stdin.write(Buffer.from(g.canvas.data())))await require('node:events').once(encoder.stdin,'drain')
 }
 encoder.stdin.end()
}
run()
