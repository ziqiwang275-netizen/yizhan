'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const c=require('../../../../B03/v0.0.1/source/common.cjs')
const bench=require('../../../../B03/v0.0.1/source/bench.cjs')
const root=path.resolve(__dirname,'..'),src=f=>path.resolve(root,f)
const out=(f,b)=>{fs.mkdirSync(path.dirname(src(f)),{recursive:true});fs.writeFileSync(src(f),b)}
const png=(f,p)=>out(f+'.png',p.toBuffer('image/png'))
const json=(f,obj)=>out(f,JSON.stringify(obj,null,2)+'\n')
const image=f=>loadImage(fs.readFileSync(src(f)))
module.exports={fs,path,assert,c,bench,loadImage,root,src,out,png,json,image,createCanvas}
