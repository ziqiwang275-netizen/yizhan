'use strict'
// 在仓库根运行。只在独立临时目录编译和回放，结果写于本批次。复用已安装的校样工具。
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto')
const {execFileSync,spawnSync}=require('node:child_process'),assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas')
const dir=path.relative(process.cwd(),path.resolve(__dirname,'../..')),at=(n)=>path.join(dir,'B'+n,n===31?'r02':'r01')
const root=process.cwd(),read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const creator='/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/Resources'
const tsc=process.env.B40_TSC||creator+'/app.asar.unpacked/node_modules/typescript/lib/tsc.js'
const cc=process.env.B40_CC||creator+'/resources/3d/engine/bin/.declarations/cc.d.ts'
const types=path.dirname(path.dirname(require.resolve('@types/node/package.json')))
const version=execFileSync(process.execPath,[tsc,'-v'],{encoding:'utf8'}).trim()
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const tmp=process.argv[2]?path.resolve(process.argv[2]):fs.mkdtempSync(path.join(os.tmpdir(),'yizhan-B40.'))
function run(){
 const cfg=json('tsconfig.test.json')
 cfg.compilerOptions={...cfg.compilerOptions,rootDir:root,outDir:tmp+'/test-out',typeRoots:[types]}
 cfg.include=cfg.include.map(s=>s.endsWith('cc.d.ts')?cc:path.resolve(s))
 fs.writeFileSync(tmp+'/tsconfig.json',JSON.stringify(cfg))
 const call=(name,args,cwd=root)=>{
  const job=spawnSync(process.execPath,args,{cwd,encoding:'utf8',maxBuffer:10*1024*1024})
  fs.writeFileSync(tmp+'/'+name+'.log',job.stdout+job.stderr)
  fs.writeFileSync(tmp+'/'+name+'.exit',String(job.status))
  if(job.status!==0)throw Error(name+' '+job.stderr.slice(0,600))
 }
 call('tsc',[tsc,'-p',tmp+'/tsconfig.json','--pretty','false'])
 call('node',['--test',tmp+'/test-out/tests/**/*.test.js'])
 fs.mkdirSync(path.join(tmp,dir),{recursive:true})
 for(const input of ['art-review','assets',dir+'/../../v0.0.1',dir+'/../三屏',dir+'/../改版前基线']){
  fs.symlinkSync(path.resolve(input),path.join(tmp,input),'dir')
 }
 for(let n=27;n<=39;n++){
  const d=dir+'/B'+n
  fs.cpSync(d,tmp+'/'+d,{recursive:true,mode:fs.constants.COPYFILE_FICLONE})
 }
 for(let n=28;n<=39;n++)call('B'+n,['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',at(n)+'/check.cjs'],tmp)
}
async function resources(){
 const base='assets/resources/clay/',frames=json(base+'frames.json'),sheets=[]
 let bytes=0,rgba=0,parts=0,maxSide=0
 for(const [key,entries] of Object.entries(frames)){
  const buf=fs.readFileSync(require(path.resolve('tools/clay-paths.cjs')).atlasPath(key)),{width,height}=await loadImage(buf)
  assert(Math.max(width,height)<=2048)
  const shapes=Object.values(entries)
  for(let j=0;j<shapes.length;j++){
   const [x,y,w,h]=shapes[j]
   assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,key+' '+j)
   for(const [a,b,c,d] of shapes.slice(0,j))assert(x+w<=a||a+c<=x||y+h<=b||b+d<=y,key+' overlap '+j)
  }
  sheets.push({key,width,height,parts:shapes.length,bytes:buf.length,rgba8:width*height*4})
  maxSide=Math.max(width,height,maxSide);bytes+=buf.length;rgba+=width*height*4;parts+=shapes.length
 }
 const font=fs.readFileSync(base+'round.ttf'),review=fs.readFileSync(at(27)+'/yizhan-round-b27.ttf'),index=json(at(27)+'/typeface.json')
 assert.equal(hash(review),index.sha256);assert.equal(hash(font),index.previousSHA256)
 const screens=fs.readdirSync(at(27)).filter(f=>/^(home|l2|l56).*\.png$/.test(f)&&!f.includes('compare'))
 assert.equal(screens.length,19)
 for(const f of screens){const a=await loadImage(at(27)+'/'+f);assert(a.width>0&&a.height>0)}
 function contrast(n){
  const rows=read(at(n)+'/contrast.csv').trim().split(/\r?\n/).slice(1)
  const min=Math.min(...rows.map(line=>Number(line.split(',').at(-1).replaceAll('"',''))))
  assert(min>=4.5)
  return {rows:rows.length,min}
 }
 const buttons=read(at(28)+'/targets.csv').trim().split(/\r?\n/).slice(1).map(r=>r.split(','))
 const side=rows=>Math.min(...rows.map(r=>Math.min(+r[7],+r[8])))
 const tap=side(buttons.filter(r=>r[3]==='tap')),pause=side(buttons.filter(r=>r[2]==='暂停'))
 assert(tap>=44&&pause>=48)
 return {sheets,parts,bytes,rgba,maxSide,font:font.length,candidate:review.length,reviewSha256:index.sha256,B27Decoded:screens.length,archivedContrast:{B27:contrast(27),B31:contrast(31)},archivedTargets:{tap,pause}}
}
function simulate(){
 const mod=n=>require(tmp+'/test-out/assets/scripts/core/'+n+'.js')
 const {simulate,BOT_PROFILES}=mod('bot'),{Game}=mod('game'),{getLevel,RELAX_TIERS,relaxLevel}=mod('levels'),{buildDailyLevel}=mod('daily')
 const profile=BOT_PROFILES.find(p=>p.name==='高手'),hz=60,themes={},games=[]
 function play(mode,key,level,seed){
  const open=new Game(level,seed,mode),theme=open.sortTheme.id
  assert.equal(open.zones.length,level.zones)
  assert(open.zones.every(z=>z.items.length<=z.slots))
  const result=simulate(level,profile,seed,mode,1/hz)
  const {score,placeScore,packScore,duration,grade,stars,cleared,failed,overflow,placed,packs}=result
  assert(score>=0&&score<=placeScore+packScore&&duration>0)
  if(mode==='challenge'){
   themes[theme]=(themes[theme]||0)+1
   assert.equal(cleared,!failed&&grade!=='C')
   if(failed)assert(stars===0&&grade==='C'&&overflow>=open.overflowLimit)
   assert.deepEqual(result,simulate(level,profile,seed,mode,1/hz))
  }
  if(mode==='relax')assert(!failed&&!cleared)
  games.push({mode,key,seed,theme,cols:open.zones.length,belts:open.beltCount,stock:open.zones.map(z=>z.items.length),...result,target:level.targetScore,duration:+duration.toFixed(3)})
 }
 for(let i=1;i<=99;i++)play('challenge',i,getLevel(i),19)
 for(let d=13;d<=17;d++){
  const date='2026-12-'+d,day=buildDailyLevel(date)
  play('daily',date,day.level,day.seed)
 }
 for(const t of RELAX_TIERS)play('relax',t.key,relaxLevel(t.key),19)
 const a=games.filter(g=>g.mode==='challenge')
 return {profile,hz,themes,challenge:{repeatMatches:a.length,cleared:a.filter(g=>g.cleared).length,overflow:a.filter(g=>g.failed).map(g=>g.key),below:a.filter(g=>!g.failed&&!g.cleared).map(g=>g.key)},games}
}
// 把实际模拟结算交给 B37 绘制。奖励区用统一的初始余额，不读取存档。
async function receipts(games){
 const {load}=require('../../B37/r01/boards.cjs')
 const {canvas,rect,text}=require('../../B38/r01/boards.cjs')
 const {getLevel}=require(tmp+'/test-out/assets/scripts/core/levels.js')
 const {calcRunCash,emptyFacilities}=require(tmp+'/test-out/assets/scripts/core/meta.js')
 const {hasAffordableFacilityUpgrade}=require(tmp+'/test-out/assets/scripts/platform/storage.js')
 const im=await load(),sheet=canvas(1128,792,1.5),ink='#114e40'
 rect(sheet,0,0,1128,792,'#fbf0d8');rect(sheet,0,0,1128,86,ink)
 text(sheet,'驿站不慌   /   短屏结算复核',564,28,26,'#fff1d3')
 text(sheet,'B40   ·   固定种子模拟   /   溢出满格时，分数达到目标仍判失败',564,62,18,'#ffdc85')
 const report={pairs:0,overflow:[],issues:[]},chars=require('../../B27/r01/typeface.json').chars
 for(const [id,{W,H}] of Object.entries(B37.windows)){
  const ctx=canvas(W,H)
  for(const r of games.filter(g=>g.mode==='challenge')){
   const lv=getLevel(r.key),cash=calcRunCash(lv.chapter,r.grade,0),total=900+cash
   const up=hasAffordableFacilityUpgrade({cash:total,facilities:emptyFacilities()})
   const s=Flow37.create(r.failed?'overflow':r.cleared?'win':'time')
   s.r={...r,id:r.key,record:r.cleared,rate:Math.round(lv.clearRate*100),remain:Math.ceil(lv.duration-r.duration),
    cash,total,upgrade:up.cheapestName,cost:up.cheapestCost,chapter:0,gap:0,book:'',praise:0}
   const texts=[[],[]],keys=[]
   for(const i of [0,1]){
    const audit=({t,width,limit})=>{
     texts[i].push(t)
     if(width>limit+.16||[...t].some(c=>!chars.includes(c)))report.issues.push([id,r.key,t,width,limit])
    }
    ctx.save()
    const hits=Art37.render(ctx,im,id,s,'',audit,970,!!i)
    ctx.restore()
    keys.push(hits.map(h=>h.key))
    assert(hits.every(h=>h.w>=44&&h.h>=44))
    if(r.failed){
     assert(texts[i].includes('爆仓了')&&!keys[i].includes('next')&&!keys[i].includes('board'))
     assert(keys[i].includes('again')&&keys[i].includes('levels'))
    }
    assert(texts[i].includes(String(r.score)))
    if(!i&&id==='360x640'&&[1,56,99].includes(r.key)){
     const x=12+[1,56,99].indexOf(r.key)*372
     text(sheet,'第 '+r.key+' 关   ·   '+r.grade+' 级   ·   '+(r.failed?'溢出满格':r.stars+' 星'),x+180,113,19,ink)
     sheet.drawImage(ctx.canvas,x,137,W,H)
    }
   }
   assert.deepEqual(texts[0],texts[1]);assert.deepEqual(keys[0],keys[1])
   if(r.failed&&id==='360x640')report.overflow.push({level:r.key,buttons:keys[0],hint:texts[0].find(t=>t.includes('溢出满格'))})
   report.pairs++
  }
 }
 fs.writeFileSync(__dirname+'/results.png',sheet.canvas.toBuffer('image/png'))
 return report
}
async function main(){
 if(!process.argv[2])run()
 const log=read(tmp+'/node.log')
 assert(!read(tmp+'/tsc.log').trim())
 const tests=Object.fromEntries([...log.matchAll(/(?:ℹ|#) (tests|pass|fail|skipped|cancelled|todo) (\d+)/g)].map(m=>[m[1],Number(m[2])]))
 assert(tests.tests>0&&tests.pass===tests.tests&&!tests.fail&&!tests.skipped)
 const browsers={}
 for(let n=28;n<=39;n++){
  const key='B'+n,name=at(n)+'/check.cjs',result=tmp+'/'+at(n)+'/checks.json'
  assert.equal(read(tmp+'/'+key+'.exit').trim(),'0')
  assert.equal(hash(fs.readFileSync(name)),hash(fs.readFileSync(tmp+'/'+name)))
  const values=json(result);assert.equal(values.errors?.length||0,0)
  browsers[key]={revision:path.basename(at(n)),source:hash(fs.readFileSync(name)),result:values}
 }
 const summary={date:new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'}),branch:git('branch','--show-current'),head:git('rev-parse','HEAD'),assets:git('log','-1','--format=%H','--','assets'),os:os.platform()+' '+os.arch()+' '+os.release(),node:process.version,tsc:version,typesNode:require('@types/node/package.json').version,playwright:require('playwright/package.json').version,tests,resources:await resources(),simulation:simulate(),browsers,platform:{integratedBuild:null,wechat:null,douyin:null,players:0}}
 summary.receipts=await receipts(summary.simulation.games)
 console.log('settlement',summary.receipts.pairs,summary.receipts.issues.length,summary.receipts.issues.slice(0,3))
 fs.writeFileSync(__dirname+'/checks.json',JSON.stringify(summary,null,2)+'\n')
 const {games,challenge,themes}=summary.simulation
 console.log(summary.date,tests,themes,challenge)
 console.table(games.filter(g=>[1,2,51,56,99].includes(g.key)||g.mode!=='challenge').map(({key,duration,score,placed,packs,overflow,grade})=>({key,duration,score,placed,packs,overflow,grade})))
}
main().catch(e=>{console.error(e);process.exitCode=1})
