'use strict'
// Geometry, compositing and reward gates are checked independently of the browser.
const {load,frame,layouts,data,im,fx,src,createCanvas}=require('./render.cjs')
const {assert,json,fs,loadImage}=require('./base.cjs')
const Zip=require('jszip')
const report={windows:[],cases:0,frames:0,targets:0,motionPairs:0,pressed:0,receiptChecks:0,
 minW:Infinity,minH:Infinity,minGap:Infinity,ora:{},videoBranches:0,scrimChecks:0}
const gap=([x,y,w,h],[a,b,c,d])=>Math.max(x-a-c,a-x-w,y-b-d,b-y-h)
function geom(o,m){
 const check=([x,y,w,h])=>{
  assert(x>=0&&x+w<=o.W&&y>=o.inset&&y+h<=o.H-o.bottom,[o.id,m.p.title,x,y,w,h].join(','))
  for(const r of [o.wx,o.dy])assert(gap([x,y,w,h],r)>0,m.p.title)
 }
 if(m.card){
  const [x,y,w,h]=m.card
  check([x,y-42*o.s,w,h+42*o.s])
 }
 if(m.stage==='pick'){
  check([16*o.s,m.b.sy-86*o.s,328*o.s,75*o.s])
  assert(m.b.sy-86*o.s>=m.b.hud.y+m.b.hud.h)
 }
 const targets=m.targets
 for(const [i,t]of targets.entries()){
  report.targets++
  assert(t.label&&t.act)
  check(t.rect)
  const [x,y,w,h]=t.rect
  assert(w>=48&&h>=48)
  report.minW=Math.min(w,report.minW);report.minH=Math.min(h,report.minH)
  for(const prior of targets.slice(0,i)){
   const d=gap(prior.rect,t.rect)
   assert(d>=8-1e-5,[o.id,t.act,d].join(' '));report.minGap=Math.min(d,report.minGap)
  }
  if(m.card){
   const [a,b,c,d]=m.card
   assert(x>=a&&x+w<=a+c&&y>=b&&y+h<=b+d)
  }
 }
}
async function archive(name){
 const zip=await Zip.loadAsync(fs.readFileSync(src('source/masters/'+name+'.ora')))
 const xml=await zip.file('stack.xml').async('string')
 const files=Array.from(xml.matchAll(/src="(data\/\d+.png)"/g),m=>m[1]).reverse()
 const merged=await loadImage(await zip.file('mergedimage.png').async('nodebuffer'))
 const {width:w,height:h}=merged
 const c=createCanvas(w,h),g=c.getContext('2d')
 for(const f of files)g.drawImage(await loadImage(await zip.file(f).async('nodebuffer')),0,0)
 const pixels=()=>Buffer.from(g.getImageData(0,0,w,h).data.buffer)
 const raw=pixels()
 g.clearRect(0,0,w,h);g.drawImage(merged,0,0)
 assert(raw.equals(pixels()),name)
 // Compare both raster axes to the exact nearest-pixel export at 2.4×.
 const size={slip:[316,320],quiet:[262,52],strip:[266,92]}[name]
 assert.deepEqual([w,h],size.map(x=>x*4))
 assert.deepEqual([im[name].width,im[name].height],size.map(x=>Math.round(x*2.4)))
 report.ora[name]={w,h,layers:files.length,identical:true}
}
async function main(){
 await load()
 const scrim=await loadImage(fs.readFileSync(src('../../../B01/v0.0.1/foundation/png/scrim.png')))
 for(const k of ['slip','quiet','strip'])await archive(k)
 const {rules:r,boards}=data
 assert.deepEqual([r.total,r.prop,r.revive,r.double,r.free,r.price,r.helper,r.freeze,r.breath,r.boost],[3,2,1,1,1,50,5,6,10,6])
 for(const [i,o]of layouts.entries()){
  const scene=(id,l={})=>fx.model(o,data,id,l)
  const active=m=>m.targets.filter(t=>t.enabled).map(t=>t.act)
  const pics=[createCanvas(o.W,o.H),createCanvas(o.W,o.H)]
  // Sample the high window above the paper and cutouts. Compare against the
  // source board under one B01 overlay, so a second tint cannot slip in.
  for(const [id,stage,opacity]of [['challenge','open',1],['daily','open',1],['easy','open',1],
   ['stock','open',1],['clear','pick',1],['revive','open',1],['revive','settled',.8],['challenge','closed',0]]){
   const {c,board}=frame(o,id,{stage,ms:800},1,pics[0])
   const g=pics[1].getContext('2d')
   g.save()
   g.drawImage(im[board+'_'+o.id],0,0,o.W,o.H)
   g.globalAlpha=opacity
   g.drawImage(scrim,0,0,o.W,o.H)
   g.restore()
   const strip=canvas=>Buffer.from(canvas.getContext('2d').getImageData(12,9,o.W-24,20).data)
   assert(strip(c).equals(strip(pics[1])),[o.id,id,stage].join('/'))
   report.scrimChecks++
  }
  function draw(id,l={},n=0){
   report.frames++
   const {c}=frame(o,id,l,1,pics[n])
   return c.data()
  }
  // Compare the displayed pixels, not only the metadata returned by render().
  function sample(id,l={}){
   const m=scene(id,l)
   geom(o,m)
   const full=Buffer.from(draw(id,l))
   const low=Buffer.from(draw(id,{...l,low:true},1))
   assert(low.equals(draw(id,{...l,low:true,ms:1},1)))
   if(l.stage!=='waiting')assert(full.equals(low),id+' '+l.stage)
   report.motionPairs++
   for(const t of m.targets){
    const pressed=draw(id,{...l,press:t.act,push:1},1)
    assert.equal(!pressed.equals(full),t.enabled,t.act)
    if(t.enabled)report.pressed++
   }
   return m
  }
  for(const [id,p]of Object.entries(data.cases)){
   report.cases++
   const m=sample(id),buttons=active(m)
   assert(!m.granted)
   if(p.kind==='pause'){
    const relax=m.b.mode==='relax'
    assert.deepEqual(buttons,['resume',relax?'switch':'retry','back'])
    if(relax)assert.equal(m.b.next,({easy:'mild',mild:'brisk',brisk:'easy'})[id])
    else assert.equal(m.targets.at(-1).label,id==='daily'?'返回每日爆单榜':'返回关卡列表')
    sample(id,{stage:'closed',method:'resume'})
   }
   if(['noRevive','emptyShelf','limit'].includes(id))assert(m.notice&&!m.card&&!buttons.length)
   if(['stock','free'].includes(id))assert.deepEqual(buttons,[id,'buy','video','cancel'])
   if(id==='poor')assert.deepEqual(buttons,['video','cancel'])
   if(id==='spent')assert.deepEqual(buttons,['buy','cancel'])
   if(id==='doubleEmpty')assert.deepEqual(buttons,['cancel'])
   if(id==='clear'){
    const pick=sample(id,{stage:'pick'})
    assert.deepEqual(pick.b.counts,[3,0,2,1])
    assert.deepEqual(active(pick),['rack0','rack1','rack2','rack3','cancel'])
   }
   if(p.kind==='revive'){
    const base=draw(id,{ms:0})
    assert(base.equals(draw(id,{ms:179},1)))
    assert(!base.equals(draw(id,{ms:401},1)))
    assert(m.b.overflow===m.b.limit)
    if(id==='revive')assert(m.line.includes('140 分')&&m.line.includes('12 秒'))
    if(id==='dailyRevive')assert(/爆单榜/.test(m.line)&&!m.line.includes('过关'))
   }
   for(const method of buttons.filter(k=>['stock','free','buy','video'].includes(k))){
    for(const selected of id==='clear'?[0,2,3]:[undefined]){
     const at=stage=>({stage,method,selected})
     if(method==='video'){
      for(const stage of ['waiting','cancelled','failed']){
       const u=sample(id,at(stage))
       assert(!u.granted&&u.board===m.board)
       assert(!active(u).includes('video'))
       if(stage==='waiting')assert(!u.targets.length)
       else if(p.kind==='revive')assert.deepEqual(active(u),['settle'])
      }
      report.videoBranches++
     }
     const d=sample(id,at('done'))
     assert(d.granted&&!d.targets.length)
     if(p.kind==='prop'){
      const count=x=>x.b.dock.find(v=>v.id===p.prop).amount
      assert.equal(count(d),count(m)-1)
      if(id==='clear'){
       assert.equal(d.b.packed,m.b.packed+1)
       assert(d.b.score>m.b.score&&d.line.includes(m.b.counts[selected]+' 件'))
       assert.deepEqual(d.b.counts,m.b.counts.map((x,j)=>j===selected?0:x))
      }
     }else if(p.kind==='revive'){
      assert(!d.card&&d.b.revived&&d.b.overflow===0&&d.b.stallLeft===6)
      assert.deepEqual(d.b.counts,m.b.counts)
      for(const k of ['combo','score','packed','seconds'])assert.equal(d.b[k],m.b[k])
      assert(!fx.eligible(d.b,1))
     }else assert(d.line.endsWith((2*p.cash)+' 钞票'))
     report.receiptChecks++
    }
   }
  }
  const burst=boards.burst[i]
  assert(fx.eligible(burst,1))
  assert(!fx.eligible({...burst,seconds:0},1))
  assert(!fx.eligible({...burst,mode:'relax'},1))
  assert(!fx.eligible({...burst,revived:true},1))
  assert(!fx.eligible({...burst,overflow:0},1))
  assert(!fx.eligible(burst,0))
  report.windows.push(o.id)
 }
 report.minGap=+report.minGap.toFixed(2)
 json('checks/scenes.json',report);console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
