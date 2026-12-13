'use strict'
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const {load,root,path,scaled,im,img,save,ellipse,label,rect,center,put,shade,clamp}=require('./common.cjs')
const w=require('./windows.json').find(o=>o.level===56&&o.id==='360x640')
const belt=require('../../../B04/v0.0.1/belt/belt.js')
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
 const [left,top,b,h]=w.layout.cells[0][w.rack.counts[0]],tx=left+b/2,ty=top+h/2
 // Leave the whole dashed rim visible, including the high corner of the tilted box.
 const angle=Math.PI/45,aspect=sprites[0].height/sprites[0].width
 const fit=Math.max(w.layout.boxW,Math.min(b-6,(h-4)/aspect))
 const W=w.W,x0=W*70/1080,span=W-2*x0
 const parts={beltTread:img.tread,beltWheel:img.wheel,beltArrow:img.arrow}
 function frame(t){
 const time=Math.min(t,4.04),dx=span*time/4.04
 g.drawImage(plate,0,0,W,w.H)
 belt.draw(g,parts,{o:w,travel:dx,stopped:t>=4.04})
 const elapsed=t-4.04,age=t-6.27
 const returnK=1-(1-clamp(age/.13,0,1))**3
 const press=Math.sin(Math.PI*clamp((elapsed+.006)/.115,0,1))
 const lift=ease((elapsed-.058)/.102)*(1-returnK),drop=ease((t-4.23)/.65)*(1-returnK)
 let active=null
 for(const [j,l] of w.lanes.entries()){
 for(const [i,col] of l.order.entries()){
 const cx=x0+((W*l.positions[i]-x0-dx+span)%span),cy=l.cy
 const fade=clamp(Math.min(cx-x0,x0+span-cx)/12,0,1)
 g.save()
 g.globalAlpha=fade
 if(j===1&&i===1&&elapsed>=0&&returnK<1){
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
 const x=cx+(tx-cx)*drop,y=cy+(ty-cy)*drop+2.5*press-35*lift*(1-drop)*(age<0)
 const glow=age<0?ease((drop-.63)/.32):0, approach=age<0?ease((drop-.46)/.54):1-returnK
 if(glow>0){
 g.save();g.globalAlpha=glow
 center(g,im.hover,tx,top+h*.84,b*.72,7);g.restore()
 }
 const width=bw*(1+.07*lift+.034*press)*(1-approach)+fit*approach
 g.save();g.translate(x,y);g.rotate(-angle*ease((t-4.23)/.08)*(1-ease((t-4.88)/.08)));g.scale(1,1-.126*press)
 center(g,sprites[col],0,0,width);g.restore()
 // Keep the physical signs in front of the travelling parcel on both passes.
 if(y+width*.56>w.rack.y){
 g.save();g.beginPath()
 for(const [hx,hy,hw,hh] of w.layout.heads)g.roundRect(hx,hy,hw,hh,Math.min(hw*.17,hh*.253))
 g.clip();g.drawImage(plate,0,0,W,w.H);g.restore()
 }
 if(glow>0){
 g.save();g.globalAlpha=glow
 g.beginPath();g.roundRect(left+1.5,top+1.5,b-3,h-3,4)
 g.lineCap='round';g.setLineDash([4,4])
 g.strokeStyle='#995015';g.lineWidth=3.1;g.stroke()
 g.strokeStyle='#fff69b';g.lineWidth=1.8;g.shadowColor='#ffb023';g.shadowBlur=5;g.stroke();g.stroke();g.restore()
 }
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
