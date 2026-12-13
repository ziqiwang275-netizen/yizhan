'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const local=f=>path.resolve(__dirname,f),read=f=>fs.readFileSync(local(f),'utf8').replaceAll('\r','')
const root='../../../../../B04/v0.0.1/',read4=f=>read(root+f)
const html=read4('index.html'),tag='<script>const B04_DATA='
const a=html.indexOf(tag),b=html.indexOf('</script>',a)
assert(a>0&&b>a)
const {layouts,imgs}=JSON.parse(html.slice(a+tag.length,b).trim().replace(/;$/,''))
for(const o of layouts){
 const name=root+'plates/'+o.id+'.webp'
 assert.equal(fs.readFileSync(local(name)).toString('base64'),imgs[o.id].split(',')[1])
 imgs[o.id]=name
}
const pressure=require('./pressure/bundle.cjs'),seal=require('./seal/bundle.cjs')
const data={standard:{layouts,imgs},pressure:pressure.data}
let src=require('./landing/bundle.cjs').adapt(read4('source/scene.js'))
function patch(from,to){
 assert.equal(src.split(from).length,2,'B04 source changed: '+from)
 src=src.replace(from,()=>to)
}
function section(from,to,replacement){
 const i=src.indexOf(from),j=src.indexOf(to,i)
 assert(i>=0&&j>i,'Missing block '+from)
 src=src.slice(0,i)+replacement+'\n'+src.slice(j)
}
// Only the review painter changes. Retain the original resolve, accept and release calculations.
patch('const pos=belt(m,b,t)', 'const pos=belt(m,b,t)\n for(const e of m.events)if(e.i===i&&e.from)e.retired=true')
patch('d.entered=t;d.target=next','d.entered=t;d.target=next;yieldColumn(m,next,t)')
patch('r=m.events.findLast(e=>e.i===b.i&&t-e.t<e.duration','r=m.events.findLast(e=>e.i===b.i&&!e.retired&&t-e.t<e.duration')
patch('if(!e.from||t-e.t>=e.duration','if(e.retired||!e.from||t-e.t>=e.duration')
section('  const b=m.boxes[e.i],q=span',' if(m.teaching){',[
 '  const b=m.boxes[e.i],p=returnPose(m,b,e,t,low)',
 '  g.save();g.globalAlpha=p.alpha;parcel(g,im,b.col,p.x,p.y,p.w,p.h,p.angle)',
 '  slots.foreground(g,im[o.id],o,p.y,p.h*.56);g.restore()',' }'].join('\n'))
patch('function counter(g,im,m,t,low){','function counter(g,im,m,t,low,lead){')
patch('const lead=m.events.findLast(e=>e.lead)','')
patch('const anim=!!(broken||last?.points)&&','const anim=!!(broken||last?.points&&!lead&&!last.packed)&&')
patch('if(!l||!n||n-1!==l.row','if(!l||l.yielded||!n||n-1!==l.row')
section('function pick(m,t,x,y){','function round(g','')
section('function render(g,im,m,t,low=false){','const api={scenes',read('response.js'))
patch('const api={scenes','const api={returnPose,returning,visibleBatches,scenes')
const parts=[read4('source/slot.js'),seal.script,read4('reward/ticket.js'),read4('actor/shift.js'),read4('meter/meter.js'),
 src,read('scenarios.js'),...pressure.scripts,read('../phase1/contact.js')]
const code=parts.map(s=>'(function(){\n'+s+'\n})();').join('\n')
function build(){
 const page=read('viewer.html').replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
 .replace('__CODE__',()=>code+'\n;(function(){\n'+read('viewer.js')+'\n})()')
 assert(!page.includes('__CODE__')&&!page.includes('__DATA__'))
 fs.writeFileSync(local('index.html'),page)
 console.log('B11 Phase 2 •',Buffer.byteLength(page),'bytes')
}
module.exports={local,read4,code,data,layouts}
if(require.main===module)build()
