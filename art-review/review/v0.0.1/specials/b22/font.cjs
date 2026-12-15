'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
require('../b17/typeface.js')
const ts=require(process.env.B22_TS||'C:/ProgramData/cocos/editors/Creator/3.8.8/resources/app.asar.unpacked/node_modules/typescript')
const base=new Set(B17Face.chars),all=new Set(base),icons=new Map(),sources=[]
const sourceRoot=path.resolve(__dirname,'../../../../../assets/scripts')
const sort=s=>[...s].sort().join('')
function scan(dir,label){
 for(const name of fs.readdirSync(dir).sort()){
  const f=path.join(dir,name),rel=label+'/'+name
  if(fs.statSync(f).isDirectory()){if(label.startsWith('assets'))scan(f,rel);continue}
  if(!/\.(js|ts)$/.test(name)||/^(samples|typeface)\.js$/.test(name))continue
  const tree=ts.createSourceFile(name,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest)
  assert.equal(tree.parseDiagnostics.length,0,rel)
  const chars=new Set()
  function visit(n){
   if(ts.isStringLiteralLike(n)||ts.isTemplateHead(n)||ts.isTemplateMiddle(n)||ts.isTemplateTail(n)){
    for(const c of n.text){
     if(base.has(c)||/[\u3400-\u9fff\u3000-\u303f\uff01-\uff60\u2010-\u203b]/u.test(c)){
      chars.add(c);all.add(c)
     }else if(!/\s|[\ufe0e\ufe0f\u200d]/u.test(c)){
      if(!icons.has(c))icons.set(c,new Set())
      icons.get(c).add(rel)
     }
    }
   }
   ts.forEachChild(n,visit)
  }
  visit(tree)
  sources.push({file:rel,unique:chars.size,added:sort([...chars].filter(c=>!base.has(c)))})
 }
}
scan(sourceRoot,'assets/scripts')
for(const b of ['b18','b19','b20'])scan(path.resolve(__dirname,'../'+b),b)
const data={chars:sort(all),before:base.size,after:all.size,added:sort([...all].filter(c=>!base.has(c))),sources,
 symbols:[...icons].map(([c,files])=>({c,files:[...files]}))}
fs.writeFileSync(path.join(__dirname,'characters.json'),JSON.stringify(data,null,2)+'\n')
execFileSync(process.execPath,['../b17/make-font.cjs','--b22'],{cwd:__dirname,stdio:'inherit'})
const font=fs.readFileSync(path.join(__dirname,'yizhan-round.ttf'))
// Read the actual format 4 cmap and long loca, not just the requested character list.
const tables={}
for(let i=0;i<font.readUInt16BE(4);i++){
 const at=12+i*16
 tables[font.toString('ascii',at,at+4)]=font.readUInt32BE(at+8)
}
const cmap=tables.cmap+12,n=font.readUInt16BE(cmap+6)/2
assert.equal(font.readUInt16BE(cmap),4)
assert.equal(n,all.size+1)
for(const [i,c]of [...data.chars].entries()){
 const pos=cmap+14+2*i,cp=c.codePointAt(0)
 assert.equal(font.readUInt16BE(pos),cp)
 assert.equal(font.readUInt16BE(pos+2*n+2),cp)
 const gid=(cp+font.readUInt16BE(pos+4*n+2))&65535
 assert.equal(gid,i+1)
 const start=tables.loca+4*gid
 if(c.trim())assert(font.readUInt32BE(start+4)>font.readUInt32BE(start),c)
 if(/[0-9]/.test(c))assert.equal(font.readUInt16BE(tables.hmtx+gid*4),589)
}
console.log(data.before,data.after,data.added,sort(icons.keys()))
