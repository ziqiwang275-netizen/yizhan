'use strict'
// 仅把 B38 离线校样绘制到内存。关卡、事件、计时、包裹与评分均取仓库基线。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),art=path.resolve('art-review')
const f=require.resolve('../../B38/r01/build.cjs'),m=new Module(f,module)
m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f))
let parent=fs.readFileSync(f,'utf8').split('function mock(')[0]
const revise=(from,to)=>{assert(parent.includes(from));parent=parent.replace(from,to)}
revise('tmp._compile(src,file)',`
change("after(a);shelf30(a,z)","shelf30(a,z)")
change("if(!a.scale){","if(!a.scale&&!a.bin){")
change("const y=z.end+7", "if(a.mode==='relax')return;const y=z.end+7")
change("const accent=i?", "if(!i&&!a.scale)continue;const accent=i?")
change("if(i&&!a.bin){cap(W*.75", "if(i&&!a.bin&&a.mode==='daily')continue;if(i&&!a.bin){cap(W*.75")
change("cap(W/2-82,y+h/2-21,164,42);soft(", "if(a.mode==='daily')return;cap(W/2-82,y+h/2-21,164,42);soft(")
change("if(changed)props(a);else oldTray(cfg.ty)", "if(a.mode!=='relax')props(a)")
change("if(k==='urgent'&&fine){","if(k==='urgent'&&fine&&!opts.sprite){")
src+="\\nmodule.exports.sprite=(theme,p)=>{current={};const c=begin(132,132,2);parcel(theme,p,66,66,100,true,{sprite:true});return c}"
tmp._compile(src,file)`)
parent+='\nmodule.exports={stage,actor,Game,getLevel,categoryZoneFor}'
m._compile(parent,f)
const {stage,actor,Game,getLevel,categoryZoneFor}=m.exports
const core=k=>require(path.resolve('assets/scripts/core/'+k+'.ts'))
const {RELAX_TIERS,relaxLevel}=core('levels'),{buildDailyLevel}=core('daily'),{isLocked}=core('shelf')
require('../../B36/r01/data.js');require('../../B38/r01/data.js')
const {files:parts}=require(art+'/B05/v0.0.1/crown/art.js')
const samples={},plates={},files={},geo={},audit={urge:0,group:0,stall:0,challenge:99,daily:5,relax:3}
const root=__dirname,save=(k,v)=>fs.writeFileSync(path.join(root,k),v)
const add=(k,f)=>files[k]=path.relative(root,f)
const png=(k,c)=>{files[k]='art/'+k+'.png';save(files[k],c.toBuffer('image/png'))}
const face=(k,o)=>k+'-'+o.kind+'-'+o.zone+'-'+o.variant
for(let i=1;i<=99;i++)for(const e of getLevel(i).events)audit[e.kind]++
function simulate(key,title,level,start,duration,focus,options={}){
 const {day,tier,trigger,branch,kind='normal',date}=options
 const mode=day?'daily':tier?'relax':'challenge',g=new Game(level,day?.seed??19,mode)
 const l=g.level,theme=l.sortTheme,ev=trigger?l.events.find(e=>e.kind===trigger&&Math.abs(e.at*l.duration-start-.6)<.001):null
 if(trigger)assert(ev,key)
 if(mode!=='challenge')assert(!l.events.length)
 const cols=g.zones.map((z,i)=>categoryZoneFor(theme,i))
 const s=samples[key]={title,key,mode,theme,level:l.id,cols:l.zones,rows:g.slotsPerZone,belts:g.beltCount,target:l.targetScore,limit:l.duration,scale:g.hasOverweight,bin:g.hasReturn,
  name:day?.theme.title||tier?.label||'第 '+l.id+' 关',date,tag:day?.seedTag,seed:day?.seed,interval:l.spawnInterval,
  start,duration,focus,trigger,branch,zone:ev?.zone,labels:cols.map(c=>c.name),items:[],frames:[],packs:[],states:[]}
 // 标记片段前已发生的事件。隔离来件，保留实际 Game.update 的带速、锁列、停带和计分。
 g.time=start;g.spawnTimer=-100
 l.events.forEach((e,i)=>{if(e.at*l.duration<start)g.firedEvents.add(i)})
 g.score=options.score??(mode==='relax'?0:mode==='daily'?2060:1860)
 const pack=(zone,kind='normal',variant=0)=>({zone,kind,variant,id:200+zone,progress:0,belt:0,dragging:false,graced:false,revealed:kind!=='obscured',scanningLeft:0,wrapped:false})
 const set=(i,n,lock=false)=>g.zones[i].items=Array.from({length:n},(_,j)=>pack(i,lock&&j===n-1?'fragile':'normal',j%4))
 if(ev?.kind==='urge'){set(1,2,true);set(2,2,true)}
 if(ev?.kind==='group'){
  set(ev.zone,branch==='empty'?0:branch==='locked'?2:3,branch==='locked');set(2,1)
 }
 if(options.danger)g.overflow=g.overflowLimit-1
 const item=(i,z,b,kind,p)=>{
  const o={...pack(z,kind,i),belt:b,id:500+i,progress:p}
  if(kind==='urgent')o.urgentLeft=2.65
  g.belt.push(o);s.items.push({name:face(theme,o),belt:b,kind})
  if(!files[face(theme,o)])png(face(theme,o),stage.sprite(theme,o))
 }
 item(0,kind==='return'?-1:1,0,kind,mode==='relax'?.12:.18)
 if(g.beltCount===2)item(1,0,1,'normal',.32)
 const seen=new Map()
 let travel=0
 for(let t=0;t<=duration;t+=10){
  const now=start+t/1000
  if(t){
   g.time=now-.01
   const prior=g.belt[0]?.progress||0
   g.update(.01);g.time=now
   if(g.belt[0])travel+=Math.max(0,g.belt[0].progress-prior)
  }
  if(options.breath===t)assert(g.useProp('breath').ok)
  if(branch==='manual'&&t===810)assert(g.wrap(1).ok)
  if(branch==='locked'&&t===1080)assert(g.wrap(ev.zone).ok)
  const mask=g.zones.map((z,i)=>z.items.length+'-'+Number(isLocked(z))).join('/')
  if(!seen.has(mask)){
   const name=key+'-'+seen.size
   seen.set(mask,name)
   plates[name]={key:name,theme,room:theme,level:l.id,n:l.zones,rows:g.slotsPerZone,mode,scale:g.hasOverweight,bin:g.hasReturn,ad:options.breath!==undefined,
    double:g.beltCount===2,critical:g.alert,noFail:g.noFail,lanes:[],target:l.targetScore,hover:-1,
    cols:g.zones.map((z,i)=>({name:cols[i].name+(theme==='region'?'区':''),locked:isLocked(z),used:z.items.length,free:z.slots-z.items.length,items:z.items.map(o=>({kind:o.kind,size:1,wrapped:!!o.wrapped,variant:o.variant??Math.max(0,cols[i].items.findIndex(v=>v.name===o.itemName))}))}))}
   s.states.push({at:t,plate:name,counts:g.zones.map(z=>z.items.length),locks:g.zones.map(isLocked)})
  }
  while(g.packEvents.length)s.packs.push({...g.packEvents.shift(),ms:t})
  const row=[t,s.states.length-1,g.score,Math.ceil(Math.max(0,g.stallLeft-1e-7)*1000),Math.ceil(Math.max(0,g.flowLeftTime-1e-7)*1000),+g.rushActive,g.dailyWave,Math.ceil((g.urgeLeft.get(1)||0)*1000-1e-6),g.overflow,Math.round(travel*1e5),...s.items.flatMap((o,i)=>{
   const p=g.belt.find(p=>p.id===500+i)
   return [p?Math.round(p.progress*1e5):-1,p?Math.round((p.urgentLeft||0)*1000):0]
  })]
  if(t%20===0||t===duration||s.frames.at(-1)?.[1]!==row[1])s.frames.push(row)
 }
 s.logs=g.log.map(a=>a.text)
}
async function run(){
 await stage.prepare()
 for(const k of 'tail shirt ear_l ear_r face muzzle paw_l paw_r eye'.split(' '))actor[k]=await loadImage(path.resolve(root,B35.files[k]))
 for(const [k,v] of Object.entries(parts))if(['crVan','crWheels','crService','crArrows','crBell'].includes(k))add(k,art+'/B05/v0.0.1/crown/'+v)
 for(const [k,v] of Object.entries(B34.files))if(k.startsWith('seal_'))files[k]=v
 for(const k of ['cream','mint','sky','coral','jade','clock','flame','check','tape'])files[k]=B36.files[k]
 for(const k of ['region','promo','fresh','night','mega'])add('badge'+k,art+'/B06/v0.0.1/modes/badges/mobile/'+k+'.png')
 for(const k of ['pause_cream','retry','next'])add(k,art+'/B01/v0.0.1/foundation/icons/png/'+k+'.png')
 add('shadow',art+'/B01/v0.0.1/png/parts/box_shadow.png');add('teal',art+'/review/v0.0.1/specials/b16/parts/teal.png')
 for(const [k,f] of Object.entries(B38.files))if(!/^\d/.test(k))add(k,path.resolve(root,'../../B38/r01',f))
 const kinds={heavy_express:'overweight',scan_mystery:'obscured',night_rush:'urgent',return_storm:'return',dual_turbo:'normal'}
 for(const d of B36.days){
  const day=buildDailyLevel(d.key);assert.equal(day.seedTag,d.tag);assert.equal(day.theme.id,d.card)
  const first=()=>{const a=new Game(day.level,day.seed,'daily');for(let n=0;n<180;n++)a.update(1/60);return a.belt.map(p=>[p.kind,p.zone,p.itemName,p.belt])}
  const seq=first();assert(seq.length);assert.deepEqual(seq,first())
  simulate(d.card,d.title,day.level,29,2300,1300,{day,date:d.key,kind:kinds[d.card]})
  samples[d.card].opening=seq
 }
 const day=buildDailyLevel('2026-12-14')
 simulate('wave','换波时停带',day.level,28,11400,2360,{day,date:'2026-12-14',kind:'urgent',breath:600})
 for(const tier of RELAX_TIERS)simulate(tier.key,'解压 · '+tier.label,relaxLevel(tier.key),0,2900,1040,{tier,kind:tier.key==='easy'?'normal':tier.key==='mild'?'large':'fragile'})
 const play=(key,name,id,time,len,at,trigger,branch,more={})=>simulate(key,name,getLevel(id),time,len,at,{trigger,branch,...more})
 play('urge','催件 · 自动加固',7,29.4,10900,810,'urge','auto')
 play('manual','催件 · 手动加固',7,29.4,3600,1010,'urge','manual')
 play('stall','抛锚 · 急件冻结',99,116.4,4850,1340,'stall','stop',{kind:'urgent'})
 play('overlap','抛锚与喘息重叠',99,116.4,11400,1430,'stall','breath',{kind:'urgent',breath:300})
 play('alarm','临界抛锚',80,76.4,4300,1380,'stall','danger',{kind:'urgent',danger:true})
 for(const [k,name] of [['group','团购 · 实际发货'],['empty','团购 · 空列'],['locked','团购 · 锁列']])play(k,name,99,128.4,2190,810,'group',k)
 for(const [name,a] of Object.entries(plates)){
  const same=Object.keys(plates).find(b=>JSON.stringify({...plates[b],key:null})===JSON.stringify({...a,key:null}))
  if(name!==same){for(const s of Object.values(samples))for(const v of s.states)if(v.plate===name)v.plate=same;continue}
  for(const win of stage.windows){
   const {c,z}=stage.scene(a,win,true,2),f=win.id+name
   geo[f]={top:z.top,bt:z.bt,y:z.y,end:z.end,row:z.row,cols:z.cols.map(v=>[v.x,v.w])}
   files[f]='art/'+f+'.webp';save(files[f],c.toBuffer('image/webp',93))
  }
 }
 assert.deepEqual(stage.overflows,[])
 for(const [k,v] of Object.entries(samples))console.log(k,v.states.map(u=>u.at),v.packs.map(p=>p.gain),v.logs.slice(0,2))
 console.log(audit)
 save('data.js','globalThis.B39='+JSON.stringify({samples,geo,files,audit})+'\n')
}
run()
