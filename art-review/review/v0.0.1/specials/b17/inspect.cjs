'use strict'
const {load,render,createCanvas,json}=require(process.env.AUDIT_B20==='1'?'../b20/source.cjs':'./source.cjs')
const assert=require('node:assert/strict')
const mask=createCanvas(980,166),ctx=mask.getContext('2d')
const lin=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
const lum=(a,i)=>.05+.2126*lin[a[i]]+.7152*lin[a[i+1]]+.0722*lin[a[i+2]]
const chars=new Set(B17Face.chars),missing=new Set(),used=new Set()
let labels=0,short=Infinity,count=0,pairs=0,taps=0,worst=22,sample,peak=0
const issues={},summary=[]
const overlap=([x,y,w,h],[a,b,c,d])=>Math.min(x+w,a+c)-Math.max(a,x)>.02&&Math.min(y+h,b+d)-Math.max(y,b)>.02
function audit(v,measure){
 v.ui20?.cancel()
 const {W,H,inset,bottom,wx,dy}=v.o,key=v.id+'_'+v.i+(v.expanded?'_detail':'')
 const issue=(k,id)=>{(issues[k]??=new Set()).add(id)}
 v.trace=(g,s,x,y,limit)=>{
  for(const c of s){if(!chars.has(c))missing.add(c);used.add(c)}
  const size=+g.font.match(/([\d.]+)px/)[1],m=g.getTransform(),tx=m.a*x+m.c*y+m.e,ty=m.b*x+m.d*y+m.f
  const metric=g.measureText(s),span=Math.min(metric.width,limit||1e4)
  if(!g.font.includes('Yizhan Round'))issue('fallback',g.font+' '+s)
  const l=tx-span*m.a*({left:0,right:1,center:.5}[g.textAlign]||0)
  if(span<.84*metric.width)issue('narrow',v.id+' '+s+' '+(span/metric.width).toFixed(2))
  if(l<-.2||l+span*m.a>2*W+.2||ty>2*(H-bottom)+3)issue('bounds',key+' '+s)
  if(size<11.99)issue('font',key+' '+s)
  labels++
  if(!measure||g.globalAlpha<.98||!s.trim()||!/^#[\da-f]{6}$/i.test(g.fillStyle))return
  // Ignore the original painter's embossed underprint. Its visible face is measured separately.
  if(['#552521','#fff9cf'].includes(g.fillStyle.toLowerCase()))return
  const ox=Math.floor(l)-4,oy=Math.floor(ty)-100,w=Math.min(mask.width,Math.ceil(span*m.a)+12),h=145
  if(w<=0||ox<0||ox+w>W*2||oy<0||oy+h>H*2)return
  ctx.resetTransform();ctx.clearRect(0,0,w,h)
  ctx.setTransform(m.a,m.b,m.c,m.d,m.e-ox,m.f-oy)
  ctx.font=g.font;ctx.textAlign=g.textAlign;ctx.textBaseline=g.textBaseline;ctx.fillStyle=g.fillStyle
  if(limit)ctx.fillText(s,x,y,limit);else ctx.fillText(s,x,y)
  const fg=ctx.getImageData(0,0,w,h).data,bg=g.getImageData(ox,oy,w,h).data
  let min=22
  for(let i=0;i<fg.length;i+=4)if(fg[i+3]>=246){
   const ratio=lum(fg,i)/lum(bg,i)
   min=Math.min(min,Math.max(ratio,1/ratio))
  }
  if(min<22){count++;if(min<worst){worst=min;sample=[key,s]}}
  if(min<4.5)issue('contrast',v.id+' '+s+' '+g.fillStyle+' '+min.toFixed(1))
 }
 for(const low of [false,true]){
  v.low=low;v.sampleBacking=measure
  const art=render(v),old=render(v,v.ui20?'original':true)
  pairs++
  if(art.data().equals(old.data()))issue('duplicate',key)
  for(const [j,t]of v.targets.entries()){
   const [x,y,w,h]=t.rect
   short=Math.min(short,w,h);taps++
   if(![x,y,w,h].every(Number.isFinite)||x<-.01||y<inset-.01||w<44||h<44||x+w>W+.01||y+h>H-bottom+.01)issue('hit',key+' '+t.id+' '+t.rect)
   if([wx,dy].some(b=>b&&overlap(t.rect,b)))issue('capsule',key+' '+t.id)
   for(const q of v.targets.slice(j+1))if(overlap(t.rect,q.rect))issue('intersect',key+' '+t.id+' '+q.id)
  }
  art.width=old.width=1
  measure=false
 }
 peak=Math.max(peak,v.bytes);summary.push({key,actions:v.targets.map(t=>t.id),sourceBytes:v.bytes})
}
;(async()=>{
 const Q=Routes17.Q
 for(const ch of Q.data.levels.chapters)for(const lv of ch.levels)assert.equal(lv.targetScore,OpeningData.cases['L'+lv.id].goal)
 for(let i=0;i<4;i++)for(const {id}of Routes17.pages){
  if(process.argv[2]&&!process.argv[2].split(',').includes(id))continue
  const v=await load(id,i)
  audit(v,true)
  if(v.kind==='results'){v.expanded=true;audit(v,true)}
  global.gc?.()
 }
 const data={pages:Routes17.pages.length,pairs,taps,short,labels,used:used.size,missing:[...missing],count,worst,sample,peak,issues:Object.fromEntries(Object.entries(issues).map(([k,s])=>[k,[...s]]))}
 console.log(JSON.stringify(data).slice(0,1600))
 if(!process.argv[2])json('audit',{...data,summary})
 assert.equal(missing.size,0);assert.deepEqual(data.issues,{})
})().catch(e=>{console.error(e);process.exitCode=1})
