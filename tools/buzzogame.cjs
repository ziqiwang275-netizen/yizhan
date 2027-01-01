'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {atlasPath,bundles} = require('./clay-paths.cjs')
const root = path.resolve(__dirname,'..')
const read = file => JSON.parse(fs.readFileSync(file,'utf8'))
const hash = data => createHash('sha256').update(data).digest('hex')
const slug = 'parcel-pal'
const saveKey = 'yizhan-buhuang-save-v1'
const assetName = /^[a-zA-Z0-9_-][a-zA-Z0-9.@_-]*$/
const runtime = /^(?:index\.html|(?:index|application)\.js|style\.css|cocos-js\/cc\.js|src\/(?:chunks\/bundle\.js|(?:polyfills|system)\.bundle\.js|(?:settings|import-map)\.json|effect\.bin)|assets\/[\w-]+\/(?:index\.js|config\.json|import\/[\da-f]{2}\/[\da-f@-]+\.json|native\/[\da-f]{2}\/[\da-f-]+(?:\/[\w-]+)?\.(?:png|webp|mp3|ttf)))$/

// Exactly the depth-first order of BuzzoGame packageIndex, including siblings
// such as "a" and "a.js". Never sort the resulting full paths.
function index(dir) {
  assert.equal(fs.realpathSync(dir),dir)
  assert(fs.lstatSync(dir).isDirectory())
  const files = []
  function visit(prefix) {
    const seen = new Set()
    for (const name of fs.readdirSync(path.join(dir,prefix)).sort()) {
      const rel = prefix+name
      const file = path.join(dir,rel)
      const stat = fs.lstatSync(file)
      assert(!stat.isSymbolicLink() && (stat.isDirectory() || stat.isFile()),rel)
      if (name === '.DS_Store' && stat.isFile()) continue
      assert(assetName.test(name) && !name.endsWith('.') && !seen.has(name.toLowerCase()) &&
        !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name),rel)
      seen.add(name.toLowerCase())
      if (stat.isDirectory()) visit(rel+'/')
      else {
        const data = fs.readFileSync(file)
        files.push({path:rel,bytes:data.length,sha256:hash(data)})
      }
    }
  }
  visit('')
  return {files,sha256:hash(JSON.stringify(files.map(f=>[f.path,f.sha256])))}
}

