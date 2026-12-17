'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const r=require('./render.cjs')
const {scene,scenes,windows,checks,catalog,save,album,note,photo,fill,parcel}=r
const {createCanvas}=require('@napi-rs/canvas')
const out=(file,data)=>fs.writeFileSync(path.join(__dirname,file),data)
const green='#155846',ink='#39261e',brown='#865332'
const boardsOnly=process.argv.includes('--boards-only')
const shots={},byKey=Object.fromEntries(scenes.map(a=>[a.key,a]))
const gray=c=>{
 const g=c.getContext('2d'),pixels=g.getImageData(0,0,c.width,c.height),b=pixels.data
 for(let i=0;i<b.length;i+=4)b[i]=b[i+1]=b[i+2]=.2126*b[i]+.7152*b[i+1]+.0722*b[i+2]
 g.save();g.resetTransform();g.putImageData(pixels,0,0);g.restore();return c
}
function group(title,label,w,h,s=1){
 const c=album(w,h,s)
 note(title,24,32,24,ink);note('B32   /   R01     '+label,w-24,32,16,green,'right')
 fill(24,58,w-48,2,1,'#dccbb0')
 return c
}
function paired(file,title,keys,caption){
 const c=group(title,'360 × 640     同状态复排与设计',1556,798)
 for(const [i,key] of keys.entries())for(let j=0;j<2;j++){
  const x=22+i*770+j*374
  note(caption[i]+'    /    '+(j?'B32 精修':'改前复排'),x,91,18,j?green:brown)
  photo(shots[key][j],x,116,360,640)
 }
 note('独立校样   ·   顶部胶囊和安全区为模拟',22,777,15,brown)
 save(c,file)
}
function strip(file,title,keys,from,to){
 const h=to-from,w=390,step=h+51
 const panels=keys.map(key=>[false,true].map(changed=>{
  const c=createCanvas(w*2,h*2)
  c.getContext('2d').drawImage(scene(byKey[key],windows[1],changed).c,0,-from*2)
  return c
 }))
 const c=group(title,'390 × 845   局部',850,107+keys.length*step,1.5)
 note('改前   /   同状态复排',24,85,17,brown);note('改后   /   B32',436,85,17,green)
 panels.forEach((pair,i)=>{
  note(byKey[keys[i]].title,24,119+step*i,17,ink)
  pair.forEach((pic,j)=>photo(pic,24+j*412,140+step*i,w,h))
 })
 save(c,file)
}
function packages(){
 const list=['normal','large','fragile','obscured','overweight','urgent','return','vip']
 const labels=['普通','大件','易碎','遮挡','超重','急件','退货','VIP']
 const actions=['按商品归类','双捆带 · 占两格','护角与杯标 · 先上架','点问号扫码','厚底与秤标 · 先称重','看秒牌 · 优先投放','回转箭头 · 投异常箱','皇冠 · 任一可接收列']
 // 隐藏面单不应随真实分类发生任何像素变化。
 for(const beam of [false,true]){
  const sample=i=>{const s=album(100,100,2);parcel('fresh',{kind:'obscured',zone:i},50,50,92,true,{beam});return s.data()}
  const first=sample(0)
  for(let i=1;i<6;i++)assert.deepEqual(first,sample(i))
 }
 checks.push('遮挡件静止与扫描中，六列输入渲染结果逐像素相同')
 const c=group('八类包裹','鲜活   /   以奶茶为例',1168,750,1.5)
 for(const [i,k] of list.entries()){
  const x=22+i%4*285,y=82+Math.floor(i/4)*298
  fill(x,y,268,279,19,'#fffaf0')
  note(labels[i],x+18,y+27,21,ink);note('复排',x+60,y+62,15,brown,'center');note('B32',x+195,y+62,15,green,'center')
  fill(x+10,y+79,248,124,15,'#546981')
  for(let j=0;j<2;j++)parcel('fresh',{kind:k,zone:1},x+64+j*132,y+140,k==='urgent'?69:99,!!j,{hot:true})
  note(actions[i],x+134,y+239,18,green,'center')
 }
 note('同一商品只用于比对箱面。遮挡件不露分类，退货与 VIP 不指定商品。',24,709,17,brown)
 save(c,'packages')
 const sz=group('小图与灰度','单带  /  双带  /  柜内',1100,618)
 for(let i=0;i<8;i++)note(labels[i],190+i*120,97,18,ink,'center')
 for(const [n,w] of [47,33,29,47,33,29].entries()){
  const y=150+n*72
  note((n<3?'彩色':'灰度')+'  '+w+' px',20,y,16,ink)
  const strip=album(956,68,2)
  fill(0,0,956,68,0,n%3===2?'#965934':'#475971')
  for(const [i,k] of list.entries())parcel('fresh',{kind:k,zone:1},60+i*120,34,w,true,{hot:true})
  sz.getContext('2d').drawImage(n<3?strip:gray(strip),130,y-34,956,68)
 }
 for(const y of [332,404,476]){
 const pixels=sz.getContext('2d').getImageData(130,y,956,68).data
 for(let i=0;i<pixels.length;i+=4)assert(pixels[i]===pixels[i+1]&&pixels[i]===pixels[i+2])
 }
 save(sz,'gray')
}
function mappings(){
 const theme={region:'片区',promo:'大促',fresh:'鲜活',night:'夜市',mega:'云仓'}
 const c=group('普通箱面索引','81 张箱面    /    72 个单品位置',1350,1754,1.5)
 let row=0
 for(const [id,title] of Object.entries(theme)){
  const items=catalog.filter(t=>t.id===id),n=items.length<6?items.length:6
  for(let j=0;j<items.length/n;j++){
   const y=81+row*118
   fill(20,y,1310,111,14,j%2?'#f7e7ce':'#fffbef')
   note(title,44,y+40,21,green);note(j?'单品 '+(j+1):n===6?'单品 1':'分类',44,y+77,16,brown)
   for(let i=0;i<n;i++){
    const a=items.find(a=>a.zone===i&&a.variant===j),x=223+i*198
    parcel(id,{kind:'normal',zone:i,variant:j},x-32,y+55,84,true)
    note(a.item,x+24,y+42,18,ink);note(a.name,x+24,y+72,15,green)
   }
   row++
  }
 }
 save(c,'mapping')
 out('mapping.csv','\ufeff主题,列序,类别,单品,图集,分件,左,上,宽,高\n'+catalog.map(a=>[theme[a.id],a.zone+1,a.name,a.item,'assets/resources/clay/'+a.id+'/'+a.id+'.png',a.key,...a.rect].join(',')).join('\n')+'\n')
}
function lessons(){
 for(let [i,keys] of [['a',['t1','t2','t3','t4','t5','wrap']],['b',['t6','t7','t8','t9','t10','t11']]]){
  const c=group(i==='a'?'教学 01–05 与加固中':'教学 06–11','第 1–51 关    /    360 × 640',1152,1460)
  for(let [j,k] of keys.entries()){
   const x=20+j%3*376,y=90+Math.floor(j/3)*691
   note(byKey[k].title,x,y,17,ink);photo(shots[k][1],x,y+21,360,640)
  }
  save(c,'guide-'+i)
 }
}
async function build(){
 await r.prepare()
 fs.mkdirSync(path.join(__dirname,'screens'),{recursive:true})
 const entries=[]
 for(const win of windows){
  for(const a of scenes){
   const pair=[]
   for(const j of [0,1]){
    const {c,events}=scene(a,win,!!j)
    if(win.short)pair.push(c)
    if(j){
     if(a.guide==='scan')assert.deepEqual(events,['package','card'])
     if(a.guide==='column')assert.deepEqual(events,['package','slot','column','arrow','card'])
     if(a.guide==='shelf')assert.deepEqual(events,['slot','column','card'])
     if(['bin','scale'].includes(a.guide))assert.deepEqual(events,['package',a.guide,'arrow','card'])
     if(!a.guide)assert.deepEqual(events,[])
     entries.push([win.id,a.key,events])
    }
    if(!boardsOnly)out('screens/'+win.id+'-'+a.key+'-'+j+'.webp',c.toBuffer('image/webp',95))
   }
   if(win.short)shots[a.key]=pair
  }
  console.log(win.id)
 }
 assert.deepEqual(r.overflows,[])
 boards(entries)
}
function boards(entries){
 packages();mappings();lessons()
 paired('overview','扫码与设备引导',['t6','t10'],['第 14 关 · 遮挡件','第 42 关 · 退货件'])
 paired('dense','双带与设备',['special','wait'],['第 56 关 · 特殊件','第 56 关 · 等待解锁'])
 strip('devices','磅秤与异常箱',['dense','busy','wait','placed','hover','cancel','received'],606,701)
 strip('props','道具与店员',['dense','stock','ad','help','finish','empty'],618,818)
 const b=group('称前信息量','第 56 关    /    两案比较',840,953,1.5)
 for(const [i,k] of ['dense','mask'].entries()){
  const x=30+408*i
  note(i?'B   只显示秤标   ·   候选':'A   保留商品和秤标   ·   现行信息',x,94,19,i?brown:green)
  fill(x,121,360,146,15,'#516880')
  parcel('fresh',{kind:'overweight',zone:1},x+180,193,135,true,{mask:i===1})
  photo(shots[k][1],x,289,360,640)
 }
 save(b,'weigh')
 const details=scenes.map(({key,title,desc,level,lesson})=>({key,title,desc,level,lesson}))
 out('data.js','window.B32='+JSON.stringify({scenes:details,ids:windows.map(w=>w.id)})+'\n')
 out('audit.json',JSON.stringify({checks,entries,measurements:r.sizes.length,overflows:r.overflows},null,2))
 console.log(entries.length,checks.length,r.overflows)
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
