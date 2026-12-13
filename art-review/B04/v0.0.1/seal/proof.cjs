'use strict'
const fx=require('./pack.js')
const {loadImage}=require('@napi-rs/canvas')
const {k,load,config,spec,shelf,rect,canvas,label,fs,path,assert}=require('../../../B03/v0.0.1/source/common.cjs')
const write=(file,data)=>fs.writeFileSync(path.join(__dirname,file),data)
const save=(file,c)=>write(file+'.png',c.toBuffer('image/png'))
const unit='#f9fff9',mint='#a4ebc9',yellow='#ffd67b',base='#1b3635'
const assets={}
async function setup(){
 await load()
 for(const [id,p] of Object.entries({...fx.files,region:'../../../B03/v0.0.1/packages/region_0.png',fresh:'../../../B03/v0.0.1/packages/fresh_0.png'})){
   assets[id]=await loadImage(path.resolve(__dirname,p))
 }
}
function sample(i=1,level=2,col=0,n=0){
 const cfg=config(spec[i],level)
 const density=3
 let layout
 const plate=canvas(cfg.W*density,cfg.H*density,g=>{
   g.scale(density,density)
   layout=shelf.rack(g,{...cfg.rack,counts:[],warn:false})
 })
 const cells=layout.cells[col],head=layout.heads[col]
 const [x,y,b,h]=cells[0],fxTop=head[1],foot=y+h
 const crop={x:x-4,y:fxTop-2,w:b+8,h:foot-fxTop+7}
 const opt={cells,boxes:Array(n||cells.length).fill(level===56?assets.fresh:assets.region),boxW:layout.boxW}
 return {plate,density,crop,opt,cfg}
}
function frame(s,ms,options={}){
 const {plate,density,crop:{x,y,w,h},opt}=s
 return canvas(w*density,h*density,g=>{
   g.drawImage(plate,-x*density,-y*density)
   g.scale(density,density);g.translate(-x,-y)
   fx.draw(g,assets,{ms,...opt,...options})
 })
}
function title(g,msg,x,y,size=17,color=unit,side='left'){
 label(g,msg,x,y,size,size>14?'heading':'body',color,side)
}
function sheet(){
 const s=sample(),rows=[
   [[0,'触底'],[55,'下压'],[111,'收拢'],[137,'扣左盖'],[158,'扣右盖'],[180,'合盖']],
   [[211,'抽胶带'],[253,'回卷'],[287,'下落'],[300,'落章'],[340,'结束短停'],[409,'露印']],
   [[460,'发货'],[531,'下滑'],[620,'清空'],[325,'并发小印',{lead:false}],[32,'低动效',{reduced:true}],[115,'渐隐',{reduced:true}]]
 ]
 const pitch=190,x0=20,w=x0*2+pitch*6,th=s.crop.h/s.crop.w*(pitch-12),dy=Math.ceil(th)+66,top=75
 const c=canvas(w,top+dy*rows.length+8,g=>{
   rect(g,0,0,w,top+dy*rows.length+8,0,base)
   title(g,'驿站不慌    /    四拍发货',x0+5,31,23)
   title(g,'第 2 关   ·   东区   /   单列放大   ·   v0.0.1',w-x0-5,32,16,mint,'right')
   rect(g,x0+5,58,w-x0*2-10,1,0,'#5e8778')
   for(const [r,row] of rows.entries())for(const [i,[ms,name,opts]] of row.entries()){
     const x=x0+6+pitch*i,y=top+r*dy
     g.drawImage(frame(s,ms,opts),x,y,pitch-12,th)
     title(g,name,x,y+th+22,17,ms===300?yellow:unit)
     title(g,ms+' ms',x+pitch-12,y+th+22,15,mint,'right')
   }
 })
 save('timing',c)
}
function sizes(){
 const sources=[sample(0),sample(1),sample(2),sample(3),sample(0,56),sample(2,56),sample(1,1,0,1)]
 const labels=['短屏','基准屏','宽屏','长屏','短屏六列','宽屏六列','双列单件']
 const w=sources.reduce((a,s)=>a+Math.round(s.crop.w)+18,24)
 const c=canvas(w,851,g=>{
   rect(g,0,0,w,851,0,base)
   title(g,'原大试读    /    同一落章时刻',22,29,21)
   title(g,'3 倍画布合成   ·   1 倍显示',w-22,31,15,mint,'right')
   rect(g,20,51,w-40,1,0,'#5e8778')
   let x=20
   for(const [i,s] of sources.entries()){
     const sw=Math.round(s.crop.w),sh=Math.round(s.crop.h),cx=x+sw*.5
     title(g,labels[i],cx,73,14,unit,'center')
     title(g,s.cfg.id,cx,94,12,mint,'center')
     g.drawImage(frame(s,300,{strong:i===1}),x,455-sh,sw,sh)
     g.drawImage(frame(s,404),x,815-sh,sw,sh)
     x+=sw+18
   }
   title(g,'300 ms   /   接触',20,471,14,yellow)
   title(g,'404 ms   /   抬章',20,832,14,yellow)
 })
 save('sizes',c)
}
function palette(){
 const c=canvas(960,500,g=>{
   rect(g,0,0,960,500,0,base)
   title(g,'封箱分件与粒子    /    FX-07–09',24,28,21)
   for(const [i,key] of ['body','flap','tape','label','block','handle','ink','shadow','ledge'].entries()){
     const img=assets['seal_'+key],x=26+i*102,w=90,h=110,z=Math.min(w/img.width,h/img.height)
     title(g,key,x+w/2,70,14,mint,'center')
     for(const [j,color] of ['#365452','#fff2d9'].entries()){
       rect(g,x,91+j*118,w,h,3,color)
       k.center(g,img,x+w*.5,91+j*118+h*.5,img.width*z*.90,img.height*z*.90)
     }
   }
   for(const [i,type] of ['star','paper','arc','bubble'].entries()){
     title(g,['奖励星','轻纸屑','胶带弧','保护泡'][i],28+i*228,356,16)
     for(const [j,color] of ['#ffdb54','#fff6d2','#8df1c2','#ff9566'].entries()){
       for(const [l,r] of [6,12,21].entries())fx.particle(g,type,49+i*228+j*51,383+l*36,r,.35,color)
     }
   }
 })
 save('parts',c)
}
async function main(){await setup();sheet();sizes();palette()}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={setup,sample,assets,frame,write}

