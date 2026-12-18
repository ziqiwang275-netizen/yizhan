'use strict'
// 仓库根目录执行 node <本目录>/sample.cjs <隔离 Web Mobile 调试包> <临时目录>
// 只采集已有表演和底板。浏览器仅访问项目检查脚本映射的本地调试包。
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const {open,setup}=require(path.resolve('tools/check-result.cjs'))
const {launch}=require(path.resolve('tools/check-modes.cjs'))
const {setup:day}=require(path.resolve('tools/check-daylight.cjs'))
const out=process.argv[3],fps=30
async function sample(browser,key,count){
 const dir=path.join(out,key);fs.mkdirSync(dir,{recursive:true})
 const p=await open(browser,390,845)
 try{
 await p.evaluate(()=>{
   flow.enabled=false
   window.frame=fn=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(fn())))
   window.src=document.querySelector('canvas')
 })
 if(key==='desk')await day(p,'lv8')
 else if(key!=='home')await setup(p,({win:'win',loss:'overflow',rest:'finish'})[key])
 await p.waitForFunction(()=>!flow.pending)
 const {blank,...data}=await p.evaluate(async key=>{
    flow.finishEntry()
    const m=await System.import('chunks:///_virtual/actorMotion.ts')
    const f=flow.frame,k=f.k,v=flow.gameView
    const ac=key==='desk'?v.bench.actor:flow.homeCat,n=ac.node
    const desk=key==='desk',home=key==='home'
    if(desk){ac.motion.interrupt();n.active=true}
    const cx=f.width/2,cy=f.height/k/2
    const coords=home?[0,124,390,344]:desk?[0,592,149,125]:[0,55,390,key==='rest'?280:220]
    const [x,y,w,h]=coords,canvas=document.createElement('canvas')
    canvas.width=w*2;canvas.height=h*2
    const c=canvas.getContext('2d')
    window.shot=()=>frame(()=>{
      c.drawImage(src,x*2,y*2,w*2,h*2,0,0,w*2,h*2)
      return canvas.toDataURL().split(',')[1]
    })
    let event=null
    const newMotion=new m.DeskMotion()
    window.pose=i=>{
      const t=i/30+(home?5.25:0)
      if(!desk){
        ac.redraw('idle',t)
        return home?m.lobbyPose(t):m.resultPose(key,t*1000)
      }
      const alert=i>=66&&i<97,drag=i>=20&&i<32
      const gaze=i<33?.92-1.69*i/32:i<64?null:-.83
      if(i===33||i===75){
        event={born:t,struck:false}
        ac.motion.receive(event,true);newMotion.receive(event,true)
      }
      if(i===36||i===39){ac.motion.receive(event,false);newMotion.receive(event,false)}
      if(i===39||i===81)event.struck=true
      ac.redraw(t,alert,gaze,drag)
      return newMotion.sample(t,alert,gaze,drag,false)
    }
    await frame(()=>true)
    const offset=n.worldPosition.clone(),root=!desk?flow.screenNode:v.node
    const origin=root.worldPosition.clone(),scale=n.worldScale.x/root.worldScale.x/k
    const ax=(offset.x-origin.x)/root.worldScale.x/k,ay=(origin.y-offset.y)/root.worldScale.y/k
    n.active=false
    const blank=await shot()
    n.active=true
    return {key,coords,ax,ay,scale,blank}
 },key)
 console.log(data)
 const save=(n,bytes)=>fs.writeFileSync(path.join(dir,n+'.png'),Buffer.from(bytes,'base64'))
 save('bare',blank)
 const poses=[]
 for(let s=0;s<count;s+=8){
   const rows=await p.evaluate(async({s,count})=>{
     const rows=[]
     for(let i=s;i<Math.min(count,s+8);i++){
       const value=pose(i);rows.push([value,await shot()])
     }
     return rows
   },{s,count})
   for(const [value,bytes]of rows){save(poses.length,bytes);poses.push(value)}
 }
 if(key==='home'){
    const poses=await p.evaluate(async()=>{
      const {windowPose}=await System.import('chunks:///_virtual/ambientMotion.ts')
      return Object.fromEntries(['region','promo','fresh','night','mega'].map(k=>[k,Array.from({length:324},(_,i)=>windowPose(k,i*1000/30,1))]))
    })
    fs.writeFileSync(path.join(out,'windows.json'),JSON.stringify(poses))
 }
 fs.writeFileSync(path.join(dir,'rig.json'),JSON.stringify({...data,fps,poses}))
 assert.deepEqual(p.errors,[])
 }finally{await p.close()}
}
;(async()=>{const browser=await launch()
 try{for(const [key,n]of Object.entries({home:111,desk:114,win:72,loss:78,rest:78}))
 if(!process.argv[4]||process.argv.slice(4).includes(key))await sample(browser,key,n)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

