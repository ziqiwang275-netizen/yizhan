'use strict'
const {assert,createCanvas,windows,proof,json,unique}=require('./common.cjs')
const {gallery,board,draw,ui,inspect,init,open,route}=require('./samples.cjs')
function diff(a,b){
 const left=Buffer.from(a.data()),right=Buffer.from(b.data())
 assert.equal(left.length,right.length)
 let sum=0,max=0,changed=0,alpha=0,offset=0
 for(let i=0;i<left.length;i+=4){
  if(left[i+3]!==right[i+3])alpha++
  if(left.readUInt32LE(i)===right.readUInt32LE(i))continue
  changed++
  for(let j=i;j<i+3;j++){
   const v=Math.abs(left[j]-right[j])
   sum+=v;if(v>max){max=v;offset=i/4}
  }
 }
 return {mae:+(sum/(left.length*.75)).toFixed(5),max,changed,alpha,peak:max?[offset%a.width,Math.floor(offset/a.width)]:null}
}
function compareBoard(i,e,state){
 const c=createCanvas(2*e.W,2*e.H),g=c.getContext('2d'),proto=Object.getPrototypeOf(g),old=proto.drawImage
 let plate
 // Capture only the original independent painter's first draw on a clean 2x canvas.
 // This isolates the re-drawn dynamic objects from texture compression differences.
 proto.drawImage=function(pic,...args){
  if(!plate&&args.length===4&&args[0]===0&&args[1]===0&&args[2]===e.W&&args[3]===e.H)plate=pic
  return old.call(this,pic,...args)
 }
 let ref
 try{ref=board.draw(e.key,i).c}finally{proto.drawImage=old}
 assert(plate&&plate.width===c.width&&plate.height===c.height)
 g.scale(2,2);g.imageSmoothingQuality='high';g.drawImage(plate,0,0,e.W,e.H)
 draw.stock(g,e,state.o,state.d,(e.set==='challenge'?board.promo:board.modes).im)
 return diff(c,ref)
}
async function main(){
 await init()
 const report=[]
 for(const i of windows.keys()){
  await open(i)
  const done=new Set()
  for(const a of gallery){
   const {e,state,p}=route(a,i)
   if(done.has(e.source))continue
   done.add(e.source)
   const c=inspect(a,i,2,{baseOnly:true}).c,old=createCanvas(c.width,c.height)
   old.getContext('2d').drawImage(p.im[e.key+'_'+e.window],0,0)
   const d=diff(c,old),live=state&&compareBoard(i,e,state)
   report.push({id:e.group+'/'+e.key+'/'+e.window,...d,live})
   assert(!d.alpha&&d.mae<=3,JSON.stringify(report.at(-1)))
   if(live)assert.equal(live.changed,0,e.source)
   if(i===0&&['promo','challenge','easy','brisk','daily','saved','clearUsed0'].includes(e.key)){
    const page=createCanvas(3*e.W,e.H)
    for(const [j,pic] of [old,c,inspect(a,i).c].entries())page.getContext('2d').drawImage(pic,j*e.W,0,e.W,e.H)
    proof(e.group+'-'+e.key,page)
   }
  }
  assert.equal(done.size,25)
  console.log(windows[i],done.size)
 }
 json('comparison',report)
}
module.exports={diff,compareBoard}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
