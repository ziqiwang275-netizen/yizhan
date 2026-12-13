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
 for(const n of ['levels','game','daily','shelf'])Object.assign(exports,require(path.join(dir,n+'.ts')))
}finally{hooks.deregister()}
