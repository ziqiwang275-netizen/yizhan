'use strict'
// FLOW-03 · fixed grade emblems and independent star tokens.
// Clay space is 256 units, baked at 2×. Letter paths are editable, font-free.
const {model,line,oval}=require('../../../../../B06/v0.0.1/goods/source/clay.cjs')
const grades={
 S:['fff08c e4921c 8f380e','fff9b8 ffc13b b15713','fffbd6 ffdd62 e68816'],
 A:['ffab80 e54a41 911e29','ffca91 f77e61 b62d35','ffdcc1 ff987a e55142'],
 B:['73dfbf 248b78 104c52','c7f7c9 58bda4 18685f','defdcd 88e0bb 38a48b'],
 C:['99d0ef 407cb6 23395b','d2f3ff 77b7e0 396dad','e9f9ff a5d9f4 568fcf']
}
const letters={
 S:line('M164 77 C141 56 88 60 88 94 Q88 116 130 122 Q173 129 172 155 C171 190 110 193 86 169',36),
 A:line('M76 178 L125 65 Q128 60 131 65 L180 178 M94 144 L162 144',34),
 B:line('M90 65 L132 65 Q167 65 167 93 Q167 120 132 120 L90 120 M128 120 Q176 119 176 150 Q176 180 131 180 L90 180 L90 65',32),
 C:line('M167 78 C142 54 77 56 77 124 C77 188 140 196 167 166',37)
}
function relief(r,y){
 return g=>{
  g.beginPath()
  for(let i=0;i<360;i++){
   const a=i*Math.PI/180,d=r-3.5*(1-Math.cos(a*12))
   g.lineTo(128+d*Math.cos(a),y+d*Math.sin(a))
  }
  g.closePath();g.fill()
 }
}
function grade(key){
 const m=model(),p=m.layer,[edge,lip,face]=grades[key]
 p('压印章底',relief(117,128),14,edge)
 p('花边轮缘',relief(115,123),13,lip,1,.4)
 p('章面内圈',oval(128,123,102,102),9,edge,2)
 p('软陶章面',oval(128,121,96,96),14,face,1,.5)
 p('深咖字母 '+key,letters[key],7,'684437 35251f 20111b',2)
 return m
}

const gold='fff497 ffc42c c75c0c',honey='ad6225 8d3e14 632515'
const shell='997456 76523b 422c21',rim='9d805f 7e5d45 543a2b'
function starFace(g,k,dy=0){
 const vertices=[]
 for(let i=0;i<10;i++){
  const a=Math.PI*i/5-Math.PI/2,r=(i%2?71:135)*k
  vertices.push([128+Math.cos(a)*r,139+Math.sin(a)*r+dy])
 }
 const lerp=(from,to,t)=>from.map((v,i)=>v+t*(to[i]-v))
 g.beginPath()
 for(let i=0;i<10;i++){
  const v=vertices[i],t=i%2?.095:.265
  const p=lerp(v,vertices[(i+9)%10],t),q=lerp(v,vertices[(i+1)%10],t)
  if(i===0)g.moveTo(...p)
  else g.lineTo(...p)
  g.quadraticCurveTo(...v,...q)
 }
 g.closePath();g.fill()
}
function star(hollow){
 const m=model(),p=m.layer
 const form=(size,y,cut)=>g=>{
  starFace(g,size,y)
  if(hollow){
   g.save();g.globalCompositeOperation='destination-out'
   starFace(g,cut,-3)
   g.restore()
  }
 }
 p('圆角星底',form(1,0,.695),10,hollow?shell:honey)
 p('星章压边',form(.994,-5,.709),10,hollow?rim:'b86c2b 9b4c15 7e2e0a',1)
 if(!hollow)p('奶酪黄填芯',form(.834,-6),27,gold,2,.7)
 return m
}
const products={S:()=>grade('S'),A:()=>grade('A'),B:()=>grade('B'),C:()=>grade('C'),full:()=>star(false),empty:()=>star(true)}
const names={S:'评级 S',A:'评级 A',B:'评级 B',C:'评级 C',full:'实心星',empty:'空心星'}
module.exports={products,names}
