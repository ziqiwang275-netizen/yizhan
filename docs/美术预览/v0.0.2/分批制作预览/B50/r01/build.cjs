'use strict'
// node <本目录>/build.cjs <含各批次采样子目录的临时目录>
// 先执行 sample.cjs、check.cjs；使用真实分辨率的同场景成对样本。各页独立预置。
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const root=path.resolve(process.argv[2]),dir=path.join(root,'B50')
const ink='#124f42',cream='#fff6df',gold='#ffda8c',brown='#74422b'
const sizes=['360x640','390x845','430x932','360x840']
const json=n=>require(path.join(dir,'B'+n+'.json'))
const tmp=(file,pic)=>fs.writeFileSync(path.join(dir,file+'.png'),pic.toBuffer('image/png'))
function canvas(w,h,draw){
 const a=createCanvas(w,h),c=a.getContext('2d')
 c.imageSmoothingQuality='high';draw(c);return a
}
function box(c,x,y,w,h,r,col){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()
}
function label(c,str,x,y,s,col=ink,align='center'){
 c.font='bold '+s+'px "PingFang SC","Hiragino Sans GB",sans-serif';c.fillStyle=col
 c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y)
}
function picture(c,p,x,y,w,h,crop){
 const [l,t,a,b]=crop||[0,0,p.width/2,p.height/2]
 assert(l>=0&&t>=0&&(l+a)*2<=p.width&&(t+b)*2<=p.height)
 assert(Math.abs(w/h-a/b)<.02)
 c.save();c.beginPath();c.roundRect(x,y,w,h,11);c.clip()
 c.drawImage(p,l*2,t*2,a*2,b*2,x,y,w,h);c.restore()
}
function board(file,title,note,w,h,paint){
 const pic=canvas(w,h,c=>{
   box(c,0,0,w,h,0,'#f4e8d2');box(c,0,0,w,94,0,ink)
   box(c,30,23,109,48,24,gold);label(c,'B50',84,47,30,ink)
   label(c,title,163,47,35,cream,'left');label(c,note,w-35,47,24,gold,'right')
   paint(c)
 })
 fs.writeFileSync(path.join(__dirname,file+'.png'),pic.toBuffer('image/png'))
}
const mid='390x845',short='360x640'
const screen=(n,key,size=mid,lang='zh')=>[path.join(root,'B'+n,size,lang+'-'+key),path.join(dir,n+'-'+size+'-'+lang+'-'+key)]
const local=name=>['before','after'].map(k=>path.join(dir,name+'-'+k))
const level=(id,size=mid,lang='zh')=>local(lang+id+'-'+size)
const read=pair=>Promise.all(pair.map(n=>loadImage(n+'.png')))
async function acting(){
 const f=path.resolve(__dirname,'../../B49/r01/rig.cjs')
 const mod={exports:{}}
 new Function('require','process','module',fs.readFileSync(f,'utf8'))(require,{argv:['','',path.join(root,'B49')]},mod)
 const rig=mod.exports
 await rig.init()
 const scenes=[['home',47,'home',48,[0,138,390,317]],['win',48,'win',18,[233,102,157,149]],['loss',48,'overflow',34,[235,106,155,145]],['rest',48,'finish',26,[177,121,213,188]]]
 for(const [id,n,key,i,[x,y,w,h]]of scenes){
   const shots=await read(screen(n,key)),a=rig.poses[id]
   const frames=[await loadImage(path.join(root,'B49',id,i+'.png')),rig.after(id,i)]
   for(const [j,img]of shots.entries()){
     tmp(id+'-'+(j?'after':'before'),canvas(img.width,img.height,c=>{
        c.drawImage(img,0,0);c.beginPath();c.rect(x*2,y*2,w*2,h*2);c.clip()
        c.drawImage(frames[j],a.coords[0]*2,a.coords[1]*2)
     }))
   }
 }
}
async function pairs(file,title,note,list,n,cellH,cellW=538){
 const all=await Promise.all(list.map(a=>read(a[1])))
 const W=n*cellW+36,H=128+cellH*list.length/n
 board(file,title,note,W,H,c=>{
   list.forEach(([name,pair,crop],i)=>{
     const x=26+i%n*cellW,y=118+Math.floor(i/n)*cellH,w=cellW-16,h=cellH-16
     const [p,q]=all[i]
     assert.equal(p.width,q.width);assert.equal(p.height,q.height)
     box(c,x,y,w,h,20,'#fff9ed')
     const aspect=crop?crop[2]/crop[3]:p.width/p.height
     const sw=Math.round(Math.min((w-42)/2,(h-79)*aspect)),sh=Math.round(sw/aspect)
     const l=x+w/2-6-sw,r=x+w/2+6
     label(c,name,x+w/2,y+33,25)
     label(c,'改版前',x+19,y+33,20,brown,'left');label(c,'改版后',x+w-19,y+33,20,ink,'right')
     const top=y+60+(h-76-sh)/2
     picture(c,p,l,top,sw,sh,crop);picture(c,q,r,top,sw,sh,crop)
   })
 })
}
async function check(){
 const logs=json('play'),stats={}
 for(const size of sizes)for(const lang of ['zh','en']){
   const count=[logs.filter(q=>q.key.startsWith(lang)&&q.key.endsWith('-'+size)).length,...[46,47,48].map(n=>json(n).filter(q=>q.name.startsWith(size+'-'+lang+'-')).length)]
   assert.deepEqual(count,[7,13,9,30]);stats[lang+'-'+size]=count.reduce((s,v)=>s+v,0)
 }
 assert.equal(logs.filter(q=>q.spot).length,24)
 for(const a of logs){
   if(a.key.includes('33-'))assert(a.spot.timerLit)
   if(a.key.includes('14-'))assert.equal(a.spot.target,null)
   if(a.key.includes('51-'))assert.equal(a.spot.target,1)
 }
 assert.equal(json(45).filter(f=>f.bare).length,16)
 return {source:'309cb7b',scope:'项目离线画布与独立预置，非真机或正式包验证',pairs:stats,
    counts:{play:logs.length,events:json(46).length,menus:json(47).length,resultsAndDialogs:json(48).length},
    timers:logs.flatMap(q=>q.clocks).length,guide:logs.filter(q=>q.spot).length,
    buttons:[...json(47),...json(48)].reduce((s,v)=>s+v.buttons,0),effectsFrames:json(45).length,
    actorFrames:['home 48','win 18','loss 34','rest 26']}
}
;(async()=>{
 const metrics=await check();await acting()
 await pairs('flow','驿站不慌  /  主要流程','390 × 845     中文     各页独立取样',[
  ['首页',local('home')],['选关',screen(47,'levels')],['急件教学',level(33)],
  ['双带分拣',level(56)],['暂停',screen(48,'pause')],['通关',local('win')]
 ],3,616)
 await pairs('devices','第 56 关  /  同局面跨画幅','英文     六列货架  ·  双带  ·  四个急件',sizes.map((s,i)=>[
   ['短屏','常规屏','大屏','窄长屏'][i]+'   '+s.replace('x',' × '),level(56,s,'en')
 ]),2,858,780)
 const en=(n,key)=>screen(n,key,short,'en')
 await pairs('short','短屏  /  英文排版','360 × 640     教学、模式与失败处理',[
   ['首次开店',en(47,'first')],['双带教学',level(51,short,'en')],['今日爆单',en(46,'wave')],
   ['停带告警',en(46,'alarm')],['复活弹窗',en(48,'rescue')],['时间到',en(48,'time')]
 ],3,535)
 await pairs('more','常用菜单与结算','390 × 845     中文     状态分开取样',[
   ['每日任务',screen(47,'tasks')],['包裹图鉴',screen(47,'book')],['今日榜单',screen(47,'daily')],
   ['爆仓',local('loss')],['成绩明细',screen(48,'win-detail')],['解压收工',local('rest')]
 ],3,616)
 await pairs('detail','局部放大  /  读数与遮挡','原位置等比裁切     静态关键帧',[
   ['急件与货架',level(56,short,'en'),[0,120,360,170]],
   ['停带与退件',level(78,'360x840','en'),[0,149,360,170]],
   ['临界告警',level(99,short),[0,67,360,170]],
   ['三连包回执',local('rush18'),[0,293,390,184]],
   ['扶箱正帽',local('loss'),[88,109,302,143]],
   ['通关举单',local('win'),[88,109,302,143]]
 ],2,380,1120)
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(metrics,null,2)+'\n')
 console.log(metrics)
})().catch(e=>{console.error(e.stack);process.exitCode=1})

