'use strict'
const {loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {large}=require('../../special/source/layouts.json')
const {paint,png,src,fx,load,round}=require('./build.cjs')
const dark='#14312c',mint='#93eccb',fg='#fafffc',muted='#b5d4c8',gold='#ffda86'
function text(g,t,x,y,size=16,color=fg,align='center'){
 label(g,t,x,y,size,size>15?'heading':'body',color,align)
}
function board(g,title,subtitle){
 g.imageSmoothingQuality='high'
 round(g,0,0,g.canvas.width,g.canvas.height,0,dark)
 text(g,title,28,36,25,fg,'left')
 text(g,subtitle,g.canvas.width-28,36,16,mint,'right')
}
function contact(g,x,y,w){
 g.save();g.translate(x,y);g.scale(w*.56,w*.048)
 const q=g.createRadialGradient(0,0,0,0,0,1)
 q.addColorStop(0,'#341404ca');q.addColorStop(1,'#34140400')
 g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
}
const normal=(g,im,zone,x,y,w)=>g.drawImage(im['ordinary'+zone],x-w/2,y-w*.4455,w,w*.891)
function story(im){
 png('proof',paint(1190,861,g=>{
   board(g,'大件  /  双捆带与加厚角','B05   ·   SPEC-01')
   const captions=['普通件','大件上带','正常占两格','末格压入','已缩为一格']
   const notes=['一条封箱胶带','保持同宽','直带延长','保留双捆带','增加横向束扣']
   captions.forEach((t,i)=>{
     const x=135+230*i,w=184,base=491
     text(g,t,x,91,19,[1,4].includes(i)?gold:fg)
     round(g,x-109,121,218,394,16,i<2?'#355052':'#674631')
     contact(g,x,base,w)
     const h=i===2?1.9*w:w*.891
     if(i===0)normal(g,im,0,x,base-h/2,w)
     else fx.draw(g,im,{x,y:base-h/2,w,h,zone:0,shrunk:i===4})
     text(g,notes[i],x,541,16,muted)
   })
   text(g,'末格收拢  /  箱底对齐，面单保持原比例',28,596,19,fg,'left')
   text(g,'五个高度样本，时序由场景控制',1160,596,15,muted,'right')
   round(g,25,627,1140,206,18,'#28473f')
   for(const [i,ratio] of [1.9,1.65,1.39,1.15,.891].entries()){
     const x=135+230*i,w=94,h=w*ratio,base=816
     contact(g,x,base,w)
     fx.draw(g,im,{zone:1,x,y:base-h/2,w,h})
   }
 }))
}
function mobile(im,gray){
 const rows=large.map(o=>[o.id.replace('x',' × '),o.lanes[0].boxW,o.layout.boxW])
 rows.push(['双带试读',43,39],['窄格试读',40,35.67])
 png(gray?'gray':'sizes',paint(1340,904,g=>{
   board(g,'手机原尺寸  /  '+(gray?'灰阶':'彩色'),'带上宽度、入柜宽度    ·    1 px = 1 逻辑像素')
   for(const z of [0,1,2]){
     const x=156+394*z
     text(g,['东区','西区','南区'][z],x+191,84,17,gold)
     ;['普通','大件','双格','末格','预缩'].forEach((t,i)=>text(g,t,x+32+78*i,115,14,muted))
   }
   for(const [i,[title,belt,slot]] of rows.entries()){
     const y=[203,332,473,617,735,839][i]
     text(g,title,83,y-15,16,fg)
     text(g,belt.toFixed(2)+' / '+slot.toFixed(2),83,y+14,13,muted)
     for(const z of [0,1,2]){
       const x=156+394*z,H=Math.ceil(slot*1.9)+12
       round(g,x,y-H/2,142,H,8,'#3b5153')
       round(g,x+149,y-H/2,235,H,8,'#674631')
       normal(g,im,z,x+32,y,belt)
       fx.draw(g,im,{zone:z,x:x+110,y,w:belt})
       const base=y+slot*.95
       for(const k of [2,3,4]){
         const h=slot*(k===2?1.9:.891)
         fx.draw(g,im,{zone:z,x:x+32+78*k,y:base-h/2,w:slot,h,shrunk:k===4})
       }
     }
   }
   if(gray){
     const b=g.getImageData(0,0,g.canvas.width,g.canvas.height),a=b.data
     for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
     g.putImageData(b,0,0)
   }
 }))
}
async function pieces(im){
 const corners=await loadImage(src('parts/corners.png')),straps=await loadImage(src('parts/straps.png'))
 png('parts',paint(1190,647,g=>{
   board(g,'大件  /  独立分件','加厚角、双捆带预合入箱壳    ·    束扣与面单单独放置')
   for(const [i,[picture,name]] of [[corners,'加厚护角'],[straps,'双捆带'],[im.bigShell,'可延展箱壳'],[im.bigClasp,'预缩束扣']].entries()){
     const x=163+288*i
     round(g,x-134,79,268,254,14,'#395148')
     g.drawImage(picture,x-picture.width/3,206-picture.height/3,picture.width*2/3,picture.height*2/3)
     text(g,name,x,359,17)
   }
   for(const z of [0,1,2]){
     const x=235+360*z
     round(g,x-171,400,342,220,14,z===1?'#593e2d':'#385054')
     g.drawImage(im['bigFace'+z],x-123,410)
   }
 }))
}
async function main(){
 const im=await load()
 for(const z of [0,1,2])im['ordinary'+z]=await loadImage(src('../../../B03/v0.0.1/packages/region_'+z+'.png'))
 story(im);mobile(im,false);mobile(im,true);await pieces(im)
}
main().catch(e=>{console.error(e);process.exitCode=1})
