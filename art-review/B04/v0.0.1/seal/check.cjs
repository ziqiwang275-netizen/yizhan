'use strict'
// Inspect actual pixels of isolated transparent overlays at mobile layout size.
const {setup,sample,assets,write}=require('./proof.cjs')
const fx=require('./pack.js')
const {createCanvas}=require('@napi-rs/canvas')
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs')
const stages=[0,60,83,91,120,145,164,182,209,233,257,283,299,300,320,340,378,412,445,510,538,590,620]
function testOverlay(s,extra={}){
 const {cells}=s.opt, [x,y,w,h]=cells[0],top=cells.at(-1)[1],bottom=y+h
 const left=Math.floor(x)-6,upper=Math.floor(top)-6
 const c=createCanvas(Math.ceil(w)+16,Math.ceil(bottom-top)+16)
 const g=c.getContext('2d')
 g.translate(-left,-upper)
 const snapshots=new Map()
 let maxAlive=0
 for(const ms of extra.reduced?[0,16,31,32,41,69,96,122,140]:stages){
   g.clearRect(left,upper,c.width,c.height)
   const alive=fx.draw(g,assets,{...s.opt,ms,...extra})
   maxAlive=Math.max(alive,maxAlive)
   assert.ok(Number.isInteger(alive)&&alive>=0&&alive<=Math.min(extra.budget??36,extra.strong?16:10))
   if(extra.reduced||ms<300||extra.lead===false||ms>=620)assert.equal(alive,0)
   const data=g.getImageData(0,0,c.width,c.height).data
   let count=0,red=0,topThird=0
   for(let i=0;i<data.length;i+=4){
     if(!data[i+3])continue
     const px=left+(i/4)%c.width,py=upper+Math.floor(i/4/c.width)
     assert.ok(px>=Math.floor(x)&&px<Math.ceil(x+w)&&py>=Math.floor(top)&&py<Math.ceil(bottom),'bleed outside column at '+s.cfg.id+' / '+ms)
     if(data[i+3]<70)continue
     count++
     // Red-orange handle is more saturated than either kraft boxes or the shared paw ink.
     if(data[i]>165&&data[i+1]<115&&data[i]-data[i+1]>110)red++
     if(py<top+(bottom-top)*.26)topThird++
   }
   if(ms===(extra.reduced?140:620))assert.equal(count,0)
   if(ms>=182)assert.equal(topThird,0)
   if(ms===(extra.reduced?32:300)){
     assert.ok(count>100)
     if(!extra.reduced&&extra.lead!==false)assert.ok(red>3,'stamp handle should be visible')
   }
   snapshots.set(ms,{alive,count,red})
   assert.equal(g.globalAlpha,1)
   assert.equal(g.getTransform().e,-left)
 }
 if(extra.lead===false||extra.reduced)assert.equal(maxAlive,0)
 else assert.equal(maxAlive,Math.min(extra.budget??36,extra.strong?14:8))
 return {samples:snapshots.size,maxAlive}
}
function contactTest(s){
 const {crop,opt}=s,parts=Object.fromEntries(Object.entries(assets).map(([key,item])=>[key,createCanvas(item.width,item.height)]))
 const inspect=(key,ms,extra)=>{
   const plate=createCanvas(Math.ceil(crop.w)*2,Math.ceil(crop.h)*2),g=plate.getContext('2d')
   g.scale(2,2);g.translate(-crop.x,-crop.y)
   const imgs={...parts,[key]:assets[key]}
   fx.draw(g,imgs,{...opt,ms,budget:0,...extra})
   const marks=g.getImageData(0,0,plate.width,plate.height).data
   // Transparent substitutions retain the analytic glow; compare the marked pass against it.
   g.clearRect(crop.x,crop.y,plate.width/2,plate.height/2)
   fx.draw(g,parts,{...opt,ms,budget:0,...extra})
   const ghost=g.getImageData(0,0,plate.width,plate.height).data
   let painted=0
   for(let i=0;i<ghost.length;i+=4)if(Math.abs(ghost[i+3]-marks[i+3])>2)painted++
   return painted
 }
 assert.equal(inspect('seal_ink',299),0)
 assert.ok(inspect('seal_ink',300)>150)
 assert.ok(inspect('seal_ink',430)>150)
 assert.equal(inspect('seal_ink',620),0)
 assert.ok(inspect('seal_ink',300,{lead:false})>150)
 assert.equal(inspect('seal_ink',31,{reduced:true}),0)
 assert.ok(inspect('seal_ink',32,{reduced:true})>150)
 assert.equal(inspect('seal_ink',140,{reduced:true}),0)
 assert.equal(inspect('seal_handle',300,{lead:false}),0)
 assert.equal(inspect('seal_handle',32,{reduced:true}),0)
 const contact=inspect('seal_handle',300)
 assert.ok(contact>100)
 assert.ok(inspect('seal_handle',340)>100)
 // The radial glow fades during the hold. Check registration of the stamp separately
 // by collecting the actual image draw matrices, independent of changing backdrop alpha.
 const stampPose=ms=>{
   const g=createCanvas(100,100).getContext('2d'),points=[]
   const draw=g.drawImage.bind(g)
   g.drawImage=(image,...args)=>{
     if(image===assets.seal_handle||image===assets.seal_block){
       const {a,b,c,d,e,f}=g.getTransform()
       points.push([a,b,c,d,e,f,...args])
     }
     draw(image,...args)
   }
   fx.draw(g,assets,{...opt,ms,budget:0})
   return points
 }
 const landed=stampPose(300)
 assert.equal(landed.length,2)
 for(const ms of [305,315,325,335,340])assert.deepEqual(stampPose(ms),landed)
 assert.notDeepEqual(stampPose(355),landed)
 assert.equal(inspect('seal_tape',179),0)
 assert.ok(inspect('seal_tape',220)>0)
 assert.ok(inspect('seal_tape',275)>inspect('seal_tape',204))
}
async function main(){
 await setup()
 const report={layouts:[],samples:0,peakParticles:0,contactTests:0,parts:{}}
 for(const [key,file] of Object.entries(fx.files)){
   const bytes=fs.statSync(path.resolve(__dirname,file)).size
   const {width,height}=assets[key]
   report.parts[key]={file,width,height,bytes,rgba8:width*height*4}
 }
 for(let i=0;i<4;i++)for(const level of [2,56,1]){
   const s=sample(i,level,0,level===1?1:0)
   const scenarios=[{},{strong:true},{reduced:true},{lead:false},{strong:true,budget:2}]
   const stats=scenarios.map(o=>testOverlay(s,o))
   report.layouts.push({id:s.cfg.id,level,boxes:s.opt.boxes.length,scenarios:stats.length})
   report.samples+=stats.reduce((n,z)=>n+z.samples,0)
   report.peakParticles=Math.max(report.peakParticles,...stats.map(z=>z.maxAlive))
   contactTest(s);report.contactTests++
 }
 const skip=createCanvas(80,230),ctx=skip.getContext('2d')
 assert.equal(fx.draw(ctx,assets,{ms:300,cells:[[0,100,52,58]],boxes:[]}),0)
 assert.equal(ctx.getImageData(0,0,80,230).data.some(Boolean),false)
 const bytes=Object.values(report.parts).filter(s=>s.file.startsWith('parts/')).reduce((n,p)=>n+p.bytes,0)
 const rgba8=Object.values(report.parts).filter(s=>s.file.startsWith('parts/')).reduce((n,p)=>n+p.rgba8,0)
 report.newParts={bytes,rgba8}
 write('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log('Seal pixels checked',report.layouts.length,report.samples,report.peakParticles,report.newParts)
}
main().catch(e=>{console.error(e);process.exitCode=1})