function check(dir,project,files) {
  const cfg = read(path.join(dir,'src/settings.json'))
  assert.equal(cfg.engine.platform,'web-mobile')
  assert.equal(cfg.engine.debug,false)
  assert.equal(cfg.screen.orientation,'portrait')
  assert(!cfg.assets.server && !cfg.assets.remoteBundles.length && !cfg.assets.subpackages.length)
  assert.deepEqual(cfg.assets.preloadBundles.map(b=>b.bundle).sort(),['main','resources'])
  const names = ['main','internal','resources',...Object.keys(bundles),...['01','02','03','04','05'].map(n=>'musicM'+n)]
  assert.deepEqual(cfg.assets.projectBundles.sort(),names.sort())
  assert.equal(cfg.launch.launchScene,'db://assets/scenes/Main.scene')
  const paths = new Set(files.map(f=>f.path))
  assert(paths.has('assets/main/import/4e/'+read(path.join(project,'assets/scenes/Main.scene.meta')).uuid+'.json'))
  const text = name => fs.readFileSync(path.join(dir,name),'utf8')
  for (const file of files) {
    assert(runtime.test(file.path) && file.bytes>0,file.path)
    if (file.path.startsWith('assets/')) assert(names.includes(file.path.split('/')[1]),file.path)
    if (/\.(html|css|js|json)$/.test(file.path)) {
      assert(!/file:\/\/\/|https?:\/\/(?:localhost(?=:\d|[/?#])|127\.0\.0\.1)|[CD]:\\|sourceMappingURL|BEGIN [A-Z ]*PRIVATE KEY|github_pat_|AKIA[A-Z0-9]{16}/i.test(text(file.path)),file.path)
    }
  }
  for (const file of ['index.html','application.js','index.js','style.css','cocos-js/cc.js','src/chunks/bundle.js',
    'src/system.bundle.js','src/polyfills.bundle.js','src/import-map.json','src/effect.bin']) assert(paths.has(file),file)
  const html = text('index.html').replaceAll('\r\n','\n')
  const inline = html.match(/<script>([^]*?)<\/script>/)?.[1]
  assert(inline && createHash('sha256').update(inline).digest('base64')==='V7IzGbxdHlWMdRAK376En1HuJF4L3YzB80htz5mLZ18=', '入口与平台 CSP 不匹配')
  for (const [,url] of html.replace(/<!--[^]*?-->/g,'').matchAll(/(?:src|href)="([^"]+)"/g)) assert(paths.has(url),url)
  assert(!/vconsole|eruda/i.test(html) && /showFPS:\s*false/.test(text('application.js')))
  const main = text('assets/main/index.js')
  for (const word of ['BRIDGE_READY','GAME_READY','GAME_START','GAME_END','PLAYER_POINTER',saveKey]) assert(main.includes(word),word)
  for (const name of names) {
    assert(paths.has('assets/'+name+'/index.js'),name)
    const config = read(path.join(dir,'assets',name,'config.json'))
    assert.equal(config.name,name)
    for (const group of bundles[name] || []) {
      assert(Object.values(config.paths).some(p=>p[0]===group+'/texture'),group)
      const png = path.join(project,path.relative(root,atlasPath(group)))
      const file = fs.existsSync(png) ? png : png.replace(/\.png$/,'.webp')
      const uuid = read(file+'.meta').uuid
      const target = 'assets/'+name+'/native/'+uuid.slice(0,2)+'/'+uuid+path.extname(file)
      assert(paths.has(target) && fs.readFileSync(path.join(dir,target)).equals(fs.readFileSync(file)),group)
    }
  }
  assert.equal(files.filter(f=>/\.(png|webp)$/.test(f.path)).length,Object.values(bundles).flat().length)
  const media = files.filter(f=>/\.(?:mp3|ttf)$/.test(f.path))
  const inputs = fs.readdirSync(path.join(project,'assets'),{recursive:true}).filter(f=>/\.(?:mp3|ttf)$/.test(f))
  assert(inputs.length && inputs.length===media.length)
  for (const file of inputs) {
    const source = path.join(project,'assets',file)
    const uuid = read(source+'.meta').uuid
    const match = media.find(f=>f.path.includes('/'+uuid) && f.sha256===hash(fs.readFileSync(source)))
    assert(match,file)
  }
}

function deliver(work,{candidate,...source}) {
  const project = path.join(work,'project')
  const output = path.join(project,'build/web-mobile')
  // Start parser-blocking scripts before lobby artwork on the Web export.
  const page = path.join(output,'index.html')
  const html = fs.readFileSync(page,'utf8')
  const boot = ['src/polyfills.bundle.js','src/system.bundle.js','cocos-js/cc.js']
    .map(src=>'<link rel="preload" href="'+src+'" as="script" fetchpriority="high">')
  // Resolve the level's small bundle and texture descriptors in parallel.
  // Avoid downloading level art or sounds until the player asks for them.
  const filesOnDisk = index(output).files
  let budget = 16 * 1024
  for (const bundle of ['lobby','workshop','shared','region']) {
    const base = 'assets/'+bundle+'/'
    const imports = filesOnDisk.filter(f=>f.path.startsWith(base+'import/'))
    assert.equal(imports.length,1,bundle+' needs one merged descriptor')
    assert(imports[0].bytes <= 16*1024)
    // The gateway already hints lobby and workshop. Avoid a second request.
    if (bundle === 'lobby' || bundle === 'workshop') continue
    for (const name of [base+'config.json',base+'index.js',imports[0].path]) {
      budget -= filesOnDisk.find(f=>f.path===name).bytes
      assert(budget>=0,'Opening descriptor budget exceeded')
      boot.push('<link rel="preload" href="'+name+'" as="'+(name.endsWith('.js')?'script':'fetch')+'" crossorigin fetchpriority="low">')
    }
  }
  assert(html.includes('<head>'))
  fs.writeFileSync(page,html.replace('<head>','<head>\n'+boot.join('\n')))
  const {files,sha256} = index(output)
  check(output,project,files)
  const version = sha256.slice(0,12)
  const release = {schemaVersion:1,slug,...source,platform:'web-mobile',entryPath:'index.html',bridgeVersion:'1.0',
    saveKey,sha256,version,fileCount:files.length,totalBytes:files.reduce((n,f)=>n+f.bytes,0)}
  // V1 permits exactly 18 keys. Mark the candidate root, never add manifest fields.
  const identity = candidate ? 'UNCOMMITTED-base-'+source.commit : source.commit
  const build = path.dirname(work)
  const target = path.join(build,candidate?'local-candidates':'releases',version,identity)
  const pack = path.join('game-assets',slug,version)
  const stage = path.join(work,'delivery')
  fs.mkdirSync(path.join(stage,path.dirname(pack)),{recursive:true})
  for (const f of files) {
    const dest = path.join(stage,pack,f.path)
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.copyFileSync(path.join(output,f.path),dest,fs.constants.COPYFILE_EXCL)
  }
  for (const [name,data] of Object.entries({release,files}))
    fs.writeFileSync(path.join(stage,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
  function verify(folder) {
    assert.deepEqual(fs.readdirSync(folder).sort(),['files.json','game-assets','release.json'])
    assert.deepEqual(fs.readdirSync(path.join(folder,'game-assets')),[slug])
    assert.deepEqual(fs.readdirSync(path.join(folder,'game-assets',slug)),[version])
    for (const name of ['files.json','release.json']) assert(fs.lstatSync(path.join(folder,name)).isFile())
    assert.deepEqual(read(path.join(folder,'files.json')),files)
    assert.deepEqual(read(path.join(folder,'release.json')),release)
    assert.deepEqual(index(path.join(folder,pack)),{files,sha256})
  }
  verify(stage)
  // Reuse immutable output. Reject even cross-commit or cross-channel collisions.
  for (const kind of ['local-candidates','releases']) {
    const dir = path.join(build,kind,version)
    if (fs.existsSync(dir)) {
      assert.equal(fs.realpathSync(dir),dir)
      for (const id of fs.readdirSync(dir)) {
        assert.match(id,/^(UNCOMMITTED-base-)?[0-9a-f]{40}$/)
        assert.equal(fs.realpathSync(path.join(dir,id)),path.join(dir,id))
        assert.equal(read(path.join(dir,id,'release.json')).sha256,sha256,'短版本冲突')
      }
    }
  }
  fs.mkdirSync(path.dirname(target),{recursive:true})
  assert.equal(fs.realpathSync(path.dirname(target)),path.dirname(target))
  if (!fs.existsSync(target)) fs.renameSync(stage,target)
  verify(target)
  console.log(candidate?'本机未提交候选，禁止正式交付':'干净来源构建',target)
  console.log(slug,source.gameVersion,version,sha256,release.fileCount,'文件',release.totalBytes,'字节')
}
module.exports = {index,deliver}
