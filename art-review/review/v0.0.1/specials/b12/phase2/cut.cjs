'use strict'
// Reconstruct only the background exposed by the curled tape or lifting hem.
// The full-size B06 plates and their source parts are never written to.
const assert=require('node:assert/strict'),sharp=require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const {b06,write,json,study,change,layouts,windows}=require('./source.cjs')
const {k}=require(b06('source/base.cjs')).c
const tape=study('afternoon/source/props.cjs',s=>{
 const i=s.indexOf(' // Curl the loose end'),j=s.indexOf('\n}',i)
 assert(i>0&&j>i&&s.slice(i,j).includes('M6.9 23C12 31'))
 return s.slice(0,i)+s.slice(j)+'\nreturn {build,parts}'
})
const promo=study('afternoon/scene.cjs',s=>s+'\nreturn {load,draw,bounds,layers,mobile}')
const fresh=study('fresh/market/source/window.cjs',s=>
 change(s,'const x=31*i+7','if(i>=8&&i<=10)continue\n  const x=31*i+7')+'\nreturn {load,draw,layers}')
const {festival,blueHour}=study('modes/source/evening.cjs',s=>s+'\nreturn {festival,blueHour}')
function paint(ctx,o,theme,night){
 if(!night)return (theme==='promo'?promo:fresh).draw(ctx,o)
 if(theme==='promo'){
  const {wood,courtyard,awning,stock}=promo.layers
  wood(ctx,o,festival);courtyard(ctx,o,festival);awning(ctx,o);stock(ctx,o)
 }else{
  const f=fresh.layers
  f.木柜(ctx,o);f.社区街道(ctx,o,blueHour);f.配送窗(ctx,o,blueHour)
  f.薄荷篷(ctx,o);f.花束与保温箱(ctx,o)
 }
}
function location(o,theme){
 const {s}=o
 const [x,y,w]=promo.bounds(o).reels
 const k=w/tape.parts.reels[0]
 // Coordinates in the native 360-wide drawing, including the B06 two-unit padding.
 const origin=theme==='promo'?[x+2*k,y+2*k,k]:[0,0,s]
 const [a,b,r]=origin
 const [x0,y0,x1,y1]=theme==='promo'?[4,15,44,36]:[249,0,326,33]
 const left=Math.floor(a+x0*r),top=Math.floor(b+y0*r)
 const right=Math.ceil(a+x1*r)
 const end=theme==='promo'?Math.ceil(b+y1*r):Math.min(Math.ceil(y1*s),o.dy[1]-1)
 assert(end<o.hud.y)
 assert(right<o.dy[0]||end<o.dy[1])
 return {box:[left,top,right-left,end-top],origin}
}
async function main(){
 await promo.load();await fresh.load()
 promo.mobile.reels=k.scaled(tape.build('reels',6),tape.parts.reels[0]*3)
 const layers={}
 let bytes=0
 for(const theme of ['promo','fresh'])for(const night of [false,true]){
  const key=theme==='promo'?night?'night_rush':'five':night?'dual_turbo':'twin'
  const set=layers[theme+(night?'Night':'')]={}
  for(const o of layouts[key]){
   const frame=location(o,theme),[x,y,w,h]=frame.box
   const c=createCanvas(o.W*3,3*(o.hud.y+5)),ctx=c.getContext('2d')
   ctx.imageSmoothingQuality='high';ctx.scale(3,3)
   paint(ctx,o,theme,night)
   const file='under/'+theme+(night?'-night-':'-day-')+o.id+'.webp'
   const buf=await sharp(c.toBuffer('image/png')).extract({left:x*3,top:y*3,width:w*3,height:h*3}).webp({lossless:true}).toBuffer()
   write(file,buf);bytes+=buf.length
   set[o.id]={...frame,file}
  }
  assert.deepEqual(Object.keys(set),windows)
 }
 json('under/anchors.json',layers)
 console.log('B06a / B06b · 16 local backgrounds',bytes,'bytes')
}
main().catch(e=>{console.error(e);process.exitCode=1})
