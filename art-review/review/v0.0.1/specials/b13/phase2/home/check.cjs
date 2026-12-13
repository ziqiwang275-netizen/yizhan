'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp')
const {data,bytes,visible,root,base}=require('./build.cjs')
const {load,defaults,controls,press,rig,windows}=require('./render.cjs')
const manifest=require('./manifest.json')
const {label,rect}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const file=f=>path.join(__dirname,f)
const csv=(f,rows)=>fs.writeFileSync(file(f),'\uFEFF'+rows.map(row=>row.map(s=>'"'+String(s??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const save=(f,c)=>fs.writeFileSync(file(f+'.png'),c.toBuffer('image/png'))
const mib=n=>(n/1048576).toFixed(2)
function metric(a,b){
 assert.equal(a.length,b.length)
 const hist=new Uint32Array(256)
 let channels=0,diff=0,alphaMax=0,max=0
 for(let i=0;i<a.length;i+=4){
  const alpha=Math.abs(a[i+3]-b[i+3])
  alphaMax=Math.max(alphaMax,alpha)
  if(a[i+3]||b[i+3])for(let k=0;k<3;k++){
   const delta=Math.abs(a[i+k]-b[i+k])
   hist[delta]++;channels++;diff+=delta;max=Math.max(max,delta)
  }
 }
 let n=0,p99=0
 while(n+hist[p99]<channels*.99)n+=hist[p99++]
 return {mae:channels?+(diff/channels).toFixed(4):0,p99,max,alphaMax}
}
async function checkLayer(e){
 const expected=data.screens.find(s=>s.id===e.window).frames[e.key]
 const prior=await sharp(bytes(expected.src)).ensureAlpha().raw().toBuffer()
 const dst=Buffer.alloc(prior.length)
 const {width:w,height:h}=e
 assert.equal(dst.length,e.beforeRGBA8)
 assert.deepEqual(e.rect,expected.rect)
 const exact=!['front','back','start'].includes(e.key)
 for(const part of e.parts){
  const buf=fs.readFileSync(file(part.file))
  assert.equal(sha(buf),part.sha256)
  assert.equal(buf.length,part.bytes)
  const {data:p,info:{width:sw,height:sh}}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const [l,t,cw,ch]=part.src,[x,y]=part.offset
  assert.deepEqual(part.dest,[e.rect[0]*2+x,e.rect[1]*2+y,cw,ch])
  assert.deepEqual([sw,sh,p.length],[part.width,part.height,part.rgba8])
  assert(l>=0&&t>=0&&l+cw<=sw&&t+ch<=sh&&x>=0&&y>=0&&x+cw<=w&&y+ch<=h)
  if(['normal','zero','large'].includes(e.key)){
   assert.deepEqual([l,t,sw-cw,sh-ch],[2,2,4,4])
   for(let v=0;v<sh;v++)for(let u=0;u<sw;u++){
    if(u>=l&&u<l+cw&&v>=t&&v<t+ch)continue
    const a=(v*sw+u)*4
    const b=(Math.min(t+ch-1,Math.max(t,v))*sw+Math.min(l+cw-1,Math.max(l,u)))*4
    assert.equal(p.readUInt32LE(a),p.readUInt32LE(b))
   }
  }
  // The CTA now has independent, overlapping artwork and caption. Check it in composition.
  if(e.key!=='start')for(let j=0;j<ch;j++){
   const off=((t+j)*sw+l)*4
   p.copy(dst,(w*(y+j)+x)*4,off,off+cw*4)
  }
 }
 if(e.key==='start')return {key:e.key,window:e.window,check:'whole frame'}
 if(exact)assert(visible(prior,dst),e.source)
 const score=metric(prior,dst)
 assert.equal(score.alphaMax,0,e.source+' alpha')
 return {key:e.key,window:e.window,...score,exact}
}
async function reference(screen){
 const images={},dog={}
 for(const [k,f] of Object.entries(screen.frames))images[k]=await loadImage(bytes(f.src))
 for(const [k,url] of Object.entries(data.actor))dog[k]=await loadImage(bytes(url))
 const {width:w,height:h,frames}=screen
 const ui=createCanvas(2*w,2*h),u=ui.getContext('2d')
 u.scale(2,2)
 return o=>{
  const c=createCanvas(w*2,h*2),g=c.getContext('2d'),seconds=o.low?0:o.ms/1000
  g.scale(2,2)
  g.drawImage(images.back,...frames.back.rect)
  if(o.leaf){
   const [x,y,b,d]=frames.leaf.rect
   g.save();g.translate(x+b*.08,y+d*.08)
   g.rotate(1.7*Math.PI/180*Math.sin(2*Math.PI*seconds/5.4))
   g.drawImage(images.leaf,-b*.08,-d*.08,b,d);g.restore()
  }
  rig.draw(g,dog,...screen.actor,seconds,o.low)
  u.clearRect(0,0,w,h)
  for(const k of ['front',o.numbers,o.mode,o.alerts?'alerts':'quiet'])u.drawImage(images[k],...frames[k].rect)
  press.draw(g,screen,ui,images.start,controls(o),o.low)
  return c
 }
}
const cases=[
 ...[0,1880,3100,6950,7620].map(ms=>({ms,contact:ms===6950?'start':null})),
 {numbers:'large',mode:'dailyRank',contact:'daily',age:35,ms:1860},
 {numbers:'zero',mode:'dailySeed',alerts:false,ms:3400},
 {numbers:'normal',mode:'relax',contact:'relax',ms:4880,age:90,release:72},
 {numbers:'large',mode:'challenge',contact:'challenge',low:true},
 {numbers:'zero',mode:'dailyRank',low:true,contact:'start'},
 {mode:'relax',low:true,leaf:false,alerts:false},
 ...['challenge','daily','relax','upgrade','book','task','checkin'].map(contact=>({contact,ms:3610})),
 {contact:'start',age:105,release:80,success:false,ms:3830},
 {contact:'start',age:32,ms:3040}
]
function board(w,h,name,sub){
 const c=createCanvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,'#153630')
 label(g,name,20,32,23,'heading','#fff3dc','left')
 label(g,sub,w-20,32,16,'heading','#a5ead5','right')
 g.imageSmoothingQuality='high'
 return g
}
async function main(){
 const entries=manifest.entries,allLayers=[],frames=[]
 const remain=fs.readFileSync(file('../../pending.csv'),'utf8').split(/\r?\n/).filter(x=>x.includes('art-review/B02/')).map(x=>x.split('"')[1])
 assert.equal(remain.length,28)
 for(const f of remain)assert(entries.some(e=>e.source===f),f)
 for(const e of entries)allLayers.push(await checkLayer(e))
 const full=board(1640,1060,'B13    /    首页分件回组','原大 1×    ·    四档默认态    /    无整屏前景缓存')
 const comparison=board(1640,1560,'B13    /    首页资源与按压','同帧 1×   ·   单位 MiB    /    含前景缓存，不含显示缓冲')
 const sweep=board(1640,990,'B13    /    数值与模式','大数、零值、低动效    /    默认、每日、解压')
 let x=20
 for(const screen of data.screens){
  const {width:w,height:h,id}=screen,info=manifest.windows.find(t=>t.window===id)
  const {panel:p}=windows.find(v=>v.id===id)
  const prior=await reference(screen)
  for(const g of [full,comparison,sweep]){
   label(g,id.replace('x',' × '),x,81,18,'heading','#fff3dc','left')
   label(g,mib(info.beforeRGBA8)+'  →  '+mib(info.afterRGBA8),x+w,81,16,'heading','#98ebd0','right')
  }
  const cache=new Map()
  for(const [i,params]of cases.entries()){
   const o={...defaults,...params},key=[o.mode,o.numbers,o.alerts].join('/')
   if(!cache.has(key))cache.set(key,await load(id,o))
   const player=cache.get(key)
   if(i===0)assert.equal(player.count,info.defaultParts)
   const a=prior(o),b=player.frame(o)
   const rgba=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
   const score=metric(rgba(a),rgba(b))
   assert(score.alphaMax===0&&score.mae<3&&score.p99<22,JSON.stringify([id,params,score]))
   frames.push({window:id,...o,...score})
   const crop=(g,c,name,y,top,height,old=false)=>{
    label(g,name,x,y,16,'heading',old?'#ffc276':'#a5ead5','left')
    top=Math.round(top)
    assert(top>=0&&top+height<=h&&y+17+height<=g.canvas.height)
    g.drawImage(c,0,top*2,w*2,height*2,x,y+17,w,height)
   }
   if(i===0){
    full.drawImage(b,x,106,w,h)
    const height=Math.ceil(p.roofY+p.roofH-p.top+24)
    crop(comparison,a,'拆分前    /    招牌与资源栏',128,p.top-18,height,true)
    crop(comparison,b,'拆分后    /    招牌与资源栏',398,p.top-18,height)
   }
   if(i===3){
    crop(comparison,a,'拆分前    /    开始按下',670,p.cardY-6,h-Math.round(p.cardY-6),true)
    crop(comparison,b,'拆分后    /    开始按下',1120,p.cardY-6,h-Math.round(p.cardY-6))
   }
   if([5,6,10].includes(i)){
    const pos=({5:0,6:1,10:2})[i]
    const name=['大数    /    每日排名','零值    /    每日种子','低动效    /    解压'][pos]
    const y=123+pos*285
    crop(sweep,b,name,y,p.top-6,55)
    sweep.drawImage(b,0,Math.round(p.cardY-4)*2,w*2,Math.ceil(p.descY-p.cardY+20)*2,x,y+77,w,Math.ceil(p.descY-p.cardY+20))
    sweep.drawImage(b,0,Math.round(p.footer-13)*2,w*2,50,x,y+240,w,25)
   }
  }
  x+=w+20
 }
 save('phones',full.canvas);save('comparison',comparison.canvas);save('states',sweep.canvas)
 const unique=new Set(entries.flatMap(e=>e.parts.map(t=>t.file)))
 const actual=fs.readdirSync(file('parts'),{recursive:true}).filter(f=>f.endsWith('.webp')).map(f=>'parts/'+f.replaceAll('\\','/'))
 assert.deepEqual([...unique].sort(),actual.sort())
 const numeric=allLayers.filter(e=>['normal','large','zero'].includes(e.key))
 assert.equal(numeric.length,12);assert(numeric.every(t=>t.max===0))
 const result={pending:remain.length,entries:entries.length,files:unique.size,numeric:numeric.length,frames:frames.length,
  maeMax:Math.max(...frames.map(t=>t.mae)),p99Max:Math.max(...frames.map(t=>t.p99)),max:Math.max(...frames.map(t=>t.max)),alphaMax:Math.max(...frames.map(t=>t.alphaMax))}
 console.log(result)
 fs.writeFileSync(file('checks.json'),JSON.stringify({result,layers:allLayers,frames},null,2)+'\n')
 csv('budget.csv',[['窗口','选择层','旧WebP字节','新WebP字节','旧RGBA8含前景缓存','新RGBA8无前景缓存','节省RGBA8字节','贴图引用'],...manifest.windows.flatMap(w=>[
  [w.window,'默认组合含阿柴',w.beforeBytes,w.afterBytes,w.beforeRGBA8,w.afterRGBA8,w.savedRGBA8,w.defaultParts],
  ...entries.filter(e=>e.window===w.window).map(e=>[w.window,e.key,e.beforeBytes,e.afterBytes,e.beforeRGBA8,e.afterRGBA8,e.savedRGBA8,new Set(e.parts.map(p=>p.file)).size])
 ])])
}
main().catch(e=>{console.error(e);process.exitCode=1})

