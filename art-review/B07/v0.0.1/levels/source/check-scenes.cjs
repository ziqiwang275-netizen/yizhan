'use strict'
const {fs,path,assert,src,json,createCanvas,loadImage}=require('./base.cjs')
const {layouts,data,im,load,frame,fx}=require('./render.cjs')
const Zip=require('jszip'),sharp=require('sharp')
const summary={pages:0,cards:0,frames:0,pairs:0,disabled:0,layouts:[],min:{},max:{},archiveLayers:{},gradeTrials:0,transitionPairs:0}
const bound=(k,v)=>{summary.min[k]=Math.min(summary.min[k]??Infinity,v);summary.max[k]=Math.max(summary.max[k]??-Infinity,v)}
const inside=([x,y,w,h],[a,b,c,d])=>x>=a-.001&&y>=b-.001&&x+w<=a+c+.001&&y+h<=b+d+.001
const gap=([x,y,w,h],[a,b,c,d])=>Math.max(x-a-c,a-x-w,y-b-d,b-y-h)
const pixels=c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data)
const state=({chapter,profile,theme,open,gap,feedback,targets,boxes})=>[chapter,profile,theme,open,gap,feedback,targets,boxes]
function pair(canvas,o,id,n,live={}){
 const a=frame(o,id,n,live,1,canvas)
 const b=frame(o,id,n,{...live,low:true},1,canvas)
 assert.deepEqual(state(a),state(b))
 summary.frames+=2;summary.pairs++
 return a
}
async function sources(){
 const dir=src('source/masters'),files=fs.readdirSync(dir).filter(n=>n.endsWith('.ora'))
 assert.equal(files.length,13)
 for(const f of files){
  const zip=await Zip.loadAsync(fs.readFileSync(path.join(dir,f)))
  const xml=await zip.file('stack.xml').async('string')
  const names=[...xml.matchAll(/<layer [^>]*src="([^"]+)"/g)].map(m=>m[1]).reverse()
  const merged=await loadImage(await zip.file('mergedimage.png').async('nodebuffer'))
  const ref=createCanvas(merged.width,merged.height),canvas=createCanvas(merged.width,merged.height)
  ref.getContext('2d').imageSmoothingEnabled=false;ref.getContext('2d').drawImage(merged,0,0)
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false
  for(const k of names)g.drawImage(await loadImage(await zip.file(k).async('nodebuffer')),0,0)
  assert.equal(Buffer.compare(pixels(canvas),pixels(ref)),0,'ORA mismatch '+f)
  summary.archiveLayers[f]=names.length
 }
}
async function assets(o){
 const {rects,width,height,bytes}=im.atlas[o.id],file=src('mobile/'+o.id+'.webp')
 const {data:rgba,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.deepEqual([info.width,info.height,fs.statSync(file).size],[width,height,bytes])
 assert(width<=2048&&height<=2048)
 assert.equal(Object.keys(rects).length,13)
 const zones=Object.values(rects)
 for(const [i,r]of zones.entries()){
  const [x,y,w,h]=r
  assert(inside(r,[4,4,width-8,height-8]))
  assert(zones.slice(0,i).every(q=>gap(r,q)>=8))
  // Check all four pixels of each gutter after WebP decoding. The inner
  // two duplicate the clamped texel, the other two isolate the next card.
  assert.equal(im.atlas[o.id].extrude,2)
  assert.equal(im.atlas[o.id].padding,4)
  for(let u=x-4;u<x+w+4;u++)for(let v=y-4;v<y+h+4;v++){
   if(u>=x&&u<x+w&&v>=y&&v<y+h)continue
   const left=Math.max(x,Math.min(u,x+w-1)),top=Math.max(y,Math.min(v,y+h-1))
   const p=(v*width+u)*4
   if(Math.max(Math.abs(left-u),Math.abs(top-v))<=2){
    const q=4*(top*width+left)
    assert.equal(rgba[p+3],rgba[q+3])
    // WebP may discard hidden RGB at alpha=0. All visible channels must match.
    if(rgba[q+3])assert.equal(rgba.readUInt32LE(p),rgba.readUInt32LE(q))
   }else assert.equal(rgba[p+3],0)
  }
 }
 for(const theme of new Set(data.chapters.map(c=>c.theme))){
  const plate=im[theme+'_'+o.id]
  assert.deepEqual([plate.width,plate.height],[o.W*2,o.H*2])
 }
}
function run(o){
 const safe=[0,o.inset,o.W,o.H-o.bottom-o.inset],canvas=createCanvas(o.W,o.H)
 const group={id:o.id,chapterTargets:[],profiles:Object.keys(data.profiles)}
 for(const [profile,p]of Object.entries(data.profiles)){
  for(const [i,ch]of data.chapters.entries()){
   const n=i+1,m=fx.model(o,data,profile,n)
   const r=pair(canvas,o,profile,n)
   assert.equal(r.open,p.total>=ch.need)
   assert.equal(r.gap,Math.max(0,ch.need-p.total))
   assert.equal(r.theme,ch.theme)
   assert.equal(r.targets[0].enabled,n>1);assert.equal(r.targets[1].enabled,n<10)
   assert.equal(r.targets.at(-1).act,'back')
   assert.equal(r.targets.length,ch.levels.length+3)
   assert(r.titleWidth<=o.title[2]/o.s-71+.1)
   assert(inside(o.title,safe)&&[o.wx,o.dy].every(c=>gap(o.title,c)>0))
   bound('titleFree',o.title[2]/o.s-71-r.titleWidth)
   for(const [j,b]of r.targets.entries()){
    const area=b.rect
    bound('touchWidth',area[2]);bound('touchHeight',area[3])
    assert(area[2]>=48&&area[3]>=48&&inside(area,safe))
    for(const cap of [o.wx,o.dy])assert(gap(area,cap)>0)
    for(const other of r.targets.slice(0,j)){
     bound('touchSpacing',gap(area,other.rect))
     assert(gap(area,other.rect)>=8-.001)
    }
    if(!b.enabled)summary.disabled++
   }
   if(profile==='perfect')group.chapterTargets.push({n,targets:r.targets.map(b=>[b.act,...b.rect])})
   for(const [k,c]of m.cards.entries()){
    const box=r.boxes[k],lv=ch.levels[k]
    assert.equal(c.id,lv.id);assert.equal(c.wide,c.id===99)
    assert.deepEqual(c.rect,c.id===99?o.wide:o.positions[k])
    assert.equal(c.enabled,['passed','current'].includes(c.state))
    assert.equal(c.state==='passed',Object.hasOwn(c,'grade'))
    assert.equal(c.state==='current',c.id===p.current)
    assert.equal(c.state==='chapter',!r.open)
    assert.equal(lv.targetScore,c.targetScore);assert.equal(lv.duration,c.duration)
    bound('numberWidth',box.numberWidth);bound('targetWidth',box.targetWidth)
    assert(box.numberWidth<=(c.wide?51:40)&&box.targetWidth<=(c.wide?109:84)+.05)
    assert(box.seam-(c.wide?136:12)-box.targetWidth>=4)
    assert(inside(c.rect,[0,o.gridY,o.W,o.gridEnd-o.gridY]))
    summary.cards++
   }
   summary.pages++
  }
 }
 for(let n=1;n<=10;n++)for(const dest of [n-1,n+1]){
  if(dest<1||dest>10)continue
  for(const pageMs of [0,70,110,219,220]){
   const r=pair(canvas,o,'perfect',dest,{from:n,pageMs,press:dest<n?'prev':'next',push:Math.max(0,1-pageMs/110)})
   assert.equal(r.chapter,dest);assert.equal(r.theme,data.chapters[dest-1].theme)
   summary.transitionPairs++
  }
 }
 for(const [id,ch,act,valid]of [['route',1,'lv7',true],['route',1,'lv1',true],['route',2,'lv11',false],
  ['gate',2,'lv11',false],['exact',2,'lv11',true],['final',10,'lv99',true],['perfect',10,'lv99',true],['new',1,'back',true]]){
  const base=frame(o,id,ch,{},1,canvas),first=pixels(canvas)
  const down=pair(canvas,o,id,ch,{press:act,push:1})
  assert.deepEqual(base.targets,down.targets)
  assert.equal(!Buffer.compare(pixels(canvas),first),!valid)
  for(const ms of [0,110,800,1399,1400]){
   const r=pair(canvas,o,id,ch,{notice:act,noticeMs:ms})
   assert.equal(r.feedback,valid&&ms<1400?act:null)
   if(ms===1400)assert.equal(Buffer.compare(pixels(canvas),first),0)
  }
 }
 summary.layouts.push(group)
}
async function main(){
 assert.deepEqual(data,require('./data.cjs').build())
 assert.deepEqual(layouts,require('./layout.cjs'))
 await load();await sources()
 for(const o of layouts){await assets(o);run(o)}
 // Observe each texture request to ensure S/A/B/C and the filled-star count
 // are independent, even when a design trial differs from gameplay results.
 for(const letter of 'SABC')for(let n=0;n<=3;n++){
  const used=[],g=createCanvas(90,80).getContext('2d')
  fx.grade(g,new Proxy(im,{get(obj,key){used.push(key);return obj[key]}}),letter,n,45,24,58,35,16)
  assert.equal(used[0],letter);assert.equal(used.filter(k=>k==='full').length,n)
  assert.equal(used.filter(k=>k==='empty').length,3-n)
  summary.gradeTrials++
 }
 assert.equal(summary.pages,360);assert.equal(summary.cards,3564)
 json('checks/scenes.json',summary)
 console.log({...summary,layouts:summary.layouts.length})
}
main().catch(e=>{console.error(e);process.exitCode=1})

