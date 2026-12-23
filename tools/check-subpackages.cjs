'use strict'
// node tools/check-subpackages.cjs <Creator 构建根目录> [输出 JSON] [图集来源工程] [--wechat-tap]
// 目录全量计数，只有 game.json 声明且引擎登记的包才从主包扣除。
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const {atlasPath,bundles}=require('./clay-paths.cjs')
const rootDir=path.resolve(__dirname,'..')
const args=process.argv.slice(2).filter(arg=>arg!=='--wechat-tap')
const source=path.resolve(args[2]||rootDir)
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
function inspect(root,platform){
 const folder=path.join(root,platform)
 const manifest=read(path.join(folder,'game.json')),settings=read(path.join(folder,'src/settings.json'))
 const packages=manifest.subpackages??manifest.subPackages??[]
 const effects=fs.readdirSync(path.resolve(__dirname,'../assets/resources/clay/workshop')).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4))
 assert.equal(effects.length,49)
 const music=['M01','M02','M03','M04','M05']
 const names=[...Object.keys(bundles),...music.map(id=>'music'+id)]
 if (platform === 'TapBuild/game') names.push('starter')
 assert.deepEqual(packages.map(p=>p.name).sort(),names.sort())
 assert.deepEqual(settings.assets.subpackages.slice().sort(),names)
 assert.equal(settings.engine.debug,false)
 const engine=platform==='TapBuild/game'?'wechatgame':platform
 assert.equal(settings.engine.platform,engine)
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
   const tracks=name==='workshop'?effects:music.filter(id=>name==='music'+id)
   for(const id of tracks){
     const src=path.resolve(__dirname,'../assets',name==='workshop'?'resources/clay/workshop':'music/'+name,id+'.mp3')
     assert(bytes(src)<=(name==='workshop'?50000:1500000),id+' 超出音频预算')
     const matches=hashes.get(hash(src))
     assert.equal(matches?.length,1,id+' 重复或未打包')
     assert(part.includes(matches[0]),id+' 分包位置有误')
   }
   for(const group of bundles[name]??[]){
     let src=path.join(source,path.relative(rootDir,atlasPath(group)))
     if(engine==='wechatgame'){
       assert(part.some(f=>f.endsWith('.png')) && !part.some(f=>f.endsWith('.webp')),name+' 微信图集须使用 PNG')
       if(group!=='common')src=atlasPath(group)
     }
     if(!fs.existsSync(src)&&['night','mega','book'].includes(group))src=src.replace(/\.png$/,'.webp')
     const matches=hashes.get(hash(src))
     assert.equal(matches?.length,1,group+' 重复或未打包')
     assert(part.includes(matches[0]),group+' 分包位置有误')
     assert(Object.values(config.paths).some(p=>p[0]===group+'/texture'),group)
   }
   sizes[name]=part.reduce((a,f)=>a+bytes(f),0)
   for(const file of part)assert(main.delete(file))
 }
 if(platform==='TapBuild/game'){
   const {readFont}=require('./check-fonts.cjs')
   assert.equal(manifest.productVersion,'0.2.6')
   assert(settings.assets.projectBundles.includes('starter'))
   assert(sizes.starter<930328,'首关分包未小于 0.2.5')
   for (const group of [...bundles.lobby,...bundles.shared,...bundles.workshop,...bundles.region]) {
     const png = fs.readFileSync(group==='common' ? path.join(source,path.relative(rootDir,atlasPath(group))) : atlasPath(group))
     const preview = fs.readFileSync(path.join(folder,bundles.lobby.includes(group)?'':'subpackages/starter',group+'.webp'))
     assert.equal(preview.toString('ascii',8,16),'WEBPVP8X',group)
     assert.equal(preview.readUIntLE(24,3)+1,png.readUInt32BE(16),group+' 宽度变化')
     assert.equal(preview.readUIntLE(27,3)+1,png.readUInt32BE(20),group+' 高度变化')
   }
   const original=path.join(rootDir,'assets/resources/clay/round.ttf')
   const full=hashes.get(hash(original))
   assert.equal(full?.length,1,'完整字体必须仅保留一份')
   assert(full[0].startsWith(path.join(folder,'subpackages/starter')+path.sep))
   const home=[...main].find(f=>path.basename(f)==='round.ttf')
   assert(home && bytes(home)<bytes(original)/2,'缺少精简首页字体')
   const sourceGlyphs=readFont(original),glyphs=readFont(home)
   for(const [ch,glyph] of glyphs)assert.deepEqual(glyph,sourceGlyphs.get(ch),'首页字形变化 '+ch)
   for(const ch of '中文EN 0123456789/选择关卡今日爆单解压分拣驿站升级包裹图鉴每日任务签到第章开业第一天开始继续补星 · 满星重玩终章正在整理驿站…资源加载失败，请点击重试'){
     assert(glyphs.has(ch),'首页缺字 '+ch)
   }
 }
 const total=files.reduce((a,f)=>a+bytes(f),0)
 const mainBytes=[...main].reduce((a,f)=>a+bytes(f),0)
 assert.equal(mainBytes+Object.values(sizes).reduce((a,b)=>a+b),total)
 assert(mainBytes<=3200000,platform+' 超出 3.2 MB 预算 '+mainBytes)
 if(platform==='TapBuild/game')assert(mainBytes<2593958,'主包未小于 0.2.5')
 if(platform==='wechatgame')assert(total<19000000,'微信包体须小于 19 MB，实际 '+total)
 return {mainBytes,total,margin:3200000-mainBytes,firstScreen:mainBytes+sizes.lobby+sizes.musicM01,preload,sizes}
}
const report={}
for(const platform of ['wechatgame',process.argv.includes('--wechat-tap')?'TapBuild/game':'bytedance-mini-game']){
 report[platform]=inspect(path.resolve(args[0]),platform)
 console.log(platform,report[platform])
}
if(args[1])fs.writeFileSync(args[1],JSON.stringify(report,null,2)+'\n')
