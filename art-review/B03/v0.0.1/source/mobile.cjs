'use strict'
// One high-use phone atlas for visual review. Repeated poses and source backing images remain separate.
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs')
const {root,out,json,save,assert,canvas,rect,label,ink,cocoa,center}=require('./common.cjs')
const {loadImage}=require('@napi-rs/canvas')
const list={
 'belt/track':1296,'belt/hood':340,'belt/wheel':112,'belt/arrow':88,'belt/tread':160,
 'props/breath':180,'props/clear':180,'props/helper':232,'props/stamp':206,'props/hand':190,
 'actor/desk':390,'actor/small':268,'actor/avatar':222,
 ...Object.fromEntries(['fish','tea','pill','tulip','donut','noodles'].map(n=>['samples/'+n,96])),
 ...Object.fromEntries(fs.readdirSync(path.join(root,'shelf/png')).filter(n=>n.endsWith('.png')).map(n=>['shelf/png/'+path.parse(n).name,n.startsWith('plaque')?288:176]))
}
async function main(){
 const all=[],stamps=[],W=1536,pad=3,gap=2,map={},bytes=Object.keys(list)
 let original=0
 for(const [key,side] of Object.entries(list)){
 const f=path.join(root,key+'.png')
 original+=fs.statSync(f).size
 const originalPart=sharp(f)
 const {data,info}=await originalPart.resize({width:side,height:side,fit:'inside',withoutEnlargement:true}).ensureAlpha().png().toBuffer({resolveWithObject:true})
 all.push({key,data,w:info.width,h:info.height})
 }
 all.sort((a,b)=>b.h-a.h||b.w-a.w)
 let x=0,y=0,rh=0
 for(const {key,data,w,h} of all){
 if(x+w+2*pad>W){x=0;y+=rh+gap;rh=0}
 const expanded=await sharp(data).extend({top:pad,right:pad,left:pad,bottom:pad,extendWith:'copy'}).png().toBuffer()
 stamps.push({input:expanded,left:x,top:y})
 map[key]=[x+pad,y+pad,w,h]
 rh=Math.max(rh,h+2*pad);x+=w+2*pad+gap
 }
 const H=Math.ceil((y+rh)/4)*4
 assert(H<=2048)
 const buffer=await sharp({create:{width:W,height:H,channels:4,background:'#00000000'}}).composite(stamps).webp({quality:94,alphaQuality:100,smartSubsample:true,effort:6}).toBuffer()
 out('mobile/atlas.webp',buffer)
 let count=0,maxdiff=0
 const atlas=await sharp(buffer).ensureAlpha().raw().toBuffer()
 for(const {key,data,w,h} of all){
 const [x,y]=map[key]
 const orig=await sharp(data).ensureAlpha().raw().toBuffer()
 assert(x+w<=W&&y+h<=H)
 for(let i=0;i<h;i++)for(let j=0;j<w;j++){
 const a=orig[4*(i*w+j)+3],b=atlas[4*((i+y)*W+x+j)+3]
 maxdiff=Math.max(maxdiff,Math.abs(a-b))
 count++
 }
 }
 assert.equal(maxdiff,0)
 const stats={width:W,height:H,pad,gap,count:all.length,sourceBytes:original,bytes:buffer.length,rgba8:W*H*4,alphaPixels:count,maxAlphaDelta:maxdiff}
 json('mobile/atlas',{stats,origin:'upper left, xywh, without extrusion',parts:map})
 console.log(stats)
 const plate=await loadImage(buffer)
 const entries=[['props/breath','喘息',25],['props/clear','清仓',25],['props/helper','帮手',32],['props/stamp','发货章',40],['actor/small','小阿柴',57],...['fish','tea','pill','tulip','donut','noodles'].map((n,i)=>['samples/'+n,['鲜鱼','奶茶','胶囊','郁金香','甜甜圈','拉面'][i],17.64])]
 const proof=canvas(390,740)
 const g=proof.getContext('2d')
 rect(g,0,0,390,740,0,'#f4f9f6')
 label(g,'B03  /  手机图集试读',16,25,18,'title',ink,'left')
 label(g,'原稿',146,59,14,'heading',cocoa)
 label(g,'压缩后',245,59,14,'heading',cocoa)
 label(g,'深色底',332,59,14,'heading',cocoa)
 for(const [i,[key,t,side]] of entries.entries()){
 const cy=101+58*i
 label(g,t,16,cy,15,'heading',ink,'left')
 const original=await loadImage(path.join(root,key+'.png'))
 const [x,y,w,h]=map[key],s=side/Math.max(w,h)
 for(const [j,cx] of [146,245,332].entries()){
 rect(g,cx-39,cy-27,78,54,3,j===2?'#263a37':'#fff6df')
 if(!j)center(g,original,cx,cy,w*s,h*s)
 else g.drawImage(plate,x,y,w,h,cx-w*s/2,cy-h*s/2,w*s,h*s)
 }
 }
 save('mobile/proof',proof)
}
main().catch(e=>{console.error(e);process.exitCode=1})
