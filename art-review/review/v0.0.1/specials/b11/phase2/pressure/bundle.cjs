'use strict'
// Reuse the reviewed pressure recording. Only substitute drawing and probe handling.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const b04=path.resolve(__dirname,'../../../../../../B04/v0.0.1')
const read=f=>fs.readFileSync(path.join(b04,f),'utf8')
const html=read('pressure/index.html'),prefix='<script>const PRESSURE='
const start=html.indexOf(prefix),end=html.indexOf('</script>',start)
assert(start>0&&end>start)
const old=JSON.parse(html.slice(start+prefix.length,end).trim().replace(/;$/,''))
const layouts=old.layouts.six,track=old.tracks.rush
assert.deepEqual(track,require(path.join(b04,'pressure/source/tracks.json')).rush)
const imgs={}
for(const [key,url]of Object.entries(old.imgs)){
 if(!/^(belt|meter|seal_|ticketImprint|fresh|contact|hover|check|vip|rush|breath)/.test(key))continue
 imgs[key]=url
}
for(const o of layouts){
 const plate=path.join(b04,'pressure/plates/'+o.key+'.webp')
 assert.equal(fs.readFileSync(plate).toString('base64'),old.imgs[o.key].split(',')[1])
 imgs[o.key]=path.relative(path.dirname(__dirname),plate).replaceAll('\\','/')
}
let src=read('pressure/source/scene.js')
function patch(from,to){
 assert.equal(src.split(from).length,2,from)
 src=src.replace(from,()=>to)
}
// Use the actual parcel pose and the B10 timer position for all visibility decisions.
patch(" const rim=late?", " if(!g)return [left,top,ww,h+1.25]\n const rim=late?")
patch(" if(!low)center(g,im.hover,x,y+w*.55,w,w*.158)","")
patch(" drawItem(g,im,o,b,x,y,size,",[
 " if(!g)return {id:b.id,x,y,z,size,rect:[x-size*.56,y-size*.51,size*1.12,size*1.1],clock:b.urgent!=null?urgent(null,o,b,x,y,size,true):null}",
 " if(!low)center(g,im.hover,x,y+w*.55,w,w*.158)",
 " drawItem(g,im,o,b,x,y,size,"].join('\n'))
patch(" const lifted=drag?.id===b.id||b.drag"," const lifted=drag?drag.id===b.id:b.drag")
patch("if(auto&&!low)", "if(!drag&&auto&&!low)")
patch("if(s.failed||s.motion)return null",[
 "if(s.failed)return null",
 " if(s.motion){",
 "  const held=grip(null,null,o,s,false,null)",
 "  if(held&&Math.hypot(x-held.x,y-held.y)<nearest)return s.boxes.find(b=>b.id===held.id)",
 " }"].join('\n'))
patch(" const f=low?0:(smooth(dt,0,70)-smooth(dt,70,155))*(r===n-1?1:.28)",
 " const f=low?0:(smooth(dt,0,70)-1.4*smooth(dt,70,150)+.4*smooth(dt,150,280))*(r===n-1?1:.28)")
patch("const h=w*.891*(1-.09*f)","const h=w*.891*(1-.10*f)")
const a=src.indexOf('function rewards('),b=src.indexOf('function dock(',a)
assert(a>=0&&b>a)
const rewards=fs.readFileSync(path.join(__dirname,'rewards.js'),'utf8')
src=src.slice(0,a)+rewards+'\n'+src.slice(b)
patch('root.PressureFX=api','root.B11PressureFX=api')
const scripts=[read('../../B03/v0.0.1/source/breath.js'),read('belt/belt.js'),src,fs.readFileSync(path.join(__dirname,'model.js'),'utf8')]
module.exports={scripts,data:{layouts,track,imgs}}
