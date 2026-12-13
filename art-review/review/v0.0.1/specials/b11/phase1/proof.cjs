'use strict'
const {data,code,windows,pages,local}=require('./build.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const api={}
require('node:vm').runInNewContext(code,api)
const open={home:api.B11Home,dialog:api.B11Dialog,reward:api.B11Reward}
const title={home:'首页切换与撤销',dialog:'暂停、继续与中止',reward:'等待与重复领取'}
const expected={home:['relax',5,1],dialog:['cancelled',5,0],reward:['claimed',1,1]}
function testContacts(){
 const targets=[{id:'a',label:'首键',rect:[0,0,44,44]},{id:'b',label:'次键',rect:[44,0,44,44]},
  {id:'waiting',rect:[],busy:true},{id:'locked',rect:[],disabled:true}]
 for(const low of [true,false]){
  const hits=[]
  const c=api.B11Contact.create({targets:()=>targets,confirm:(id,t)=>hits.push([id,t])})
  const depth=t=>c.frame(t,low).get('a')||0
  assert(!c.begin(1,'locked',0,low)&&!c.begin(1,'waiting',0,low))
  assert(c.begin(1,'a',0,low));assert(!c.begin(2,'b',0,low))
  assert(!c.end(2,0,low,true));assert(c.end(1,0,low,true))
  assert(!c.end(1,0,low,true))
  assert.deepEqual(hits,[['a',0]])
  assert(depth(17)>0);assert.equal(depth(69)>0,true)
  assert.equal(depth(70),low?0:1)
  assert.equal(depth(180),0)
  c.begin(1,'a',200,low)
  const current=depth(220)
  c.cancel(220,low)
  assert.equal(depth(220),low?0:current)
  assert(depth(230)<=current)
  const before=depth(250)
  assert(c.begin(2,'a',250,low))
  assert.equal(depth(250),low?1:before)
  assert.equal(depth(590),1)
  assert(c.end(2,590,low,true));assert.equal(depth(700),0)
  c.begin(1,'a',730,low);targets[0].rect[0]=2
  assert(!c.end(1,750,low,true));targets[0].rect[0]=0
  assert.deepEqual(hits,[['a',0],['a',590]])
  assert.equal(c.cancelled,2)
 }
}
async function pair(name,win){
 const cache=new Map()
 function load(src){
  if(!cache.has(src))cache.set(src,loadImage(src.startsWith('data:')?src:local(src)))
  return cache.get(src)
 }
 return Promise.all([false,true].map(async low=>{
  const model=await open[name](data[name],win,load)
  const contact=api.B11Contact.create(model),seq=api.B11Sequence(name,model,contact)
  const [w,h]=win.split('x').map(Number)
  const canvas=createCanvas(w*2,h*2),g=canvas.getContext('2d');g.scale(2,2)
  function render(t,draw=true){
   seq.advance(t,low);model.tick?.(t,low)
   const depths=contact.frame(t,low)
   if(draw){
    g.save();model.draw(g,t,low,depths);seq.point(g,t,low);g.restore()
   }
   const {phase,cash}=model.status()
   return {phase,confirmed:contact.confirmed,cancelled:contact.cancelled,cash,held:contact.held?.id,caption:seq.note}
  }
  return {render,canvas}
 }))
}
async function run(video){
 testContacts()
 const width=764,height=782,fps=60,seconds=3.6,fcount=Math.round(seconds*fps)
 const canvas=createCanvas(width*2,height*2),g=canvas.getContext('2d');g.scale(2,2)
 let proc,done
 if(video){
  proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',canvas.width+'x'+canvas.height,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-threads','4','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',local('comparison.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  done=once(proc,'close')
 }
 const rows=[]
 try{
  for(const name of pages)for(const win of windows){
   const versions=await pair(name,win)
   const short=win==='360x640'
   let result
   for(let i=0;i<fcount;i++){
    const t=i*1000/fps,still=short&&i===({home:151,dialog:164,reward:101})[name]
    const draw=short&&video||still||i%30===0
    const [a,b]=versions.map(v=>v.render(t,draw))
    assert.deepEqual(a,b,name+win+' '+i)
    result=a
    if(!short||(!video&&!still))continue
    g.fillStyle='#10362e';g.fillRect(0,0,width,height)
    const text=(s,x,y,size,c='#f4fff8',align='left')=>label(g,s,x,y,size,'heading',c,align)
    text(title[name],16,24,21);text('驿站不慌    /    B11',width-16,24,16,'#a6ebce','right')
    for(const [j,v]of versions.entries()){
     const x=16+j*372
     text(j?'低动效   ·   原位描边':'常规   ·   下沉回位',x,57,16,'#a6ebce')
     g.drawImage(v.canvas,x,76,360,640)
    }
    text(a.caption,16,746,18,'#ffda85')
    text('确认 '+a.confirmed+'    撤销 '+a.cancelled+'      '+(t/1000).toFixed(2)+' s',width-16,746,16,'#f2fff6','right')
    g.fillStyle='#8fe6c4';g.fillRect(0,height-5,width*(i+1)/fcount,5)
    if(still)fs.writeFileSync(local(name+'.png'),canvas.toBuffer('image/png'))
    if(video&&!proc.stdin.write(Buffer.from(canvas.data())))await once(proc.stdin,'drain')
   }
   assert.deepEqual([result.phase,result.confirmed,result.cancelled],expected[name])
   rows.push({name,win,frames:fcount,...result})
  }
 }finally{if(video)proc.stdin.end()}
 if(video)assert.equal((await done)[0],0)
 const report={pairs:rows.length,comparisons:rows.length*fcount,fps,framesPerScene:fcount,rows}
 fs.writeFileSync(local('checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log({...report,rows:undefined})
}
run(!process.argv.includes('--stills')).catch(e=>{console.error(e);process.exitCode=1})
