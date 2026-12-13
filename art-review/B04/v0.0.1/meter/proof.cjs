'use strict'
const {loadImage}=require('@napi-rs/canvas')
const {fs,path,assert,canvas,rect,label,fade}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const Meter=require('./meter.js')
const windows=require('../source/windows.json')
const images={}
const challenge={score:198732,combo:120,seconds:10,chain:5,packed:33,level:56,goal:85300,overflow:4,limit:5,flowLeft:6}
const daily={mode:'daily',score:120361,combo:48,packed:29,seconds:240,overflow:2,wave:9,flowLeft:5}
const rows=[
  ['01    连击充能 · 11 次',{combo:11}],
  ['02    狂热启动 · 金色双线',{combo:12,flowLeft:7,flowAge:180}],
  ['03    漏件 · 第一格亮起',{overflow:1,leakAge:90}],
  ['04    仅余一格 · 狂热并发',{...challenge,warningAge:100,leakAge:100,clockAge:70}],
  ['05    狂热不足一秒',{...challenge,flowLeft:.08,seconds:5}],
  ['06    加成已结束 · 保留警报',{...challenge,flowLeft:0,flowEndAge:80,seconds:5}],
  ['07    余量耗尽',{...challenge,flowLeft:0,overflow:5,seconds:4,leakAge:115}],
  ['08    警报解除 · 加成恢复完整读数',{...challenge,overflow:0,clearAge:80,seconds:4}],
  ['09    每日无尽 · 翻动中',{...daily,waveAge:115}],
  ['10    每日无尽 · 新波次',{...daily,waveAge:360}],
  ['11    第 1 关 · 保留计数',{level:1,combo:3,seconds:17,score:350,goal:200,overflow:2}],
  ['12    解压 · 无警报与计时',{mode:'relax',tier:'舒缓',combo:13,score:8810,packed:15}]
]
function frame(o,opts,density=1,bg=false) {
  const {width:w,h}=o.hud
  const c=canvas((w+6)*density,(h+6)*density),raw=c.getContext('2d')
  const texts=[]
  const g=new Proxy(raw,{
    get(t,k) {
      if(k==='fillText')return (...a)=>{texts.push(a[0]);t.fillText(...a)}
      const v=t[k]
      return typeof v==='function'?v.bind(t):v
    },
    set(t,k,v){t[k]=v;return true}
  })
  g.scale(density,density);g.translate(3,0)
  if(bg)rect(g,0,3,w,h,0,fade(g,3,h,'#8ac4ec','#cbebf9'))
  const result=Meter.draw(g,images,{...o.hud,...opts,y:3})
  assert.equal(g.globalAlpha,1)
  const data=raw.getImageData(0,0,c.width,c.height).data
  if(!bg){
    for(let n=3;n<data.length;n+=4)if(data[n]!==0){
      const x=(n>>2)%c.width,y=Math.floor((n>>2)/c.width)
      assert(x>=3&&x<w+3&&y>=3&&y<h+3,'HUD overflow')
    }
  }
  const roi=(x,y,width,height)=>raw.getImageData(x+3,y+3,width,height).data
  return {c,roi,data,result,text:texts.join('').replaceAll(' ','')}
}
function verify(o) {
  const w=o.W,h=o.hud.h,{H0:H,a,b,cc,d}=o.info
  let renders=0
  const take=opts=>{renders++;return frame(o,opts)}
  const stable=take(challenge)
  const same=(r,s,area)=>assert.deepEqual(r.roi(...area),s.roi(...area),'unrelated region moved')
  const diff=(r,s,area)=>assert.notDeepEqual(r.roi(...area),s.roi(...area),'motion missing')
  const combo=[a,0,b-a,H],lights=[b,0,cc-b,H],clock=[cc,0,d-cc,H]
  const pause=[d,0,w-d,H],wave=[a,H,cc-a,h-H],badge=[cc+30,H,w-cc-30,h-H]
  for(const [,opts] of rows){
    const now=take(opts)
    assert.deepEqual(now.result.pause,[w-53,3+Math.round(H/2)-24,48,48])
    same(stable,now,pause)
  }
  assert(stable.text.includes('×26s')&&stable.text.includes('再漏1件就爆仓')&&stable.text.includes('10s'))
  assert(stable.result.flow&&stable.result.danger&&stable.result.urgent)
  const ended=take({...challenge,flowLeft:0,flowEndAge:65})
  assert(!ended.text.includes('×2'))
  same(stable,ended,badge);same(stable,ended,clock);diff(stable,ended,combo)
  assert(take({...challenge,flowLeft:.01}).text.includes('×21s'))
  const started=take({...challenge,flowAge:85})
  diff(stable,started,combo);same(stable,started,clock)
  const pulse=take({...challenge,clockAge:70})
  diff(stable,pulse,clock);same(stable,pulse,lights);same(stable,pulse,combo)
  const leaking=take({...challenge,leakAge:90})
  diff(stable,leaking,lights);same(stable,leaking,clock)
  const warn=take({...challenge,warningAge:78})
  diff(stable,warn,badge);same(stable,warn,clock)
  const safe=take({...challenge,overflow:0,clearAge:85})
  assert(safe.text.includes('狂热×26s')&&!safe.text.includes('爆仓'))
  const full=take({...challenge,overflow:5})
  assert(full.text.includes('已爆仓')&&!full.text.includes('再漏'))
  for(const cap of [3,4,5]){
    assert(take({...challenge,limit:cap,overflow:cap-1}).result.danger)
    assert(!take({...challenge,limit:cap,overflow:cap-2}).result.danger)
  }
  const noRisk=take({...challenge,level:1,overflow:5})
  assert(!noRisk.result.danger&&!noRisk.text.includes('爆仓'))
  const relax=take({...challenge,mode:'relax'})
  assert(!relax.result.danger&&!relax.result.urgent&&relax.text.includes('不计时'))
  assert.equal(take({combo:11}).result.charge,11/12)
  const next=take({...daily,waveAge:360}),flipping=take({...daily,waveAge:126})
  diff(next,flipping,wave);same(next,flipping,clock);same(next,flipping,badge)
  assert(next.text.includes('第9波')&&next.text.includes('04:00')&&!next.result.urgent)
  assert(!take({...daily,seconds:8,clockAge:70}).result.urgent)
  const ages={waveAge:93,clockAge:70,flowAge:70,leakAge:90,warningAge:84}
  for(const state of [challenge,daily]){
    const r=take({...state,...ages,reduced:true}),s=take({...state,reduced:true})
    assert.deepEqual(r.data,s.data,'low-motion clip should be static')
  }
  assert.deepEqual(take({...challenge,clockAge:140,flowAge:170,leakAge:180,warningAge:160}).data,stable.data)
  return {id:o.id,w,h,renders,pauseOriginal:[w-53,o.hud.y+Math.round(H/2)-24,48,48]}
}
function gallery(){
  const c=canvas(1696,1836,g=>{
    g.scale(2,2)
    rect(g,0,0,848,918,0,'#142528')
    label(g,'B04   /   狂热、换波与警报',20,27,20,'title','#f5fbfa','left')
    label(g,'390 × 845    ·    仪表局部 2×',828,27,14,'body','#9fe0c8','right')
    for(const [i,[title,state]] of rows.entries()){
      const x=20+i%2*418,y=66+Math.floor(i/2)*139,o=windows[1]
      label(g,title,x,y,15,'heading','#cee4de','left')
      g.drawImage(frame(o,state,2,true).c,x-3,y+13,o.W+6,o.hud.h+6)
    }
    label(g,'挑战读剩余时间，每日无尽读累计时间。警报出现时，狂热倍率和剩余秒数移到连击下方。',20,894,14,'body','#c5dbd9','left')
  })
  fs.writeFileSync(path.join(__dirname,'proof.png'),c.toBuffer('image/png'))
}
function panels(){
  const c=canvas(920,676,g=>{
    rect(g,0,0,920,676,0,'#142528')
    label(g,'四屏并发试读',20,24,19,'title','#f5fbfa','left')
    label(g,'挑战与每日无尽    ·    原大 1×',900,24,14,'body','#9fe0c8','right')
    for(const [i,o] of windows.entries()){
      for(const [j,s] of [challenge,daily].entries()){
        const x=20+j*450+(430-o.W)/2,y=61+153*i
        label(g,o.id.replace('x',' × ')+'    /    '+(j?'每日无尽':'挑战'),x,y,15,'heading','#cedfdf','left')
        g.drawImage(frame(o,s,1,true).c,x-3,y+13)
      }
    }
    label(g,'倒计时、累计时间与狂热倒数均独立。移动端的菜单和手势区需要真机复测。',20,649,13,'body','#c5dbd9','left')
  })
  fs.writeFileSync(path.join(__dirname,'windows.png'),c.toBuffer('image/png'))
}
async function main(){
  for(const [key,file] of Object.entries(Meter.files))images[key]=await loadImage(path.resolve(__dirname,file))
  const records=windows.map(verify)
  gallery();panels()
  const proof={records,states:rows.length,calls:records.reduce((sum,o)=>sum+o.renders,0),localOnly:true}
  fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(proof,null,2)+'\n')
  console.log(proof)
}
main().catch(e=>{console.error(e);process.exitCode=1})

