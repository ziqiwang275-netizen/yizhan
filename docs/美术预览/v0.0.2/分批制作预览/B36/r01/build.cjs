'use strict'
// 在仓库根目录导出。存档 API 使用隔离内存后端，输出仅在本批目录。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module')
const {createCanvas}=require('@napi-rs/canvas')
Module.registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&!spec.endsWith('.ts')&&ctx.parentURL?.includes('/assets/scripts/'))return next(spec+'.ts',ctx)
 return next(spec,ctx)
}})
const read=k=>require(path.resolve('assets/scripts/'+k+'.ts'))
const st=read('platform/storage'),lv=read('core/levels'),meta=read('core/meta'),cat=read('core/categories')
const {Game}=read('core/game'),{buildDailyLevel,buildDailyLeaderboard,dailyRankTier}=read('core/daily')
const put=(k,b)=>fs.writeFileSync(path.join(__dirname,k),b)
const title=fs.readFileSync('assets/scripts/view/AppFlow.ts','utf8').match(/const CHAPTER_NAMES = \[([\s\S]*?)\];/)[1].match(/'[^']*'/g).map(x=>x.slice(1,-1))
const blank=st.loadSave()
let memory=''
st.setStorageBackend({getItem:()=>memory,setItem:(k,v)=>memory=v})
const fresh=()=>structuredClone(blank)
const chapters=title.map((title,i)=>{
 const theme=cat.getSortTheme(cat.sortThemeForChapter(i+1))
 return {title,need:st.CHAPTER_STARS[i],theme:theme.badge.split(' ').pop(),levels:lv.chapterLevels(i+1).map(({id,type,duration,targetScore})=>({id,type,duration,targetScore}))}
})
const profiles={}
for(const [k,n] of Object.entries({new:0,first:1,early:5,gate:10,across:10,mid:55,final:98,complete:99})){
 const a=fresh()
 for(let i=1;i<=n;i++){
  const stars=k==='gate'?(i===1?2:1):k==='complete'?3:[2,3,1][i%3]
  st.recordResult(a,i,['C','B','A','S'][stars],stars,lv.getLevel(i).targetScore)
 }
 if(k==='early')st.recordResult(a,6,'C',0,120)
 if(k==='mid')st.recordResult(a,52,'C',0,1)
 profiles[k]={records:a.records,current:st.highestUnlockedLevel(a),stars:st.totalStars(a),open:chapters.map((c,i)=>st.isChapterUnlocked(a,i+1)),
  unlocked:Array.from({length:99},(_,i)=>st.isUnlocked(a,i+1))}
}
assert.equal(profiles.gate.stars,11);assert.equal(profiles.across.current,11);assert.equal(profiles.final.current,99)
const facilities=meta.FACILITIES.map(f=>{
 const {id,name,maxLevel}=f,states=[]
 for(let i=0;i<=maxLevel;i++){
  const cost=meta.upgradeCost(id,i),a=fresh();a.facilities[id]=i
  if(i===maxLevel)assert.equal(st.upgradeFacility(a,id).reason,'max_level')
  else{
   a.cash=cost-1;assert.equal(st.upgradeFacility(a,id).reason,'insufficient_cash')
   a.cash=cost;assert.equal(st.upgradeFacility(a,id).newLevel,i+1);assert.equal(a.cash,0)
  }
  const short=[i?'每区 +'+i+' 格，上限 6 格':'未扩容，上限 6 格',i?'到达间隔 +'+5*i+'%':'标准流速',i?'自动显形 '+15*i+'%':'手动扫码',i?'大件占 1 格，每局 '+2*i+' 次':'大件占 2 格',i&&id==='clerk'?'每 '+meta.CLERK_INTERVALS[i].toFixed(1)+'s 上架 1 件普通件':'暂无店员','溢出上限 '+(3+i)+' 次，S 级 ≤1'][meta.FACILITIES.indexOf(f)]
  states.push({cost,short,full:f.effectText(i)})
 }
 return {id,name,maxLevel,states}
})
const tasks=meta.DAILY_TASKS.map(({id,title,desc,target,rewardCash})=>({id,title,desc,target,rewardCash}))
const rewards=meta.CHECK_IN_REWARDS
const date=new Date(2026,11,17,12)
for(const task of tasks){
 const a=fresh(),d=st.ensureDailyTasks(a,date)
 assert.equal(st.claimDailyTask(a,task.id,date),0);d.progress[task.id]=task.target
 assert.equal(st.claimDailyTask(a,task.id,date),task.rewardCash);assert.equal(st.claimDailyTask(a,task.id,date),0)
}
for(let i=0;i<14;i++){
 const a=fresh();a.checkIn.totalDays=i
 const r=rewards[i%7],before=a[r.currency]
 assert.deepEqual(st.claimCheckIn(a,date),r);assert.equal(st.claimCheckIn(a,date),null)
 assert.equal(a[r.currency]-before,r.amount);assert.equal(st.checkInCycleDay(a,date),i%7+1)
}
const days=[]
for(let i=0;i<80&&days.length<5;i++){
 const key=st.todayKey(new Date(2026,11,17-i,12))
 const b=buildDailyLevel(key)
 if(days.some(q=>q.title===b.theme.title))continue
 const g=new Game(b.level,b.seed,'daily',meta.NO_BUFFS)
 assert.equal(g.level.label,b.theme.title);assert.equal(g.sortTheme.id,b.theme.sortTheme)
 const entry={title:g.level.label,seed:b.seed,tag:b.seedTag,belts:g.level.belts,cols:g.zones.length,slots:g.zones[0].slots,scale:g.hasOverweight,bin:g.hasReturn,scan:g.hasObscured,theme:g.sortTheme.id}
 const boards={}
 for(const [state,score] of Object.entries({none:0,zero:0,out:300,mid:84000,top:550000,long:144000})){
  const board=buildDailyLeaderboard(key,score,171,85)
  assert.equal(board.seedTag,b.seedTag)
  if(state==='long')board.rows[1].name='南城小区门口的超级快递驿站店长'
  boards[state]={score,history:state==='none'?0:Math.max(score,110320),attempts:state==='none'?0:1,rank:board.playerRank,tier:dailyRankTier(score).name,rows:board.rows}
 }
 days.push({key,card:b.theme.id,title:b.theme.title,tag:b.seedTag,entry,boards})
}
assert.equal(days.length,5)
const book=meta.CODEX_ENTRIES.map(({id,name,category,trait,quip,rewardPraise})=>({id,name,category,trait,quip,rewardPraise}))
const bookFrames=require(path.resolve('assets/resources/clay/frames.json')).book
const files={},root='../../../../../../'
function take(folder,keys,prefix=''){
 for(const k of keys.split(' '))files[prefix+k]=root+'art-review/'+folder+'/'+k+'.png'
}
take('review/v0.0.1/specials/b16/parts','jade cream mint coral biscuit apricot sky oat brass paper')
take('B01/v0.0.1/foundation/icons/png','back next prev check')
take('B01/v0.0.1/foundation/lighting/png','counter_top')
take('B01/v0.0.1/foundation/png','rivet dot pill')
take('B02/v0.0.1/scene','leaves')
take('B02/v0.0.1/tokens/png','cash heart star clock flame cup calendar book task upgrade tape')
take('B03/v0.0.1/actor','desk_left')
take('B07/v0.0.1/levels/marks/mobile','flag lock crown')
take('B07/v0.0.1/levels/awards/mobile','S A B C full empty')
take('B08/v0.0.1/station/mobile',facilities.map(f=>f.id).join(' ')+' gold legend bronze silver platinum')
take('B06/v0.0.1/modes/daily/png',days.map(d=>d.card).join(' '))
files.street=root+'art-review/B02/v0.0.1/scene/street.webp'
files.atlas=root+'assets/resources/clay/collection/book.png'
for(const e of book)for(const p of ['card_','lock_'])assert(bookFrames[p+e.id]?.length>=4,e.id)
assert.equal(new Set(book.map(e=>e.id)).size,30)
for(const f of Object.values(files))assert(fs.existsSync(path.join(__dirname,f)),f)
// 用 B31 的渲染器留出动态资源、章节和收藏数，原文件保持不变。
async function build(){
 const p=require.resolve('../../B31/r02/render.cjs'),m=new Module(p,module)
 m.filename=p;m.paths=Module._nodeModulePaths(path.dirname(p))
 const src=fs.readFileSync(p,'utf8').replace('resourceBar(a,v);modeCards(a,v);subtitle(a,v);mainButton(a,v);footer(a,v)','modeCards(a,v);mainButton(a,v);footer(a,v)').replace(/ txt\('已收集 '\+a.book[^\n]+/,'')
 m._compile(src,p)
 const home=m.exports,metrics=require('../../B31/r02/metrics.json').metrics,windows={}
 await home.prepare()
 fs.mkdirSync(path.join(__dirname,'art'),{recursive:true})
 for(const w of home.windows){
  const {id,W,H,inset,bottom,wx,dy}=w,v=home.info[H],mt=metrics.find(q=>q.id===id&&q.key==='mid')
  windows[id]={W,H,inset,bottom,wx,dy,nav:v.top,v,targets:mt.targets,resources:mt.resources}
  for(const mode of [0,1]){
   const c=home.render(w,{...home.byKey.mid,mode,label:'',dots:[false,false,false,false]})
   const key=id+'home'+mode
   files[key]='art/'+key+'.webp';put(files[key],c.toBuffer('image/webp',96))
  }
 }
 put('data.js','globalThis.B36='+JSON.stringify({chapters,profiles,facilities,tasks,rewards,days,book,bookFrames,files,windows})+';\n')
 console.log(days.map(d=>[d.key,d.title]),chapters.map(c=>c.theme),profiles.mid.current)
}
build()
