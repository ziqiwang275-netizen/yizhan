'use strict'
// Layered props. Working unit is the width of a 360px crate. Positive Y points down.
const {loadImage}=require('@napi-rs/canvas')
const {canvas,fs,path,rect,fade}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const origin=path.resolve(__dirname,'../../../B01/v0.0.1/png')
const out=path.join(__dirname,'parts')
fs.mkdirSync(out,{recursive:true})
function part(name,w,h,fn){
 const layer=canvas(w,h,fn)
 fs.writeFileSync(path.join(out,name+'.png'),layer.toBuffer('image/png'))
}
async function build(){
 const raw=await loadImage(path.join(origin,'box.png'))
 const oak=await loadImage(path.join(origin,'tiles/shelf_11.png'))
 part('ledge',352,91,g=>{
   g.drawImage(oak,18,232,352,60,0,0,352,60)
   g.drawImage(oak,18,0,352,31,0,60,352,31)
   const mask=g.createLinearGradient(0,0,0,91)
   for(const [offset,alpha] of [[0,0],[.23,1],[.77,1],[1,0]])mask.addColorStop(offset,'rgba(0,0,0,'+alpha+')')
   g.globalCompositeOperation='destination-in'
   rect(g,0,0,352,91,0,mask)
 })
 part('body',360,321,g=>{
   // The upper cavity is seen between the two hinged leaves.
   rect(g,9,9,342,98,38,fade(g,9,85,'#ffdc98','#cd7529','#dc8b3a'))
   rect(g,19,18,322,75,30,fade(g,18,60,'#7b391f','#a15125','#ef9d47'))
   g.save()
   g.beginPath();g.roundRect(0,51,360,270,29);g.clip()
   g.drawImage(raw,70,132,1109,988,0,0,360,321)
   g.drawImage(raw,292,284,166,258,125,49.4,110,83.82)
   g.restore()
   rect(g,24,51,315,9,4.5,fade(g,51,9,'#ffdd95','#ffc565','#ffb44f'))
 })
 part('flap',166,59,g=>{
   rect(g,0,0,166,59,11,fade(g,0,59,'#ffedbb','#f6b65c','#b46129'))
   g.save()
   g.beginPath();g.roundRect(1,3,164,49,10);g.clip()
   g.drawImage(raw,252,150,220,162,1,3,164,49)
   g.restore()
   rect(g,4,46,155,6,3,fade(g,46,6,'#ffca80','#ffe4a6','#ffbc64'))
 })
 part('tape',91,110,g=>{
   g.beginPath()
   g.moveTo(10,0);g.lineTo(81,0);g.lineTo(90,55);g.lineTo(90,97)
   g.quadraticCurveTo(90,108,75,108);g.lineTo(15,108);g.quadraticCurveTo(1,108,1,97)
   g.lineTo(1,55);g.closePath();g.clip()
   g.drawImage(raw,482,132,281,340,0,0,91,110)
 })
 part('label',234,181,g=>{
   // Rounded cream waybill and a cellophane edge under the stamp.
   rect(g,1,8,232,172,23,fade(g,8,172,'#873d1099','#95401889'))
   rect(g,1,2,232,172,23,fade(g,2,172,'#fffcf4','#ffe0a8','#c98447'))
   rect(g,2,1,230,167,22,fade(g,1,167,'#ffffff','#fff8e8','#ffe7bd'))
   for(let i=0;i<2;i++)for(let j=0;j<7;j++){
     const x=14+(i?205:0),y=20+j*21
     rect(g,x-3,y-5,6,12,3,'#e4b880')
     rect(g,x-3,y+5,6,3,1,'#fffefa')
   }
 })
}
build().catch(e=>{console.error(e);process.exitCode=1})
