'use strict'
const {load,fx,screens,data,im,src,png,json,fs,createCanvas,loadImage,assert}=require('./render.cjs')
const {board,type}=require('./proofs.cjs'),Zip=require('jszip')
const groups={
 'FLOW-08':['source/sheet.js','source/masters/slip.ora','mobile/slip.png','proofs/overview.png','proofs/win.png'],
 'FLOW-09':['source/data.cjs','source/sheet.js',...['win','again','burst','timeout','gate','finale'].map(id=>'proofs/'+id+'.png')],
 'FLOW-10':['source/data.cjs','source/sheet.js',...['daily','top','bronze','silver','platinum'].map(id=>'proofs/'+id+'.png')],
 'FLOW-11':['source/sheet.js','proofs/relax.png'],
 'FLOW-12':['source/rewards.js','proofs/rewards.png'],
 'FLOW-13':['actor/pose.js','source/check-actor.cjs','checks/actor.json','actor/slip.png','actor/parcel.png','actor/cap.png','actor/head.png','source/masters/dispatch.ora','proofs/actor.png'],
 'FLOW-14':['source/motion.js','source/view.js','source/video.cjs','proofs/results.mp4','proofs/motion.png']
}
const report={groups,sourceFiles:{},dimensions:[],masters:{},props:{}}
function edges(pic){
 const w=pic.width,h=pic.height,ctx=createCanvas(w,h).getContext('2d')
 ctx.drawImage(pic,0,0)
 const px=ctx.getImageData(0,0,w,h).data
 let a=w,b=h,c=0,d=0
 for(let i=0;i<w*h;i++){
  if(px[4*i+3]<5)continue
  const x=i%w,y=Math.floor(i/w)
  a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)
 }
 assert(c>a&&d>b)
 return [a,b,w-c-1,h-d-1]
}
async function verifyMaster(file,png){
 const z=await Zip.loadAsync(fs.readFileSync(src(file)),{checkCRC32:true})
 assert.equal(await z.file('mimetype').async('string'),'image/openraster')
 const xml=await z.file('stack.xml').async('string')
 const paths=Array.from(xml.matchAll(/src="(data\/\d+.png)"/g),m=>m[1]).reverse()
 const merged=await loadImage(await z.file('mergedimage.png').async('nodebuffer'))
 const {width:w,height:h}=merged
 const full=createCanvas(w,h),partial=createCanvas(w,h)
 const g=partial.getContext('2d'),ref=full.getContext('2d')
 for(const k of paths)g.drawImage(await loadImage(await z.file(k).async('nodebuffer')),0,0)
 for(const pic of [merged,await loadImage(src(png))]){
  ref.clearRect(0,0,w,h);ref.drawImage(pic,0,0)
  assert(Buffer.from(full.data()).equals(Buffer.from(partial.data())),file)
 }
 report.masters[file]={width:w,height:h,layers:paths.length,png,exact:true}
}
async function main(){
 await load()
 for(const file of [...Object.values(groups).flat(),'index.html','checks/scenes.json','checks/viewer.json','checks/proofs.json','checks/video.json']){
  const size=fs.statSync(src(file)).size
  assert(size>0);report.sourceFiles[file]=size
 }
 await verifyMaster('source/masters/slip.ora','mobile/slip.png')
 await verifyMaster('source/masters/dispatch.ora','actor/slip.png')
 for(const k of ['head','cap','parcel','dispatch','slip']){
  const pic=im[k]
  report.props[k]={pixels:[pic.width,pic.height],transparentBorderLTRB:edges(pic),crop:false}
 }
 for(const o of screens){
  const l=fx.layout(o,data.win),s=o.s,v=Math.min(118,l.header*1.17)*s
  const grade=Math.min(78,l.header*.78)*s
  report.dimensions.push({screen:o.id,slip:[332*s,l.h*s],hero:[v,v*960/1160],grade,canvasTwoX:[o.W*2,o.H*2],
   parcel:[v*432/1160,v*365/1160],cap:[v*458/1160,v*250/1160],dispatch:[v*296/1160,v*350/1160]})
 }
 const {c,g}=board(1550,604,'纸面与分件','四种窗口底景  ·  下排按 360 逻辑宽的实际大小显示，右侧为放大参考。','FLOW-08 / 13')
 for(const [i,theme]of ['region','promo','night','mega'].entries()){
  const name=theme+'_390x845',pic=im[name]||await loadImage(src('plates/'+name+'.webp'))
  g.drawImage(pic,0,0,780,182,25+i*380,125,360,84)
  type(g,['社区高窗 · 备用','电商午后','夜市灯串','云仓天窗'][i],25+i*380,236,17,'#ffcf80')
 }
 const d=report.dimensions[0]
 for(const [i,k]of ['dispatch','parcel','cap'].entries()){
  const x=25+505*i,[w,h]=d[k]
  const big=Math.min(224/w,238/h)
  type(g,['签收单','纸箱','帽子'][i],x,307,20)
  g.drawImage(im[k],x,404-h/2,w,h)
  type(g,w.toFixed(1)+' × '+h.toFixed(1),x,471,15,'#b6edce')
  g.drawImage(im[k],x+183,421-h*big/2,w*big,h*big)
 }
 png('proofs/parts',c)
 json('checks/assets.json',report)
 console.log(report.masters,report.dimensions.length,'screens',Object.keys(report.sourceFiles).length,'artifacts')
}
main().catch(e=>{console.error(e);process.exitCode=1})
