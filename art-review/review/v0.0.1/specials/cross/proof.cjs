'use strict'
const {fs,path,windows,assert,local,hash}=require('../b13/phase3/source.cjs')
const {label}=require(local('art-review/B01/v0.0.1/foundation/source/kit.cjs'))
const {createCanvas}=require('@napi-rs/canvas')
const community=require('../b03/render.cjs'),b=require('../b06/render.cjs'),delivery=require('../b06/delivery.json')
const output=f=>path.resolve(__dirname,f)
fs.mkdirSync(output('proof'),{recursive:true})
function sheet(w,h,title,note){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,w,h)
 const text=(s,x,y,px=20,color='#ffda8b',a='left')=>label(g,s,x,y,px,'heading',color,a)
 text(title,24,38,27,'#f4fbf7');text(note,w-24,38,18,'#ace9ce','right')
 return {g,text,save:name=>fs.writeFileSync(output('proof/'+name+'.png'),c.toBuffer('image/png'))}
}
const report={samePixels:0,cardButtons:0,envelopes:[],scan:[],alarms:0,normal:0,reduced:0}
function restricted(id,i,ms,low,stage,oldTiming=false){
 const route=delivery.routes[id+'_'+i],e=b.entry(id,i),s=b.scenes[id]
 const paths=stage==='play'?route.core.concat(low?[]:route.wind):route.cards[stage]
 const files=Object.fromEntries(paths.map(p=>[p,b.files[p]]))
 const probe=new Proxy(files,{get(o,k){assert(o[k],id+' '+stage+' '+k);return o[k]}})
 const c=createCanvas(e.W,e.H)
 c.stats=b.draw.render(b.candidate,b.m,probe,e,oldTiming?{...s,first:1600}:s,ms,low,c.getContext('2d'),{stage})
 return c
}
function profiles(i){
 for(const [id,s]of Object.entries(b.scenes)){
  const e=b.entry(id,i),route=delivery.routes[id+'_'+i]
  if(e.wind){
   const f=b.candidate['wind'+e.wind.phase].ShopFocus,alarm=f.danger(e.o.hud)
   assert.equal(!route.wind.length,alarm)
   if(alarm)report.alarms++
   if(!alarm)report.normal++
   for(const [ms,action]of s.steps)if(action==='扫码')assert.equal(s.first,ms,id)
   const pos=s.first+f.drop
   const a=b.frame(id,i,1,{ms:pos}),off=b.frame(id,i,1,{ms:pos,wind:false})
   assert.equal(b.diff(a,off).changed,0,id)
   report.envelopes.push({id,window:e.window,alarm,start:s.first,quiet:pos,land:s.land})
   a.width=off.width=1
  }
  for(const stage of ['play',...Object.keys(route.cards)]){
   const ms=stage==='entry'?0:stage==='end'?s.duration:s.ms
   for(const low of [false,true]){
    const c=restricted(id,i,ms,low,stage),full=b.frame(id,i,1,{ms,low,stage})
    assert.deepEqual(c.stats,full.stats)
    assert.equal(hash(c.data()),hash(full.data()),id+' '+stage)
    report.samePixels++
    if(low)report.reduced++
    if(!low&&s.group==='modes'){
     let last=0
     for(const {rect:[x,y,w,h]}of c.stats.targets){
      assert(w>=44&&h>=44&&x>=0&&y>=last&&x+w<=e.W&&y+h<=e.H,id+' '+stage)
      if(stage==='play')assert.deepEqual([w,h],[48,48])
      last=y+h;report.cardButtons++
     }
    }
    c.width=full.width=1
   }
  }
 }
}
function lineup(i,win){
 const [w,h]=win.split('x').map(Number)
 const {g,text,save}=sheet(w*5+112,h+150,'驿站不慌   /   五景分层实绘',win.replace('x',' × ')+'    ·    1×    ·    离线复核')
 const cases=[['社区驿站','L2-hover00','西区悬停'],['电商大促','promo-reveal','扫码揭面',930],['同城鲜活','fresh-twin','双带对位',1440],['夜市潮玩','night-rush','临界回执',2460],['超级云仓','mega-finale','末关发货',2060]]
 for(const [j,[name,id,caption,ms]]of cases.entries()){
  const x=24+j*(w+16),c=j?restricted(id,i,ms,false,'play'):community.frame(id,i)
  assert.deepEqual([c.width,c.height],[w,h])
  text(name,x,88,22);text(caption,x+w,88,18,'#ace9ce','right')
  g.drawImage(c,x,111);c.width=1
 }
 save(win)
}
function scan(i){
 const id='promo-reveal',s=b.scenes[id],e=b.entry(id,i)
 const {g,text,save}=sheet(1536,578,'大促   /   扫码时窗景让位','360 × 640    ·    上窗局部 2×    ·    仪表和包裹原大')
 for(const [j,ms]of [600,780,930,1199].entries()){
  const a=restricted(id,i,ms,false,'play',true),c=restricted(id,i,ms,false,'play'),plain=b.frame(id,i,1,{ms,wind:false})
  const before=b.diff(a,plain).changed,after=b.diff(c,plain).changed
  if(j>0)assert(before>0&&!after)
  assert.deepEqual(a.stats,c.stats)
  const h=e.o.hud.y
  assert(Buffer.from(a.data()).subarray(e.W*h*4).equals(Buffer.from(c.data()).subarray(e.W*h*4)))
  report.scan.push({win:e.window,ms,before,after})
  if(i===0){
   const x=24+j*376
   text(ms+' ms',x,89,22);text(['扫入','退让完成','揭面中','揭开前'][j],x+360,89,17,'#ace9ce','right')
   for(const [k,pic]of [a,c].entries()){
    const y=120+135*k
    text((k?'修订后':'修订前')+'    与静景相差 '+(k?after:before)+' 像素',x,y,16,k?'#ace9ce':'#fff4db')
    g.drawImage(pic,102,22,180,46,x,y+13,360,92)
   }
   g.drawImage(c,0,h,360,178,x,380,360,178)
  }
  a.width=c.width=plain.width=1
 }
 if(i===0)save('scan')
}
async function main(){
 await community.load();await b.load()
 for(const [i,win]of windows.entries()){
  lineup(i,win);scan(i);profiles(i);global.gc?.()
  console.log(win,report.samePixels)
 }
 assert.equal(report.samePixels,368)
 assert.equal(report.alarms,12)
 assert.equal(report.cardButtons,192)
 fs.writeFileSync(output('profiles.json'),JSON.stringify(report,null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
