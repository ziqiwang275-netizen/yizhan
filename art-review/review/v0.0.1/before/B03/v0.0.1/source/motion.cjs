'use strict'
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const {load,root,path,scaled,im,img,save,ellipse,label,rect,center,put,shade,clamp}=require('./common.cjs')
const w=require('./windows.json').find(o=>o.level===56&&o.id==='360x640')
const fps=30,frames=198
const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1))
const sprites=[]
async function main(){
 await load()
 const plate=scaled(await loadImage(path.join(root,'plates/L56/360x640.png')),720)
 for(let i=0;i<6;i++)sprites.push(await loadImage(path.join(root,'packages/fresh_'+i+'.png')))
 const pipe=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','720x1280','-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','15','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',path.join(root,'double.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(pipe,'close')
 const c=createCanvas(720,1280),g=c.getContext('2d')
 g.scale(2,2);g.imageSmoothingQuality='high'
 const [left,top,b,h]=w.layout.cells[0][5],tx=left+b/2,ty=top+h*.3
 const W=w.W,x0=W*70/1080,span=W-2*x0
 function frame(t){
 const time=Math.min(t,4.04),dx=span*time/4.04
 g.drawImage(plate,0,0,W,w.H)
 const lift=ease((t-4.04)/.21)*(1-ease((t-6.16)/.22)),drop=ease((t-4.23)/.65)*(1-ease((t-5.65)/.55))
 let active=null
 for(const [j,l] of w.lanes.entries()){
 // Repeating aligned tread, independent rigid rails, covered end caps.
 const y=l.foot-l.beltH*.44,tooth=l.beltH*.69
 const a=14,zy=y+l.beltH*.161,th=l.beltH*.284
 g.save();g.beginPath();g.roundRect(a,zy,W-a*2,th,2.8);g.clip()
 for(let x=a-(dx%tooth);x<W;x+=tooth)put(g,img.tread,x,zy,tooth+.45,th)
 g.restore()
 for(const [i,col] of l.order.entries()){
 const cx=x0+((W*l.positions[i]-x0-dx+span)%span),cy=l.cy
 const fade=clamp(Math.min(cx-x0,x0+span-cx)/12,0,1)
 g.save()
 g.globalAlpha=fade
 if(j===1&&i===1&&lift>0){
 center(g,im.hover,cx,l.foot,l.boxW*1.05,l.boxW*.2)
 active={cx,cy,col,bw:l.boxW}
 }else{
 center(g,im.contact,cx,l.foot,l.boxW*1.13,6)
 center(g,sprites[col],cx,cy,l.boxW)
 }
 g.restore()
 }
 }
 if(active){
 const {cx,cy,col,bw}=active
 const x=cx+(tx-cx)*drop,y=cy+(ty-cy)*drop-12*lift*(1-drop)-9*Math.sin(drop*Math.PI)
 if(drop>.83){
 g.save();g.globalAlpha=clamp((drop-.83)/.17,0,1)
 g.beginPath();g.roundRect(tx-b*.44,top+h*.346,b*.88,h*.59,4)
 g.strokeStyle='#fffbaf';g.lineWidth=1.8;g.lineCap='round';g.setLineDash([4,4]);g.shadowColor='#ffb023';g.shadowBlur=6;g.stroke();g.restore()
 center(g,im.hover,tx,top+h*.8,b*.72,7)
 }
 g.save();g.translate(x,y);g.rotate(-.145*lift)
 center(g,sprites[col],0,0,bw*(1+.065*lift));g.restore()
 }
 }
 for(let i=0;i<frames;i++){
 frame(i/fps)
 if(i===154)save('states/hover_lower',c)
 if(!pipe.stdin.write(Buffer.from(c.data())))await once(pipe.stdin,'drain')
 }
 pipe.stdin.end()
 const [code]=await done
 if(code!==0)throw Error('ffmpeg '+code)
 console.log('double.mp4',frames,frames/fps)
}
main().catch(e=>{console.error(e);process.exitCode=1})
