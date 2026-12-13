'use strict'
const {assert,hash,fs,path,local}=require('../../inventory.cjs')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const {entries,textures}=require('./manifest.json')
const layouts=require(local('art-review/B06/v0.0.1/modes/source/layouts.json'))
const {draw}=require('./draw.js')
const file=f=>path.join(__dirname,f)
const load=async e=>Object.fromEntries(await Promise.all(e.files.map(async f=>{
 const buf=fs.readFileSync(file(f)),meta=textures[f],img=await loadImage(buf)
 assert.equal(hash(buf),meta.sha256)
 assert.equal(buf.length,meta.bytes);assert.equal(img.width*img.height*4,meta.rgba8)
 return [f,img]
})))
function compare(a,b,y=0,h=a.height){
 const w=a.width
 const src=a.getContext('2d').getImageData(0,y,w,h).data
 const dst=b.getContext('2d').getImageData(0,y,w,h).data
 let total=0,over=0,alpha=0
 for(let i=0;i<src.length;i+=4){
  const v=Math.abs(src[i]-dst[i])+Math.abs(src[i+1]-dst[i+1])+Math.abs(src[i+2]-dst[i+2])
  total+=v;over+=v>72;alpha+=src[i+3]!==dst[i+3]
 }
 return {mae:+(total/(3*w*h)).toFixed(4),over24:+(over/(w*h)).toFixed(5),alpha}
}
async function main(){
 const checks=[]
 const {label}=require(local('art-review/B01/v0.0.1/foundation/source/kit.cjs'))
 for(const e of entries){
  const {window,key,W,H}=e,o=layouts[key].find(v=>v.id===window)
  const old=fs.readFileSync(local(e.source)),bg=await loadImage(old),im=await load(e)
  assert.equal(hash(old),e.originalHash)
  assert.equal(bg.width,W*2);assert.equal(bg.height,H*2)
  assert.equal(e.files.length,new Set(e.parts.map(p=>p.file)).size)
  for(const p of e.parts){
   const meta=textures[p.file], [x,y,w,h]=p.src
   assert(x===2&&y===2&&w+4===meta.width&&h+4===meta.height)
   assert(p.dst[3]<H*.6)
   assert(p.dst[0]>=0&&p.dst[1]>=0&&p.dst[0]+p.dst[2]<=W&&p.dst[1]+p.dst[3]<=H)
  }
  const head=e.parts.find(p=>p.role==='headers')
  for(const [,y,,h] of o.layout.heads)assert(y>=head.dst[1]&&y+h<=head.dst[1]+head.dst[3])
  for(const scale of [1,2]){
   const make=fn=>{
    const c=createCanvas(W*scale,H*scale),g=c.getContext('2d')
    g.scale(scale,scale);g.imageSmoothingQuality='high';fn(g);return c
   }
   const before=make(g=>g.drawImage(bg,0,0,W,H))
   const after=make(g=>draw(g,e,im,o))
   const stats=compare(before,after)
   const shelf=compare(before,after,scale*o.sy,scale*(o.shelfEnd-o.sy))
   const dock=compare(before,after,scale*o.tray,scale*(H-o.tray))
   checks.push({key,window,scale,...stats,shelf,dock})
   if(scale===1){
    const c=createCanvas(W*2+46,H+82),g=c.getContext('2d')
    g.fillStyle='#15332e';g.fillRect(0,0,c.width,c.height)
    label(g,o.sample.title+'     /     '+window.replace('x',' × '),16,23,18,'heading','#fff6e3','left')
    label(g,'拆分前    /    原始底图',16,50,15,'heading','#ffd58e','left')
    label(g,'拆分后    /    '+e.files.length+' 件分层重组',W+30,50,15,'heading','#a5f0d5','left')
    g.drawImage(before,16,66);g.drawImage(after,W+30,66)
    fs.mkdirSync(file('proof'),{recursive:true})
    fs.writeFileSync(file('proof/'+key+'_'+window+'.png'),c.toBuffer('image/png'))
   }
  }
 }
 const worst=f=>Math.max(...checks.map(f))
 const summary={views:checks.length,worstMAE:worst(q=>q.mae),worstShelf:worst(q=>q.shelf.mae),worstDock:worst(q=>q.dock.mae),worstOver24:worst(q=>q.over24),maxAlphaChanges:worst(q=>q.alpha)}
 console.log(summary)
 fs.writeFileSync(file('checks.json'),JSON.stringify({summary,checks},null,2)+'\n')
 assert(summary.worstMAE<5&&summary.worstShelf<5&&summary.worstDock<7&&summary.worstOver24<.035)
 assert.equal(summary.maxAlphaChanges,0)
}
module.exports={compare,load}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1})
