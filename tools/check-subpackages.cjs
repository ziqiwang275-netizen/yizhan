'use strict'
// node tools/check-subpackages.cjs <Creator 构建根目录> [输出 JSON]
// 目录全量计数，只有 game.json 声明且引擎登记的包才从主包扣除。
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const {atlasPath,bundles}=require('./clay-paths.cjs')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
function inspect(root,platform){
 const folder=path.join(root,platform)
 const manifest=read(path.join(folder,'game.json')),settings=read(path.join(folder,'src/settings.json'))
 const packages=manifest.subpackages??manifest.subPackages??[]
 const names=Object.keys(bundles).sort()
 assert.deepEqual(packages.map(p=>p.name).sort(),names)
 assert.deepEqual(settings.assets.subpackages.slice().sort(),names)
 assert.equal(settings.engine.debug,false)
 assert.equal(settings.engine.platform,platform)
 const preload=settings.assets.preloadBundles.map(o=>o.bundle)
 const sizes={},files=fs.readdirSync(folder,{recursive:true,withFileTypes:true})
   .filter(f=>f.isFile()).map(f=>path.join(f.parentPath,f.name))
 const bytes=f=>fs.statSync(f).size
 const hashes=new Map()
 for(const file of files){
   const digest=hash(file)
   const matches=hashes.get(digest)||[]
   matches.push(file);hashes.set(digest,matches)
 }
 const main=new Set(files)
 for(const {name,root} of packages){
   assert(!preload.includes(name))
   assert.equal(root.replace(/\/$/,''),'subpackages/'+name)
   const sub=path.resolve(folder,root)
   const config=read(path.join(sub,'config.json'))
   assert.equal(config.name,name)
   assert.deepEqual(config.deps,[])
   assert(bytes(path.join(sub,'game.js'))>0)
   const part=files.filter(f=>path.resolve(f).startsWith(sub+path.sep))
   for(const group of bundles[name]){
     const src=atlasPath(group)
     const matches=hashes.get(hash(src))
     assert.equal(matches?.length,1,group+' 重复或未打包')
     assert(part.includes(matches[0]),group+' 分包位置有误')
     assert(Object.values(config.paths).some(p=>p[0]===group+'/texture'),group)
   }
   sizes[name]=part.reduce((a,f)=>a+bytes(f),0)
   for(const file of part)assert(main.delete(file))
 }
 const total=files.reduce((a,f)=>a+bytes(f),0)
 const mainBytes=[...main].reduce((a,f)=>a+bytes(f),0)
 assert.equal(mainBytes+Object.values(sizes).reduce((a,b)=>a+b),total)
 assert(mainBytes<=3200000,platform+' 超出 3.2 MB 预算 '+mainBytes)
 return {mainBytes,total,margin:3200000-mainBytes,firstScreen:mainBytes+sizes.lobby,preload,sizes}
}
const report={}
for(const platform of ['wechatgame','bytedance-mini-game']){
 report[platform]=inspect(path.resolve(process.argv[2]),platform)
 console.log(platform,report[platform])
}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n')
