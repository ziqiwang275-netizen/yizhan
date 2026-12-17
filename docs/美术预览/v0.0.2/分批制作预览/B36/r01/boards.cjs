'use strict'
const fs=require('node:fs'),path=require('node:path'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas')
require('./data.js');require('./model.js');require('./paint.js')
GlobalFonts.registerFromPath(path.join(__dirname,'../../B27/r01/yizhan-round-b27.ttf'),'Round')
let im
const load=async()=>im=await Shop.load(f=>loadImage(path.resolve(__dirname,f)))
function canvas(w,h,scale=2){
 const g=createCanvas(w*scale,h*scale).getContext('2d');g.scale(scale,scale);g.imageSmoothingQuality='high';return g
}
function frame(s,id='390x845',audit,down=''){
 const {W,H}=B36.windows[id],g=canvas(W,H)
 const hits=Shop.render(g,im,id,s,down,audit)
 return {c:g.canvas,hits}
}
function save(name,g){fs.writeFileSync(path.join(__dirname,name+'.png'),g.canvas.toBuffer('image/png'))}
const pine='#114e40',ink='#362519',paper='#fff8e9',gold='#ffda75'
function label(g,t,x,y,pt,col=ink,max=400){
 g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font='bold '+pt+'px "Heiti TC","PingFang SC",sans-serif';g.fillText(t,x,y,max)
}
function sheet(w,h,title,sub){
 const g=canvas(w,h)
 g.fillStyle='#faecd2';g.fillRect(0,0,w,h);g.fillStyle=pine;g.fillRect(0,0,w,98)
 label(g,title,w/2,32,30,paper,w-30);label(g,sub,w/2,71,17,gold,w-35)
 return g
}
function row(name,title,sub,cases,id='390x845'){
 const {W,H}=B36.windows[id],w=(W+16)*cases.length+16,g=sheet(w,H+175,title,sub)
 cases.forEach(([title,view,key,edit],i)=>{
  const s=Route.create(view,key);if(edit)edit(s)
  const x=16+i*(W+16)
  label(g,title,x+W/2,128,20,pine,W-8);g.drawImage(frame(s,id).c,x,155,W,H)
 })
 save(name,g)
}
const old={
 levels:['改版前基线/journey-levels','第一章选关','new'],
 up:['改版前基线/real-upgrade','货架升至一级','after'],
 task:['../v0.0.1/正式合并/real-claim','每日任务','mix'],
 sign:['../v0.0.1/正式合并/journey-claimed','每日签到','third'],
 rank:['改版前基线/after-DailyBoard','今日榜','none'],
 book:['改版前基线/journey-codex','首屏图鉴','old']
}
async function compare(){
 for(const [u,[file,title,key]] of Object.entries(old)){
  const before=await loadImage(path.join(__dirname,'../../../'+file+'.png')),s=Route.create(u,key)
  if(u==='sign'){Object.assign(s,{total:0,cash:300,praise:0,profile:'first'});Route.act(s,'receive')}
  if(u==='task'){Object.assign(s,{cash:500,praise:0,profile:'new',progress:[3,0,0],claimed:[false,false,false]});Route.act(s,'claim0')}
  if(u==='rank')Object.assign(s,{day:1,cash:9999999,praise:999999,profile:'complete'})
  const g=sheet(840,1020,title+'   /   改版前后','B36     ·     左侧为历史运行截图，右侧为独立校样')
  for(const [i,pic] of [before,frame(s).c].entries()){
   label(g,i?'精修校样':'原版留档',220+i*400,126,20,pine)
   const scale=Math.min(390/pic.width,845/pic.height)
   g.drawImage(pic,220+i*400-pic.width*scale/2,151,pic.width*scale,pic.height*scale)
  }
  save('compare-'+u,g)
 }
}
async function build(){
 await load()
 row('levels','选关   /   章节配送票','旗帜标当前关，星章与最高评级分开显示。锁章提示缺口，终章第 99 关通栏。',[['第六章 · 当前第 56 关','levels'],['第二章 · 差一星','levels','gate'],['第十章 · 终极总 Boss','levels','final']])
 row('station','驿站经营   /   升级、任务与签到','同一资源栏显示钞票、好评与星章。领取后更新余额，已完成项保留在原位。',[['六项设施','up'],['三种任务状态','task'],['第七日 · 领取好评','sign']])
 row('book','包裹图鉴   /   翻页与筛选','全部 30 种，分为普通 8 种、特殊 12 种、奇葩 10 种。剪影也可选中查看条件。',[['首页 · 已收集','book'],['特殊 · 独立筛选','book','mix',s=>Route.act(s,'tab2')],['末页 · 选中剪影','book','last']])
 row('rank','今日爆单   /   同题冲榜','离线固定日期样本。对照未挑战、长昵称与第一名，题目及种子保持一致。',[['未挑战','rank','none'],['长昵称 · 保留分数','rank','long'],['第一名','rank','top']])
 row('short','短屏   /   360 × 640','检查当前关、设施差额、图鉴末页与完整榜单。',[['当前关与评级','levels','early'],['差一张钞票','up','short'],['末页选中','book','last'],['前十名以外','rank','out']],'360x640')
 row('credit','领取与升级   /   本地样本','两次点领只入账一次。第七天增加好评，升级扣除钞票。',[['领取后','task','mix',s=>Route.act(s,'claim0')],['第七天已签','sign','last',s=>Route.act(s,'receive')],['升级后','up','after']],'360x640')
 const g=sheet(1040,1230,'图鉴   /   30 对彩稿与剪影','正式图集    ·    普通 8 种    /    特殊 12 种    /    奇葩 10 种')
 for(const [i,e] of B36.book.entries()){
  const x=17+i%5*202,y=116+Math.floor(i/5)*184
  g.beginPath();g.roundRect(x,y,192,173,14);g.fillStyle=paper;g.fill()
  for(const [j,t] of ['card_','lock_'].entries()){
   const [u,v,w,h]=B36.bookFrames[t+e.id]
   g.drawImage(im.atlas,u,v,w,h,x+12+j*87,y+40,80,80)
  }
  label(g,String(i+1).padStart(2,'0')+'  ·  '+({normal:'普通',special:'特殊',weird:'奇葩'})[e.category],x+96,y+22,15,pine,180)
  label(g,e.name,x+96,y+143,21,ink,178)
 }
 save('pairs',g)
 await compare()
}
if(require.main===module)build()
module.exports={frame,load,canvas,save,sheet,label}
