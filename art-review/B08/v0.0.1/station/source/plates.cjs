'use strict'
// META-01. Keep B07's street, mascot and board, relocating the rails so the
// first strip holds a dynamic title and resources, independent of screen height.
const {createCanvas}=require('@napi-rs/canvas'),sharp=require('sharp'),Zip=require('jszip')
const {out}=require('./build.cjs'),room=require('../../../../B07/v0.0.1/levels/room/source/build.cjs')
const {windows}=require('../../../../B01/v0.0.1/mobile/source/measurements.json')
const layouts=windows.map(({id,width:W,height:H,inset,bottom,wx,dy})=>{
 const s=W/360
 return {id,W,H,inset,bottom,wx,dy,s,gridY:inset+107,gridEnd:H-bottom-62*s}
})
async function build(){
 await room.load()
 out('source/layouts.json',JSON.stringify(layouts,null,2)+'\n')
 for(const o of layouts){
  const w=o.W*2,h=o.H*2,board=createCanvas(w,h),g=board.getContext('2d')
  const layers=[]
  const sheet=(name,paint)=>{
   const layer=createCanvas(w,h),q=layer.getContext('2d')
   q.scale(2,2);paint(q)
   layers.push([name,layer.toBuffer('image/png')])
   g.drawImage(layer,0,0)
  }
  const names={wood:'木墙',windowView:'社区天窗',frame:'窗框与雨篷',helper:'阿柴',rail:'工作板木框',cushion:'薄荷软垫'}
  for(const [k,v]of Object.entries(names))sheet(v,q=>room.draw(q,o,'region',k))
  sheet('阅览区柔光',q=>{
   const light=q.createLinearGradient(0,o.gridY,0,o.gridEnd)
   light.addColorStop(0,'#ddffef21');light.addColorStop(1,'#155d5021')
   q.fillStyle=light;q.fillRect(12*o.s,o.gridY,o.W-24*o.s,o.gridEnd-o.gridY)
  })
  const raw=board.toBuffer('image/png')
  out('plates/'+o.id+'.webp',await sharp(raw).webp({quality:93,smartSubsample:true}).toBuffer())
  if(o.W===390){
   const zip=new Zip(),stack=[]
   zip.file('mimetype','image/openraster',{compression:'STORE'})
   for(const [i,[name,buf]]of layers.entries()){
    const file='data/'+i+'.png'
    zip.file(file,buf)
    stack.unshift('<layer name="'+name+'" src="'+file+'" opacity="1" visibility="visible" x="0" y="0" composite-op="svg:src-over"/>')
   }
   zip.file('stack.xml','<image name="驿站内景" version="0.0.3" w="'+w+'" h="'+h+'"><stack>'+stack.join('')+'</stack></image>')
   zip.file('mergedimage.png',raw);zip.file('Thumbnails/thumbnail.png',await sharp(raw).resize({height:256}).png().toBuffer())
   out('source/station.ora',await zip.generateAsync({type:'nodebuffer'}))
  }
 }
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
module.exports={layouts,build}
