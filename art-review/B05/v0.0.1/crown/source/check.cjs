'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {fx,src,save,load,paint}=require('./build.cjs')
const {high,base}=require('../../dispatch/source/layouts.json')
const images={},samples={parcel:0,bell:0,van:0,seal:0}
const eq=(a,b)=>assert(a.data.equals(b.data),'expected still frame')
const diff=(a,b)=>assert(!a.data.equals(b.data),'expected visible feedback')
function shot(im,r,id,w,h,opts){
 const x=58.4,y=46.1,rect=[x-w/2,y-h/2,w,h],pics=[],words=[]
 const c=paint(116,92,g=>{
   const image=g.drawImage.bind(g),text=g.fillText.bind(g)
   g.drawImage=(p,...args)=>{pics.push(Object.keys(im).find(k=>im[k]===p));image(p,...args)}
   g.fillText=(t,...args)=>{words.push(t);text(t,...args)}
   g.imageSmoothingQuality='high'
   fx[id](g,im,{x,y,w,h,rect,...opts})
   const tr=g.getTransform()
   assert.deepEqual([tr.a,tr.e,tr.d,tr.f,g.globalAlpha],[r,0,r,0,1])
 },r)
 const data=Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)
 let count=0
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
   if(!data[4*(i+j*c.width)+3])continue
   assert(i>=Math.floor(rect[0]*r)&&i<Math.ceil((x+w/2)*r)&&j>=Math.floor(rect[1]*r)&&j<Math.ceil((y+h/2)*r),'spill '+id)
   count++
 }
 assert(count>w*h*r*r*.19)
 samples[id]++
 return {pics,words,data}
}
async function main(){
 const browser={}
 vm.runInNewContext(fs.readFileSync(src('art.js'),'utf8'),browser)
 assert.deepEqual(Object.keys(browser.CrownFX),['files','parcel','bell','van','seal'])
 assert.deepEqual({...browser.CrownFX.files},fx.files)
 const im=await load()
 for(const [id,p] of Object.entries(fx.files)){
  assert(id.startsWith('cr'))
  const {width:w,height:h}=im[id],c=paint(w,h,g=>g.drawImage(im[id],0,0))
  const data=c.getContext('2d').getImageData(0,0,w,h).data
  assert(data.some((v,i)=>i%4===3&&!v)&&data.some((v,i)=>i%4===3&&v===255))
  images[id]={width:w,height:h,bytes:fs.statSync(src(p)).size}
 }
 assert.deepEqual([im.crVIP.width,im.crVIP.height],[360,321])
 const sizes=[35.67,...base.flatMap((o,i)=>[o.lanes[0].boxW,high[i].layout.boxW,o.layout.boxW]),68]
 for(const r of [1,2])for(const reduced of [false,true]){
  for(const w of sizes){
   const f=ms=>shot(im,r,'parcel',w,.891*w,{ms,reduced})
   const still=f(-1),peak=f(180)
   assert.deepEqual(still.pics,['crVIP'])
   for(const t of [0,360,500,3000])eq(still,f(t))
   if(reduced)eq(still,peak)
   else diff(still,peak)
  }
  for(const w of [24,27,30,33,...base.map(o=>Math.min(34*o.s,o.layout.cells[1][2][3]*.89))]){
   const f=(ms,locked)=>shot(im,r,'bell',w,w,{ms,reduced,locked})
   const a=f(0,false),b=f(0,true)
   assert.deepEqual(a.pics,['crBell']);assert.deepEqual(b.pics,['crBell','crArrows'])
   diff(a,b);eq(b,f(460,true));eq(b,f(9900,true))
   if(reduced)eq(b,f(80,true))
   else diff(b,f(80,true))
  }
  for(const w of [44,50,57,64]){
   const f=ms=>shot(im,r,'van',w,w*.8,{ms,reduced})
   const a=f(220),b=f(3000)
   assert.deepEqual(a.pics,['crWheels','crVan','crService'])
   assert.deepEqual(b.pics,['crWheels','crVan'])
   eq(a,f(2999));diff(a,b);eq(f(3400),f(4200))
   if(reduced)eq(b,f(3150))
   else diff(b,f(3150))
  }
  const actual=base.map(o=>{const w=Math.min(.91*o.layout.targets[1][2],75*o.s);return [w,w*.54]})
  for(const [w,h]of [[75,30],[85,32],[95,34],[100,36],...actual]){
   const f=(ms,pressed)=>shot(im,r,'seal',w,h,{ms,reduced,pressed})
   const a=f(-1,false),b=f(180,true)
   assert.deepEqual(a.words,['清仓']);assert.deepEqual(b.words,a.words)
   diff(a,b);eq(a,f(150,false))
   if(reduced)eq(a,f(0,false))
   else diff(a,f(0,false))
  }
 }
 const result={status:'pass',scope:'Canvas local art only',samples,parcelWidths:sizes.map(v=>+v.toFixed(3)),images}
 save('checks.json',JSON.stringify(result,null,2)+'\n')
 console.log('pass',samples)
}
main().catch(e=>{console.error(e);process.exitCode=1})

