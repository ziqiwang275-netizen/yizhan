'use strict'
// Clay masters use local 256-unit coordinates. Fit the whole miniature before
// moulding individual layers so the light direction is shared across pieces.
const clay=require('../../../../B06/v0.0.1/goods/source/clay.cjs')
const {canvas}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {around,box,oval,line}=clay
const C={
 cream:'fffef5 fff0cf c88951',milk:'ffffff fff7e9 d89b72',paper:'fffff9 fffbf0 c59b7d',tape:'fff9c6 ffdb76 c48130',
 box:'ffe19d f6a654 b35125',kraft:'f9c887 df8c48 963b18',fold:'ed9754 ac5125 682714',cocoa:'a46546 673328 32161b',
 navy:'6b799e 354565 121a35',ink:'534056 292239 130e21',gold:'fff9a8 ffc43b c96011',orange:'ffe088 ff8837 b73216',
 coral:'ffbf8b f65c4e a6212c',red:'ff916c e23742 881830',rose:'ffc0be f46891 b32b5b',petal:'fff1dd ffa7b3 c34c72',
 mint:'edffdb 8fdfb9 359780',jade:'a2f5ce 2db69a 0f635e',pine:'75c7a9 147467 0b384a',leaf:'e9ff9b 8ec946 35652b',
 aqua:'e2ffff 7adce6 2f8fae',frost:'fffffc cef5fa 62a6c7',sky:'d3f1ff 76c9ed 3372ac',blue:'8bceff 3d83d8 243780',
 indigo:'878de7 4a51a4 252452',purple:'c7afff 8962c8 4d2b72',lilac:'fff3ff c8a9ef 745397',iron:'e3f4ff 92a6bf 4d587a'
}
function pose(x,y,angle=0,scale=1){
 return shape=>g=>{g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);around(0,0,0,shape)(g);g.restore()}
}
function sculpt(create){
 const layers=[]
 function p(name,shape,r,paint,depth=0,curve=0){
  const palette=C[paint]||paint
  if(!/^([a-f0-9]{6} ){2}[a-f0-9]{6}$/.test(palette))throw Error('Unknown material '+paint)
  layers.push([name,shape,r,palette,depth,curve])
 }
 create(p)
 const mask=canvas(384,384,g=>{
  g.translate(64,64);g.lineCap=g.lineJoin='round'
  for(const [,shape] of layers)around(0,0,0,shape)(g)
 })
 const data=mask.getContext('2d').getImageData(0,0,384,384).data
 let l=384,t=384,r=0,b=0
 for(let i=0;i<data.length;i+=4)if(data[i+3]>=128){
  const x=i/4%384,y=i/4/384|0
  l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1)
 }
 if(l<2||t<2||r>382||b>382||r<=l||b<=t)throw Error('Check the model bounds')
 const size=234/Math.max(r-l,b-t),q=pose(128-size*((l+r)/2-64),128-size*((t+b)/2-64),0,size)
 const m=clay.model()
 for(const [name,shape,radius,palette,depth,curve]of layers)m.layer(name,q(shape),size*radius,palette,size*depth,curve)
 return m
}
// Front shipping label. The bars are abstract marks without encoded data.
function sticker(p,x,y,scale=1,tilt=0){
 const q=pose(x,y,tilt,scale)
 p('奶白面单',q(box(-50,-31,100,62,9)),6,'paper',3)
 p('条形纹',q([[-37,7],[-26,4],[-18,10],[-3,5],[7,7],[18,3],[25,10]].map(([x,w])=>box(x,-19,w,38,2))),1.5,'ink',.4)
}
function parcel(p){
 p('侧折边','M20 75 L62 31 Q67 25 81 25 L219 25 Q244 25 244 46 L244 165 Q244 178 231 186 L186 219 L26 219Z',13,'kraft')
 p('上盖','M19 75 Q13 64 26 54 L60 30 Q66 25 81 25 L221 25 Q251 25 237 41 L193 80Z',10,'ffe8a9 ffc270 d27839',1,.35)
 p('纸箱正面',box(14,59,187,165,20),18,'box',2,.45)
 p('封口胶','M80 60 L125 25 H181 L137 60 V112 Q137 117 130 115 L119 109 L108 116 L96 109 L84 115 Q80 117 80 112Z',6,'tape',1)
}
function eye(p,x,y,r){
 p('亮眼',oval(x,y,r,r*1.12),r*.7,'ink',1)
 p('眼神光',oval(x-r*.28,y-r*.32,r*.32,r*.34),2,'frost')
}
function bolt(p,q){
 p('闪电',q('M-8 -50 H23 Q30 -50 24 -41 L6 -12 H28 Q36 -12 31 -4 L-8 47 Q-16 56 -14 43 L-7 9 H-31 Q-39 9 -34 0Z'),7,'gold',3)
}
function turn(p,q){
 p('回转箭头',q('M-12 -39 Q-12 -49 -21 -42 L-54 -14 Q-61 -7 -52 0 L-21 26 Q-12 33 -12 21 V8 H11 Q36 8 31 31 Q30 46 42 37 Q65 16 48 -9 Q36 -24 10 -24 H-12Z'),10,'milk',3)
}
module.exports={sculpt,box,oval,line,pose,sticker,parcel,eye,bolt,turn}
