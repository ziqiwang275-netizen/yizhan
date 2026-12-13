'use strict'
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const src=p=>path.resolve(root,p)
const out=(file,buf)=>{const n=src(file);fs.mkdirSync(path.dirname(n),{recursive:true});fs.writeFileSync(n,buf)}
const json=(file,v)=>out(file,JSON.stringify(v,null,2)+'\n')
const png=(file,c)=>out(file+'.png',c.toBuffer('image/png'))
const c=require('../../../B03/v0.0.1/source/common.cjs')
const keys=['beauty','food','digital','clothing','gift']
const labels=['美妆','食品','数码','服饰','礼盒']
module.exports={root,src,out,json,png,c,keys,labels}
