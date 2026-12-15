'use strict'
const fs=require('node:fs'),path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
require('../opening/gallery.js');require('../opening/painters.js');require('../opening/opening.js')
require('../b12/rhythm.js');require('../b12/return.js');require('../b15/fixtures.js');require('../b15/motion.js');require('../b15/draw.js')
require('./home.js');require('./parts.js');require('./clay.js');require('./studio.js')
const file=f=>path.resolve(__dirname,f),save=(f,buf)=>fs.writeFileSync(file(f),buf)
const load=(id,i)=>B16.load(B16.scenes.find(s=>s.id===id),i,p=>loadImage(file(p)),createCanvas)
function render(v,refined=true,t=v.scene.poster,low=false,scale=1){
 const [w,h]=v.win.split('x').map(Number),c=createCanvas(w*scale,h*scale),g=c.getContext('2d')
 g.scale(scale,scale);c.state=B16.draw(g,v,t,low,refined);return c
}
module.exports={file,save,load,render,createCanvas,label}
