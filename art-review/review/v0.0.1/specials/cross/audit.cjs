'use strict'
const {fs,path,assert,local,windows,hash,rgba,rows,mib,unique}=require('../b13/phase3/source.cjs')
const Zip=require('jszip'),batches=['b03','b04','b05','b06','b07','b08']
const file=f=>path.resolve(__dirname,f),read=f=>JSON.parse(fs.readFileSync(file('../'+f+'.json'),'utf8'))
const csv=(n,rr)=>fs.writeFileSync(file(n+'.csv'),'\ufeff'+rr.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const list=n=>rows('../../'+n),sum=(a,key)=>a.reduce((v,x)=>v+x[key],0)
const inputs=[],pool=new Map(),sources=new Map(),byPath=new Map(),groups=new Map()
const scope={windows,items:{},flows:{},resolved:{},targets:{},peaks:{},packages:{}}
const status=list('final/coverage')
assert.equal(status.length,232)
for(const [id,b,,state,,,,src]of status){
 assert(fs.statSync(local(src)).size>0,id)
 scope.items[state]=(scope.items[state]||0)+1
}
const refs=rows('references').filter(r=>r[2].startsWith('保留参考'))
const completed=[['批次','合成参考','原 SHA256','拆层记录','行号']]
function add(batch,f,a){
 assert.equal(a.width*a.height*4,a.rgba8,f)
 if(sources.has(f))assert.equal(sources.get(f).sha256,a.sha256,f)
 else sources.set(f,{...a,f})
 inputs.push({batch,f,...a})
}
for(const k of ['candidates','conditional'])for(const r of list('final/'+k)){
 const [,,,,f,w,h,n,size,sha256]=r
 add(k,f,{width:+w,height:+h,bytes:+n,rgba8:+size,sha256})
}
const deliveries={}
for(const b of batches){
 const d=deliveries[b]=read(b+'/delivery')
 for(const [f,a]of Object.entries(d.assets))add(b,f,a)
 const rr=list(b+'/resolution'),found=refs.filter(r=>r[0].toLowerCase()===b)
 for(const [,f]of found){
  const matches=rr.filter(r=>r[b==='b03'?2:0]===f)
  assert.equal(matches.length,b==='b08'?2:1,f)
  const sha=hash(fs.readFileSync(local(f)))
  assert(matches.every(row=>row.includes(sha)),f)
  completed.push([b,f,sha,b+'/resolution.csv',matches.map(row=>rr.indexOf(row)+2).join(' / ')])
 }
 scope.resolved[b]=found.length
 const ids=list(b+'/flow').map(r=>r[0])
 assert.deepEqual(ids.sort(),status.filter(r=>r[1]===b.toUpperCase()).map(r=>r[0]).sort())
 scope.flows[b]=ids.length
}
assert.equal(completed.length,217);csv('resolved',completed)
for(const b of ['b03','b07','b08']){
 const tested=list(b+'/targets').filter(r=>b==='b03'||r.at(-5)==='true')
 let min=Infinity
 for(const r of tested){
  const [W,H]=r[1].split('x').map(Number)
  let [x,y,w,h]=r.slice(b==='b03'?5:-4).map(Number)
  if(b==='b03'&&r[4]==='抓取圆'){min=Math.min(min,w*2);assert(w>=22&&x>=0&&x<=W&&y>=0&&y<=H);continue}
  min=Math.min(min,w,h);assert(w>=44&&h>=44&&x>=0&&y>=0&&x+w<=W+.01&&y+h<=H+.01,r.join())
  if(b==='b03'&&r[2]==='pause')assert.deepEqual([w,h],[48,48])
 }
 scope.targets[b]={tested:tested.length,min}
}
async function bank(){
 const aliases=[['批次','原路径','共享路径','原字节','存储字节','宽','高','原 SHA256','共享 SHA256','处理']]
 for(const a of sources.values()){
  const data=fs.readFileSync(local(a.f))
  assert.equal(a.bytes,data.length,a.f);assert.equal(hash(data),a.sha256,a.f)
  const pic=await rgba(data);assert.deepEqual([pic.w,pic.h],[a.width,a.height],a.f)
  const key=pic.w+'x'+pic.h+'-'+hash(pic.data)
  byPath.set(a.f,key)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(a)
  const prev=pool.get(key)
  if(!prev||a.bytes<prev.bytes)pool.set(key,a)
 }
 const physical=[...pool.values()],dup=physical.filter(a=>groups.get(byPath.get(a.f)).length>1)
 const stats=a=>({count:a.length,bytes:sum(a,'bytes'),decodedSum:sum(a,'rgba8')})
 scope.storage={input:stats(inputs),paths:stats([...sources.values()]),hashes:new Set(inputs.map(a=>a.sha256)).size,unique:stats(physical),duplicatePathGroups:dup.length}
 for(const a of inputs){
  const p=pool.get(byPath.get(a.f))
  aliases.push([a.batch,a.f,p.f,a.bytes,p.bytes,a.width,a.height,a.sha256,p.sha256,a.f===p.f?'原路径':a.sha256===p.sha256?'同文件':'同尺寸可见像素一致'])
 }
 csv('bindings',aliases)
 console.log(scope.storage)
}
function budgets(){
 const sheets=[['批次','画幅','编号','状态','独立纹理','文件字节','解码','已知缓冲','双倍画布','合计字节','估算MiB','纹理路径']]
 const strips=list('b03/trial-cost')
 const peaks=[],modes=[['画幅','轨道','同轨全部选项','分拣','低动效','入口','暂停','结束','分拣到暂停纹理并集含双份已知缓冲和单画布']]
 for(const [b,d]of Object.entries(deliveries)){
  scope.peaks[b]={}
  for(const [id,t]of Object.entries({...d.routes,...d.demand,...d.trial})){
   const win=t.win||d.details?.[id]?.window||(id.includes('x')&&b==='b03'?id.split('_').at(-1):windows[+id.split('_').at(-1)])
   assert(windows.includes(win),id)
   const [w,h]=win.split('x').map(Number),canvas=w*h*16
   const extra=b==='b03'?+strips.find(r=>r[0]===win&&r[1]===id.match(/^L(\d+)/)[1])[7]:t.scratch||0
   const base=extra-(t.windBuffer||0)
   function cost(files,key,buf){
    const pics=unique(files.map(f=>byPath.get(f))).map(k=>pool.get(k))
    const n=sum(pics,'rgba8'),total=n+buf+canvas
    if(key){
     sheets.push([b,win,id,key,pics.length,sum(pics,'bytes'),n,buf,canvas,total,mib(total),pics.map(a=>a.f).join(' | ')])
     const a=scope.peaks[b][win]??={}
     if(!a.total||a.total<total)Object.assign(a,{id,key,total,mib:mib(total)})
    }
    return total
   }
   if(b!=='b06'){cost(t.files,d.trial?.[id]?'试拖':'独立校样',extra);continue}
   const play=t.core.concat(t.wind)
   assert.deepEqual(unique([...play,...Object.values(t.cards).flat()]).sort(),t.files)
   const v=cost(play,'分拣',extra)
   peaks.push({id,win,total:v,mib:mib(v)})
   modes.push([win,id,cost(t.files,null,extra),v,cost(t.core,'低动效',base),...['entry','pause','end'].map(k=>t.cards[k]?cost(t.cards[k],k,base):''),
    t.cards.pause?cost([...play,...t.cards.pause],null,base+extra):''])
  }
  assert.equal(Object.keys(scope.peaks[b]).length,4)
 }
 scope.b06Play=windows.map(win=>peaks.filter(r=>r.win===win).sort((a,b)=>b.total-a.total)[0])
 scope.rows=sheets.length-1
 csv('budget',sheets);csv('modes',modes)
 const home=rows('budgets').filter(r=>r[0]==='首页挑战默认态')
 const trans=[['窗口','目标','首页与目标并存含单画布','先释放首页含单画布','差额','仅目标已知缓冲','说明']]
 for(const row of sheets.slice(1).filter(r=>r[0]==='b06'&&r[3]==='分拣')){
  const f=home.find(r=>r[1]===row[1])[26].split(' | ')
  const keys=new Set(row[11].split(' | ').map(p=>byPath.get(p)))
  let delta=0
  for(const p of new Set(f))if(!keys.has(byPath.get(p))){
   const a=sources.get(p)||samples.get(p);assert(a,p);delta+=a.rgba8
  }
  trans.push([row[1],row[2],row[9]+delta,row[9],delta,row[7],'首页含数字校样，B06 走分层预览'])
 }
 csv('transition',trans)
 scope.transition=trans.slice(1).sort((a,b)=>b[2]-a[2])[0].slice(0,5)
 console.log(scope.rows,scope.peaks.b06,scope.b06Play,scope.transition)
}
const samples=new Map(rows('samples').map(r=>[r[4],{rgba8:+r[8]}]))
async function archive(){
 const zip=new Zip(),add=(n,data)=>zip.file(n,data,{date:new Date('2026-12-13T00:00:00Z'),compression:n.endsWith('.csv')?'DEFLATE':'STORE'})
 for(const a of pool.values())add(a.f,fs.readFileSync(local(a.f)))
 for(const n of ['bindings','budget','transition','modes','resolved'])add(n+'.csv',fs.readFileSync(file(n+'.csv')))
 add('readme.txt','\ufeff驿站不慌 · 交叉评审纹理库 v0.0.1\r\n仅供离线美术复核。含互斥画幅和场景，不可整包预载。用 bindings.csv 从原路径定位共享文件，保留各批次原坐标、语义、锚点。预算为 RGBA8 估算，未计平台和 GPU 成本。原稿、交互和视频请使用各批交付包。')
 const data=await zip.generateAsync({type:'nodebuffer'}),z=await Zip.loadAsync(data,{checkCRC32:true})
 for(const a of pool.values())assert.equal(hash(await z.file(a.f).async('nodebuffer')),a.sha256)
 const name='art-pool-v0.0.1.zip'
 fs.writeFileSync(file(name),data);scope.archive={name,bytes:data.length,sha256:hash(data)}
}
async function main(){
 await bank();budgets()
 for(const b of batches){
  const info=read(b+'/package-check')
  assert(info.crc);assert.deepEqual(info.errors||info.run.errors,[])
  assert.equal(hash(fs.readFileSync(file('../'+b+'/'+info.name))),info.sha256)
  scope.packages[b]=info.sha256
  if(['b04','b05','b06'].includes(b)){
   const browser=read(b+'/browser')
   assert.equal(browser.fitChecks,4);assert.deepEqual(browser.errors,[])
   assert.equal(info.run.fitChecks,4)
   assert.equal(info.run.views,browser.views)
   if(b!=='b04'){
    const preview=read(b+'/preview-check')
    assert.equal(preview.run.fitChecks,4);assert.deepEqual(preview.run.errors,[])
    assert.equal(hash(fs.readFileSync(file('../'+b+'/'+preview.name))),preview.sha256)
    scope.packages[b+'Preview']=preview.sha256
   }
  }
 }
 await archive()
 fs.writeFileSync(file('audit.json'),JSON.stringify(scope,null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
