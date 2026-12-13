'use strict'
const {fs,src,out,png,loadImage,createCanvas,root}=require('./base.cjs')
const sharp=require('sharp')
const boards=require('../board/layouts.json'),q=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const fx=require('./scene.js'),im={},refs={}
const layouts=boards.challenge.map(({id,W,H,s,inset,bottom,wx,dy})=>({id,W,H,s,inset,bottom,wx,dy}))
const pause=title=>({title,kind:'pause'})
const prop=(title,prop,settings)=>({title,kind:'prop',prop,praise:125,stock:0,free:false,...settings})
const cases={
 challenge:pause('挑战 · 暂停'),daily:pause('每日 · 暂停'),
 easy:pause('解压 · 悠闲'),mild:pause('解压 · 舒缓'),brisk:pause('解压 · 轻快'),
 stock:prop('喘息 · 有库存','breath',{stock:2,free:true}),
 free:prop('喘息 · 今日免费','breath',{free:true}),
 poor:prop('喘息 · 好评不足','breath',{praise:32,propUsed:1}),
 spent:prop('喘息 · 视频用尽','breath',{propUsed:2}),
 clear:prop('清仓 · 先选货架','clear'),helper:prop('帮手 · 自动上架','helper'),
 limit:prop('喘息 · 本局用尽','breath',{board:'limit'}),
 emptyShelf:prop('清仓 · 货架全空','clear',{board:'emptyShelf'}),
 revive:{title:'复活 · 挑战',kind:'revive',board:'burst'},
 dailyRevive:{title:'复活 · 每日',kind:'revive',board:'dailyBurst'},
 noRevive:{title:'复活 · 额度用尽',kind:'revive',board:'burst',reviveUsed:1},
 double:{title:'结算 · 双倍钞票',kind:'double',board:'burst',cash:68},
 doubleEmpty:{title:'双倍 · 视频用尽',kind:'double',board:'burst',cash:68,propUsed:2,reviveUsed:1}
}
const data={cases,boards,rules:{total:q.AD_QUOTA_PER_RUN,prop:q.PROP_AD_LIMIT,revive:1,double:1,
 breath:q.BREATH_DURATION,boost:6,freeze:q.REVIVE_BREATH_DURATION,helper:q.HELPER_COUNT,price:q.BREATH_PRICE,free:q.BREATH_FREE_DAILY}}
function add(names,prefix,suffix='.png'){
 for(const k of names.split(' '))refs[k]=src(prefix+k+suffix)
}
for(const [k,group] of Object.entries(boards))for(const o of group)refs[k+'_'+o.id]=src('board/plates/'+k+'_'+o.id+'.webp')
add('pause video wait failed done','signs/mobile/')
add('sweep reset stop','rescue/mobile/')
add('slip strip quiet','mobile/','.webp')
add('breath clear helper','../../../B03/v0.0.1/props/')
add('heart cash','../../../B02/v0.0.1/tokens/png/')
add('retry back check lock close alert','../../../B01/v0.0.1/foundation/icons/png/')
add('scrim secondary_up secondary_down secondary_disabled','../../../B01/v0.0.1/foundation/png/')
add('play','../../../B01/v0.0.1/png/parts/')
add('button','../../../B01/v0.0.1/mobile/parts/')
add('easy mild brisk','../../../B06/v0.0.1/modes/relax/mobile/')
add('promo night','../../../B06/v0.0.1/modes/badges/mobile/')
async function load(){
 await Promise.all(Object.entries(refs).map(async([k,file])=>{im[k]=await loadImage(fs.readFileSync(file))}))
}
function frame(o,id,live={},scale=1,canvas=createCanvas(o.W*scale,o.H*scale)){
 const g=canvas.getContext('2d')
 g.setTransform(scale,0,0,scale,0,0)
 return {c:canvas,...fx.render(g,im,o,data,id,live)}
}
async function html(){
 const imgs={}
 for(const [key,file]of Object.entries(refs)){
  // File URLs resolve relative to index.html. Decode just the selected backdrop.
  if(file.includes('plates')){imgs[key]='board/plates/'+key+'.webp';continue}
  const width=key.startsWith('secondary')||key==='button'?640:192
  const buf=file.endsWith('.webp')?fs.readFileSync(file):await sharp(file).resize({width,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
  imgs[key]='data:image/webp;base64,'+buf.toString('base64')
 }
 const packed=JSON.stringify({layouts,data,imgs}).replaceAll('<','\\u003c')
 const files=['../../../B04/v0.0.1/buttons/source/motion','../../../B04/v0.0.1/buttons/source/playback','source/scene','source/view']
 const code=files.map(n=>'(function(){\n'+fs.readFileSync(src(n+'.js'),'utf8')+'\n})();').join('\n')
 out('index.html',fs.readFileSync(src('source/page.html'),'utf8').replace('__DATA__',()=>packed).replace('__CODE__',()=>code))
 console.log(Object.keys(imgs).length,'images,',fs.statSync(src('index.html')).size,'bytes')
}
module.exports={load,frame,layouts,data,root,src,out,png,createCanvas,im,fx,html}
if(require.main===module)html().catch(e=>{console.error(e);process.exitCode=1})
