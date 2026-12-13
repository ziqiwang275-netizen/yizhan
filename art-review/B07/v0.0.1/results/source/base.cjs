'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const root=path.resolve(__dirname,'..'),src=p=>path.resolve(root,p)
function out(p,bytes){fs.mkdirSync(path.dirname(src(p)),{recursive:true});fs.writeFileSync(src(p),bytes)}
const json=(p,obj)=>out(p,JSON.stringify(obj,null,2)+'\n')
const png=(p,c)=>out(p+'.png',c.toBuffer('image/png'))
const screens=require('../../levels/source/layouts.json').map(({id,W,H,s,inset,bottom,wx,dy,short,tall})=>({id,W,H,s,inset,bottom,wx,dy,short,tall}))
module.exports={fs,path,assert,sharp,createCanvas,loadImage,src,out,json,png,screens}
