'use strict'
const b=require('../b20/source.cjs'),{loadImage}=require('@napi-rs/canvas')
require('../b24/actor.js')
require('./studio.js')
const file=f=>b.file('../b23/'+f),save=(f,bytes)=>b.save('../b23/'+f,bytes)
const rig=()=>Actor24.load(f=>loadImage(file(f)))
module.exports={...b,file,save,rig}
