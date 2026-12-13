'use strict'
// Cross-check saved rows without loading art-review pages or building the game.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {scenes}=require('./scenes.json')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.slice(1,-1).split('","'))
const refs=read('references.csv'),home=read('home-bands.csv')
const metadata=new Map(),digest=new Map()
for(const [id,window,role,file,w,h,bytes,rgba,pw,ph,pbytes,prgba]of refs){
 assert.equal(+w*h*4,+rgba)
 assert.equal(+pw*ph*4,+prgba)
 assert(+pbytes>0)
 if(!digest.has(file)){
  const data=fs.readFileSync(path.resolve(__dirname,'../../../../../..',file))
  assert.equal(data.length,+bytes)
  digest.set(file,createHash('sha256').update(data).digest('hex'))
 }
 metadata.set([id,window,file].join(' '),{bytes:+bytes,rgba8:+rgba,previewBytes:+pbytes,previewRGBA8:+prgba})
}
assert.equal(metadata.size,refs.length)
assert.equal(scenes.length,36)
for(const s of scenes){
 const get=file=>metadata.get([s.id,s.window,file].join(' '))
 const rows=s.files.map(get)
 assert.equal(new Set(s.files.map(f=>digest.get(f))).size,s.files.length,'identical files within '+s.id)
 for(const metric of ['bytes','rgba8','previewBytes','previewRGBA8'])assert.equal(rows.reduce((n,r)=>n+r[metric],0),s[metric])
 assert.equal(s.maxFrame.files.reduce((n,f)=>n+get(f).previewRGBA8,0),s.maxFrame.previewRGBA8)
 assert(s.maxFrame.files.every(f=>s.files.includes(f)))
 if(s.id==='peak'){
  const normal=scenes.find(other=>other.window===s.window&&other.id==='six')
  assert(normal.files.every(f=>s.files.includes(f)))
  assert.equal(s.maxFrame.ms,1510)
 }
 if(s.id==='home'){
  const bands=home.filter(r=>r[0]===s.window)
  assert.deepEqual(bands.map(r=>r[1]),['normal','large','zero'])
  assert.equal(s.previewRGBA8+s.scratchRGBA8-Number(bands[0][9]),Number(bands[0][10]))
 }
}
console.log(scenes.length,'scenes checked,',metadata.size,'references,',digest.size,'paths,',home.length,'split estimates')
