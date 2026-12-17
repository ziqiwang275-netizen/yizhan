'use strict'
const fs=require('node:fs'),path=require('node:path'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas')
require('../../B35/r01/boards.cjs');require('./data.js');require('./model.js');require('./paint.js')
GlobalFonts.registerFromPath(path.join(__dirname,'../../B27/r01/yizhan-round-b27.ttf'),'Round')
let im
const load=async()=>im=await Art37.load(f=>loadImage(path.resolve(__dirname,f)))
function canvas(w,h,scale=2){
 const g=createCanvas(w*scale,h*scale).getContext('2d');g.scale(scale,scale);g.imageSmoothingQuality='high';return g
}
function frame(s,id='390x845',audit,down='',t=800,low=false){
 const {W,H}=B37.windows[id],g=canvas(W,H)
 const hits=Art37.render(g,im,id,s,down,audit,t,low)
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
 const {W,H}=B37.windows[id],w=(W+16)*cases.length+16,g=sheet(w,H+175,title,sub)
 cases.forEach(([title,key,edit],i)=>{
  const s=Flow37.create(key);if(edit)edit(s)
  const x=16+i*(W+16)
  label(g,title,x+W/2,128,20,pine,W-8);g.drawImage(frame(s,id,null,'',s.r?.mode==='challenge'&&s.r.cleared?555:970).c,x,155,W,H)
 })
 save(name,g)
}
async function boards(){
 await load()
 row('dialogs','驿站不慌   /   暂停、道具与复活','B37   ·   R01      先看局内状态，再看消耗和去向',[['每日   ·   暂停','dailyPause'],['喘息   ·   好评兑换','buy'],['爆仓   ·   紧急救场','rescue']])
 row('results','驿站不慌   /   三张收工单','B37   ·   R01      挑战看星章，每日看纪录，解压看整理量',[['闯关   ·   满星','win'],['每日   ·   今日最佳','today'],['解压   ·   主动收工','finish']])
 row('short','360 × 640   /   失败和去向','B37   ·   到时差额、溢出满格、跨章门槛与终章奖励',[['时间到','time'],['提前爆仓','overflow'],['缺一星','gate'],['第 99 关','end']],'360x640')
 row('video','双倍钞票   /   模拟回调','B37   ·   首笔到账保留，视频完整播放后只追加一次',[['等待回调','win',s=>Flow37.act(s,'video')],['播放失败','win',s=>Flow37.finish(s,Flow37.act(s,'video'),'fail')],['重试成功','win',s=>Flow37.finish(s,Flow37.act(s,'video'),'ok')]],'360x640')
 for(const [k,title,file] of [['pause','暂停','journey-pause'],['helper','帮手','real-helper'],['revive','复活','after-revive'],['win','挑战结算','journey-end'],['daily','每日结算','after-dailySettle'],['rest','解压收工','journey-relaxed']]){
  const g=sheet(828,1020,title+'   /   改版前后','390 × 845   ·   左为历史运行截图，右为同条件独立设计稿')
  label(g,'改版前',211,128,20,pine);label(g,'B37   ·   R01',617,128,20,pine)
  g.drawImage(await loadImage(path.resolve(__dirname,'../../../../v0.0.1/正式合并/'+file+'.png')),16,155,390,845)
  g.drawImage(frame(Flow37.create(k)).c,422,155,390,845);save('compare-'+k,g)
 }
}
module.exports={load,frame}
if(require.main===module)boards()
