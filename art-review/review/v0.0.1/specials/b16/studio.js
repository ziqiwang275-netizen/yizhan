'use strict'
;((root)=>{
 const scenes=[
  ['home','首页主按钮',0,1100,3200,'按住「开始分拣」看陶面下沉，滑出再松手可取消。三张模式卡和经营入口也能试按。'],
  ['box','纸箱与层板',2,760,2700,'第 2 关。看箱盖折角、封口锯齿、面单边缘和底部接触影。回放错放、重抓、落章。'],
  ['rack','六列高峰',56,1510,3520,'第 56 关。检查层板厚度、盒底、急件和落章，保留原有三连包计分。'],
  ['props','道具按压',99,490,3600,'三枚道具可以试按。库存先用，免费随后。清仓选择有效列才发货。复位可重试。'],
  ['breath','喘息领取单',99,100,2400,'无库存样本。按三枚键观察光线和位移，选择只影响校样。'],
  ['clear','清仓领取单',99,100,2400,'试按模拟广告后选列，空列或柜外取消。'],
  ['helper','帮手领取单',99,100,2400,'试按模拟广告，观察帮手到岗与余量。'],
  ['rush','冲分挂牌',4,720,2050,'薄荷底配闪电，牌子只在空列内出现。'],
  ['boss','章节 Boss',10,720,2050,'梅红陶面、黄铜包边、皮扣和独立皇冠，1.55 秒退场。'],
  ['final','终章 Boss',99,720,2050,'深红终章牌，保留前两列各五件包裹。'],
  ['promo','大促货架',33,2440,3650,'急件、易碎件与普通箱的面单在同一光向下对照。'],
  ['night','夜市货架',73,1180,3450,'夜景不改面单颜色。看锁列和急件同屏。']
 ].map(([id,title,n,poster,end,hint])=>({id,title,n,poster,end,hint,trial:['props','breath','clear','helper'].includes(id),motion:['box','rack','night'].includes(id)}))
 const scalePath='../../../../../'
 function makeView(scene,i){
  const m=OpeningData,win=m.windows[i],r=m.cases['L'+scene.n],e=r&&m.frames[r.cards[i]]
  const c=scene.motion?SortMotion.prepare(scene.n,i):null
  const paths=c?c.paths:r?Opening.paths(m,r,e):[]
  const keys=scene.n?['well','carton','contact','sky','apricot','mint','cream']:['biscuit','coral']
  if(scene.trial)keys.push('biscuit','paper','pin','oat','teal','ticket')
  if(r?.intro&&!scene.trial)keys.push('brass','pin',scene.n===4?'jade':scene.n===10?'wine':'vermilion')
  return {m,e,r,c,scene,win,i,paths,keys}
 }
 async function load(scene,i,read,make){
  const cfg=makeView(scene,i),{m,e,r,c,win,paths,keys}=cfg
  const materials={},files={},cache=new Map()
  const get=p=>{if(!cache.has(p))cache.set(p,read(p));return cache.get(p)}
  const jobs=keys.map(async k=>materials[k]=await get(B16Parts[k].src))
  if(r)for(const id of ['breath','clear','helper'])jobs.push(get(scalePath+m.library['prop'+id]).then(pic=>materials[id]=pic))
  for(const f of paths)jobs.push(get(scalePath+f).then(pic=>files[f]=pic))
  await Promise.all(jobs)
  let old,art
  if(!r){
   const data=B16HomeData,base=data.windows[win].parts.start[0],w=base.src[2],h=base.src[3]
   const skin=make(w+4,h+4)
   skin.getContext('2d').drawImage(Clay.start(make,materials,w,h),2,2)
   const home=refined=>B11Home(data,win,p=>refined&&p===base.url?skin:get('../b11/phase1/'+p))
   old=await home(false);art=await home(true)
  }else{
   old=c?SortMotion.bind(c,files,make):Opening.bind(m,r,e,files,make)
   art=Clay.adapt(make,materials,old)
  }
  const sources={}
  for(const [k,p]of cache){const a=await p;sources[k]=[a.width,a.height]}
  return {...cfg,old,art,materials,sources}
 }
 function trial(v){
  const a=PropArt.make(v.art,v.scene.id==='props'?'stock':'ad')
  if(v.scene.trial&&v.scene.id!=='props')PropArt.activate(v.art,a,v.scene.id)
  return a
 }
 function model(v){
  if(!v.r)return {targets:v.art.targets,confirm:(...args)=>{v.art.confirm(...args);v.old.confirm(...args)}}
  const a=trial(v)
  return {a,targets:()=>PropArt.controls(v.art,a).map(([id,rect])=>({id,rect,label:id})).concat(a.pick?[{id:'outside',rect:[0,0,v.e.o.W,v.e.o.H],label:'取消'}]:[]),
   confirm:id=>PropArt.activate(v.art,a,id)}
 }
 function demo(v,t,low){
  const main=v.scene.id==='home',dock=v.scene.id==='props'
  const a=main?null:trial(v)
  const id=main?'start':dock?'breath':'ad'
  const down=main?940:dock?400:550,up=down+220
  const contact=B11Contact.create({targets:()=>[{id,rect:[0,0,1,1]}],confirm:()=>{}})
  if(t>=down)contact.begin(1,id,down,low)
  if(t>=up)contact.end(1,up,low,true)
  const depths=contact.frame(t,low)
  if(a&&v.scene.trial){
   if(t>=up){PropArt.activate(v.art,a,id);PropArt.tick(a,t-up)}
   a.depths=depths
  }
  return {a,depths}
 }
 function draw(g,v,t,low,refined=true,live=null){
  const view=refined?v.art:v.old,{materials:m,scene:s}=v
  if(!v.r){
   const d=live||demo(v,t,low)
   view.draw(g,t,low,d.depths)
   return {home:view.status().phase}
  }
  if(s.motion){
   const f=SortMotion.frame(view,t,low),a=SortPaint.draw(g,view,f,false)
   return {score:f.score,combo:f.combo,packed:f.packed,held:f.hand?.zone,stock:f.stock.map(row=>row.length),ticket:a.ticket?.sum}
  }
  const a=s.trial?(live||demo(v,t,low)).a:null
  const opt={low,trial:refined&&a?.modal?{...a,modal:null}:a,hideTip:refined||!v.r.intro}
  const result=Opening.render(g,view,s.trial?0:t,opt)
  const plaque=StageArt.banner(view,t,{low,trial:a})
  if(refined&&plaque)Clay.banner(g,m,view,plaque)
  if(refined&&a?.modal)Clay.modal(g,m,view,a,low)
  return {modes:result.modes,boxes:result.boxes,stock:result.stock,plaque,modal:a?.modal,pick:a?.pick,ads:a?.ads,score:a?.score}
 }
 root.B16={scenes,load,draw,model,trial,demo}
})(globalThis)
