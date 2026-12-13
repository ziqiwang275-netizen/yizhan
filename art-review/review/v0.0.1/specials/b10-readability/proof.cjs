'use strict'
// Native phone pixels. The before files are immutable evidence, never recreated by this script.
const {folder}=require('../../alignment/measure.cjs')
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
const {label,rect}=require(path.join(folder('B01'),'foundation/source/kit.cjs'))
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const renderer=(b,dir)=>require(path.join(folder(b),dir,'source/render.cjs'))
const play=renderer('B04','pressure'),special=renderer('B05','special'),night=renderer('B06','night'),mega=renderer('B06','mega'),results=renderer('B07','results')
const paper='#14332e',ink='#fff6e3',mint='#a4edda',gold='#ffc47e'
const title=(g,s,x,y,sz=17,color=ink,side='left')=>label(g,s,x,y,sz,'heading',color,side)
function board(w,h){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.imageSmoothingEnabled=false
 rect(g,0,0,w,h,0,paper)
 return {c,g}
}
function save(name,c){fs.writeFileSync(path.join(__dirname,name+'.png'),c.toBuffer('image/png'))}
function crop(g,c,x,y,w,a,b,gray=false){
 const h=b-a
 assert.equal(c.width,w)
 assert(a>=0&&b<=c.height&&y+h<=g.canvas.height)
 g.drawImage(c,0,a,w,h,x,y,w,h)
 if(!gray)return
 const img=g.getImageData(x,y,w,h),d=img.data
 for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])
 g.putImageData(img,x,y)
}
async function compare(){
 const sizes=play.layouts.six,w=20+sizes.reduce((a,o)=>a+o.W+18,0),gap=18
 const {c,g}=board(w,1508)
 title(g,'B10    /    双带高峰与急件读秒',20,34,26)
 title(g,'第 56 关    ·    同时刻截取    /    1×',w-20,34,18,mint,'right')
 let x=18
 for(const o of sizes){
  const {W,id,work}=o
  title(g,id.replace('x',' × '),x,82,19)
  const a=o.hud.y-5,b=Math.ceil(o.lanes[0].foot+21)
  const before=async key=>loadImage(path.join(__dirname,'before',key+'-'+id+'.png'))
  const old=await before('rush'),fresh=play.frame(o,'rush',1510).c
  const band=(src,y,str,old=false,start=a,end=b)=>{
   title(g,str,x,y,16,old?gold:mint)
   crop(g,src,x,y+17,W,start,end)
  }
  band(old,119,'修前    /    警报与三连包',true)
  band(fresh,370,'修后    /    警报与三连包')
  const top=work-3
  band(await before('rush-drag'),621,'调轨前    /    秒牌压住生鲜面单',true,top,top+112)
  band(play.frame(o,'rush',1690).c,795,'调轨后    /    秒牌跟在箱体左侧',false,top,top+112)
  band(await before('stop'),969,'修前    /    停带 2s',true)
  band(play.frame(o,'stop',6400).c,1220,'修后    /    停带 2s')
  x+=W+gap
 }
 title(g,'警报和秒牌 16 px     ·     漏件提示 15–16 px     ·     连包 14 px     /     三个时刻分别为 1.51、1.69、6.40 秒',18,1473,18,mint)
 save('comparison',c)
}
function dense(i){
 const o=play.layouts.six[i],{id,W}=o,segments=[]
 function band(title,m,key,t,low=false){
  const a=m===play?o:m.layouts[key][i]
  assert.equal(a.id,id)
  const {c}=m.frame(a,key,t,low)
  const [,y,,h]=a.layout.heads[0]
  segments.push({title,c,a:Math.floor(a.work-3),b:Math.ceil(y+h+8)})
 }
 const large=special.layouts.large[i],zone=large.layout.cells[1]
 const landed=special.frame(large,'large',special.fx.timing('large').land+720).c
 segments.push({title:'大件    /    西区双格占位',c:landed,a:Math.floor(zone[1][1]-6),b:Math.ceil(zone[0][1]+zone[0][3]+5)})
 band('扫码    /    未揭示的面单',special,'scan',440)
 band('夜市    /    双带商品与六列分类',night,'rush',300)
 band('云仓    /    六列挂牌与双带',mega,'finale',800)
 const peak=play.frame(o,'rush',1510,true).c
 segments.push({title:'低动效    /    三连包与六列货架',c:peak,a:o.hud.y-5,b:Math.ceil(o.shelfEnd)})
 const receipt=results.screens[i],{c:slip,l}=results.frame(receipt,'win')
 segments.push({title:'结算    /    11 行分项与领取区域',c:slip,a:Math.floor((l.gridY-3)*receipt.s),b:Math.ceil((l.rewardY+l.rewardH+5)*receipt.s)})
 const w=W*2+56,h=106+segments.reduce((n,s)=>n+s.b-s.a+48,0)
 const {c,g}=board(w,h)
 title(g,'B10    /    小屏辨识度',20,35,23)
 title(g,id.replace('x',' × ')+'    /    1×',w-20,35,18,mint,'right')
 title(g,'原色',20,77,17,gold)
 title(g,'同帧灰阶',W+36,77,17,gold)
 let y=94
 for(const seg of segments){
  title(g,seg.title,20,y+20,17,mint)
  crop(g,seg.c,20,y+39,W,seg.a,seg.b)
  crop(g,seg.c,W+36,y+39,W,seg.a,seg.b,true)
  y+=seg.b-seg.a+48
 }
 save('dense-'+id,c)
}
async function main(){
 for(const m of [play,special,night,mega,results])await m.load()
 await compare()
 for(let i=0;i<4;i++)dense(i)
}
main().catch(e=>{console.error(e);process.exitCode=1})
