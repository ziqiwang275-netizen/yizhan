'use strict'
// Only the illustrator's build uses level information. No engine, save backend,
// network, ad or gameplay scene is mounted by the offline preview.
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url')
const {fs,path,src,assert,json}=require('./base.cjs')
const scripts=src('../../../../assets/scripts')
const prefix=pathToFileURL(scripts+path.sep).href
const hooks=registerHooks({
 resolve(name,ctx,next){return next(ctx.parentURL?.startsWith(prefix)&&/^\.{1,2}\/[a-zA-Z_/]+$/.test(name)?name+'.ts':name,ctx)},
 load(url,ctx,next){return next(url,url.startsWith(prefix)&&url.endsWith('.ts')?{...ctx,format:'module-typescript'}:ctx)}
})
const {chapterLevels,CHAPTER_COUNT,TOTAL_LEVELS,MAX_STARS}=require(path.join(scripts,'core/levels.ts'))
const {sortThemeForChapter,getSortTheme}=require(path.join(scripts,'core/categories.ts'))
const {isChapterUnlocked,isUnlocked,totalStars,CHAPTER_STARS}=require(path.join(scripts,'platform/storage.ts'))
hooks.deregister()
const app=fs.readFileSync(path.join(scripts,'view/AppFlow.ts'),'utf8')
const names=[...app.match(/const CHAPTER_NAMES\s*=\s*\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(r=>r[1])
const chapters=names.map((name,i)=>{
 const n=i+1,theme=sortThemeForChapter(n),topic=getSortTheme(theme).badge.split(' ').at(-1)
 return {n,name,theme,topic,need:CHAPTER_STARS[i],levels:chapterLevels(n).map(({id,type,duration,targetScore})=>({id,type,duration,targetScore}))}
})
assert.equal(names.length,CHAPTER_COUNT)
assert.equal(CHAPTER_STARS.length,CHAPTER_COUNT)
assert.deepEqual(chapters.flatMap(c=>c.levels.map(l=>l.id)),Array.from({length:TOTAL_LEVELS},(_,i)=>i+1))
function sample(title,start,stars){
 const records={}
 for(const [i,n]of [...stars].entries()){
  assert(isUnlocked({records},i+1),'Unreachable fixture '+(i+1))
  assert('123'.includes(n))
  records[i+1]={stars:+n,grade:'CBAS'[+n]}
 }
 const save={records},total=totalStars(save)
 const pages=chapters.map(ch=>{
  const open=isChapterUnlocked(save,ch.n),gap=Math.max(0,ch.need-total)
  const cards=ch.levels.map(({id})=>{
   const enabled=isUnlocked(save,id),result=records[id]
   const state=!open?'chapter':!enabled?'level':result?'passed':'current'
   return {id,state,enabled,...result}
  })
  return {n:ch.n,open,gap,passed:cards.filter(c=>c.state==='passed').length,cards}
 })
 const current=pages.flatMap(p=>p.cards).filter(c=>c.state==='current')
 assert(current.length<=1)
 return {title,start,total,current:current[0]?.id??null,pages}
}
function build(){
 // Every preset is reachable from the first chapter. These are synthetic
 // scores for comparing art, never read from or written to a player profile.
 const profiles={
  route:sample('首章进行中',1,'321323'),
  new:sample('初次开业',1,''),
  gate:sample('第二章缺一星',2,'2111111111'),
  exact:sample('刚好达标',2,'2211111111'),
  promo:sample('双十一分拣',3,'3212232122'.repeat(2)+'2312'),
  fresh:sample('同城急送',5,'3212232122'.repeat(4)+'3212321'),
  night:sample('星夜大促',7,'3212232122'.repeat(6)+'3231'),
  final:sample('第 99 关待挑战',10,'3212232122'.repeat(9)+'32312213'),
  perfect:sample('全关满星',10,'3'.repeat(TOTAL_LEVELS))
 }
 assert.equal(profiles.perfect.total,MAX_STARS)
 assert.equal(profiles.gate.pages[1].gap,1)
 assert.equal(profiles.exact.pages[1].gap,0)
 assert.equal(profiles.final.current,99)
 return {chapters,profiles,max:MAX_STARS}
}
module.exports={build}
if(require.main===module){
 const data=build();json('source/data.json',data)
 console.log(data.chapters.map(ch=>ch.name+' '+ch.theme+' '+ch.need))
 console.log(Object.values(data.profiles).map(p=>[p.title,p.total,p.current]))
}

