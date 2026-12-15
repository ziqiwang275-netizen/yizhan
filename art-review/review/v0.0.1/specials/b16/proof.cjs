'use strict'
const {load,render,save,createCanvas,label}=require('./source.cjs')
function paper(w,h){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#102f29';g.fillRect(0,0,w,h)
 return {g,caption:(s,x,y,size=18,color='#ffda91')=>label(g,s,x,y,size,'heading',color,'left'),write:f=>save(f,c.toBuffer('image/png'))}
}
async function proof(i){
 const win=OpeningData.windows[i],[w,h]=win.split('x').map(Number)
 const {g,caption,write}=paper(4*w+80,2*h+164)
 caption('驿站不慌    /    软陶精修',16,30,25,'#fff9ec')
 caption('B16    ·    '+win+'    /    原大',4*w-192,30,18,'#acdfc8')
 for(const [j,id]of ['home','box','breath','final'].entries()){
  const v=await load(id,i)
  for(const b of [0,1]){
   const x=16+(j%2*2+b)*(w+16),y=96+Math.floor(j/2)*(h+52)
   caption(v.scene.title+'    /    '+(b?'精修':'原稿'),x,y-22,18,b?'#ffda91':'#afc9bf')
   const a=render(v,!!b)
   g.drawImage(a,x,y);a.width=1
  }
 }
 write(win+'.png')
}
async function details(){
 const {g,caption,write}=paper(1312,1650)
 caption('驿站不慌    /    物件与光照',32,42,28,'#fff5de')
 caption('B16     ·     同帧局部    /    390 × 845',930,42,18,'#acd8bf')
 caption('原稿',32,98,22,'#afc9bf');caption('软陶精修',668,98,22)
 let y=126
 for(const [id,desc,h]of [['box','01    纸箱、胶带与层板',256],['home','02    首页主按钮',172],['props','03    道具键面与角标',190],['breath','04    道具领取单',420],['final','05    终章挂牌',276]]){
  const v=await load(id,1),o=v.e?.o
  const a=id==='home'?B16HomeData.windows[v.win].targets[3].rect:v.e.dock[0].rect
  const rect=id==='home'?[195,a[1]+a[3]/2,318]:id==='props'?[195,a[1]+a[3]/2,390]:
   id==='breath'?[195,o.H/2-16,340]:id==='final'?[195,(o.layout.cells[0][0][1]+o.layout.cells[0].at(-1)[1])/2,390]:
   [o.layout.cells[0][0][0]+95,o.layout.cells[0][1][1]+o.layout.cells[0][1][3]*.64,219]
  const [cx,cy,w]=rect
  const H=h/612*w
  for(const k of [0,1]){
   const a=render(v,!!k,id==='props'?0:id==='home'?500:v.scene.poster,false,3)
   const x=32+636*k
   g.save();g.beginPath();g.roundRect(x,y,612,h,13);g.clip()
   g.drawImage(a,(cx-w/2)*3,(cy-H/2)*3,3*w,H*3,x,y,612,h);g.restore()
   a.width=1
  }
  caption(desc,32,y+h+19,16,'#c6eadb');y+=h+40
 }
 write('details.png')
}
;(async()=>{await details();for(let i=0;i<4;i++){await proof(i);global.gc?.()}})().catch(e=>{console.error(e);process.exitCode=1})
