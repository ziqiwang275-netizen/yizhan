'use strict'
const {load,frame,layouts,createCanvas,png}=require('./render.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
function sheet(name,title,sub,items,cols,i=0){
 const o=layouts[i],pad=20,top=62,delta=42,rows=Math.ceil(items.length/cols)
 const w=cols*(o.W+pad)+pad,h=top+rows*(o.H+delta+pad)
 const c=createCanvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,'#142f2a')
 label(g,title,pad,30,25,'heading','#fff9ed','left')
 label(g,sub,w-pad,30,16,'body','#c2e1d7','right')
 rect(g,pad,57,w-pad*2,1,0,'#467161')
 items.forEach(([id,title,live],n)=>{
  const x=pad+n%cols*(o.W+pad),y=top+Math.floor(n/cols)*(o.H+delta+pad)
  label(g,title,x,y+18,17,'heading','#a6e8cd','left',o.W-98)
  label(g,o.W+' × '+o.H,x+o.W,y+18,14,'body','#c2e1d7','right')
  g.drawImage(frame(o,id,live).c,x,y+delta)
 })
 png('proofs/'+name,c)
}
const tv=(stage,ms=680)=>({stage,method:'video',ms})
async function main(){
 await load()
 sheet('overview','驿站不慌    /    暂停与救场','B07   ·   第二组     /     手机原大 1×',[
  ['challenge','挑战暂停'],['stock','喘息救场'],['revive','爆仓复活']
 ],3,1)
 sheet('pauses','三种模式的暂停选项','重开去向与解压换档    /    360 宽短屏',[
  ['challenge','挑战 · 关卡列表'],['daily','每日 · 同种子重开'],['easy','悠闲 → 舒缓'],['mild','舒缓 → 轻快'],['brisk','轻快 → 悠闲'],['dailyRevive','每日爆仓 · 保留冲榜目标']
 ],3)
 sheet('props','道具获取与清仓选列','本局次数、来源和视频余量分开显示',[
  ['free','无库存 · 今日可领'],['poor','好评不足'],['spent','视频次数用尽'],['helper','帮手 · 五件自动上架'],
  ['clear','清仓 · 先选列'],['clear','空架提示',{stage:'pick',empty:true}],['clear','选中美妆架',{...tv('waiting'),selected:0}],['clear','成功打包',{...tv('done'),selected:0}]
 ],4)
 sheet('video','视频反馈    /    复活与钞票','仅模拟结果    ·    仅完成后生效',[
  ['revive','复活 · 待选择'],['revive','等待 · 不预播',tv('waiting')],['revive','完成 · 清带保留货架',tv('done')],
  ['revive','取消 · 未复活',tv('cancelled')],['revive','失败 · 未复活',tv('failed')],['doubleEmpty','额度耗尽 · 入口禁用']
 ],3)
 sheet('limits','次数和目标校对','四个不可用原因    /    短屏',[
  ['limit','本局次数用完'],['emptyShelf','无货可清'],['noRevive','无复活机会'],['spent','视频用完 · 仍可兑换']
 ],4)
}
main().catch(e=>{console.error(e);process.exitCode=1})
