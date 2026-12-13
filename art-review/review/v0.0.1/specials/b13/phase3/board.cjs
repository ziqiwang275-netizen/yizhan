'use strict'
// Contact sheet assembled from the files that passed the offline replay.
const {fs,local,here,save,doc,windows,assert}=require('./source.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {label,rect}=require(local('art-review/B01/v0.0.1/foundation/source/kit.cjs'))
const {budgets}=doc('budgets'),{summary}=doc('replay'),atlas=doc('atlas')
const base='#113932',dim='#a9dacf',warm='#ffdb92',light='#f6fffc',panel='#1d5145'
const image=file=>loadImage(fs.readFileSync(file))
const value=n=>(n/1048576).toFixed(2)
async function main(){
 assert.equal(summary.exact,summary.frames)
 const c=createCanvas(1640,1524),g=c.getContext('2d')
 g.imageSmoothingQuality='high';g.fillStyle=base;g.fillRect(0,0,c.width,c.height)
 const write=(t,x,y,size,color=light,font='heading',align='left',w=Infinity)=>label(g,t,x,y,size,font,color,align,w)
 const rule=y=>{g.fillStyle='#4c7868';g.fillRect(52,y,1536,2)}
 write('驿站不慌    /    B13  第三阶段',52,51,25,warm)
 write('独立美术校样    ·    v0.0.1',1588,51,23,dim,'body','right')
 write('夜市双带  ·  第 80 关',52,119,48,light,'title')
 write('1.30 秒    /    常规动效    /    '+summary.exact+' 组同帧一致',1588,123,27,dim,'body','right')
 rule(174)
 const pages={}
 for(const p of atlas.pages.filter(p=>p.effort))pages[p.path]=await image(local(p.path))
 for(const [i,window]of windows.entries()){
  const row=budgets.find(r=>r.id==='night'&&r.window===window)
  const frame=await image(here('proof/night-'+window+'.png'))
  const x=52+i*392,mid=x+180
  const h=Math.round(360*frame.height/frame.width)
  write(window.replace('x',' × '),mid,218,27,light,'heading','center')
  g.drawImage(frame,x,252,360,h)
  const y=252+h+34
  write('常驻    '+value(row.steady)+' MiB',mid,y,27,warm,'heading','center')
  write('逐页加载峰值    '+value(row.loadPeak)+' MiB',mid,y+39,21,dim,'body','center')
 }
 rule(1200)
 write('四主题图集',52,1252,34,light,'title')
 write('按单个主题所需整页计算，含共享页，未计解包副本',1588,1254,23,dim,'body','right')
 const samples=[[0,1,2,4],[1,4,12,20],[0,8,14,21],[4,7,10,16]]
 for(const [i,a]of atlas.sources.slice(1,5).entries()){
  const x=52+i*392,mid=x+180
  rect(g,x,1298,360,106,14,panel)
  for(const [j,n]of samples[i].entries()){
   const p=atlas.routes.find(r=>r.source===a.source&&r.id==='parcel'+n)
   g.drawImage(pages[p.page],...p.xywh,x+4+j*88,1312,88,79)
  }
  write(a.theme,mid,1442,26,light,'heading','center')
  write(a.pages.length+' 页   /   '+value(a.rgba8)+' MiB',mid,1482,22,dim,'body','center')
 }
 save('proof/overview.png',c.toBuffer('image/png'))
}
main().catch(e=>{console.error(e);process.exitCode=1})
