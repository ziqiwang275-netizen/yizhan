'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {folder}=require('../alignment/measure.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {rect,label}=require(path.join(folder('B01'),'foundation/source/kit.cjs'))
const local=f=>path.join(__dirname,f)
const part=(batch,file)=>path.join(folder(batch),file)
const dark='#14332e',cream='#fff6e6',mint='#aaf0cd',quiet='#c2ded5'
function page(w,h,name,note){
 const canvas=createCanvas(w,h),g=canvas.getContext('2d')
 g.imageSmoothingQuality='high'
 const text=(word,x,y,size,color=cream,align='left')=>label(g,word,x,y,size,size>16?'heading':'body',color,align)
 rect(g,0,0,w,h,0,dark)
 text('驿站不慌    /    '+name,20,33,25)
 text(note,w-20,34,16,quiet,'right')
 rect(g,20,64,w-40,1,0,'#51746b')
 const save=id=>fs.writeFileSync(local(id+'.png'),canvas.toBuffer('image/png'))
 return {g,text,save}
}
async function lineup(){
 const {g,text,save}=page(1920,814,'一家店的五种营业氛围','360 × 640    ·    原大校样    /    同一暖光工作台')
 const scenes=[['社区片区','奶油日光','',null],['电商大促','午后斜光','','four'],['同城鲜活','薄荷遮阳篷','fresh/market','single'],['夜市潮玩','靛蓝与暖灯','night','open'],['超级云仓','天窗与远柜','mega','arrival']]
 for(const [i,[name,light,dir,key]]of scenes.entries()){
  const x=20+380*i
  let img
  if(key){
   const view=require(part('B06',dir+'/source/render.cjs'))
   await view.load()
   const o=view.layouts[key].find(r=>r.id==='360x640')
   img=view.frame(o,key,0,true).c
  }else img=await loadImage(part('B03','screens/L2/360x640.png'))
  assert.equal(img.width*640,img.height*360)
  text((i*2+1)+'–'+(i*2+2)+' 章   '+name,x,94,19,mint)
  text(light,x+360,94,16,quiet,'right')
  g.drawImage(img,x,122,360,640)
 }
 text('保留各章窗景、列数与设备差异。核对面单、薄荷柜边、浅木层板和道具的受光方向。',20,788,16,quiet)
 save('chapters')
}
async function compare(id,name,items,height){
 const {g,text,save}=page(1250,222+2*height,name,'同一手机尺寸、同一状态    /    上排返修前，下排返修后')
 for(const [i,[title,note,old,now,crop,scale=1]]of items.entries()){
  const x=20+410*i
  text(title,x,92,19,mint)
  for(const [j,f]of [local('before/'+old),now].entries()){
   const img=await loadImage(f),y=114+j*(height+42)
   const [sx,sy,w,h]=crop
   assert(sx>=0&&sy>=0&&sx+w<=img.width&&sy+h<=img.height,old)
   g.drawImage(img,sx,sy,w,h,x+(390-w/scale)/2,y,w/scale,h/scale)
   if(!j)text('返修后',x,y+height+22,15,mint)
  }
  text(note,x,191+height*2,16,quiet)
 }
 save(id)
}
async function details(){
 const panel=key=>part('B06','modes/plates/'+key+'_390x845.webp')
 await compare('lighting','窗内与窗外',[
  ['星夜大促','窗外保留月光，纸箱、胶带与木框恢复暖光。','night_rush_390x845.webp',panel('night_rush'),[0,0,780,488],2],
  ['双带鲜活','灯光落在玻璃后方，配送车轮廓重新显现。','dual_turbo_390x845.webp',panel('dual_turbo'),[0,0,780,488],2],
  ['每日榜 · 超级云仓','窗景与当日题目、徽章使用同一个主题。','b08-board.png',part('B08','station/proofs/dailyBoard.png'),[400,98,390,244]]
 ],244)
 await compare('overlays','暂停、救场与收藏',[
  ['挑战救场','共用纸卡与珊瑚主键，遮罩只铺一层。','clip-rescue.png',local('after/clip-rescue.png'),[0,240,390,380]],
  ['暂停','木框与柜面不再被额外压暗。','b07-challenge.png',local('after/b07-challenge.png'),[0,0,360,380]],
  ['图鉴详情','沿用同一遮罩，插图保留受光和原色。','b08-catalog.png',part('B08','catalog/proofs/overview.png'),[430,100,390,380]]
 ],380)
 await compare('props','道具启用状态',[
  ['喘息','沙漏旁补上暂停标记，读秒和库存分开。','clip-breath.png',local('after/clip-breath.png'),[0,700,390,122]],
  ['清仓','保留原有软陶色，薄荷扣边标明选列。','clip-clear.png',local('after/clip-clear.png'),[0,700,390,122]],
  ['帮手','上方保留次数，下方显示剩余处理件数。','clip-helper.png',local('after/clip-helper.png'),[0,700,390,122]]
 ],122)
}
// Use the current render script for the after row, never replace the archived before captures.
async function clips(){
 const d=require(part('B05','dispatch/source/render.cjs'))
 await d.load()
 for(const [id,t]of [['breath',2000],['clear',1180],['helper',1550],['rescue',1270],['daily',1280]]){
  const o=d.layouts[d.fx.family(id)].find(o=>o.id==='390x845')
  fs.writeFileSync(local('after/clip-'+id+'.png'),d.frame(o,id,t).c.toBuffer('image/png'))
 }
}
lineup().then(clips).then(details).catch(e=>{console.error(e);process.exitCode=1})
