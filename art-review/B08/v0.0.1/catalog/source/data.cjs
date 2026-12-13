'use strict'
// Build-time read only. No Cocos modules and no changes to the game project.
const {registerHooks}=require('node:module'),path=require('node:path'),{pathToFileURL}=require('node:url')
const dir=path.resolve(__dirname,'../../../../../assets/scripts/core')
const base=pathToFileURL(dir+path.sep).href
const hooks=registerHooks({
 resolve(name,ctx,next){return next(ctx.parentURL?.startsWith(base)&&/^\.\/[a-zA-Z_]+$/.test(name)?name+'.ts':name,ctx)},
 load(url,ctx,next){return next(url,url.startsWith(base)&&url.endsWith('.ts')?{...ctx,format:'module-typescript'}:ctx)}
})
try{
 const {CODEX_ENTRIES,CODEX_REWARD_PRAISE}=require(path.join(dir,'meta.ts'))
 const entries=CODEX_ENTRIES.map(({icon,...e},i)=>({...e,no:i+1}))
 const profiles={
  mixed:{title:'分拣途中',ids:entries.filter(e=>![3,6,9,12,15,16,19,21,22,24,26,29].includes(e.no)).map(e=>e.id)},
  all:{title:'全部收集',ids:entries.map(e=>e.id)},
  none:{title:'初次翻阅',ids:[]},
  new:{title:'新收录 · 活蹦乱跳鱼',ids:entries.filter(e=>e.no<24).map(e=>e.id),fresh:'w_fish'}
 }
 module.exports={entries,profiles,reward:CODEX_REWARD_PRAISE}
}finally{hooks.deregister()}
