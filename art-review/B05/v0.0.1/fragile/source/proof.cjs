'use strict'
const {load,fx,paint,root,png,rounded}=require('./build.cjs')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {loadImage}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path')
const {clips}=require('../../rules/game.json')
const dark='#14312c',mint='#93eccb',fg='#fafffc',muted='#b5d4c8',gold='#ffda86'
function text(g,s,x,y,size=16,color=fg,align='center'){
 label(g,s,x,y,size,size>15?'heading':'body',color,align)
}
function board(g,title,caption){
 rounded(g,0,0,g.canvas.width,g.canvas.height,0,dark)
 text(g,title,28,36,25,fg,'left')
 text(g,caption,g.canvas.width-28,36,16,mint,'right')
 g.imageSmoothingQuality='high'
}
function plates(im){
 png('proof',paint(1050,772,g=>{
   board(g,'易碎件  /  裸箱与加固','B05   ·   SPEC-02   /   SPEC-10')
   const cols=[136,395,655,914]
   ;['普通件','易碎件','气泡膜收口','已加固'].forEach((s,i)=>text(g,s,cols[i],87,17,i===1||i===3?gold:muted))
   for(let zone=0;zone<3;zone++){
     const y=218+zone*216,w=199
     rounded(g,20,y-103,1010,206,15,zone===1?'#493327':'#29433b')
     g.drawImage(im['fragZone'+zone],cols[0]-w/2,y-w*.4455,w,w*.891)
     for(let i=1;i<=3;i++)fx.draw(g,im,{x:cols[i],y,w,zone,progress:[0,0,.7,1][i],done:i===3})
   }
 }))
 png('sizes',paint(1016,666,g=>{
   board(g,'手机原尺寸  /  面单识别','1 px = 1 逻辑像素    ·    色彩与灰阶')
   for(let zone=0;zone<3;zone++){
     const left=99+zone*309
     ;['普通','易碎','加固'].forEach((title,i)=>text(g,title,left+49+98*i,93,16,i===1?gold:muted))
   }
   for(const [i,w] of [73,64,53,40,35.67].entries()){
     const y=163+89*i
     text(g,String(w),49,y,17)
     for(let zone=0;zone<3;zone++){
       const left=99+zone*309
       rounded(g,left,y-40,294,80,10,i<2?'#65523c':'#473121')
       g.drawImage(im['fragZone'+zone],left+49-w/2,y-w*.4455,w,w*.891)
       for(const done of [false,true])fx.draw(g,im,{zone,x:left+147+98*done,y,w,done})
     }
   }
   const grey=g.getImageData(99,479,912,80)
   for(let i=0;i<grey.data.length;i+=4){
     const a=grey.data,v=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
     a[i]=a[i+1]=a[i+2]=v
   }
   text(g,'灰阶',49,608,16,muted)
   g.putImageData(grey,99,568)
 }))
}
async function parts(im){
 const raw=await loadImage(path.join(root,'parts/sleeve.png'))
 png('parts',paint(1040,542,g=>{
   board(g,'气泡膜  /  透明分件','15 个泡点   ·   1 张预合成膜套')
   for(const row of [0,1]){
     const y=200+row*216
     rounded(g,20,y-114,1000,196,14,row?'#513b30':'#d1b794')
     ;[[im.fragGuard,'护角'],[im.fragCup,'易碎杯标'],[raw,'膜套'],[im.fragBubble,'泡点'],[im.fragSleeve,'膜套与泡点']].forEach(([img,title],i)=>{
       const x=120+200*i
       g.drawImage(img,x-img.width*.25,y-16-img.height*.25,img.width*.5,img.height*.5)
       if(row===1)text(g,title,x,518,16)
     })
   }
 }))
}
function duration(clip){
 const t=k=>clip.events.find(e=>e.kind===k).t
 return t('unlock')-t('wrap')
}
const manual=duration(clips.manual),flow=duration(clips.flow)
// A component proof. No lock or success UI here. Time comes from the recorded level.
function frame(g,im,t){
 const phase=Math.floor(t/1600)%3,dt=t%1600-460
 const span=phase===1?flow:manual,reduced=phase===2
 const done=dt>=span,age=done?dt-span:-1
 const state={progress:Math.max(0,dt/span),done,age,reduced,zone:phase}
 g.save();g.scale(2,2);g.imageSmoothingQuality='high'
 rounded(g,0,0,390,550,0,dark)
 text(g,'易碎件加固',22,34,21,fg,'left')
 text(g,['普通速度','顺手狂热','低动效'][phase]+'  ·  '+span+' ms',368,34,15,mint,'right')
 rounded(g,18,70,354,295,18,'#29433b')
 fx.draw(g,im,{x:195,y:211,w:245,...state})
 text(g,dt<0?'裸箱':!done?'气泡膜缠绕':age<180&&!reduced?'压实':'已加固',195,340,16,gold)
 rounded(g,18,385,354,105,12,'#473121')
 for(const [i,w] of [73,53,35.67].entries()){
   const x=77+118*i
   fx.draw(g,im,{x,y:437,w,...state})
   text(g,w+' px',x,513,14,muted)
 }
 g.restore()
}
async function video(im){
 const c=paint(780,1100,()=>{}),g=c.getContext('2d')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','780x1100','-r','60','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',path.join(root,'wrap.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const closed=once(ff,'close')
 let saved='',raw
 for(let i=0;i<288;i++){
   const t=i*1000/60,key=Math.floor(t/1600)+'/'+Math.max(0,Math.min(t%1600-460,manual+181))
   if(saved!==key){frame(g,im,t);raw=Buffer.from(c.data());saved=key}
   if(!ff.stdin.write(raw))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 if((await closed)[0]!==0)throw Error('wrap.mp4')
}
async function main(){
 const im=await load()
 const mode=process.argv[2]
 if(mode!=='video'){plates(im);await parts(im)}
 if(mode!=='stills')await video(im)
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
