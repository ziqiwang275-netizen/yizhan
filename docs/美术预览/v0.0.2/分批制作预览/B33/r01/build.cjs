'use strict'
// 读取 B31、B32 画面及游戏纯逻辑。写入范围仅为本批离线校样。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const r=require('../../B32/r01/render.cjs'),home=require('../../B31/r02/render.cjs')
const homeRects=require('../../B31/r02/metrics.json').metrics
const core=path.resolve('assets/scripts/core'),v=path.resolve('assets/scripts/view')
const {Game}=require(path.join(core,'game.ts')),{getLevel}=require(path.join(core,'levels.ts'))
const {shelfHint,heldCenter}=require(path.join(v,'clayMotion.ts'))
const {computeLayout,hitZone}=require(path.join(v,'layout.ts'))
const {createCanvas}=require('@napi-rs/canvas')
const write=(n,v)=>fs.writeFileSync(path.join(__dirname,n),v)
const save=(n,c)=>write('art/'+n+'.png',c.toBuffer('image/png'))
const kinds={
 soup:['fresh',5,0,'normal','拉面'],berry:['fresh',0,3,'normal','草莓'],
 milk:['fresh',1,0,'normal','奶茶'],heavy:['fresh',1,0,'overweight','超重奶茶'],
 west:['region',1,0,'normal','西区包裹'],fish:['fresh',0,1,'normal','鲜鱼']
}
function game(id=56,locked=false){
 const g=new Game(getLevel(id),19,'challenge')
 for(const z of g.zones)z.items=[]
 g.combo=3;g.score=120
 if(locked)g.zones[1].items.push({id:90,kind:'fragile',zone:1,wrapped:false})
 return g
}
function inject(g,name,progress){
 const [,zone,,kind]=kinds[name]
 const p={id:11,zone,kind,progress,dragging:true,revealed:true,graced:false,belt:0}
 g.belt.push(p);return p
}
const rules={}
for(const name of Object.keys(kinds)){
 const count=name==='west'?4:6
 rules[name]=[]
 for(const to of [...Array(count).keys(),'gap','scale','bin','locked','busy','retry']){
  const g=game(count===4?14:56,to==='locked'),p=inject(g,name,.66)
  let reason,hint,ok=false
  if(to==='scale'||to==='busy'){
   if(to==='busy')g.scaleSlot={pkg:{id:33},timeLeft:.4,total:.8}
   const result=g.weigh(p.id);ok=result.ok;reason=ok?'称重中':result.reason==='scale_busy'?'磅秤使用中':'仅限超重件'
   if(!ok)g.releaseToBelt(p.id)
  }else if(to==='bin'){
   ok=g.disposeReturn(p.id).accepted;reason='不是退货件';g.releaseToBelt(p.id)
  }else if(to==='gap'){g.releaseToBelt(p.id);reason='已取消'}
  else if(to==='retry'){g.setDragging(p.id,false);reason='再试一次'}
  else{
   const zi=to==='locked'?1:to
   hint=shelfHint(p,g.zones[zi])
   const result=g.place(p.id,zi);ok=result.accepted;reason=ok?'已上架':result.reason
  }
  rules[name].push({to,hint,ok,reason,broken:g.combo===0,grace:+(.66-p.progress).toFixed(3)})
 }
}
const gains={}
for(const progress of [.2,.66])for(let combo=0;combo<=6;combo++){
 const g=game();g.combo=combo
 const result=g.place(inject(g,'berry',progress).id,0)
 assert(result.accepted);gains[combo+'-'+Number(result.fast)]=result.gain
}
const {FAST_PLACE_PROGRESS}=require(path.join(core,'levels.ts'))
const sizes={}
function layout(win,a){
 const {W:w,H:h,id}=win,l=r.layouts[h],double=a.double,k=double?l.top:l.single,end=l.end-(double?0:8)
 const pad=double?9:11,m=(w-2*pad)/1040,top=k+(win.short?57:69),bt=end-8
 const z=computeLayout(a.n,a.rows,double?2:1)
 const cols=z.zones.map(({x,w})=>({x:pad+(x-20)*m,w:w*m}))
 const lanes=double?[l.first,l.second].map(y=>y+l.ribbon*.355):[k-7-(win.short?46:62)*.716]
 const s=Math.min(w/1080,h/2340),before=-heldCenter({x:500,y:1200},{x:500,y:200},{x:500,y:200}).y+1200
 const geom={w,h,cols,lanes,y:k,end,top,bt,row:(bt-top)/a.rows,scale:s,oldLift:s*before,
  box:double?l.ribbon*.91:(win.short?46:62)*1.015,nav:l.nav,hud:l.hud,ty:l.ty,bottom:win.bottom,
  names:a.cols.map(c=>c.name),button:homeRects.find(t=>t.id===id&&t.key==='mid').targets[3]}
 for(let i=0;i<cols.length;i++){
  const c=cols[i]
  for(const [x,expect] of [[c.x+.01,i],[c.x+c.w-.01,i],[c.x-.01,-1],[c.x+c.w+.01,-1]])
   assert.equal(hitZone(z,(x-pad)/m+20,1100),expect)
 }
 return geom
}
async function build(){
 await r.prepare();await home.prepare()
 for(const [name,[theme,zone,variant,kind]] of Object.entries(kinds)){
  const c=r.album(120,120,2);c.getContext('2d').clearRect(0,0,120,120)
  r.parcel(theme,{zone,variant,kind},60,60,100,true)
  save(name,c)
 }
 for(const win of r.windows){
  const {id}=win,s=sizes[id]={}
  for(const [key,source] of Object.entries({board:'dense',lock:'wait',lesson:'reveal',busy:'busy'})){
   const a=structuredClone(r.scenes.find(q=>q.key===source))
   a.combo=3;a.score=120;a.lanes=a.lanes.map(()=>[])
   if(key==='lock')delete a.weigh
   for(const [i,c] of a.cols.entries())if(!(i===1&&key==='lock')){
    c.items=[];c.used=0;c.free=a.rows;c.locked=false;c.wrap=false
   }
   s[key]=layout(win,a)
   const c=r.scene(a,win,true).c
   write('art/'+id+'-'+key+'.webp',c.toBuffer('image/webp',97))
  }
  const b=s.board.button
  for(const k of ['mid','down','reduced']){
   const c=home.render(win,home.byKey[k])
   if(k==='mid')write('art/'+id+'-home.webp',c.toBuffer('image/webp',97))
   const part=createCanvas(win.W*2,(b.h+12)*2)
   part.getContext('2d').drawImage(c,0,-(b.y-6)*2)
   save(id+'-'+k,part)
  }
 }
 const data={kinds,gains,rules,sizes,fast:FAST_PLACE_PROGRESS}
 write('data.js','globalThis.B33='+JSON.stringify(data)+';\n')
 console.log(Object.keys(sizes),rules.berry,gains)
}
build().catch(e=>{console.error(e);process.exitCode=1})
