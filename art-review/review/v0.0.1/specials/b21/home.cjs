'use strict'
// A storyboard, no input binding. The B20 interactive route remains unchanged.
const {load,render,save,assert}=require('../b20/source.cjs')
const sharp=require('sharp')
const {chars}=require('../b22/characters.json')
;(async()=>{
 const states=[
 ['new','开始第 1 关','挑战选关   ·   每日榜   ·   直接解压'],
 ['resume','继续第 25 关','第 3 章   ·   当前第 25 关'],
 ['daily','进入今日爆单','每日无尽   ·   查看今日榜'],
 ['relax','开始解压分拣','不限时   ·   不会失败']]
 for(let i=0;i<4;i++)for(const [id,label,hint]of states){
  const v=await load('home',i),u=v.u
  for(const c of label+hint)assert(chars.includes(c),c)
  v.ui20.cancel()
  if(id==='new'){
   Object.assign(u,{levelProfile:'new',profile:'none',cash:0,praise:0,chapter:1})
   u.tasks.forEach(t=>{t.progress=0;t.claimed=false})
  }
  if(['daily','relax'].includes(id))u.mode=id
  v.ui20.entry={label,hint,affordable:Routes17.M.D.facilities.some((f,j)=>{
   const cost=f.levels[u.levels[j]].cost;return cost!=null&&cost<=u.cash
  })}
  const c=render(v)
  assert.equal(v.targets.find(t=>t.id==='start').label,label)
  assert.equal(v.targets.length,8)
  for(const t of v.targets)assert(Math.min(...t.rect.slice(2))>=44)
  save('../b21/screens/entry-'+id+'-'+i+'.webp',await sharp(c.toBuffer('image/png')).resize(540).webp({quality:92}).toBuffer())
 }
})().catch(e=>{console.error(e);process.exitCode=1})
