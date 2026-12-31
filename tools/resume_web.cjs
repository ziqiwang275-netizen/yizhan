'use strict'
// node tools/resume_web.cjs --buzzogame
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync, spawnSync } = require('node:child_process')
const assert = require('node:assert/strict')
const { atlasPath } = require('./clay-paths.cjs')
const { verify } = require('./optimize-local.cjs')
const root = path.resolve(__dirname, '..')
process.chdir(root)
const run = (cmd, ...args) => execFileSync(cmd, args, {windowsHide:true,encoding:'utf8',maxBuffer:8<<20}).trim()
const git = (...args) => run('git', ...args)
const read = file => JSON.parse(fs.readFileSync(file,'utf8'))
const webpArgs = ['-quiet','-lossless','-exact','-m','6','-q','100']
const creator = process.env.COCOS_CREATOR || 'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe'
const encoder = path.resolve(path.dirname(creator),'resources/tools/libwebp_win32/bin/cwebp.exe')
const branch = 'release/buzzogame'
const repository = 'ziqiwang275-netizen/yizhan'

function source() {
  assert.equal(git('branch','--show-current'),branch)
  assert.match(git('remote','get-url','origin'),/^(https:\/\/github\.com\/|git@github\.com:)ziqiwang275-netizen\/yizhan(?:\.git)?$/)
  const commit = git('rev-parse','HEAD')
  assert.match(commit,/^[a-f0-9]{40}$/)
  assert.equal(git('rev-parse','--show-toplevel').replaceAll('/',path.sep),root)
  const candidate = !!git('status','--porcelain','-uall')
  return {branch,repository,commit,candidate}
}

