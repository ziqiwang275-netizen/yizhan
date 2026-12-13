'use strict'
const path=require('node:path'),assert=require('node:assert/strict')
const {local,b06,read,write,change,study,configs,layouts,windows}=require('./source.cjs')
const relative=file=>path.relative(__dirname,file).replaceAll('\\','/')
const data={layouts,windows,actors:{},sheets:{},under:require('./under/anchors.json'),
 items:{},moving:{night:{lamp0:'under/lamp0.webp',lamp1:'under/lamp1.webp'},
 mega:{grip:'under/clamp.webp',tote:'under/tote.webp'}}}
const pieces=new Set(),painters=[]
for(const [group,{folder,keys}] of Object.entries(configs)){
 // Read only the B06 preview's declared art dependencies. Never run its HTML or plate build.
 const {scripts,refs}=study(folder+'source/render.cjs',source=>{
  const end=source.indexOf('const fx=require')
  assert(end>0)
  return source.slice(0,end)+'\nreturn {scripts,refs}'
 })
 for(const p of scripts)pieces.add(p)
 const assets=data.actors[group]={}
 for(const [name,p]of Object.entries(refs)){
  if(/\d+x\d+$/.test(name))continue
  if(group==='daily'&&!/^(foodPaper|contact|hover|check|lock|belt|meter|ticket|seal_|scan|weigh|rush|badge_(night|mega)|promoSymbol1|night|mega)/.test(name))continue
  assets[name]=relative(p)
 }
 for(const id of keys)for(const o of layouts[id])o.file=relative(refs[o.plate])
 if(group!=='daily'){
  data.sheets[group]=require(b06(folder+'mobile/atlas.json'))
  data.items[group]=require(b06(folder+'source/parts.json')).items.map(x=>x.name)
 }
 let draw=read(b06(folder+'source/scene.js'))
 const insert='g.drawImage(plate,0,0,W,H)'
 draw=change(draw,insert,insert+'\n  if(!low)live.windowLayer?.(g)')
 if(group==='daily')draw=change(draw,"playback:{press:live.press==='pause'?live.push:0}","playback:live.playback||{press:live.press==='pause'?live.push:0}")
 painters.push(draw)
}
const gate=read(local('../rhythm.js'))
const code=[...[...pieces].map(read),...painters,read(local('../../b11/phase1/contact.js')),gate,
 read(local('motion.js')),read(local('scene.js')),read(local('../return.js')),read(local('trial.js'))].map(s=>'(function(){\n'+s+'\n})();').join('\n')
function build(){
 const firstPage=read(local('../phase1/viewer.html'))
 const base=firstPage.split('<style>')[1].split('</style>')[0]
 const html=read(local('viewer.html')).replace('__STYLE__',()=>base)
  .replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
  .replace('__CODE__',()=>code+'\n;(function(){\n'+read(local('viewer.js'))+'\n})()')
 assert(!/__(STYLE|DATA|CODE)__/.test(html))
 write('index.html',html)
 console.log('B12 · 夜市与云仓',Object.keys(layouts).length,'samples,',Buffer.byteLength(html),'bytes')
}
module.exports={data,code,local,layouts,windows}
if(require.main===module)build()
