'use strict'
// Read the same engine-free sources used by the main branch. Do not mount Cocos or persist a game.
const {fs,path,assert,hash,local,windows,rows}=require('../b13/phase3/source.cjs')
const {execFileSync}=require('node:child_process')
const {stripTypeScriptTypes}=require('node:module'),vm=require('node:vm')
const file=f=>path.resolve(__dirname,f),save=(f,s)=>fs.writeFileSync(file(f),s)
const text=f=>fs.readFileSync(local(f),'utf8').replaceAll('\r','')
const git=(...args)=>execFileSync('git',args,{cwd:local('assets'),encoding:'utf8',windowsHide:true}).trim()
const baseline=git('rev-parse','origin/main')
assert.equal(git('diff','--name-only',baseline,'--','scripts'),'','请先核对主线与本地脚本差异')
const core=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const {Game,LEVELS,DAILY_THEMES,buildDailyLevel,RELAX_TIERS,relaxLevel,isLocked,isWrapping}=core
const layout=require(local('assets/scripts/view/layout.ts'))
const {zoneDisplayName}=require(local('assets/scripts/core/categories.ts'))
const gameView=text('assets/scripts/view/GameView.ts')
const resolver=gameView.match(/  private resolveTutorialStep\([\s\S]*?\n  \}/)[0]
const Guard=vm.runInNewContext(stripTypeScriptTypes('class Guard {'+resolver+'}\nGuard'),{isLocked,isWrapping,zoneDisplayName})
const study=require('./study.cjs')
assert.match(gameView,/game\.sortTheme\.id !== 'region' && this\.tutorialDone/)
assert.match(gameView,/hasSeenTutorial\(save, tut\) \|\| alreadyCleared/)
assert.match(gameView,/age >= 2\.2/);assert.match(gameView,/age > 1\.7/)
const b5=require('../b05/manifest.json'),b6=require('../b06/manifest.json')
require('../b07/gallery.js')
const chapters=B07Gallery.data.levels.chapters,artCourses=chapters.flatMap(c=>c.levels)
assert.deepEqual(artCourses,LEVELS.map(({id,type,duration,targetScore})=>({id,type,duration,targetScore})))
assert.deepEqual(B07Gallery.data.levels,require('../../../../B07/v0.0.1/levels/source/data.cjs').build())
const goods=rows('../../b06/goods')
const themes={},counts={},cases={},frames={},textures={}
const catalog=[['编号','场景','章节或种子','主题','分类方式','种类','限时秒','基础目标','列数','基础格数','带数','列牌顺序','包裹池','磅秤','异常箱','时停教学','首停ms','主题提示','预置数量','事件(进度/类型/零起列)','波次(进度/倍率)','柜型来源','开场样本种子','开场呼号','VIP间隔']]
const sample=s=>b6.entries.find(e=>e.group==='modes'&&e.family===s).o.sample
const inputs=LEVELS.map(l=>['L'+l.id,l,'challenge',1213+l.id])
for(const {id}of DAILY_THEMES){
 const s=sample(id),d=buildDailyLevel(s.dateKey)
 assert.equal(d.theme.id,id);assert.equal(d.seedTag,s.seedTag);assert.equal(d.seed,s.seed)
 inputs.push([id,d.level,'daily',d.seed])
}
for(const {key}of RELAX_TIERS)inputs.push([key,relaxLevel(key),'relax',1213])
function recipe(l,key){
 if(!l.chapter)return ['b06','modes',key]
 if(l.sortTheme==='region'){
  if(l.zones===2)return ['b05','lessons','first']
  if(l.zones===3)return l.slotsPerZone===3?['b05','lessons','pack']:['b05','special','large']
  return l.slotsPerZone===4?['b05','special','scan']:['b05','dispatch','high']
 }
 if(l.sortTheme==='promo'){
  if(l.zones===5)return ['b06','promo','five']
  if(l.slotsPerZone===5)return ['b06','promo','dense']
  return l.packageMix.overweight?['b05','stations','weigh']:['b06','promo','four']
 }
 if(l.sortTheme==='fresh')return ['b06','fresh',l.zones===6?'twin':l.belts===2?'lower':'single']
 if(l.sortTheme==='night')return ['b06','night','open']
 assert.equal(l.sortTheme,'mega')
 return ['b06','mega','arrival']
}
function board(game,key,win,labels){
 const l=game.level,[b,group,family]=recipe(l,key),id=[b,group,family,+game.hasReturn,win].join('/')
 if(frames[id])return id
 const e=(b==='b05'?b5:b6).entries.find(a=>a.group===group&&a.family===family&&a.window===win)
 const {W,H,s,hud,layout,lanes,work,inset,sy,shelfEnd,actor,scale,bin}=e.o
 assert.deepEqual([e.o.rack.cols,e.o.rack.rows,lanes.length],[l.zones,l.slotsPerZone,game.beltCount],id)
 assert.deepEqual(e.o.rack.labels,labels,id)
 assert.equal(!!scale,game.hasOverweight,id)
 assert.equal(!!bin&&l.id!==41,game.hasReturn,id)
 const parts=e.parts.filter(p=>p.role!=='contact')
 const spare=b6.entries.find(t=>t.window===win&&t.family==='five').o.actor
 if(family==='high'){
  const other=b5.entries.find(t=>t.window===win&&t.family==='scan')
  parts.push(...other.parts.filter(p=>['stamp','tape'].includes(p.role)))
 }
 const helper=(l.id===41||family==='weigh')?spare:actor
 const o={W,H,s,hud:{width:W,y:hud.y,h:hud.h},layout,lanes,work,inset,sy,shelfEnd,actor:helper,
  scale,bin:game.hasReturn?bin:null,twin:lanes.length===2}
 frames[id]={o,parts,labels:e.labels,dock:e.dock,printed:parts.some(p=>/^ink|^signs/.test(p.role)),modeCard:group==='modes'}
 return id
}
const tags={region:'片区',promo:'品类',fresh:'单品',night:'单品',mega:'单品'}
for(const [key,l,mode,seed]of inputs){
 const g=new Game(l,seed,mode),theme=g.sortTheme,{id:topic,title,subItemMode}=theme
 if(l.chapter)assert.equal(topic,chapters[l.chapter-1].theme)
 const labels=theme.zones.slice(0,l.zones).map(z=>z.name+(topic==='region'?'区':''))
 if(subItemMode&&!themes[topic]){
  for(const [i,z]of theme.zones.entries())for(const [j,item]of z.items.entries()){
   const found=goods.filter(r=>r[4].startsWith(topic+'-')&&+r[5]===4*i+j)
   assert.equal(found.length,1);assert.deepEqual(found[0].slice(1,2).concat(found[0][3]),[item.name,z.name])
  }
 }
 themes[topic]=title
 const date=l.chapter?'':sample(key).dateKey||''
 if(!l.chapter){
  const a=sample(key)
  assert.deepEqual([a.cols,a.rows,a.belts,a.theme,a.labels,a.mix,a.title,a.scale,a.bin],[l.zones,l.slotsPerZone,g.beltCount,topic,labels,l.packageMix,l.label,g.hasOverweight,g.hasReturn],key)
 }
 const intro=study.intro(l,mode),tip=topic!=='region'&&!l.tutorial&&!intro
 const q=Object.assign(new Guard(),{game:g,tutorialDone:!l.tutorial,tutorialTrackedPkgId:-1})
 const cards=windows.map(w=>board(g,key,w,labels))
 const face=p=>{
  if(['return','overweight','obscured'].includes(p.kind))return null
  const i=theme.zones[p.zone].items.findIndex(v=>v.name===p.itemName)
  if(topic!=='region')assert(i>=0)
  return subItemMode?4*p.zone+i:p.zone
 }
 const stock=g.zones.map(z=>z.items.map(face))
 const belt=[],till=4000
 let lesson=null
 for(let ms=10;ms<=till;ms+=10){
  g.update(.01)
  for(const p of g.belt.slice(belt.length)){
   const item={birth:ms,lane:p.belt,kind:p.kind,face:face(p),id:p.id,urgent:p.urgentTotal}
   belt.push(item);counts[item.kind]=(counts[item.kind]||0)+1
  }
  const step=q.resolveTutorialStep()
  if(step){
   lesson={ms,mode:step.mode,id:step.pkgId,zone:step.targetZone,station:step.station}
   break
  }
 }
 assert.equal(Boolean(lesson),!!l.tutorial,key)
 assert.equal(g.belt.length,belt.length)
 const at=lesson?.ms||till
 for(const [i,p]of g.belt.entries()){
  const item=belt[i],elapsed=(at-item.birth+10)/1000
  assert.equal(p.id,item.id);assert(Math.abs(elapsed/g.beltTime-p.progress)<1e-6,key+' timing')
  if(p.urgentTotal)assert(Math.abs(item.urgent-elapsed-p.urgentLeft)<1e-6)
 }
 const name=l.chapter?'第 '+l.id+' 关':l.label
 const row=cases[key]={key,name,topic,title,subItemMode,mode,date,seed,chapter:l.chapter,level:l.id,type:l.type,goal:l.targetScore,
  cols:l.zones,rows:l.slotsPerZone,lanes:g.beltCount,scale:g.hasOverweight,bin:g.hasReturn,
  seconds:l.duration,limit:g.overflowLimit,travel:g.beltTime,labels,stock,belt,lesson,tutorial:l.tutorial,tip,cards,intro}
 study.capture(row,l,g,face)
 require('./events.cjs').record(l,row,face)
 catalog.push([key,name,l.chapter?chapters[l.chapter-1].name:date?date+' '+sample(key).seedTag:'解压',title,tags[topic],l.type,mode==='challenge'?l.duration:'',mode==='challenge'?l.targetScore:'',l.zones,l.slotsPerZone,g.beltCount,labels.join('/'),Object.keys(l.packageMix).join('/'),+g.hasOverweight,+g.hasReturn,l.tutorial||'',lesson?.ms||'',+tip,stock.map(a=>a.length).join('/'),l.events.map(x=>[x.at,x.kind,x.zone??''].join('/')).join(' '),l.waves.map(x=>x.at+'/'+x.rate).join(' '),cards[0].split('/').slice(0,3).join('/'),seed,intro?.headline||'',row.step])
}
const groups=Object.values(cases)
assert.equal(groups.length,107);assert.equal(groups.filter(r=>r.tip).length,66)
assert.equal(goods.length,72);assert.equal(new Set(goods.map(r=>r[0])).size,66)
const fx=['B05/crew/art','B04/seal/pack','B05/crown/art','B04/actor/shift','B04/meter/meter','B04/belt/belt','B05/fragile/parcel','B05/large/parcel','B05/scan/parcel','B05/urgent/parcel','B05/weigh/device','B05/returns/device','B06/fresh/market/source/sign']
const scripts=fx.map(f=>text('art-review/'+f.replace('/','/v0.0.1/')+'.js'))
const meter=scripts.findIndex(s=>s.includes('root.MeterFX'))
assert(scripts[meter].includes('const title=daily?'))
scripts[meter]=scripts[meter].replace('const title=daily?', 'const title=opts.stageTitle?opts.stageTitle:daily?')
scripts.push(...['../b11/phase1/contact.js','stage.js','prop.js'].map(f=>fs.readFileSync(file(f),'utf8').replaceAll('\r','')))
save('painters.js',study.code.replaceAll('\r','')+"'use strict'\n;(function(module){\n"+scripts.join('\n;\n')+'\n})()\n')
const library={...b5.keys.dispatch,...b6.keys.modes,...b6.keys.promo,...b5.keys.special}
for(let i=0;i<4;i++)library['region'+i]=b5.keys.special['scanZone'+i]
for(const topic of ['promo','fresh','night','mega']){
 const atlas=b6.data[topic].atlas.sprites
 for(const [k,crop]of Object.entries(atlas))if(/^(symbol|plaque|parcel)/.test(k))library[topic+'_'+k]={page:b6.keys[topic].atlas,crop}
}
const assets={...b5.textures,...b6.textures}
const manifest={windows,chapters:chapters.map(c=>c.name),cases,frames,library,span:4000,
 beltX:[layout.beltX(0)/layout.DESIGN_W,layout.beltX(1)/layout.DESIGN_W]}
