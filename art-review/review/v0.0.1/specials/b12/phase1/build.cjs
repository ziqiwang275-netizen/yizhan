'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const local=f=>path.resolve(__dirname,f)
const read=f=>fs.readFileSync(local(f),'utf8').replaceAll('\r','')
const HOME=require('../../b11/phase1/home/bundle.cjs'),PLAY=require('../../b11/phase2/build.cjs')
const home=require('./home/bundle.cjs'),play=require('./play/bundle.cjs')
const scripts=[read('../rhythm.js'),...HOME.scripts.slice(0,-1),...home.scripts,home.adapt(HOME.scripts.at(-1)),
 ...play.scripts,play.adapt(PLAY.code),read('station.js')]
const code=scripts.map(s=>'(function(){\n'+s+'\n})();').join('\n')
const data={anchors:home.anchors,home:HOME.data,standard:PLAY.data.standard}
const {layouts}=data.standard
assert.deepEqual(layouts.map(o=>o.id),Object.keys(data.home.windows))
function build(){
 const page=read('viewer.html').replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
  .replace('__CODE__',()=>code+'\n;(function(){\n'+read('viewer.js')+'\n})()')
 assert(!page.includes('__CODE__')&&!page.includes('__DATA__'))
 fs.writeFileSync(local('index.html'),page)
 console.log('B12 · 社区驿站',Buffer.byteLength(page),'bytes')
}
module.exports={code,data,layouts,local}
if(require.main===module)build()
