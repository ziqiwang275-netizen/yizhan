'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {loadImage}=require('@napi-rs/canvas'),{PNG}=require('pngjs')
const {paint,fx,src,load,save}=require('./build.cjs')
const layouts=require('../../special/source/layouts.json').large
const browser={}
vm.runInNewContext(fs.readFileSync(src('parcel.js'),'utf8'),browser)
assert.deepEqual(Object.keys(browser.LargeFX),['files','draw'])
assert.equal(JSON.stringify(browser.LargeFX.files),JSON.stringify(fx.files))
const read=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
const zones=[0,1,2],angles=[-.06981317,0,.06981317]
const widths=[...new Set([35.67,39,43,51,73,...layouts.flatMap(o=>[o.lanes[0].boxW,o.layout.boxW])])]
const ratios=[.891,.97,1.1,1.25,1.46,1.67,1.84,1.9,2.02]
const result={zones,widths,ratios,angles,poses:0,exports:[],runtimeBytes:0,rgba8:0,minimumGlyphPixels:Infinity,minimumGrayMark:Infinity,minimumBandContrast:Infinity}
function check(file,w,h,runtime=false){
 const bytes=fs.readFileSync(src(file)),a=PNG.sync.read(bytes)
 assert(a.width===w&&a.height===h,file+' dimensions')
 let transparent=0,opaque=0
 for(let j=3;j<a.data.length;j+=4){
   if(!a.data[j])transparent++
   if(a.data[j]>240)opaque++
 }
 assert(transparent>50&&opaque>200,file+' alpha')
 result.exports.push({file,w,h,bytes:bytes.length,runtime})
 if(runtime){result.runtimeBytes+=bytes.length;result.rgba8+=w*h*4}
 return a.data
}
function luminance(bytes,i){
 const channel=k=>{const a=bytes[k]/255;return a<=.04045?a/12.92:((a+.055)/1.055)**2.4}
 return .2126*channel(i)+.7152*channel(i+1)+.0722*channel(i+2)
}
function inkProof(a,b){
 let n=0
 for(let i=0;i<a.length;i+=4){
   if(a[i+3]<254||a[i]>78||a[i+1]>74||a[i+2]>73)continue
   n++
   // A different texture origin can shift interpolation by one intensity step.
   assert(Math.abs(a[i]-b[i])<=3&&Math.abs(a[i+1]-b[i+1])<=3&&Math.abs(a[i+2]-b[i+2])<=3,'changed face at byte '+i+' '+a[i]+' -> '+b[i])
 }
 assert(n>32,'unreadable glyph')
 result.minimumGlyphPixels=Math.min(result.minimumGlyphPixels,n)
}
function pose(im,zone,w,angle,ratio,shrunk=false,reduced=false){
 const h=w*ratio
 const c=paint(116,174,g=>{
   g.imageSmoothingQuality='high'
   const n=browser.LargeFX.draw(g,im,{x:58,y:87,w,h,zone,angle,shrunk,reduced})
   assert.equal(n,0)
   assert.equal(g.getTransform().a,1);assert.equal(g.getTransform().e,0)
   assert.equal(g.globalAlpha,1)
 })
 result.poses++
 const a=read(c)
 if(!angle){
   for(let y=Math.ceil(87-h/2+4);y<87+h/2-4;y++){
     for(let x=Math.ceil(58-w*.37);x<58+w*.37;x++){
       const i=4*(116*y+x)
       assert(a[i+3]>=250,'open seam '+[w,h,x,y,a[i+3]])
     }
   }
 }
 return a
}
async function main(){
 const im=await load()
 for(const [k,p] of Object.entries(fx.files)){
   assert(k.startsWith('big'))
   check(p,im[k].width,im[k].height,true)
 }
 for(const key of ['corners','straps'])check('parts/'+key+'.png',360,321)
 for(const zone of zones){
   const ordinary=await loadImage(src('../../../B03/v0.0.1/packages/region_'+zone+'.png'))
   for(const [id,h]of [['single',321],['double',684],['shrunk',321]]){
     const file='png/'+id+'_'+zone+'.png'
     const image=check(file,360,h)
     const composed=paint(360,h,g=>fx.draw(g,im,{x:180,y:h/2,w:360,h,zone,shrunk:id==='shrunk'}))
     assert(Buffer.from(read(composed)).equals(image),'export mismatch '+file)
     const ref=read(paint(360,h,g=>g.drawImage(ordinary,0,(h-321)/2)))
     inkProof(ref,image)
     // Check the two bands on the honey-coloured front, below the lid highlight.
     if(id==='single')for(const x of [58,302]){
       const side=luminance(image,4*(360*95+x))
       const front=luminance(image,4*(360*95+(x<180?112:248)))
       const contrast=(front+.05)/(side+.05)
       assert(contrast>=3)
       result.minimumBandContrast=Math.min(result.minimumBandContrast,contrast)
     }
   }
   for(const w of widths)for(const angle of angles){
     const ref=read(paint(116,174,g=>{
       g.imageSmoothingQuality='high';g.translate(58,87);g.rotate(angle)
       g.scale(w/360,w/360);g.drawImage(ordinary,-180,-160.5)
     }))
     for(const h of ratios){
       const a=pose(im,zone,w,angle,h)
       inkProof(ref,a)
       const b=pose(im,zone,w,angle,h,false,true)
       assert(Buffer.from(a).equals(Buffer.from(b)),'unexpected local movement in reduced mode')
       if(h!==.891)continue
       const cinched=pose(im,zone,w,angle,h,true)
       inkProof(ref,cinched)
       let grayMark=0
       for(let i=0;i<a.length;i+=4){
         if(a[i+3]<235||cinched[i+3]<235)continue
         const d=Math.abs(.2126*(a[i]-cinched[i])+.7152*(a[i+1]-cinched[i+1])+.0722*(a[i+2]-cinched[i+2]))
         if(d>40)grayMark++
       }
       assert(grayMark>36,'clasp indistinct in gray '+grayMark)
       result.minimumGrayMark=Math.min(result.minimumGrayMark,grayMark)
     }
   }
 }
 result.minimumBandContrast=Number(result.minimumBandContrast.toFixed(3))
 save('checks.json',JSON.stringify(result,null,2)+'\n')
 const {exports:_,...summary}=result
 console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
