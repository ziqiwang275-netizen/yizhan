// 使用与离线页完全相同的分层和样本绘制校样。
'use strict'
const {prepare,windows,byKey,render,album,note,photo,save,groups}=require('./render.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('node:path')
const ink='#412f23',warm='#ac462b',muted='#745f50',green='#125941'
function crop(c,y,h){
 const thumb=createCanvas(c.width,h*2)
 thumb.getContext('2d').drawImage(c,0,-y*2)
 return thumb
}
async function overview(history){
 const win=windows[history?1:0],{W:w,H:h}=win
 const images=[]
 for(const k of ['fresh','long']){
  images.push(history?await loadImage(path.resolve(__dirname,'../../../改版前基线/'+(k==='fresh'?'width845':'after-home')+'.png')):render(win,byKey[k],true))
  images.push(render(win,byKey[k],false,2,history?0:2))
 }
 const width=w*4+126
 const c=album(width,h+148)
 note(history?'首页  /  从正式运行留档到 B31':'首页和品牌  /  从开业到满星',26,35,27,ink)
 note('驿站不慌    B31   ·   R02     /     '+w+' × '+h,width-26,35,18,green,'right')
 for(let [i,img] of images.entries()){
  const x=25+i*(w+16)+(i>1?28:0)
  note((i<2?'新档开业':'满星续关')+'    /    '+(i%2?'改后   B31':history?'正式留档   f7e1aae':'改前   B28 复排'),x,77,18,i%2?green:muted)
  photo(img,x,98,w,h)
 }
 note(history?'左侧为历史截图，右侧为独立设计。满星样本的收藏数和奖励提醒不同。':'同一组首页数据   ·   上方看店招与抱箱姿态，下方看当前模式和主键。右上角胶囊与安全区为模拟。',25,h+121,16,muted)
 save(c,history?'reference':'overview')
}
async function board(name,title,rows,win,y,h,width=410){
 const pairs=rows.map(([k])=>[true,false].map(old=>crop(render(win,byKey[k],old),y,h)))
 const ht=Math.round(h*width/win.W),ww=width*2+68
 const c=album(ww,95+(ht+53)*pairs.length+16,1.5)
 note(title,24,27,24,ink);note('B31 R02   /   '+win.W+' × '+win.H,ww-24,27,16,green,'right')
 note('改前    B28 复排',24,70,17,muted);note('改后    B31 R02',44+width,70,17,green)
 for(let [i,pair] of pairs.entries()){
  const Y=95+(ht+53)*i
  const [k,s]=rows[i]
  note(byKey[k].title,24,Y+16,17,warm)
  note(s,ww-24,Y+16,16,muted,'right')
  for(let j=0;j<2;j++)photo(pair[j],24+j*(width+20),Y+40,width,ht)
 }
 save(c,name)
}
;(async()=>{
 await prepare()
 const prev=require('../r01/render.cjs')
 await prev.prepare()
 const win=windows[1]
 const pair=[prev.render(win,byKey.mid),render(win,byKey.mid)]
 const poster=album(840,919,1.5)
 note('B31 R01   /   原主键',20,31,21,muted)
 note('B31 R02   /   沿用 B28 主键',430,31,21,green)
 pair.forEach((img,i)=>photo(img,20+i*410,56,390,845))
 save(poster,'button')
 await overview(false);await overview(true)
 const [short,base]=windows
 await board('brand','店招、资源栏与抱箱姿态',[['fresh','翼箱、店名和两爪围住的包裹'],['long','七位钞票  /  六位好评  /  297 星']],base,88,374,477)
 await board('modes','模式返回后的首页',[['mid','点左卡选关，点主键继续第 56 关'],['daily','中卡和主键都先到今日榜'],['mild','右卡和主键都按舒缓档开局']],base,456,241)
 await board('progress','从首关到终章',[['fresh','首次开始'],['retry','已有首关记录'],['second','继续下一关'],['mid','第 6 章'],['end','第 10 章']],short,408,110)
 await board('notifications','经营入口与收藏进度',[['quiet','签到与任务已领，余额不足升级'],['upgrade','升级可用'],['task','每日任务可领'],['fresh','今日可签到'],['all','升级、任务与签到同时提醒'],['maxed','满级后隐藏升级红点']],base,694,123)
 await board('press','主键按下与复位',[['down','键帽和文字同步压低'],['reduced','低动效只加深内框'],['release','松开后恢复厚边']],short,407,114)
 await board('tiers','解压档位与选关返回',[['easy','解压分拣'],['mild','解压分拣'],['brisk','解压分拣'],['back','回到闯关挑战']],short,330,189)
})().catch(e=>{console.error(e);process.exitCode=1})
