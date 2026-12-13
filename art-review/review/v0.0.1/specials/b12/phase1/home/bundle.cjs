'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const home=require('../../../../../../B02/v0.0.1/source/windows.json')
const anchors=Object.fromEntries(home.map(({id,width,short,panel:p})=>{
 const s=width/360,v=(short?60:68)*s
 // Use the same top-left and fit square as B02/source/home.cjs.
 return [id,{roof:p.roofY,glass:[width-v-3*s,p.table-40*s-.93*v,v]}]
}))
const scripts=[fs.readFileSync(path.join(__dirname,'shade.js'),'utf8')]
function adapt(source){
 function change(from,to){
  assert.equal(source.split(from).length,2,'Check B11 home painter: '+from)
  source=source.replace(from,()=>to)
 }
 change('const o=data.windows[win]', 'const o=data.windows[win],anchor='+JSON.stringify(anchors)+'[win]')
 change('draw(g,ms,low,depths=new Map())','draw(g,ms,low,depths=new Map(),air)')
 change('const seconds=low?0:ms/1000','const seconds=low?0:(air?air.ms:ms)/1000')
 change('paint(parts.back)',[
   'paint(parts.back)',
   'if(air&&!low){',
   ' globalThis.B12Shade.paint(g,anchor,s,air,()=>paint(parts.leaf))',
   '}else{'
 ].join('\n  '))
 change('globalThis.AchaiIdle.draw','}\n  globalThis.AchaiIdle.draw')
 return source
}
module.exports={scripts,adapt,anchors}
