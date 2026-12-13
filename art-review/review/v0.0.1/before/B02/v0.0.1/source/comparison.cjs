// Reference stays outside the deliverable artwork. Compare all views without cropping.
'use strict'
const {loadImage}=require('@napi-rs/canvas')
const path=require('node:path')
const {base,save}=require('./home.cjs')
const {canvas,scaled,rect,label,put,center,cocoa,ink}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
function head(g,w,h,title){
 rect(g,0,0,w,h,0,'#f7faf8')
 label(g,'驿站不慌',24,32,24,'title',ink,'left')
 label(g,'B02   /   '+title,150,32,17,'heading',cocoa,'left')
 label(g,'首页    ·    v0.0.1',w-24,32,16,'body',cocoa,'right')
 rect(g,24,59,w-48,1,0,'#cbddd8')
}
async function main(){
 const load=n=>loadImage(path.resolve(base,n))
 const shots=[scaled(await load('../../../docs/美术预览/v0.0.1/01-游戏首页.png'),390),await load('screens/390x845.png'),await load('screens/360x640.png')]
 const names=['已确认效果图 01','基准屏','短屏']
 save('reference',canvas(1236,970,g=>{
 head(g,1236,970,'首页原图与手机排版')
 let x=24
 for(const [i,c] of shots.entries()){
 label(g,names[i],x,81,17,'heading','#12624f','left')
 label(g,c.width+' × '+c.height,x+c.width,81,15,'body',cocoa,'right')
 put(g,c,x,102,c.width)
 x+=c.width+24
 }
 }))
 const names2=['sign','canopy','stockroom','van','van_far','leaves','vine','succulent','actor']
 const imgs=await Promise.all(names2.map(n=>load(n==='actor'?'actor/hold.png':'scene/'+n+'.png')))
 const items=[['店招',239.4],['雨篷',340.2],['室内货柜',268.92],['车身近稿',115],['远景三轮',66],['左上树叶',112],['招牌花藤',67],['绿植备选',60],['抱箱构图',174.32]]
 const hh=[82,72,158,124,74,122,88,80,168]
 const H=hh.reduce((a,b)=>a+b,0)+119
 save('edges',canvas(876,H,g=>{
 head(g,876,H,'透明边缘与短屏尺寸')
 for(const [j,t] of ['可见部件','浅底','深底'].entries())label(g,t,[24,314,675][j],83,16,'heading','#12624f',j===0?'left':'center')
 let y=102
 for(const [i,a] of imgs.entries()){
 const h=hh[i],w=items[i][1],s=Math.min(w/a.width,(h-6)/a.height)
 label(g,items[i][0],24,y+h/2-10,16,'heading',ink,'left')
 label(g,names2[i],24,y+h/2+11,13,'body',cocoa,'left')
 for(const [j,col] of ['#fff4dd','#263532'].entries()){
 const x=132+j*363
 rect(g,x,y,360,h-2,1,col)
 center(g,a,x+180,y+h/2,a.width*s,a.height*s)
 }
 y+=h
 }
 }))
}
main().catch(e=>{console.error(e);process.exitCode=1})
