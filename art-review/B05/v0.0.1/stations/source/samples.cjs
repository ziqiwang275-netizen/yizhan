'use strict'
// Four casting samples at the same scale as B03's fresh shelf inserts.
// Kept local to these B05 trials. Chapter sheets remain in B06.
const {c,out}=require('./plates.cjs')
const {canvas,rect,ellipse,fade,shade}=c.k
function column(g,x,w,...colors){
 const f=g.createLinearGradient(x,0,x+w,0)
 colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
 return f
}
const palette={
 plum:['#402344','#845077','#5c3558','#39213d'],
 gold:['#9a5720','#fff1af','#ffbb53','#a96425'],
 red:['#b83750','#ff8985','#e44c5b','#9f2043']
}
function rouge(g){
 g.translate(109,122);g.rotate(.47)
 const roll=(w,y,h,r,t)=>rect(g,-w/2,y,w,h,r,column(g,-w/2,w,...palette[t]))
 roll(66,-107,125,27,'red')
 g.save();g.translate(0,-90);g.rotate(-.47)
 ellipse(g,0,0,34,18,fade(g,-18,36,'#ffc6aa','#fd6062','#cf244b'))
 ellipse(g,-8,-9,10,3,'#ffd8b8af');g.restore()
 roll(88,-38,92,10,'gold')
 roll(112,10,98,15,'plum')
 roll(115,13,19,6,'gold')
 rect(g,-37,40,9,42,4,'#ffcac255')
}
function burger(g){
 const bun=(x,y,w,h,r)=>rect(g,x,y,w,h,r,fade(g,y,h,'#ffda77','#ec9442','#a64c1c'))
 bun(17,142,206,77,36)
 rect(g,7,117,226,62,29,fade(g,117,62,'#913923','#713323','#42201d'))
 g.beginPath();g.moveTo(21,111);g.lineTo(218,111);g.lineTo(179,156);g.quadraticCurveTo(169,171,155,157);g.closePath()
 g.fillStyle='#ffce38';g.fill()
 rect(g,11,94,218,40,20,fade(g,94,40,'#ff9763','#cc3828','#8e261c'))
 for(let i=0;i<5;i++)ellipse(g,29+45*i,99+(i%2)*5,27,21,fade(g,79,46,'#c2ee6c','#70a536','#387238'))
 g.beginPath();g.moveTo(15,80);g.bezierCurveTo(24,-6,210,-9,225,74)
 g.quadraticCurveTo(229,98,197,98);g.lineTo(42,98);g.quadraticCurveTo(11,100,15,80)
 g.fillStyle=fade(g,15,85,'#fff097','#ffba51','#dd6325');g.fill()
 for(const [x,y]of [[55,63],[96,41],[151,45],[179,64],[111,76]]){
  g.save();g.translate(x,y);g.rotate(x%2?.44:-.46);ellipse(g,0,0,9,5,'#fff7be');g.restore()
 }
}
function phone(g){
 g.translate(120,120);g.rotate(.22)
 rect(g,-74,-107,148,220,34,column(g,-74,148,'#123451','#598fc0','#17243d'))
 rect(g,-72,-112,144,218,31,fade(g,-112,218,'#446384','#182a4a','#0b1e31'))
 rect(g,-57,-98,114,171,19,fade(g,-96,170,'#a1f9fd','#43b4ea','#296dbe'))
 rect(g,-23,-105,46,19,9,'#223252')
 g.save();g.translate(-9,-22);g.rotate(.5);rect(g,-26,-44,19,90,10,'#ffffff89');rect(g,3,-44,10,50,6,'#ffffff99');g.restore()
 ellipse(g,0,88,10,9,'#88a5b6')
}
function shirt(g){
 g.save();g.translate(119,119);g.rotate(-.12)
 const top=fade(g,-106,215,'#97f7ce','#33a68a','#18614f')
 g.beginPath()
 g.moveTo(-32,-96);g.lineTo(-70,-80);g.lineTo(-113,-28)
 g.quadraticCurveTo(-122,-15,-107,-3);g.lineTo(-83,14);g.quadraticCurveTo(-75,20,-63,8)
 g.lineTo(-64,87);g.quadraticCurveTo(-65,99,-49,99);g.lineTo(52,99)
 g.quadraticCurveTo(65,99,65,85);g.lineTo(62,9);g.quadraticCurveTo(74,21,85,13)
 g.lineTo(109,-4);g.quadraticCurveTo(121,-13,112,-30);g.lineTo(68,-81);g.lineTo(32,-96)
 g.closePath();g.fillStyle=top;g.fill();g.lineWidth=6;g.strokeStyle='#1d6c5c';g.stroke()
 ellipse(g,0,-88,41,26,'#c7ffdd');ellipse(g,0,-93,31,17,'#174e48')
 rect(g,-58,36,116,21,5,'#ffeb97');rect(g,10,-34,34,31,7,'#ffcf53')
 g.restore()
}
async function main(){
 await c.load()
 for(const [i,paint] of [rouge,burger,phone,shirt].entries()){
  const item=canvas(240,240,g=>shade(g,4,5,()=>paint(g),'#71310c55'))
  const box=canvas(360,321,g=>c.shelf.box(g,{cx:180,cy:160.5,w:360,col:i,item,shadow:false}))
  out('promo/item'+i+'.png',item.toBuffer('image/png'))
  out('promo/box'+i+'.png',box.toBuffer('image/png'))
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
