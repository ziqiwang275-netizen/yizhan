'use strict'
const {frame,images,measure,root}=require('./measure.cjs')
const api=require('../shift.js')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const windows=require('../../source/windows.json')
const states=[
 ['01　看向来件','视线跟随目标',{look:1}],
 ['02　待机眨眼','1.08 s',{t:1080}],
 ['03　预备','210 ms · 收爪低头',{ms:210}],
 ['04　落章','300 ms · 压爪弹尾',{ms:300}],
 ['05　回稳','440 ms · 抬头睁眼',{ms:440}],
 ['06　连包','300 ms · 追拍动耳尾',{ms:300,again:true}],
 ['07　临界','警报中 · 盯住带尾',{alarm:true}],
 ['08　临界发货','300 ms · 只压爪',{alarm:true,ms:300}],
 ['09　解除','200 ms · 视线回到包裹',{look:-.1,release:200}]
]
const save=(name,c)=>fs.writeFileSync(path.join(root,name+'.png'),c.toBuffer('image/png'))
const fg='#163b35',muted='#547269',paper='#f2f9f5'
function title(g,w,a,b){
  label(g,a,20,28,21,'title',fg,'left')
  label(g,b,w-20,28,15,'body',muted,'right')
  rect(g,20,52,w-40,1,0,'#c5d8d2')
}
function proof(a){
  const w=930,h=864
  save('proof',canvas(w,h,g=>{
    rect(g,0,0,w,h,0,paper)
    title(g,w,'阿柴值班   /   反应与优先级','B04    ·    FX-16    /    v0.0.1')
    states.forEach(([name,hint,opt],i)=>{
      const x=20+i%3*300,y=68+Math.floor(i/3)*261
      const dark=i%2
      rect(g,x,y,290,202,0,dark?'#24473e':'#d9eee5')
      rect(g,x,y+177,290,25,0,dark?'#926444':'#d2975d')
      api.draw(g,a,{x:x+145,bottom:y+182,w:202,h:177,...opt})
      label(g,name,x,y+225,17,'heading',fg,'left')
      label(g,hint,x+290,y+225,14,'body',muted,'right')
    })
  }))
}
async function sizes(a){
  const w=844,h=644
  const columns=[
    ['待机',{look:1}],['落章',{ms:300}],['紧张',{alarm:true}],['低动效',{reduced:true,ms:60}]
  ]
  const plates=await Promise.all(windows.map(v=>loadImage(path.join(root,'../plates',v.id+'.webp'))))
  save('sizes',canvas(w,h,g=>{
    rect(g,0,0,w,h,0,paper)
    title(g,w,'值班台  /  原大 1×','四档局部截取    ·    FX-16')
    columns.forEach(([name],i)=>label(g,name,217+i*172,82,17,'heading',fg))
    windows.forEach((v,i)=>{
      const y=105+i*132,plate=plates[i],top=v.tray-116
      label(g,v.id.replace('x',' × '),20,y+45,17,'heading',fg,'left')
      label(g,'高 '+v.actor.h.toFixed(1),20,y+71,14,'body',muted,'left')
      columns.forEach(([,opt],j)=>{
        const x=135+j*172
        g.save()
        g.translate(x,y-top)
        g.beginPath();g.rect(0,top,164,121);g.clip()
        g.drawImage(plate,0,0,v.W,v.H)
        api.draw(g,a,{...v.actor,...opt})
        g.restore()
      })
    })
  }))
}
function check(a){
  const stats={files:Object.entries(api.files).map(([k,src])=>({src,width:a[k].width,height:a[k].height,bytes:fs.statSync(path.join(root,src)).size})),
    reference:{width:950,height:824,alpha:128,frames:0,holes:0,loose:0},windows:[]}
  function signature(opt){
    const c=frame(a,opt,{W:208,H:188})
    return c.getContext('2d').getImageData(0,0,c.width,c.height).data
  }
  assert.deepEqual(signature({t:0}),signature({t:api.period}))
  assert.deepEqual(signature({t:2260,ms:300,reduced:true}),signature({t:0,reduced:true}))
  assert.deepEqual(signature({alarm:true,ms:300}),signature({alarm:true,ms:300,t:1080,look:1}))
  assert.deepEqual(signature({ms:620,t:1080}),signature({t:1080}))
  assert.deepEqual(signature({release:200}),signature({}))
  assert.notDeepEqual(signature({alarm:true,ms:300}),signature({alarm:true}))
  assert.notDeepEqual(signature({look:-1}),signature({look:1}))
  assert.notDeepEqual(signature({ms:300,again:true}),signature({ms:300}))
  assert.notDeepEqual(signature({ms:300}),signature({}))
  for(let i=0;i<=62;i++)for(const opt of [{ms:i*10,t:2040+i*10},{ms:i*10,alarm:true},{ms:i*10,release:i*3.3}]){
    const q=measure(frame(a,opt,{W:966,H:840}))
    assert(q.left>=8&&q.top>=8&&q.right<958&&q.bottom<832,JSON.stringify({opt,q}))
    stats.reference.frames++
    stats.reference.holes+=q.holes
    stats.reference.loose+=q.loose
  }
  assert.equal(stats.reference.holes,0)
  assert.equal(stats.reference.loose,0)
  for(const {actor,id} of windows){
    for(const scale of [1,3]){
      const w=actor.w*scale,h=actor.h*scale,W=Math.ceil(w)+16,H=Math.ceil(h)+16
      let holes=0,loose=0
      for(const [, ,opt] of states){
        const q=measure(frame(a,opt,{W,H,w,h}))
        assert(q.right>=q.left&&q.left>=8&&q.top>=8&&q.right<W-8&&q.bottom<H-8,JSON.stringify({scale,id,opt,q}))
        holes+=q.holes;loose+=q.loose
      }
      stats.windows.push({id,scale,samples:states.length,holes,loose,w,h})
    }
  }
  console.table(stats.windows)
  console.log(stats.reference)
  console.log(stats.files.reduce((n,r)=>n+r.bytes,0),stats.files.reduce((n,r)=>n+r.width*r.height*4,0))
  assert(stats.windows.every(q=>q.holes===0&&q.loose===0))
  fs.writeFileSync(path.join(root,'checks.json'),JSON.stringify(stats,null,2)+'\n')
}
images().then(async a=>{proof(a);await sizes(a);check(a)}).catch(e=>{console.error(e);process.exitCode=1})