const overview={baseline,study:study.finish(),events:require('./events.cjs').finish(save),challenge:LEVELS.length,chapters:chapters.length,daily:DAILY_THEMES.length,relax:RELAX_TIERS.length,frames:Object.keys(frames).length,
 themeTips:groups.filter(a=>a.tip).length,tutorials:groups.filter(a=>a.lesson).map(a=>[a.key,a.tutorial,a.lesson.ms]),counts,goods:goods.length,uniqueGoods:new Set(goods.map(r=>r[0])).size}
const files=new Set()
require('./painters.js');require('./opening.js')
for(const group of groups)for(const row of [group,...[...group.studies,...(group.events||[])].map(c=>Opening.eventCase(group,c))])for(const id of row.cards)for(const p of Opening.paths(manifest,row,frames[id]))files.add(p)
for(const p of files){
 const a=assets[p];assert(a,p)
 const buf=fs.readFileSync(local(p))
 assert.equal(hash(buf),a.sha256,p)
 textures[p]=a
}
overview.files=files.size;overview.bytes=Object.values(textures).reduce((s,t)=>s+t.bytes,0)
save('resources.json',JSON.stringify(textures,null,2)+'\n')
save('gallery.js','globalThis.OpeningData='+JSON.stringify(manifest)+';\n')
save('levels.csv','\ufeff'+catalog.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
save('summary.json',JSON.stringify(overview,null,2)+'\n')
console.log(overview)
