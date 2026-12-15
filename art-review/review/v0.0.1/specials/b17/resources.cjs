'use strict'
const {file,json,modules}=require('./source.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas'),{createHash}=require('node:crypto'),{inflateSync}=require('node:zlib')
const root='../../../../../',result={candidates:0,atlas:0,parts:0,modules:0,bytes:0,issues:[]}
function rows(name){
 return fs.readFileSync(file('../b13/phase3/'+name+'.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(row=>row.slice(1,-1).split('","'))
}
async function check(group,f,w,h,size,sha){
 try{
  const buf=fs.readFileSync(file(f)),hash=createHash('sha256').update(buf).digest('hex')
  assert.equal(buf.length,+size)
  assert.equal(hash,sha)
  const im=await loadImage(buf)
  assert.deepEqual([im.width,im.height],[+w,+h])
  result[group]++;result.bytes+=buf.length
 }catch(e){result.issues.push([group,f,e.message.slice(0,180)])}
}
;(async()=>{
 for(const [,,,,p,w,h,size,,sha]of rows('candidates'))await check('candidates',root+p,w,h,size,sha)
 for(const [,p,,w,h,size,,,,,sha]of rows('atlas-pages'))await check('atlas',root+p,w,h,size,sha)
 for(const p of Object.values(B16Parts))await check('parts','../b16/'+p.src,p.width,p.height,p.bytes,p.sha256)
 const html=fs.readFileSync(file('index.html'),'utf8')
 for(const p of [...modules,'viewer.js']){
  assert(html.includes('src="'+p+'"'),p);assert(fs.existsSync(file(p)),p);result.modules++
 }
 assert(inflateSync(Buffer.from(B17Face.bytes,'base64')).equals(fs.readFileSync(file('yizhan-round.ttf'))))
 result.font=B17Face.chars.length
 json('resources',result);console.log(JSON.stringify(result).slice(0,500))
 assert.equal(result.issues.length,0)
})().catch(e=>{console.error(e);process.exitCode=1})
