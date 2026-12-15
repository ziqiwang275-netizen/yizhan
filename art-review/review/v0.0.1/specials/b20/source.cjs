'use strict'
const base=require('../b18/source.cjs')
require('./style.js')
require('./motion.js')
const file=f=>base.file('../b20/'+f),save=(f,b)=>base.save('../b20/'+f,b)
const json=(f,d)=>save(f+'.json',JSON.stringify(d,null,2)+'\n')
module.exports={...base,file,save,json}
