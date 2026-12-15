'use strict'
// Preview only. Compile the current game's engine-independent modules in memory.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const root=path.resolve(__dirname,'../../../../..')
const modules=['core/types','core/rng','core/categories','core/tuning','core/levels','core/shelf','core/meta','core/daily','core/game','platform/storage','platform/ad','platform/sfx']
function bundle(){
 const ts=require('C:/ProgramData/cocos/editors/Creator/3.8.8/resources/app.asar.unpacked/node_modules/typescript')
 let code='(()=>{const lib={},cache={};'
 for(const name of modules){
  const source=fs.readFileSync(path.join(root,'assets/scripts',name+'.ts'),'utf8')
  code+='lib["'+name+'"]=(require,exports)=>{\n'+ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,removeComments:true}}).outputText+'\n};'
 }
 return code+`function get(name){
 if(!cache[name]){
 const exports=cache[name]={}
 lib[name](id=>get(id.startsWith('../')?id.slice(3):name.split('/')[0]+'/'+id.slice(2)),exports)
 }
 return cache[name]
 }
 globalThis.Engine=Object.assign({},...Object.keys(lib).map(get))})();`+tutorial(ts)
}
function tutorial(ts){
 const view=fs.readFileSync(path.join(root,'assets/scripts/view/GameView.ts'),'utf8')
 const method=view.slice(view.indexOf('private resolveTutorialStep('),view.indexOf('private syncTutorial('))
 return ts.transpileModule('const {zoneDisplayName,isLocked,isWrapping}=Engine; class Guide{'+method+'} Engine.guide=Guide.prototype.resolveTutorialStep',{compilerOptions:{target:ts.ScriptTarget.ES2020,removeComments:true}}).outputText
}
module.exports=bundle
if(require.main===module){
 const data=Buffer.from(bundle()),dir='/art-review/review/v0.0.1/specials/full/'
 const mime={'.js':'text/javascript','.html':'text/html','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf'}
 http.createServer((req,res)=>{
  function fail(){res.writeHead(404);res.end()}
  try{
   const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   if(p==='/favicon.ico'){res.writeHead(204);return res.end()}
   if(p==='/'||p===dir){res.writeHead(302,{Location:dir+'index.html'});return res.end()}
   if(!['GET','HEAD'].includes(req.method)||!p.startsWith('/art-review/')||/[\\:]/.test(p))return fail()
   const ext=path.extname(p)
   if(!mime[ext]||ext==='.html'&&p!==dir+'index.html')return fail()
   res.setHeader('Content-Type',mime[ext]);res.setHeader('Cache-Control','no-cache')
   if(p===dir+'engine.js')return res.end(data)
   const f=fs.realpathSync(path.resolve(root,'.'+p))
   if(!f.startsWith(path.join(root,'art-review')+path.sep))return fail()
   fs.createReadStream(f).on('error',fail).pipe(res)
  }catch{fail()}
 }).listen(Number(process.argv[3]||8099),process.argv[2]||'127.0.0.1')
}
