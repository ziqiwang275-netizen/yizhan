'use strict'
const assert=require('node:assert/strict')
const {read,save,windows}=require('./source.cjs')
const phases=[1,2,3].map(i=>require('../phase'+i+'/build.cjs'))
// Keep each painter in its own scope, including the two sets of ShopReview symbols.
const code='const sources=[null,'+phases.map(p=>'(function(globalThis){\n'+p.code+
 '\nreturn globalThis})({})').join(',\n')+']\n;'+read('director.js')
const data={windows,phases:[null,{standard:phases[0].data.standard},phases[1].data,phases[2].data]}
function html(){
 return read('viewer.html').replace('__FIXTURES__',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
  .replace('__PLAYERS__',()=>code+'\n;(()=>{\n'+read('viewer.js')+'\n})();')
}
if(require.main===module){
 const page=html()
 assert(!/__(FIXTURES|PLAYERS)__/.test(page))
 save('index.html',page);console.log('B12 · 五景同钟',Buffer.byteLength(page),'bytes')
}
module.exports={html,code,data}
