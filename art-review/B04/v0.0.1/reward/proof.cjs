'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label,ink,cocoa,fade}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const layouts=require('../source/windows.json'),T=require('./ticket.js')
const images={},plates={}
const green='#12624f'
const text=(g,s,x,y,n=15,c=ink,align='left')=>label(g,s,x,y,n,n<15?'body':'heading',c,align)
const save=(f,c)=>fs.writeFileSync(path.join(__dirname,f+'.png'),c.toBuffer('image/png'))
const examples=[
  {points:169,chain:1,multiplier:1},
  {points:325,chain:2,multiplier:1.5},
  {points:425,chain:3,multiplier:2},
  {points:1050,chain:4,multiplier:2.5},
  {points:1250,chain:5,multiplier:3},
  {points:3700,chain:6,multiplier:3,vip:true,urgent:true}
]
// Real shelf wood and the same post-compositing rectangle as the three-column scene.
function shelf(g,o,x,y){
  const [l,t,w,h]=o.layout.cells[0].at(-1)
  const p=plates[o.id]
  g.drawImage(p,(l-5)*2,(t-4)*2,(w+10)*2,(h+9)*2,x-5,y-4,w+10,h+9)
}
function proof(g){
  const W=780
  rect(g,0,0,W,586,0,'#f2f8f5')
  text(g,'驿站不慌   /   发货签与连击',20,25,20)
  text(g,'B04     ·     FX-10  —  FX-12',W-20,25,14,green,'right')
  rect(g,20,48,W-40,1,0,'#bbd6d0')
  text(g,'01    发货签   /   300 ms 接触帧',20,70,16,green)
  text(g,'次数与倍率分开，连包五次后只更新数字',W-20,70,13,cocoa,'right')
  const o=layouts[1],[,,w,h]=o.layout.cells[0][2]
  for(let i=0;i<6;i++){
    const x=29+123*i
    shelf(g,o,x,94)
    T.draw(g,images,{ms:300,x,y:94,w,h,packed:true,...examples[i]})
    text(g,['首次发货','二连包','三连包','四连包','五连包','VIP 与危急'][i],x+w/2,191,13,ink,'center')
  }
  text(g,'02    印章接触时，圆点压成爪印',20,228,16,green)
  text(g,'计分来自同一笔结果，低动效固定位置',W-20,228,13,cocoa,'right')
  for(const [i,ms] of [145,240,300,475,570,300].entries()){
    const x=29+123*i
    shelf(g,o,x,254)
    T.draw(g,images,{ms,x,y:254,w,h,packed:true,...examples[1],reduced:i===5})
    text(g,(i===5?'低动效 · ':'')+ms+' ms',x+w/2,351,13,ink,'center')
  }
  text(g,'03    普通计分与连击',20,391,16,green)
  text(g,'普通上架不落章，负数按实际损失显示',W-20,391,13,cocoa,'right')
  for(const [i,points] of [15,19,-50].entries()){
    const x=29+123*i
    shelf(g,o,x,417)
    T.draw(g,images,{ms:158,x,y:417,w,h,points})
    text(g,['上架','极速上架','急件超时'][i],x+w/2,514,13,ink,'center')
  }
  rect(g,397,412,363,84,9,'#fff3dd')
  for(const [i,combo] of [10,20,30,50,75,100,150,200].entries()){
    T.milestone(g,images,{ms:82,combo,x:403+(i%4)*88,y:420+Math.floor(i/4)*36,w:78,h:32})
  }
  text(g,'里程碑 · 82 ms 峰值',578,514,13,ink,'center')
  rect(g,20,537,W-40,1,0,'#bbd6d0')
  text(g,'第 2 关三格货架    /    数字为离线试读样本。皇冠代表已含 VIP 赏金，红签只表示打包危急加倍。',20,558,13,cocoa)
}
function widths(g) {
  rect(g,0,0,894,426,0,'#132323')
  text(g,'短屏、基准屏、宽屏、长屏    /    1× 逻辑尺寸',18,25,19,'#f5faf9')
  text(g,'短屏  360 × 640',18,61,15,'#b1ebde')
  text(g,'基准屏  390 × 845',447,61,15,'#b1ebde')
  text(g,'宽屏  430 × 932',18,234,15,'#b1ebde')
  text(g,'长屏  360 × 840',474,234,15,'#b1ebde')
  for(const [i,o] of layouts.entries()){
    const x=[18,447,18,474][i],y=i<2?78:252
    const t=Math.floor(o.rack.y),H=Math.ceil(o.layout.cells[0].at(-1)[1]+o.layout.cells[0].at(-1)[3]+5-t)
    g.drawImage(plates[o.id],0,t*2,o.W*2,H*2,x,y,o.W,H)
    for(const [j,k] of [0,1,5].entries()){
      const [l,top,w,h]=o.layout.cells[j].at(-1)
      T.draw(g,images,{x:x+l,y:y+top-t,w,h,ms:300,packed:true,...examples[k]})
    }
  }
}
function verify(){
  // Inspect emitted strings and stamp counts, as well as transparent pixels around every clipped sprite.
  const stats={windows:[],samples:0,markCounts:[],milestones:[],reducedStill:true}
  const capture=(opt,marker=false)=>{
    const W=Math.ceil(opt.w)+16,H=Math.ceil(opt.h)+16,c=canvas(W,H),ctx=c.getContext('2d')
    const strings=[]
    let paws=0
    const g=new Proxy(ctx,{
      get(t,k){
        if(k==='fillText')return (...args)=>{strings.push(args[0]);t.fillText(...args)}
        if(k==='drawImage')return (...args)=>{if(args[0]===images.ticketImprint)paws++;t.drawImage(...args)}
        return typeof t[k]==='function'?t[k].bind(t):t[k]
      },
      set(t,k,v){t[k]=v;return true}
    })
    const drawn=(marker?T.milestone:T.draw)(g,images,{x:8,y:8,...opt})
    const data=ctx.getImageData(0,0,W,H).data
    let pixels=0
    for(let n=3;n<data.length;n+=4)if(data[n]){
      const x=(n>>2)%W,y=Math.floor((n>>2)/W)
      assert(x>=8&&x<W-8&&y>=8&&y<H-8,'drawing outside destination')
      pixels++
    }
    assert.equal(ctx.globalAlpha,1)
    if(!drawn)assert.equal(pixels,0)
    stats.samples++
    return {data,pixels,strings,paws}
  }
  for(const o of layouts){
    const [,,w,h]=o.layout.cells[0][2]
    stats.windows.push({id:o.id,width:+w.toFixed(2),height:+h.toFixed(2)})
    for(const p of examples){
      const opt={...p,packed:true,w,h,ms:300}
      const r=capture(opt)
      assert(r.pixels>w*h*.34)
      assert.equal(r.paws,Math.min(5,p.chain))
      if(o===layouts[0])stats.markCounts.push(r.paws)
      const want=['+'+p.points,...(p.chain===1?['已发货']:[p.chain+' 连包','×'+p.multiplier])]
      if(p.urgent)want.push('打包 ×2')
      assert.deepEqual(r.strings,want)
      assert.equal(capture({...opt,ms:299}).paws,0)
      assert.equal(capture({...opt,ms:620}).pixels,0)
      const low={...opt,reduced:true}
      assert.deepEqual(capture({...low,ms:130}).data,capture({...low,ms:470}).data)
    }
    for(const points of [15,19,-50,0]){
      const r=capture({w,h,points,ms:190})
      assert.equal(r.paws,0)
      assert.deepEqual(r.strings,points?[(points<0?'−':'+')+Math.abs(points)]:[])
    }
    const tight=capture({w:51,h:38,ms:300,packed:true,...examples[5]})
    assert.deepEqual(tight.strings,['+3700'])
    assert.equal(tight.paws,0)
  }
  for(const combo of [0,1,9,10,11,20,21,30,40,50,60,75,85,100,110,149,150,151,200,250]){
    const o={combo,ms:82,w:78,h:32}
    const r=capture(o,true)
    if(r.pixels)stats.milestones.push(combo)
    assert.equal(capture({...o,ms:280},true).pixels,0)
  }
  assert.deepEqual(stats.milestones,[10,20,30,50,75,100,150,200,250])
  const broken={w:80,h:32,combo:9,broken:true}
  assert(capture({...broken,ms:20},true).pixels>0)
  assert.equal(capture({...broken,ms:145},true).pixels,0)
  return stats
}
async function build(){
  for(const [key,file] of Object.entries(T.files))images[key]=await loadImage(path.resolve(__dirname,file))
  for(const o of layouts)plates[o.id]=await loadImage(path.join(__dirname,'../plates/'+o.id+'.webp'))
  const checks=verify()
  save('proof',canvas(1560,1172,g=>{g.scale(2,2);proof(g)}))
  save('windows',canvas(894,426,widths))
  fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(checks,null,2)+'\n')
  console.log(checks)
}
build().catch(e=>{console.error(e);process.exitCode=1})
