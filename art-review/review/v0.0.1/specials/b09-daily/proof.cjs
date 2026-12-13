'use strict'
// The three before-* files are frozen B06e inputs. The right reference for a
// window is the existing phone plate, independent of the new card renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp')
const batch=id=>path.resolve(__dirname,'../../../../',id,'v0.0.1')
const {label}=require(path.join(batch('B01'),'foundation/source/kit.cjs'))
const modes=f=>path.join(batch('B06'),'modes',f)
const daily=f=>modes('daily/'+f)
const local=f=>path.join(__dirname,f)
const {slices}=require(daily('source/card.js'))
const themes=[['night_rush',0],['dual_turbo',4]]
const band={x:0,y:20,width:556,height:74}
const sample=(file,[left,top,width,height])=>sharp(file).extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
function error(card,reference){
 let sum=0
 for(let y=band.y;y<band.y+band.height;y++)for(let x=band.x;x<band.x+band.width;x++){
  const offset=(y*556+x)*4
  for(let k=0;k<3;k++)sum+=Math.abs(card[offset+k]-reference[offset+k])
 }
 return +(sum/(band.width*band.height*3)).toFixed(3)
}
async function check(){
 const data={plate:'390x845 @2x',windowBandPx:band,metric:'mean absolute difference per RGB channel, 0–255',themes:{},unchangedSlices:{}}
 for(const [set,rectangles] of Object.entries(slices)){
  let unchanged=0
  for(const [i,area] of rectangles.entries()){
   const old=await sample(local('before-'+set+'.webp'),area)
   const next=await sample(daily('mobile/'+set+'.webp'),area)
   const entry=set==='windows'&&themes.find(([,index])=>index===i)
   if(!entry){
    assert(old.equals(next),set+' #'+i+' changed inside the original rectangle')
    unchanged++
    continue
   }
   const [id]=entry
   const plate=modes('plates/'+id+'_390x845.webp')
   // Keep the awning, merchandise and glass. Exclude the lower wooden ledge.
   const reference=await sharp(plate).extract({left:0,top:0,width:780,height:194})
    .resize(556,138,{fit:'fill'}).ensureAlpha().raw().toBuffer()
   const before=error(old,reference),after=error(next,reference)
   data.themes[id]={before,after}
   assert(after<before&&after<10,id+' window RGB difference '+before+' -> '+after)
  }
  data.unchangedSlices[set]=unchanged
 }
 return data
}
async function run(){
 const data=await check()
 const c=createCanvas(1344,1120),g=c.getContext('2d')
 g.fillStyle='#14312c';g.fillRect(0,0,c.width,c.height)
 const write=(t,y,size=24,color='#abedd9')=>label(g,t,32,y,size,'heading',color,'left')
 write('B09    /    每日入场卡与局内窗景',40,32,'#fcf2dc')
 label(g,'星夜双十一潮    ·    双带鲜活狂飙夜',1312,40,22,'heading','#d5e3eb','right')
 g.fillStyle='#49727e';g.fillRect(32,70,1280,1)
 write('修前    /    整窗压暗',104,23,'#c2d6e5')
 write('修后    /    夜色只落在窗外，保留室内暖光',512)
 write('局内参照    /    390 × 845 窗景原稿',920)
 const a=await loadImage(local('before-proof.png')),b=await loadImage(daily('proof.png'))
 for(const [i,[id,index]] of themes.entries()){
  const x=32+i*656,y=96+380*(index>>1)
  g.drawImage(a,32,y,624,360,x,124,624,360)
  g.drawImage(b,32,y,624,360,x,532,624,360)
  const plate=await loadImage(modes('plates/'+id+'_390x845.webp'))
  g.drawImage(plate,0,0,780,180,x,952,624,144)
 }
 fs.writeFileSync(local('comparison.png'),c.toBuffer('image/png'))
 fs.writeFileSync(local('checks.json'),JSON.stringify(data,null,2)+'\n')
 console.log(data)
}
run().catch(e=>{console.error(e);process.exitCode=1})
