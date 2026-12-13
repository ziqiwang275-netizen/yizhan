'use strict'
const path=require('node:path'), fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {load,config,spec,canvas,rect,label}=require('../../../B03/v0.0.1/source/common.cjs')
const {track}=require('../../../B03/v0.0.1/source/bench.cjs')
const fx=require('./belt.js')
const images={}
async function setup(){
 await load()
 for(const [name,file] of Object.entries(fx.files))images[name]=await loadImage(path.resolve(__dirname,file))
}
function section(i,twin){
 const o=config(spec[i],twin?56:2),h=o.lanes[0].beltH
 const y=Math.floor(o.lanes[0].foot-h*.95),height=Math.round(o.sy-y+2)
 const plate=canvas(o.W*3,height*3,g=>{
   g.scale(3,3);g.translate(0,-y)
   rect(g,0,y,o.W,height,0,'#e6c194')
   for(const l of o.lanes)track(g,o,l)
 })
 return {o,y,height,plate}
}
function render(s,state,scale=3){
 const {o,y,height,plate}=s
 return canvas(o.W*scale,height*scale,g=>{
   g.scale(scale,scale);g.drawImage(plate,0,0,o.W,height)
   g.translate(0,-y);fx.draw(g,images,{o,...state})
 })
}
function write(file,buf){fs.writeFileSync(path.resolve(__dirname,file),buf)}
function proof(){
 const stages=[
   ['运行','滚轮与带面向左推进',{travel:0}],
   ['提速','进件口双箭头',{boost:true,boostAge:460,travel:31}],
   ['停带','停在当前角度',{stopped:true,boost:true,boostAge:800,travel:58}],
   ['漏件','下带出口局部警示',{leakAge:77,travel:71}],
   ['临界','提速和警报分侧显示',{alarm:true,warningAge:236,boost:true,boostAge:462,travel:118}],
   ['恢复','低动效，警报已解除',{reduced:true,clearAge:225,travel:152}]
 ]
 const left=section(1,false),right=section(0,true),pitch=right.height+49
 const c=canvas(830,90+pitch*stages.length,g=>{
   rect(g,0,0,830,90+pitch*stages.length,0,'#163936')
   const text=(msg,x,y,size,color='#e9ffef')=>label(g,msg,x,y,size,'heading',color,'left')
   text('传送带    /    单带与双带',21,27,22)
   text('390 × 845    ·    三列',21,62,16,'#91e6bc')
   text('360 × 640    ·    六列',448,62,16,'#91e6bc')
   rect(g,21,79,788,1,0,'#4e766e')
   for(const [i,[name,desc,state]] of stages.entries()){
     const y=91+pitch*i
     text(name,21,y+13,16,'#ffdb8c')
     text(desc,78,y+13,15)
     for(const [s,x] of [[left,21],[right,448]]){
       const p=render(s,{...state,leakLane:s.o.lanes.length-1})
       g.drawImage(p,x,y+30+Math.floor((right.height-s.height)*.5),s.o.W,s.height)
     }
   }
 })
 write('proof.png',c.toBuffer('image/png'))
 const zoom=canvas(1080,right.height*6,g=>{
   for(const [i,state] of [stages[4][2],stages[2][2]].entries()){
     g.drawImage(render(right,state),0,i*right.height*3)
   }
 })
 write('detail.png',zoom.toBuffer('image/png'))
}
if(require.main===module)setup().then(proof).catch(e=>{console.error(e);process.exitCode=1})
module.exports={setup,section,render,images,write}
