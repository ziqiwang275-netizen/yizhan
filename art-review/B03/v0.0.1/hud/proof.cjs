'use strict'
// Run directly with the same local @napi-rs/canvas setup as B01. Writes here only.
const k = require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const hud = require('./draw.cjs')
const {windows} = require('../../../B01/v0.0.1/mobile/source/measurements.json')
const {assert,fs,path,canvas,label,rect,fade} = k
const save = (name, data) => fs.writeFileSync(path.join(__dirname,name),data)
const mint='#9fe0c8', offWhite='#f5f9f8', quiet='#c4d5d6', dark='#142023'
const cases = [
  ['第 1 关　开局', {level:1,goal:200,seconds:30}],
  ['第 2 关　正常分拣', {level:2,goal:8700,score:1560,combo:8,seconds:28,packed:3}],
  ['第 56 关　双带起步', {level:56,goal:85300,seconds:125}],
  ['第 56 关　临界与倒计时', {level:56,goal:85300,score:198732,combo:120,seconds:10,overflow:4,limit:5,packed:33,flowLeft:6,chain:5}],
  ['每日无尽　波次与累计时间', {mode:'daily',score:58237,combo:23,seconds:138,overflow:1,limit:4,packed:21,chain:2}],
  ['每日无尽　换波与狂热', {mode:'daily',score:120361,combo:48,seconds:240,flowLeft:5,packed:29}],
  ['解压　无计时与警报', {mode:'relax',tier:'舒缓',score:8880,packed:10,combo:22}],
  ['第 1 关　溢出不判负', {level:1,goal:200,seconds:14,score:350,overflow:2,combo:3,packed:1}],
]
function plate(width,h,options) {
  return canvas(width*3,h*3,g=>{
    g.scale(3,3)
    rect(g,0,0,width,h,0,fade(g,0,h,'#8ac4ec','#cbebf9'))
    hud.draw(g,{width,h,...options})
  })
}
function gallery() {
  const c=canvas(862*2,697*2,g=>{
    g.scale(2,2)
    rect(g,0,0,862,697,0,dark)
    label(g,'PLAY-08    顶部仪表',24,30,20,'heading',offWhite,'left')
    label(g,'390 × 94　/　2× 对照',838,30,14,'badge',mint,'right')
    cases.forEach(([name,row],i)=>{
      const x=24+(i%2)*424, y=74+Math.floor(i/2)*150
      label(g,name,x,y,15,'heading',quiet,'left')
      k.put(g,plate(390,94,row),x,y+19,390)
    })
    label(g,'挑战读剩余秒数，每日无尽读累计时间。组合数据仅供排版试读。',24,671,13,'meta',quiet,'left')
  })
  save('proof.png',c.toBuffer('image/png'))
}
// 1× views of the same alert with different independent timers. Keep the
// challenge clock stationary here so the boost readout is easy to compare.
function flowGallery() {
  const warning=cases[3][1]
  const daily={...cases[5][1],overflow:2}
  const samples=[
    ['连击清零',360,76,{...warning,combo:0,flowLeft:0}],
    ['零连击时使用喘息',360,76,{...warning,combo:0,flowLeft:6}],
    ['挑战 · 狂热触发',390,94,{...warning,flowLeft:7}],
    ['挑战 · 最后不足一秒',390,94,{...warning,flowLeft:.05}],
    ['每日无尽 · 警报与狂热',430,104,daily],
    ['每日无尽 · 狂热结束',430,104,{...daily,flowLeft:0}],
    ['挑战 · 警报解除',360,90,{...warning,overflow:3}],
    ['挑战 · 容量已满',360,90,{...warning,overflow:5}],
  ]
  const c=canvas(920,694,g=>{
    rect(g,0,0,920,694,0,dark)
    label(g,'PLAY-08    警报与狂热',20,28,19,'heading',offWhite,'left')
    label(g,'原大 1×　/　局部对照',900,28,13,'badge',mint,'right')
    samples.forEach(([title,w,h,row],i)=>{
      const x=20+i%2*450+(430-w)/2, y=71+Math.floor(i/2)*147
      label(g,title,x,y,15,'heading',quiet,'left')
      label(g,w+' × '+h,x+w,y,13,'body',quiet,'right')
      k.put(g,plate(w,h,row),x,y+17,w)
    })
    label(g,'短金条旁读倍率和加成剩余时间。右侧保留本局计时，警报解除后加成回到第二行。',20,666,13,'meta',quiet,'left')
  })
  save('flow.png',c.toBuffer('image/png'))
}
function boundary() {
  const records=[]
  const c=canvas(474*2,880*2,g=>{
    g.scale(2,2)
    rect(g,0,0,474,880,0,dark)
    label(g,'暂停热区与平台避让',22,26,18,'heading',offWhite,'left')
    label(g,'48 × 48 逻辑像素',452,26,13,'badge',mint,'right')
    let top=55
    for(const [i,w] of windows.entries()) {
      const {width,height,id,wx,dy,inset}=w
      const h=[76,94,104,90][i]
      const y=Math.max(wx[1]+wx[3],dy[1]+dy[3])+6
      const platform=i%2?'dy':'wx'
      const [x0,y0,ww,hh]=w[platform]
      const sample=canvas(width*3,(y+h+4)*3,b=>{
        b.scale(3,3)
        rect(b,0,0,width,y+h+4,0,fade(b,0,h+y,'#9bcbeb','#c5e2f1'))
        rect(b,0,0,width,inset,0,'#704a5570')
        rect(b,(width-99)/2,3,99,Math.min(inset-6,23),13,'#1c2023')
        rect(b,x0,y0,ww,hh,hh/2,'#1c2023')
        label(b,(platform==='dy'?'抖音':'微信')+'占位',x0+ww/2,y0+hh/2,12,'badge',offWhite)
        label(b,width+' × '+height+'  ·  顶栏高 '+h,10,y-22,13,'heading',k.ink,'left')
        const {pause}=hud.draw(b,{...cases[[3,1,5,6][i]][1],width,y,h})
        const [x,p,sizeY,sizeH]=pause
        assert.deepEqual(pause,[[307,73,48,48],[337,98,48,48],[377,107,48,48],[307,86,48,48]][i])
        assert(x>=0 && p>=y && x+sizeY<=width && p+sizeH<=y+h)
        assert(sizeY>=44 && sizeH>=44)
        for(const menu of [wx,dy]) assert(p>=menu[1]+menu[3])
        rect(b,x,p,sizeY,sizeH,0,'#00c5a033')
        b.lineWidth=1.4
        b.strokeStyle='#00483e'
        b.setLineDash([3,1.7])
        b.strokeRect(x,p,sizeY,sizeH)
        records.push({id,inset,wx,dy,platform,y,h,pause})
      })
      k.put(g,sample,(474-width)/2,top,width)
      top+=y+h+18
    }
    assert(top<=866)
    label(g,'顶部色带与平台按钮为模拟值，虚线表示暂停键的命中范围。',22,853,13,'meta',quiet,'left')
  })
  save('boundary.png',c.toBuffer('image/png'))
  return records
}
function verify(windows) {
  const matrix=[]
  for(const {id,h,width,pause,y:top} of windows.map(row=>({...row,width:Number(row.id.split('x')[0])}))) {
    let count=0
    for(const [,row] of cases) {
      const out=canvas(width*3,(h+4)*3,g=>{
        g.scale(3,3)
        const hit=hud.draw(g,{...row,width,h,y:2}).pause
        assert(hit[0]>=0 && hit[0]+hit[2]<=width)
        assert(hit[1]>=2 && hit[1]+hit[3]<=2+h)
        assert(hit[2]>=44 && hit[3]>=44)
        assert.deepEqual(hit,[pause[0],pause[1]-top+2,48,48])
      })
      const b=out.getContext('2d')
      for(const y of [0,(h+2)*3]){
        const area=b.getImageData(0,y,out.width,6).data
        assert(!area.some(n=>n>0))
      }
      count++
    }
    // Check the last second without conflating changes to the gold meter
    // with changes in the digits. Regressions to a static ×2 fail this test.
    const pixels=(img,x,y,w,h)=>Buffer.from(img.getContext('2d').getImageData(x*3,y*3,w*3,h*3).data)
    const divider=Math.round(width*.478), cap=Math.max(48,Math.round(h*.61))
    const time=img=>pixels(img,divider-25,Math.floor(cap*.55),19,Math.floor(cap*.35))
    const alert=img=>pixels(img,divider,0,width-divider,h)
    const mult=img=>pixels(img,divider-47,Math.floor(cap*.55),21,Math.floor(cap*.35))
    for (const row of [cases[3][1],{...cases[5][1],overflow:2},{...cases[3][1],combo:0}]) {
      const [two,one,last,end]=[1.01,1,.05,0].map(flowLeft=>plate(width,h,{...row,flowLeft}))
      assert(!time(two).equals(time(one)),id+' missing boost seconds')
      assert(time(one).equals(time(last)),id+' boost rounded down too early')
      assert(mult(two).equals(mult(last)),id+' moving multiplier')
      assert(!mult(last).equals(mult(end)),id+' stale multiplier')
      assert(alert(two).equals(alert(end)),id+' boost changed warning or timer')
    }
    matrix.push({id,h,states:count,boostSeconds:[1.01,1,.05,0],pauseUnchanged:true})
  }
  const sample=(row)=>plate(360,76,row).toBuffer('image/png')
  const calm={mode:'relax',score:1300,combo:8,packed:3}
  assert(sample(calm).equals(sample({...calm,goal:123456,seconds:5,limit:5,overflow:4})))
  assert(sample({mode:'daily',seconds:29.1}).equals(sample({mode:'daily',seconds:29.9,goal:111})))
  assert(!sample({mode:'daily',seconds:29.9}).equals(sample({mode:'daily',seconds:30})))
  assert(sample({seconds:10.01}).equals(sample({seconds:11})))
  assert(!sample({seconds:10}).equals(sample({seconds:11})))
  return matrix
}
async function main() {
  await k.load()
  await hud.load()
  gallery()
  flowGallery()
  const windows=boundary()
  const checks=verify(windows)
  save('checks.json',JSON.stringify({units:'logical px',density:3,windows,checks,states:cases},null,2)+'\n')
  console.log('PLAY-08: '+checks.reduce((s,u)=>s+u.states,0)+' layouts verified')
}
if(require.main===module) main().catch(error=>{console.error(error);process.exitCode=1})
