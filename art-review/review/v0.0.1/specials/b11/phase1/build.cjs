'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const local=f=>path.resolve(__dirname,f)
const read=f=>fs.readFileSync(local(f),'utf8')
const pages=['home','dialog','reward']
const data={},scripts=[read('contact.js'),read('sequence.js')]
for(const id of pages){
 const part=require('./'+id+'/bundle.cjs')
 data[id]=part.data
 scripts.push(...part.scripts)
}
const code=scripts.map(s=>'(function(){\n'+s+'\n})();').join('\n')
const windows=Object.keys(data.home.windows)
assert.equal(windows.length,4)
function build(){
 const html=read('viewer.html').replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
  .replace('__CODE__',()=>code+'\n;(function(){\n'+read('viewer.js')+'\n})()')
 assert(!html.includes('__DATA__')&&!html.includes('__CODE__'))
 fs.writeFileSync(local('index.html'),html)
 console.log('B11',pages,windows,Buffer.byteLength(html),'bytes')
}
module.exports={data,code,windows,pages,local}
if(require.main===module)build()
