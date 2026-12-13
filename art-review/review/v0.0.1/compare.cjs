'use strict'
// Run from any directory with @napi-rs/canvas. Read captures only, keep old and new scenes separate.
const {loadImage}=require('@napi-rs/canvas')
const {fs,path,assert,canvas,rect,label}=require('../../B01/v0.0.1/foundation/source/kit.cjs')
const ink='#1d3935',muted='#b9d3ca',paper='#f7fcf8',mint='#8ff2c0',gold='#ffdc90'
const ids=['390x845','360x640','430x932','360x840']
async function pair(batch,file){
 const fileName=batch+'/v0.0.1/'+file+'.png'
 const images=await Promise.all(['before','../..'].map(dir=>loadImage(path.resolve(__dirname,dir,fileName))))
 const [old,updated]=images
 assert(old.width===updated.width&&old.height===updated.height,fileName)
 return images
}
function board(w,h){
 const c=canvas(w,h)
 const g=c.getContext('2d')
 rect(g,0,0,w,h,0,ink)
 return {g,write(name){fs.writeFileSync(path.join(__dirname,name+'.png'),c.toBuffer('image/png'))}}
}
function text(g,s,x,y,size,color=paper,end='left'){
 label(g,s,x,y,size,size<16?'body':'heading',color,end)
}
function title(g,name,note,w){
 text(g,name,20,29,22)
 text(g,note,w-20,30,15,muted,'right')
 rect(g,20,55,w-40,1,0,'#53736b')
}
async function four(id,other){
 const [w,h]=id.split('x').map(Number), W=w*4+106
 const {g,write}=board(W,h+120)
 title(g,other?'驿站不慌   /   教学与双带':'驿站不慌   /   首页与分拣',id.replace('x',' × ')+'    ·    1×    /    v0.0.1',W)
 const names=other?['第 1 关','第 56 关']:['首页','第 2 关']
 const pairs=other?[await pair('B03','screens/L1/'+id),await pair('B03','screens/L56/'+id)]:[await pair('B02','screens/'+id),await pair('B03','screens/L2/'+id)]
 for(const [i,p] of pairs.entries())for(const [j,img] of p.entries()){
 const left=20+i*(w*2+52)+j*(w+14)
 assert.equal(img.width,w);assert.equal(img.height,h)
 text(g,names[i]+(j?'    /    修订后':'    /    修订前'),left,78,17,j?mint:paper)
 g.drawImage(img,left,100)
 }
 write(other?'levels-'+id:id==='390x845'?'before-after':'compare-'+id)
}
async function details(){
 const W=840
 const home=await pair('B02','screens/390x845')
 const play=await pair('B03','screens/L2/390x845')
 const hover=await pair('B03','states/hover_lower')
 const dock=await pair('B03','tools')
 const rows=[
 ['01    首页', '纸箱缩小，露出衣领和围裙。后架留空，减少重复条码。',home,0,230,390,246,1],
 ['02    传送带', '缩小远处的车，让车轮和前景包裹之间留出间隔。',play,0,149,390,225,1],
 ['03    六列双带', '移走双带之间的车轮。生鲜箱悬停时，列名和虚线都能看清。',hover,0,290,720,366,2],
 ['04    道具用尽', '保留名称，方便核对是哪件道具用完了。',dock,20,208,360,84,1],
 ['05    帮手工作中', '角标标明剩余次数，下方标明本轮自动处理的件数。',dock,20,696,360,84,1]]
 const {g,write}=board(W,rows.reduce((s,r)=>s+r[6]/r[7]+50,117))
 title(g,'驿站不慌   /   美术细节','390 宽首页与局内   ·   360 宽双带与道具',W)
 text(g,'修订前',20,83,18,muted)
 text(g,'修订后',430,83,18,mint)
 let y=97
 for(const [name,note,p,x,t,w,h,d] of rows){
 text(g,name,20,y+23,16,gold)
 text(g,note,170,y+23,15)
 y+=46
 for(const [i,img] of p.entries()){
 assert(x+w<=img.width&&t+h<=img.height)
 g.drawImage(img,x,t,w,h,20+i*410+(390-w/d)/2,y,w/d,h/d)
 }
 y+=h/d+4
 }
 write('details')
}
async function build(){
 for(const id of ids)for(const other of [false,true])await four(id,other)
 await details()
}
build().catch(e=>{console.error(e);process.exitCode=1})
