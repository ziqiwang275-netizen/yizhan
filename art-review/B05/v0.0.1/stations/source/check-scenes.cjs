'use strict'
// Capture both the draw list and the camera output from the standalone player.
const {load,fx,layouts,im,frame,out,createCanvas}=require('./render.cjs')
const assert=require('node:assert/strict')
const report={scope:'B05 offline Canvas, regular and reduced motion',frames:0,confidential:0,devices:[],clockPairs:0}
async function check(){
 await load()
 const ids=['weigh','lock','busy','need','rush','delay','returns','reject']
 const names=new Map(Object.entries(im).map(([k,v])=>[v,k]))
 const inside=(r,x,y)=>r[0]>=x&&r[1]>=y
 for(const [i,{W,H}] of layouts.weigh.entries()){
  const c=createCanvas(W,H),g=c.getContext('2d')
  const draw=g.drawImage.bind(g),fill=g.fillText.bind(g),pics=[],labels=[]
  g.drawImage=(p,...args)=>{pics.push(names.get(p));draw(p,...args)}
  g.fillText=(s,...args)=>{labels.push(String(s));fill(s,...args)}
  const o42=layouts.returns[i],a=o42.scale,b=o42.bin
  assert(a[0]+a[2]+8<=b[0])
  for(const r of [a,b]){
   const [x,y,w,h]=r
   assert(w>=48&&h>=48&&x>=0&&x+w<=W&&y>=o42.shelfEnd&&y+h<=o42.tray)
   assert.equal(fx.at(o42,{x:x+1,y:y+1}),r===a?'scale':'bin')
  }
  assert.equal(fx.at(o42,{x:W*.5,y:a[1]+12}),-1)
  report.devices.push({W,H,scale:a,bin:b,beltWidth:o42.lanes[0].boxW})
  for(const id of ids)for(const low of [false,true]){
   const o=layouts[fx.family(id)][i],q=fx.timing(id)
   const times=new Set([0,340,799,800,920,1070,1160,1340,1510,1619,1620,1650,1710,1755,1810,1838,1980,
    2040,2210,2419,2420,2500,2660,2700,q.land,q.duration])
   if(id==='lock')for(const t of [2900,3319,3320,3440,3510,3600,3920])times.add(t)
   if(id==='delay')for(const t of [1150,2049,2050,2106,2107,2699,2701,3333,3699,3701,3879,3880])times.add(t)
   let frozen
   for(const t of [...times].sort((a,b)=>a-b)){
    pics.length=labels.length=0
    const st=frame(o,id,t,low,1,c)
    assert.deepEqual(st.pause.slice(2),[48,48])
    assert(o.wx[1]+o.wx[3]<=st.pause[1]&&o.dy[1]+o.dy[3]<=st.pause[1])
    assert.equal(pics.includes('markHand'),fx.tutorial(id)&&t<q.start)
    if(['weigh','lock'].includes(id)){
     const unlock=id==='lock'?3320:2420
     if(t<2420){
      assert.equal(st.zone,null)
      assert(!labels.some(s=>s.includes('食品')))
      if(id==='weigh')assert(!pics.includes('promo1'))
      report.confidential++
     }
     if(t>=1620&&t<2420)assert(labels.includes('称重中')&&pics.includes('weighHeavy'))
     assert.equal(st.score,t<unlock?0:10)
     if(t>=2420&&t<unlock)assert(st.waiting&&pics.includes('weighLock')&&labels.includes('等食品解锁'))
     if(t>=unlock)assert(!st.waiting&&pics.includes('promo1'))
    }
    if(id==='busy'&&t>=1620)assert(labels.includes('磅秤使用中')&&pics.includes('promo2')&&st.combo===3)
    if(id==='need'&&t>=1620)assert(labels.includes('先放左下磅秤')&&st.combo===3)
    if(id==='rush'&&t>=1620)assert(st.score===19&&!st.clock)
    if(id==='delay'&&t<3700){
     assert.equal(st.clock.seconds,Math.ceil(st.left))
     assert(st.clock.badge&&inside(st.clock.badge,0,o.work))
     if(t===2106)assert.equal(st.clock.critical,false)
     if(t===2107)assert.equal(st.clock.critical,true)
     if(t===1150)frozen=[st.travel,st.left]
     if(t===2049){assert.deepEqual([st.travel,st.left],frozen);report.clockPairs++}
    }
    if(id==='delay'&&t>=3700){
     assert(!st.held&&!st.clock.badge&&!pics.includes('hover')&&!pics.includes('rushBolt'))
     assert.deepEqual([st.score,st.combo,st.overflow],[80,0,1])
    }
    if(id==='returns'&&t>=1620){
     assert.equal(st.score,10);assert.equal(st.combo,1);assert(!pics.some(k=>k?.includes('seal')))
     if(t<2040&&t>=1760)assert(pics.includes('rtnCheck'))
    }
    if(id==='reject'&&t>=1620)assert(st.score===30&&st.combo===0&&pics.includes('rtnError'))
    if(fx.rejected(id)&&t>=1810){
     const d=W*940/1080/7
     const right=o.lanes[0].positions[2]*W-st.travel
     assert(Math.abs(right-st.box.x-d)<.001&&d>st.box.w)
    }
    assert.equal(g.getTransform().a,1)
    report.frames++
   }
  }
 }
 out('checks/scenes.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.frames,'frames,',report.confidential,'hidden,',report.clockPairs,'stop pairs')
}
check().catch(e=>{console.error(e);process.exitCode=1})
