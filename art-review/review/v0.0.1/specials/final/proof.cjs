'use strict'
const {fs,local,assert,path,windows}=require('../b13/phase3/source.cjs')
const {label}=require(local('art-review/B01/v0.0.1/foundation/source/kit.cjs'))
const {open,canvas,names,ids,idle}=require('../b12/compare/source.cjs')
const {unpack}=require('./atlas.cjs')
const mint='#abecd1',gold='#ffda8b'
function board(w,h,n,name){
 const W=n*(w+16)+32,{c,g}=canvas(W,h,1)
 g.fillStyle='#10352f';g.fillRect(0,0,W,h)
 const text=(s,x,y,size=20,color='#f4fbf7',align='left')=>label(g,s,x,y,size,'heading',color,align)
 const file=path.join(__dirname,'proof',name+'.png')
 fs.mkdirSync(path.dirname(file),{recursive:true})
 return {g,W,text,save:()=>fs.writeFileSync(file,c.toBuffer('image/png'))}
}
async function candidate(win,id){
 const view=await open(win,id)
 if(view.theme!=='community'){
  const mapped=await unpack(view)
  delete view.im.atlas;Object.assign(view.im,mapped.after)
 }
 return view
}
async function lineup(win){
 const [w,h]=win.split('x').map(Number)
 const band=(await open(win,ids[0])).o.hud.y-4
 const {g,W,text,save}=board(w,h+204+band,5,win)
 text('驿站不慌   /   五景操作反馈',24,40,30)
 text('独立美术终审     ·     '+win.replace('x',' × ')+'     ·     1×',W-24,40,20,mint,'right')
 const shots=[['dispatch',1500,'东区压章'],['dense',1060,'食品急件'],['single',2060,'生鲜发货'],['scan',920,'问号揭面'],['finale',2060,'临界发货']]
 for(const [i,[id,ms,caption]] of shots.entries()){
  const x=24+(w+16)*i,{c,g:ctx}=canvas(w,h,1)
  const shop=await candidate(win,ids[i])
  text(names[i],x,92,23,gold)
  text('日常营业',x+w,92,17,mint,'right')
  idle(shop,ctx,shop.peak)
  if(shop.layer)assert(shop.layer.box[1]+shop.layer.box[3]<=band)
  g.drawImage(c,0,0,w,band,x,118,w,band)
  ctx.clearRect(0,0,w,h)
  const v=await candidate(win,id)
  if(i===0){const r=v.draw(ctx,ms,false);assert.equal(r.stats.stamps,1)}
  else {
   const r=v.draw(ctx,ms,{pass:true})
   assert.equal(r.amount,0)
   if(id==='finale')assert(r.state.danger)
   if(id==='scan')assert(r.state.visible)
  }
  text(caption,x,155+band,21)
  text((ms/1000).toFixed(2)+' s',x+w,155+band,18,mint,'right')
  g.drawImage(c,x,180+band)
 }
 save()
}
async function recovery(){
 const v=await candidate('360x640','open'),{o}=v
 const {g,W,text,save}=board(o.W,810,4,'retry'),t=v.api.ShopTrial(v)
 text('回带重抓   /   夜市盲盒',24,36,29)
 text('错列后 64 ms 再拿起     ·     360 × 640',W-24,36,19,mint,'right')
 function at(ms){const {c,g}=canvas(o.W,o.H,1),r=v.draw(g,v.peak,t.frame(ms,false));return {c,...r.state}}
 function add(i,frame,title,detail){
  const x=24+i*(o.W+16)
  text(title,x,88,22,gold);text(detail,x+o.W,88,18,mint,'right')
  g.drawImage(frame.c,x,114)
 }
 function target(n,j=1){const [x,y,w,h]=o.layout.cells[n][j];return [x+w/2,y+h/2]}
 const s=at(0)
 t.begin(10,s.box.x,s.box.y,s.neighbors)
 t.move(300,...target(0));t.end(330,false)
 add(0,at(347),'错放','美妆列提示')
 const b=at(394)
 add(1,b,'正在回带','错误标记保留')
 assert(t.begin(394,b.held.x,b.held.y,b.neighbors))
 add(2,at(394),'原位重抓','旧叉收起')
 t.move(710,...target(v.zone));t.end(755,false)
 const end=at(925)
 assert.equal(end.score,1273)
 add(3,end,'改投潮玩','+'+end.points+' 分')
 text('第二、三幅在同一时刻取样。重抓沿用当前箱体位置，计分只发生在正确投放后。',24,783,18,mint)
 save()
}
;(async()=>{for(const w of windows)await lineup(w);await recovery()})().catch(e=>{console.error(e);process.exitCode=1})
