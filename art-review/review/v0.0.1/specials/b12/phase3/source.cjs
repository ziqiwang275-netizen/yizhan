'use strict'
// Read the B06 painters from the art directory. Every adaptation stays in this process.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createRequire}=require('node:module'),assert=require('node:assert/strict')
const local=f=>path.resolve(__dirname,f),b06=f=>local('../../../../../B06/v0.0.1/'+f)
const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r','')
const write=(name,bytes)=>{
 const file=local(name)
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes)
}
const json=(name,value)=>write(name,JSON.stringify(value,null,2)+'\n')
function change(source,from,to){
 assert.equal(source.split(from).length,2,'Review B06 source anchor: '+from)
 return source.replace(from,()=>to)
}
function study(name,adapt){
 const file=b06(name),fn=vm.compileFunction(adapt(read(file)),['require','__dirname','module'],{filename:file})
 return fn(createRequire(file),path.dirname(file),{exports:{}})
}
const configs={
 night:{folder:'night/',keys:['open','scan','rush']},
 mega:{folder:'mega/',keys:['arrival','finale','brisk']},
 daily:{folder:'modes/',keys:['scan_mystery','heavy_express']}
}
const layouts={}
for(const {folder,keys} of Object.values(configs)){
 const pages=require(b06(folder+'source/layouts.json'))
 for(const k of keys)layouts[k]=pages[k]
}
const windows=layouts.open.map(o=>o.id)
for(const list of Object.values(layouts))assert.deepEqual(list.map(o=>o.id),windows)
module.exports={local,b06,read,write,json,change,study,configs,layouts,windows}
