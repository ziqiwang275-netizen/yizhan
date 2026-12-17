'use strict'
// node tools/check-batches.cjs <调试包> <输出目录> [对照目录或 quick]
// 同一隔离调试包切换场景，固定画幅、读数及来件。使用引擎已提交的绘制计数。
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {open,setup}=require('./check-daylight.cjs'),{launch}=require('./check-modes.cjs')
const levels=['lv1','lv2','lv8','lv24','lv33','lv41','lv42','lv51','lv56','lv72','lv78','lv99']
const stress=['regionBusy','promoBusy','freshBusy','nightBusy','megaBusy']
const pages={levels:'showLevels',tasks:'showTasks',sign:'showCheckIn',upgrades:'showUpgrades',book:'showCodex',daily:'showDailyBoard'}
const report={}
async function run(b,w,h,dir){
 const p=await open(b,w,h),size=w+'x'+h,out=path.join(dir,size)
 fs.mkdirSync(out,{recursive:true})
 const row=report[size]={}
 const shot=async key=>{
  const {draws,im,text}=await p.evaluate(async()=>{
   await frame(()=>true)
   const draws=[]
   for(let i=0;i<3;i++)draws.push(await frame(()=>cc.director.root.device.numDrawCalls))
   const text=flow.screenNode.getComponentsInChildren(cc.Label).filter(l=>l.node.activeInHierarchy&&l.string).map(l=>l.string).sort()
   return frame(()=>({draws,text,im:src.toDataURL().split(',')[1]}))
  })
  assert.deepEqual(p.errors,[])
  row[key]={draws,text}
  fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(im,'base64'))
 }
 await p.evaluate(()=>{
   const f=flow
   f.save.records=Object.fromEntries(Array.from({length:55},(_,j)=>[j+1,{stars:3,grade:'S',score:130000}]))
   f.save.cash=1280;f.save.praise=386;f.chapter=6
   f.showHome();f.enabled=false
   f.homeCat.redraw('idle',1.2)
 })
 await shot('home')
 for(const [name,method] of Object.entries(pages)){
   await p.evaluate(method=>flow[method](),method)
   await p.waitForFunction(()=>!flow.pending)
   await p.evaluate(()=>{cc.Tween.stopAllByTarget(flow.screenNode);flow.screenNode.setPosition(0,0)})
   await shot(name)
 }
 for(const key of [...levels,...stress]){
   await setup(p,key)
   await shot(key)
 }
 console.log(size,Object.entries(row).map(([k,v])=>k+':'+v.draws[2]).join(' '))
 fs.writeFileSync(path.join(dir,'counts.json'),JSON.stringify(report,null,2))
 await p.close()
}
;(async()=>{const b=await launch()
 try{for(const [w,h] of [[390,845],[360,640],[430,932],[360,840]]){
  await run(b,w,h,process.argv[3])
  if(process.argv[4]==='quick')break
  if(process.argv[4]){
   const size=w+'x'+h
   const ref=JSON.parse(fs.readFileSync(path.join(process.argv[4],'counts.json'),'utf8'))[size]
   for(const [key,row] of Object.entries(report[size])){
    assert.deepEqual(row.text,ref[key].text,size+' '+key)
    assert(row.draws.every(d=>d>0&&d<=50),size+' '+key+' '+row.draws)
   }
  }
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
