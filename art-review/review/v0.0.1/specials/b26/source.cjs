'use strict'
const base=require('../b23/source.cjs')
const {loadImage,GlobalFonts}=require('@napi-rs/canvas')
const file=n=>base.file('../b26/'+n),save=(n,b)=>base.save('../b26/'+n,b)
require('../b25/motion.js')
require('./flow.js')
base.assert(GlobalFonts.registerFromPath(file('../b22/yizhan-round.ttf'),'Yizhan Round'))
const load=(id,i=0,u,keep)=>Tour26.load(id,i,n=>loadImage(file(n)),base.createCanvas,u,keep)
function render(v,scale=2){
 const c=base.createCanvas(v.o.W*scale,v.o.H*scale),g=c.getContext('2d')
 g.scale(scale,scale);Tour26.paint(g,v);return c
}
module.exports={...base,file,save,load,render}
