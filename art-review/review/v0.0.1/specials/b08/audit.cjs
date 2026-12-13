'use strict'
const {assert,createCanvas,loadImage,windows,local,prefix,hash,fs,get,json,rgba,verifyEdge,sources}=require('./common.cjs')
const {draw,station,render,manifest,aim,originals,oldPainter,samples}=require('./samples.cjs')
require('./gallery.js')
const q=globalThis.StationGallery,d=get('delivery')
function diff(a,b){
 const left=Buffer.from(a.data()),right=Buffer.from(b.data())
 assert.equal(left.length,right.length)
 let sum=0,max=0,changed=0,alpha=0,offset=0
 for(let i=0;i<left.length;i+=4){
  if(left[i+3]!==right[i+3])alpha++
  if(left.readUInt32LE(i)===right.readUInt32LE(i))continue
  changed++
  for(let j=i;j<i+3;j++){
   const v=Math.abs(left[j]-right[j])
   sum+=v;if(v>max){max=v;offset=i/4}
  }
 }
 return {mae:+(sum/(left.length*.75)).toFixed(5),max,changed,alpha,peak:max?[offset%a.width,Math.floor(offset/a.width)]:null}
}

const gap=([x,y,w,h],[a,b,c,e])=>Math.max(x-a-c,a-x-w,y-b-e,b-y-h)
let side=Infinity,space=Infinity,total=0
function inspect(o,id,ts){
 for(const [j,t]of ts.entries()){
  const [x,y,w,h]=t.rect
  assert(x>=0&&x+w<=o.W+.001&&y>=o.inset&&y+h<=o.H-o.bottom+.001,id+' '+t.act)
  assert(gap(t.rect,o.wx)>=0&&gap(t.rect,o.dy)>=0,id+' capsule')
  assert(t.act&&t.label&&typeof t.enabled==='boolean',id+' '+t.label)
  side=Math.min(side,w,h)
  for(const prev of ts.slice(0,j))space=Math.min(space,gap(t.rect,prev.rect))
  total++
 }
 assert(side>=44&&space>=8-.001,id+' target spacing')
}
function stateChecks(){
 assert.deepEqual(q.samples,JSON.parse(JSON.stringify(samples)))
 assert.deepEqual(q.routes,d.routes)
 const {D}=q,A=station.A
 for(const [from,act]of [['tasks','claim0'],['checkin','sign'],['seventh','sign']]){
  const before=A.init(D,from),state=structuredClone(before)
  const fx=A.apply(D,state,act)
  assert(fx.delta>0)
  assert.equal(state[fx.currency]-before[fx.currency],fx.delta)
  assert.deepEqual(q.samples.find(v=>v.id===from+'Done').state,state)
  assert(!A.apply(D,state,act));assert.equal(state.serial,1)
  for(let i=0;i<4;i++)for(const tag of ['Wait','Quiet']){
   const k=from+tag+'_'+i
   assert(d.details[k].targets.every(t=>!t.enabled))
   assert(d.routes[k].ui.wait)
  }
 }
 const first=A.init(D,'upgrades'),cash=first.cash
 assert.equal(A.apply(D,first,'shelf').delta,-800)
 assert.equal(cash-first.cash,800)
 for(const group of ['poor','full']){
  const s=A.init(D,group)
  for(const f of D.facilities)assert(!A.apply(D,s,f.id))
  assert.equal(s.serial,0)
 }
 assert.equal(q.catalog.entries.length,30)
 for(let i=0;i<4;i++){
  for(const {id}of q.catalog.entries){
   for(const pre of ['open-','lock-']){
    const key=pre+id+'_'+i,{ui}=q.routes[key]
    assert.deepEqual(d.details[key].targets.map(t=>t.act),['close'])
    const detail=Object.keys(ui).filter(k=>k.startsWith('detail'))
    assert.deepEqual(detail,pre==='open-'?['detail'+id]:[])
    assert(ui[(pre==='open-'?'card':'lock')+id])
   }
  }
  const ui=q.routes['reveal_'+i].ui,item=q.catalog.profiles.new.fresh
  assert(ui['lock'+item]&&ui['detail'+item])
 }
}
function compareRoom(o,e,theme,files){
 const base=createCanvas(o.W*2,o.H*2),rebuilt=createCanvas(o.W*2,o.H*2)
 const g=base.getContext('2d'),cg=rebuilt.getContext('2d')
 g.drawImage(station.im['stRoom'+o.id],0,0)
 if(theme!== 'region')g.drawImage(station.im['dailyWindow'+o.id],0,0)
 cg.scale(2,2);draw.room(cg,e,theme,files)
 const delta=diff(base,rebuilt)
 console.log(o.id,theme,delta.mae,delta.max)
 assert(!delta.alpha&&delta.mae<3,JSON.stringify(delta))
 return delta
}
async function main(){
 stateChecks()
 await originals()
 const files={},rooms={},views=[],worst={}
 for(const [f,a]of Object.entries(d.assets)){
  assert(!f.includes('/plates/'))
  const buf=fs.readFileSync(local(f)),pic=files[f]=await loadImage(buf)
  assert.equal(hash(buf),a.sha256)
  assert.equal(buf.length,a.bytes);assert.equal(pic.width*pic.height*4,a.rgba8)
  if(manifest.textures[f])verifyEdge(await rgba(buf),{x:2,y:2,w:pic.width-4,h:pic.height-4,id:f},2,true)
 }
 const selection=get('../final/selection').base.filter(t=>t.file.startsWith(prefix('B08')))
 assert(selection.length&&selection.every(t=>d.assets[t.file]?.sha256===t.sha256))
 assert.deepEqual(q.entries.map(e=>e.source).sort(),sources.map(r=>r[1]).sort())
 for(const [i,o]of q.layouts.entries()){
  const e=q.entries[i]
  assert.equal(hash(fs.readFileSync(local(e.source))),e.sha256)
  for(const [theme,set]of Object.entries(e.sets)){
   assert(set.bytes<e.beforeBytes&&set.rgba8<e.beforeRGBA8)
   assert.equal(new Set(set.files).size,10)
   rooms[o.id+'_'+theme]=compareRoom(o,e,theme,files)
  }
  for(const s of q.samples){
   const id=s.id+'_'+i,r=d.routes[id],v=draw.bind(q,s.id,i,files)
   assert.deepEqual(r.files.filter(k=>manifest.textures[k]),e.sets[r.theme].files)
   assert.equal(r.theme,s.group==='dailyBoard'?q.D.sortTheme:'region')
   assert.equal(r.files.filter(f=>Object.values(e.windows).some(w=>w.file===f)).length,1)
   for(const k of ['bytes','rgba8'])assert.equal(d.details[id][k],r.files.reduce((n,f)=>n+d.assets[f][k],0))
   for(const scale of [1,2]){
    const base=render(s.id,i,scale,oldPainter(s,i)),fresh=render(s.id,i,scale,v)
    const delta=diff(base.c,fresh.c),ts=aim(fresh.targets)
    assert.deepEqual(ts,aim(base.targets));assert.deepEqual(ts,d.details[id].targets)
    if(scale===1)inspect(o,id,ts)
    assert(!delta.alpha&&delta.mae<3,id+' '+JSON.stringify(delta))
    const result={id,scale,...delta}
    if(!worst[scale]||delta.mae>worst[scale].mae)worst[scale]=result
    views.push(result)
   }
  }
 }
 assert.equal(total,d.stats.targets)
 assert.equal(views.length,q.samples.length*windows.length*2)
 const summary={references:sources.length,roomChecks:Object.keys(rooms).length,selection:selection.length,assets:Object.keys(files).length,frames:views.length,targets:total,minSide:side,minGap:+space.toFixed(4),worst}
 json('checks',{summary,rooms,views})
 console.log(summary)
}
module.exports={diff}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
