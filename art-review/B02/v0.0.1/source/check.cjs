// Offline review checks. Run after generating the layered source and per-window PNGs.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {PNG}=require('pngjs'),Zip=require('jszip'),sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const wins=require('./windows.json')
const root=path.resolve(__dirname,'..')
const file=n=>path.join(root,n)
const read=n=>fs.readFileSync(file(n))
const pic=n=>PNG.sync.read(read(n))
function splits(id,keys){
 const base=pic('scene/'+id+'.png'),parts=keys.map(k=>pic('scene/'+id+'_'+k+'.png'))
 const counts=parts.map(()=>0)
 for(let i=0;i<base.data.length;i+=4){
 let n=0
 for(const [j,p] of parts.entries())if(p.data[i+3]){
 n++;counts[j]++
 assert.equal(p.data.readUInt32LE(i),base.data.readUInt32LE(i))
 }
 assert.equal(n,base.data[i+3]?1:0)
 }
 assert(counts.every(Boolean))
 return Object.fromEntries(keys.map((k,i)=>[k,counts[i]]))
}
async function ora(){
 const z=await Zip.loadAsync(read('source/home.ora'),{checkCRC32:true})
 const xml=await z.file('stack.xml').async('string')
 const parts=[...xml.matchAll(/<layer name="([^"]+)" src="([^"]+)" x="(\d+)" y="(\d+)" opacity="1.0" visibility="([^"]+)" composite-op="svg:src-over"\/>/g)]
 assert.equal(parts.length,xml.split('<layer ').length-1)
 assert(parts.length>20)
 const c=createCanvas(1080,2340),g=c.getContext('2d')
 for(const [,name,src,x,y,vis] of parts.reverse()){
 const layer=await loadImage(await z.file(src).async('nodebuffer'))
 if(vis==='visible')g.drawImage(layer,+x,+y)
 }
 const merged=PNG.sync.read(await z.file('mergedimage.png').async('nodebuffer'))
 const rerendered=PNG.sync.read(c.toBuffer('image/png'))
 assert(rerendered.data.equals(merged.data),'ORA reassembly mismatch')
 return {layers:parts.length,visible:parts.filter(m=>m[5]==='visible').length,crc:true,mergedMatches:true}
}
function gap([x,y,w,h],[l,t,u,v]){
 return Math.max(l-x-w,x-l-u,t-y-h,y-t-v)
}
async function proof(src,width,height,alpha='opaque'){
 const {data,info}=await sharp(file(src)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.equal(info.width,width,src)
 assert.equal(info.height,height,src)
 let top=0,low=255
 for(let i=3;i<data.length;i+=4){const a=data[i];if(a>top)top=a;if(a<low)low=a}
 if(alpha==='empty')assert.equal(top,0,src)
 else if(alpha==='opaque')assert.equal(low,255,src)
 else assert(top>0,src)
}
async function checkWin(w){
 const {width:W,height:H,id,targets,panel}=w
 assert.equal(targets.length,8)
 assert.equal(Object.keys(w.layers).length,13)
 const gapToMenu=panel.top-Math.max(...[w.wx,w.dy].map(p=>p[1]+p[3]))
 assert(gapToMenu>=8,'wallet must clear both host menus by at least 8 px '+id)
 assert(panel.signY-panel.top-panel.currencyH>=15*W/360,'wallet vs. fascia '+id)
 const stock=pic('scene/stockroom.png')
 const cabinetY=panel.table+3*W/360-stock.height*panel.roomW/stock.width
 assert(cabinetY<=panel.roofY+panel.roofH-3,'cabinet must meet canopy '+id)
 assert(w.actor[1]+w.actor[2]*.014>=panel.signY+panel.signH+3,'uncovered ears must clear title')
 const space=[]
 for(const [i,{rect:[x,y,b,h]}] of targets.entries()){
 assert(b>=48&&h>=48&&x>=0&&x+b<=W&&y>=w.inset&&y+h<=H-w.bottom,id)
 const rect=targets[i].rect
 for(const m of [w.wx,w.dy])assert(gap(rect,m)>=0)
 for(const prev of targets.slice(0,i))space.push(gap(rect,prev.rect))
 }
 const clearance=Math.min(...space)
 assert(clearance>=8)
 const frames=['screens','states/dailyRank','states/dailySeed','states/relax']
 for(const dir of frames)await proof(dir+'/'+id+'.png',W,H)
 await proof('hd/'+id+'.png',W*3,H*3)
 for(const [key,{src,rect:[x,y,b,h]}] of Object.entries(w.layers)){
 assert(x>=0&&y>=0&&x+b<=W&&y+h<=H,src)
 await proof(src,b*3,h*3,key==='quiet'?'empty':'content')
 }
 return {id,targets:8,minWidth:Math.min(...targets.map(t=>t.rect[2])),minHeight:Math.min(...targets.map(t=>t.rect[3])),clearance:+clearance.toFixed(2),gapToMenu,frames:5,layers:13}
}
async function inventory(dir){
 const entries=[]
 for(const n of fs.readdirSync(file(dir)).sort().filter(p=>/\.(webp|png)$/.test(p))){
 const src=dir+'/'+n
 const {width,height,space,hasAlpha}=await sharp(file(src)).metadata()
 assert(space==='srgb'&&width<=2048&&height<=2048,src)
 if(n.endsWith('.png'))assert(hasAlpha,src)
 entries.push({src,width,height,space,hasAlpha,bytes:fs.statSync(file(src)).size,rgba8:width*height*4})
 }
 return entries
}
const sum=list=>({files:list.length,bytes:list.reduce((a,x)=>a+x.bytes,0),rgba8:list.reduce((a,x)=>a+x.rgba8,0)})
async function main(){
 const meta={windows:[]}
 for(const w of wins)meta.windows.push(await checkWin(w))
 for(const variant of ['large','zero'])await proof('states/'+variant+'.png',360,640)
 meta.ora=await ora()
 meta.visiblePixels={sign:splits('sign',['rim','yi','zhan','bu','huang']),van:splits('van',['body','cargo','wheels','paw'])}
 const scene=await inventory('scene'),tokens=await inventory('tokens/png'),actor=await inventory('actor/parts')
 const common=scene.filter(x=>!/\/(sign_|van_(?!far)|van\.|succulent)/.test(x.src))
 assert.equal(tokens.length,12)
 assert.equal(actor.length,9)
 meta.sizes={scene:sum(scene),tokens:sum(tokens),actor:sum(actor),example:sum([...common,...tokens,...actor])}
 meta.exampleScene=common.map(x=>x.src)
 meta.note='Source export sizes only. Example includes one assembled sign, far van, street and vegetation, icons and rig. Excludes B01, UI, preview layers, render targets, caches and engine costs.'
 console.log(JSON.stringify(meta,null,2))
 meta.files=[...scene,...tokens,...actor]
 fs.writeFileSync(path.join(__dirname,'inventory.json'),JSON.stringify(meta,null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
