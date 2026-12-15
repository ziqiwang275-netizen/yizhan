'use strict'
const {save,load,render,createCanvas}=require('./source.cjs')
async function sheet(ids,name,i=0,pair=false){
 const {W,H,id}=StationGallery.layouts[i],cols=pair?4:Math.min(5,ids.length),n=ids.length*(pair?2:1)
 const c=createCanvas(20+(W+16)*cols,66+Math.ceil(n/cols)*(H+56)),g=c.getContext('2d')
 g.fillStyle='#113a32';g.fillRect(0,0,c.width,c.height)
 g.font=UI17.type(24);g.fillStyle='#fff1cd';g.fillText('驿站不慌      /      全局界面     B17',18,39)
 g.font=UI17.type(17);g.fillStyle='#b5e2ce';g.textAlign='right'
 g.fillText(id.replace('x',' × ')+'     ·     '+(pair?'同尺寸对照':'原大评审'),c.width-20,39)
 g.textAlign='left'
 let j=0
 for(const k of ids){
  const v=await load(k,i)
  for(const old of (pair?[true,false]:[false])){
   const x=18+(j%cols)*(W+16),y=90+Math.floor(j/cols)*(H+56)
   const a=render(v,old)
   g.fillStyle=old?'#b5d1c8':'#ffda94';g.fillText(v.page.title+(pair?(old?'    /    原稿':'    /    B17'):''),x,y-11)
   g.imageSmoothingQuality='high';g.drawImage(a,x,y,W,H);a.width=1;j++
  }
  global.gc?.()
 }
 save(name+'.png',c.toBuffer('image/png'));c.width=1
}
async function main(){
 const sets=[
 ['home','levels','daily','lesson','final','rack','props','breath','pause','win'],
 ['upgrades','tasks','checkin','book','detail','outside','poor','seventh','locked','end'],
 ['revive','dailyRevive','double','wait','failed','gate','tournament','relax','dailyPause','softPause'],
 ['loss','stars','ranking','done','finale','rush','boss','clear','helper','timeout']
 ]
 if(process.argv[2])return sheet(sets[+process.argv[2]],'set'+process.argv[2])
 for(const [i,set]of sets.entries())await sheet(set,'set'+i)
 for(const [i,set]of [['home','levels','tasks','win'],['lesson','clear','final','revive'],['daily','upgrades','checkin','book'],['timeout','ranking','done','pause']].entries())await sheet(set,StationGallery.layouts[i].id,i,true)
}
main().catch(e=>{console.error(e);process.exitCode=1})
