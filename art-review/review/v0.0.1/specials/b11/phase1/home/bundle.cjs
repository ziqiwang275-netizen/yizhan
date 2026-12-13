'use strict'
// Keep the B13 WebPs at their original paths. Only the small layout manifest is inlined.
const path=require('node:path'),fs=require('node:fs')
const repo=path.resolve(__dirname,'../../../../../../..')
const b02=path.join(repo,'art-review/B02/v0.0.1')
const from13=path.resolve(__dirname,'../../../b13/phase2/home')
const manifest=require(path.join(from13,'manifest.json'))
const relative=f=>path.relative(path.dirname(__dirname),f).replaceAll('\\','/')
const scripts=[path.join(b02,'actor/idle.js'),path.join(b02,'source/press.js'),path.join(__dirname,'paint.js')]
 .map(f=>fs.readFileSync(f,'utf8'))
const data={
 actors:Object.fromEntries(manifest.actors.map(p=>[p.key,relative(path.join(repo,p.file))])),
 windows:{}
}
for(const {id,width,height,targets,actor,layers} of require(path.join(b02,'source/windows.json'))){
 const parts={}
 for(const e of manifest.entries){
  if(e.window!==id||!['back','leaf','front','normal','challenge','dailyRank','relax','start','alerts'].includes(e.key))continue
  parts[e.key]=e.parts.map(({key,file,src,dest})=>({key,src,dest,url:relative(path.join(from13,file))}))
 }
 data.windows[id]={width,height,targets,actor,parts,frames:{leaf:layers.leaf,start:layers.start}}
}
module.exports={scripts,data}
