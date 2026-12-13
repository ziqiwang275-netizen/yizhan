'use strict'
// B11 swaps only the revised functions, using the same art keys, hinge data and public PackFX API.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const original=path.resolve(__dirname,'../../../../../../B04/v0.0.1/seal')
const source=fs.readFileSync(path.join(original,'pack.js'),'utf8').replaceAll('\r','')
const revised=fs.readFileSync(path.join(__dirname,'motion.js'),'utf8').replaceAll('\r','')
let script=source
const changed=[]
for(const m of revised.matchAll(/^function (\w+)\([^\n]*\{\n[\s\S]*?^\}/gm)){
 const signature=m[0].split('\n')[0]
 const from=script.indexOf(signature),to=script.indexOf('\n}',from)
 assert(from!==-1&&to>from&&script.indexOf(signature,from+1)===-1,'B04 signature changed: '+signature)
 script=script.slice(0,from)+m[0]+script.slice(to+2)
 changed.push(m[1])
}
assert.deepEqual(changed,['pose','tape','ram','burst','carton'])
module.exports={script,source,original}