async function main() {
  assert.deepEqual(process.argv.slice(2),['--buzzogame'])
  const origin = source()
  const pkg = read('package.json')
  const nodeVersion = process.versions.node
  const creatorVersion = run('powershell.exe','-NoProfile','-Command',
    "(Get-Item -LiteralPath '"+creator.replaceAll("'","''")+"').VersionInfo.ProductVersion")
  const webpVersion = run(encoder,'-version')
  assert.equal(creatorVersion,'3.8.8')
  assert.equal(pkg.creator.version,creatorVersion)
  assert.equal(nodeVersion,'24.22.3')
  assert.equal(webpVersion,'1.0.2')
  assert.equal(require('typescript').version,read('package-lock.json').packages['node_modules/typescript'].version)
  console.log(origin.candidate?'本机未提交验证，基线':'干净来源',origin.commit,'Creator',creatorVersion,'Node',nodeVersion,'WebP',webpVersion)
  const config = read('build-config-web.json')
  assert.equal(config.buildPath,'project://build')
  assert.equal(config.outputName,'web-mobile')
  assert.equal(config.platform,'web-mobile')
  assert.equal(config.startScene,read('assets/scenes/Main.scene.meta').uuid)
  assert.equal(config.scenes[0].uuid,config.startScene)
  assert(!config.debug && !config.sourceMaps && !config.md5Cache)
  assert.deepEqual(config.packages['web-mobile'],{orientation:'portrait',embedWebDebugger:false})
  const tsc = require.resolve('typescript/bin/tsc')
  const check = (...args) => execFileSync(process.execPath,args,{windowsHide:true,stdio:'inherit'})
  check(tsc,'-p','tsconfig.test.json','--noEmit')
  const build = path.join(root,'build')
  fs.mkdirSync(build,{recursive:true})
  assert.equal(fs.realpathSync(build),build)
  const work = fs.mkdtempSync(path.join(build,'bz-'))
  const tests = path.join(work,'compiled')
  check(tsc,'-p','tsconfig.test.json','--outDir',tests)
  check('--test','--test-reporter=dot',path.join(tests,'tests/**/*.test.js').replaceAll('\\','/'))
  const copy = path.join(work,'project')
  // Only take versioned inputs (and explicit working files for local candidates).
  const inputs = ['assets','settings','build-templates/web-mobile','package.json','tsconfig.json','build-config-web.json']
  const list = git('ls-files','-z','--cached','--others','--exclude-standard','--',...inputs).split('\0').filter(Boolean)
  assert(list.includes('assets/scripts/platform/BuzzoGame.ts') && list.includes('assets/scenes/Main.scene'))
  // Use the commit itself for a clean release, never ignored files or editor caches.
  if (!origin.candidate) {
    const archive = path.join(work,'source.tar')
    assert(!git('ls-tree','-r',origin.commit,'--',...inputs).match(/^(120000|160000) /m))
    git('archive','--format=tar','--output='+archive,origin.commit,'--',...inputs)
    fs.mkdirSync(copy)
    run('tar.exe','-xf',archive,'-C',copy)
    assert.deepEqual(read(path.join(copy,'package.json')),pkg)
    assert.deepEqual(read(path.join(copy,'build-config-web.json')),config)
  } else for (const file of list) {
    if (!fs.existsSync(file) && origin.candidate) continue
    assert(fs.lstatSync(file).isFile() && fs.realpathSync(file)===path.resolve(file),file)
    const dest = path.join(copy,file)
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.copyFileSync(file,dest,fs.constants.COPYFILE_EXCL)
  }
  for (const file of fs.readdirSync(path.join(copy,'assets'),{recursive:true})) {
    const src = path.join(copy,'assets',file)
    if (file.endsWith('.meta')) continue
    assert(fs.existsSync(src+'.meta'),'缺少导入元数据 '+file)
    if (fs.statSync(src).isFile()) {
      assert(fs.statSync(src).size>0 && !fs.readFileSync(src).subarray(0,50).toString().startsWith('version https://git-lfs.'),file)
    }
  }
  for (const key of ['home','entry','night','mega','book']) {
    const png = path.join(copy,path.relative(root,atlasPath(key)))
    const webp = png.replace(/\.png$/,'.webp')
    run(encoder,...webpArgs,png,'-o',webp)
    await verify(png,webp)
    if (fs.statSync(webp).size >= fs.statSync(png).size) {
      fs.unlinkSync(webp)
      continue
    }
    const meta = read(png+'.meta')
    meta.files = meta.files.map(x=>x==='.png'?'.webp':x)
    fs.writeFileSync(webp+'.meta',JSON.stringify(meta,null,2))
    fs.unlinkSync(png)
    fs.unlinkSync(png+'.meta')
  }
  const log = path.join(work,'creator.log')
  console.log('Creator 日志',log)
  const fd = fs.openSync(log,'wx')
  const result = spawnSync(creator,['--project',copy,'--build','configPath='+path.join(copy,'build-config-web.json')],
    {cwd:work,windowsHide:true,stdio:['ignore',fd,fd],timeout:600000})
  fs.closeSync(fd)
  if (result.error) throw result.error
  assert([0,36].includes(result.status) && /build Task \(web-mobile\) Finished/i.test(fs.readFileSync(log,'utf8')),
    'Creator 构建未完成，退出码 '+result.status+'，检查 '+log)
  // The website already displays a loading cover. Keep the Creator logo at
  // its minimum display time, only in this disposable web-mobile export.
  const settings = path.join(copy,'build/web-mobile/src/settings.json')
  const web = read(settings)
  assert.equal(web.engine.platform,'web-mobile')
  assert.equal(web.CocosEngine,creatorVersion)
  assert.equal(web.splashScreen.totalTime,2000)
  web.splashScreen.totalTime = 500
  fs.writeFileSync(settings,JSON.stringify(web))
  assert.deepEqual(source(),origin,'构建期间来源改变')
  require('./buzzogame.cjs').deliver(work, { ...origin, gameVersion:pkg.version,creatorVersion,nodeVersion,webpVersion,webpArgs })
}
main().catch(error=>{console.error(error);process.exitCode=1})
