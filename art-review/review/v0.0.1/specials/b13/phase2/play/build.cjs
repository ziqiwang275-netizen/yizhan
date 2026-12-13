'use strict'
// B13 P0: panel assembly for two six-column layouts, isolated from the game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const sharp=require('sharp'),crypto=require('node:crypto')
const {createCanvas}=require('@napi-rs/canvas')
const root=path.resolve(__dirname,'../../../../../../..')
const c=require(path.join(root,'art-review/B03/v0.0.1/source/common.cjs'))
const bench=require(path.join(root,'art-review/B03/v0.0.1/source/bench.cjs'))
const chapter=require(path.join(root,'art-review/shared/v0.0.1/chapters.cjs'))
const market=require(path.join(root,'art-review/B06/v0.0.1/night/source/window.cjs'))
const {scenes}=require('../../scenes/scenes.json')
const groups=[['six','B04/v0.0.1/pressure','six'],['night','B06/v0.0.1/night','rush']]
const entries=[],files={},cache=new Map()
const sha=v=>crypto.createHash('sha256').update(v).digest('hex')
const write=(file,data)=>{const f=path.join(__dirname,file);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data)}
const layers={window:'室内与窗景',rail:'传送带',signs:'六列挂牌',tier:'重复货架单层',foot:'货架底框',station:'柜台与工位',board:'柜台下方木纹',dock:'道具栏'}
const round=Math.round
function make(o,render){
 const can=createCanvas(o.W*3,o.H*3),g=can.getContext('2d')
 g.scale(3,3);render(g)
 return can.toBuffer('image/png')
}
async function sprite(file,png,rect,density,quality=92){
 if(cache.has(file))return cache.get(file)
 const [x,y,w,h]=rect
 assert(x===0&&y%2===0&&w%2===0&&h%2===0,file+' '+rect)
 const width=round(w*density*.5),height=round(h*density*.5)
 const pixels=await sharp(png).extract({left:0,top:y*1.5,width:w*1.5,height:h*1.5})
  .resize(width,height,{fit:'fill'}).ensureAlpha().raw().toBuffer()
 const content=await sharp(pixels,{raw:{width,height,channels:4}})
  .extend({top:2,bottom:2,left:2,right:2,extendWith:'copy'}).webp({quality,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer()
 const m=await sharp(content).metadata()
 assert(m.width===width+4&&m.height===height+4&&Math.max(m.width,m.height)<=2048)
 write(file,content)
 const v={file,src:[2,2,width,height],width:m.width,height:m.height,bytes:content.length,rgba8:m.width*m.height*4,sha256:sha(content)}
 files[file]=v;cache.set(file,v)
 return v
}
function tiers(o){
 // Split in the grain, not on the bevel. The distinct top and bottom joints
 // stay with their own end caps; only the identical internal shelf is tiled.
 const h=o.layout.cells[0].slice().reverse()
 const cuts=h.slice(1,-1).map(v=>2*round(v[1]+v[3]*.5))
 assert.equal(cuts.length,4)
 return cuts
}
async function split(id,dir,orig){
 const o=structuredClone(orig),fresh=id==='six',window=o.id,key=fresh?o.key:o.plate
 const source='art-review/'+dir+'/plates/'+key+'.webp'
 const data=fs.readFileSync(path.join(root,source)),meta=await sharp(data).metadata()
 const W=o.W*2,H=o.H*2
 assert.deepEqual([meta.width,meta.height],[W,H])
 assert(scenes.find(t=>t.id===id&&t.window===window).files.includes(source),source)
 const entry={source,window,id,also:fresh?['peak']:[],width:W,height:H,beforeBytes:data.length,beforeRGBA8:W*H*4,beforeSHA256:sha(data),parts:[]}
 const background=g=>fresh?chapter.background(g,o,'fresh'):market.draw(g,o)
 const top=make(o,background)
 const track=make(o,g=>bench.track(g,o,o.lanes[0]))
 const shelf=make(o,g=>{
  background(g)
  for(const l of o.lanes)bench.track(g,o,l)
  bench.desk(g,o)
  if(fresh)chapter.rack(g,o,'fresh')
  else c.shelf.rack(g,{...o.rack,labels:Array(o.rack.cols).fill(''),counts:[],warn:false})
  if(fresh)bench.station(g,o,'both')
 })
 const dock=make(o,g=>bench.dock(g,o))
 const span=(a,b)=>[0,a,W,b-a]
 async function add(name,png,from,density,q,shared=false,to=from,clip){
  const file='assets/'+window+'/'+(shared?'shared':id)+'_'+name+'.webp'
  const part=await sprite(file,png,from,density,q)
  entry.parts.push({role:name,name:layers[name],file,src:part.src,dst:to,...clip&&{clip}})
 }
 const sy=o.sy*2,lower=o.shelfEnd*2,split=2*round(o.tray+10*o.s)
 await add('window',top,span(0,sy),1.25,90)
 const [l,r]=require(path.join(root,'art-review/B04/v0.0.1/pressure/source/layouts.json')).six.find(s=>s.id===window).lanes
 const up=2*Math.floor(l.foot-l.beltH*1.49-7*o.s),down=2*Math.ceil(l.foot+l.beltH*.56+11*o.s)
 const dy=round((r.foot-l.foot)*2)
 for(const y of [0,dy])await add('rail',track,span(up,down),2,93,true,span(up+y,down+y),span(0,sy))
 const cuts=tiers(o)
 await add('signs',shelf,span(sy,cuts[0]),2,95)
 for(let j=0;j<3;j++)await add('tier',shelf,span(cuts[1],cuts[2]),2,94,true,span(cuts[j],cuts[j+1]))
 await add('foot',shelf,span(cuts[3],lower),2,94,true)
 await add('station',shelf,span(lower,split),fresh?2:1.25,fresh?95:91)
 await add('board',shelf,span(split,H),.75,87)
 await add('dock',dock,span(2*round(o.tray-8*o.s),2*round(o.tray+o.trayH+11*o.s)),2,95,true)
 const refs=[...new Set(entry.parts.map(p=>p.file))]
 for(const k of ['bytes','rgba8'])entry[k]=refs.reduce((s,f)=>s+files[f][k],0)
 entry.drawCalls=entry.parts.length
 entries.push(entry)
 console.log(id,window,entry.beforeBytes,entry.bytes,(entry.rgba8/entry.beforeRGBA8).toFixed(3))
}
async function main(){
 await c.load();await chapter.loadTheme('fresh');await chapter.loadDevices();await market.load()
 for(const [id,dir,key]of groups)for(const o of require(path.join(root,'art-review',dir,'source/layouts.json'))[key])await split(id,dir,o)
 write('manifest.json',JSON.stringify({version:'v0.0.1',padding:2,origin:'top-left',dstScale:2,entries,files},null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
