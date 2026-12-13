'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const scripts=[fs.readFileSync(path.join(__dirname,'transom.js'),'utf8').replaceAll('\r','')]
function adapt(code){
 function replace(needle,replacement){
  assert.equal(code.split(needle).length,2,'B11 painter changed: '+needle)
  code=code.replace(needle,()=>replacement)
 }
 // B12 affects only the community window. Keep the B11 contact and pack clocks.
 replace('counter(g,im,m,t,low,leader);runBelt(g,im,m,t,low)',
  'if(m.air&&!low)root.B12Transom.draw(g,o,m.air)\n counter(g,im,m,t,low,leader);runBelt(g,im,m,t,low)')
 replace('...o.actor,t,ms:leader?t-leader.t:-1','...o.actor,t:m.air?.ms??t,ms:leader?t-leader.t:-1')
 return code
}
module.exports={scripts,adapt}
