'use strict'
const {fs,path,root,json,assert}=require('./common.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {PNG}=require('pngjs'),Zip=require('jszip'),sharp=require('sharp')
const wins=require('./windows.json')
const read=f=>fs.readFileSync(path.join(root,f))
function clearance([x,y,w,h],[a,b,c,d]){return Math.max(a-x-w,x-a-c,b-y-h,y-b-d)}
const data={screens:[],masters:[],samples:[],groups:{}}
async function checkImages(o){
 const {id,W,H,level}=o,key='L'+level+'/'+id
 for(const [s,r] of [['screens/',1],['hd/',3],['plates/',3],...(level===56?[['gray/',1]]:[])]){
 const src=s==='gray/'?s+id+'.png':s+key+'.png'
 const input=sharp(read(src)),m=await input.metadata()
 assert(m.width===W*r&&m.height===H*r,src)
 const a=await input.ensureAlpha().extractChannel('alpha').raw().toBuffer()
 assert(a.every(x=>x===255),src)
 }
}
function checkGeometry(o){
 const {W,H,id,level,hits,rack,layout,lanes,wx,dy}=o
 let gutter=Infinity
 for(const [i,t] of hits.entries()){
 const [x,y,w,h]=t.rect
 assert(w>=44&&h>=44&&x>=0&&x+w<=W&&y>=o.inset&&y+h<=H-o.bottom+.01,t.id)
 for(const a of [wx,dy,...layout.targets])assert(clearance(t.rect,a)>=0)
 for(const prev of hits.slice(0,i))gutter=Math.min(gutter,clearance(t.rect,prev.rect))
 }
 assert(gutter>=7.99)
 assert(o.hud.y>=Math.max(wx[1]+wx[3],dy[1]+dy[3]))
 const widths=[]
 assert.equal(layout.targets.length,rack.cols)
 for(const [i,[x,y,w,h]] of layout.targets.entries()){
 widths.push(w)
 assert(w>=44&&y>=o.work&&y+h<=o.shelfEnd+.01)
 for(const c of layout.targets.slice(0,i))assert(clearance(c,[x,y,w,h])>=0)
 assert.equal(layout.cells[i].length,rack.rows)
 for(const [cx,cy,cw,ch] of layout.cells[i]){
 assert(cx+cw/2>x&&cx+cw/2<x+w&&cy+ch/2>y&&cy+ch/2<y+h)
 assert(cw>=layout.boxW&&ch>=layout.boxW*.89-.5,id+' cell space')
 }
 }
 let minDistance=Infinity,minCross=null,wrong=0,samples=0
 const radius=W*94/1080,span=W*940/1080,first=W*70/1080
 for(let f=0;f<120;f++){
 const boxes=lanes.flatMap((l,j)=>l.positions.map((p,i)=>({
 id:j+'_'+i,j,x:first+(p*W-first+span*(1-f/120))%span,y:l.cy
 })))
 for(const a of boxes){
 for(const b of boxes){
 if(a===b)continue
 const d=Math.hypot(a.x-b.x,a.y-b.y)
 minDistance=Math.min(minDistance,d)
 if(a.j!==b.j)minCross=Math.min(minCross??Infinity,d)
 }
 // Position samples inside the central 44-pixel touch disc, including diagonal offsets.
 for(let i=0;i<9;i++){
 const angle=Math.PI*i/4,r=i<8?22:0
 const x=a.x+Math.cos(angle)*r,y=a.y+Math.sin(angle)*r
 const nearest=boxes.map(b=>[Math.hypot(b.x-x,b.y-y),b.id]).sort((a,b)=>a[0]-b[0])[0]
 samples++
 if(nearest[0]>radius||nearest[1]!==a.id)wrong++
 }
 }
 }
 assert.equal(wrong,0)
 assert(minDistance>=2*radius,'sample pickup circles overlap '+id+' L'+level)
 const proposal={id,level,buttons:hits.length,buttonGap:gutter,columns:widths.length,minColumn:Math.min(...widths),inRack:layout.boxW,
 moving:lanes[0].boxW,radius,minDistance,minCross,circlesCanOverlap:minDistance<2*radius,samples,wrong}
 data.screens.push(proposal)
}
async function master(level){
 const z=await Zip.loadAsync(read('source/level_'+level+'.ora'),{checkCRC32:true})
 const s=await z.file('stack.xml').async('string')
 const entries=[...s.matchAll(/<layer name="([^"]+)" src="([^"]+)" x="0" y="0" opacity="1.0" visibility="([^"]+)"/g)]
 assert(entries.length>=14&&entries.length===s.split('<layer ').length-1)
 const c=createCanvas(1080,2340),g=c.getContext('2d')
 g.imageSmoothingEnabled=false
 for(const [,key,src,vis] of entries.reverse()){
 const a=await loadImage(await z.file(src).async('nodebuffer'))
 assert.equal(a.width,1080);assert.equal(a.height,2340)
 if(vis==='visible')g.drawImage(a,0,0)
 }
 const png=PNG.sync.read(await z.file('mergedimage.png').async('nodebuffer'))
 assert(png.data.equals(PNG.sync.read(c.toBuffer('image/png')).data))
 data.masters.push({level,layers:entries.length,visible:entries.filter(a=>a[3]==='visible').length,pixelsMatch:true,crc:true})
}
async function parts(){
 const order=['rotor_l','rotor_r','drone','claw_l','claw_r']
 const raw=n=>PNG.sync.read(read('props/'+n+'.png'))
 const robot=raw('helper'),layers=order.map(raw)
 for(let i=0;i<robot.data.length;i+=4){
 if(!robot.data[i+3])continue
 const a=layers.filter(m=>m.data[i+3])
 assert(a.length===1&&robot.data.readUInt32LE(i)===a[0].data.readUInt32LE(i))
 }
 data.drone={parts:order,allVisiblePixelsMatch:true}
 for(const d of ['belt','props','samples','packages','actor','shelf/png']){
 const files=fs.readdirSync(path.join(root,d)).filter(n=>n.endsWith('.png')&&n!=='proof.png')
 let rgba8=0,bytes=0
 for(const n of files){
 const src=d+'/'+n,buf=read(src)
 const m=await sharp(buf).metadata()
 assert(m.width<=2048&&m.height<=2048&&m.space==='srgb',src)
 bytes+=buf.length;rgba8+=m.width*m.height*4
 data.samples.push({src,width:m.width,height:m.height,bytes:buf.length})
 }
 data.groups[d]={files:files.length,bytes,rgba8}
 }
}
async function main(){
 assert.equal(new Set(wins.map(o=>o.id+'/'+o.level)).size,12)
 for(const o of wins){checkGeometry(o);await checkImages(o)}
 for(const n of [1,2,56])await master(n)
 await parts()
 // Preserve the first short-screen test (competing edges) and vertically aligned worst case.
 const sh=wins.find(w=>w.id==='360x640'&&w.level===56)
 const dy=sh.lanes[1].cy-sh.lanes[0].cy,diam=2*94*sh.W/1080
 data.edgeCases=[.05,0].map(dx=>{
 const separation=Math.hypot(dy,dx*sh.W)
 assert(separation>48)
 return {dx:dx*sh.W,dy,separation,competingEdges:diam-separation,unambiguousCoreDiameter:48}
 })
 const dock=require('./dock.json')
 assert.equal(dock.mode4[1].amount,1)
 assert.equal(dock.mode5[2].amount,1)
 assert.equal(dock.relax.length,0)
 for(const group of Object.values(dock))for(const [i,t] of group.entries()){
 for(const other of group.slice(0,i))assert(clearance(t.rect,other.rect)>=7.99)
 }
 data.summary={screens:wins.length,buttons:data.screens.reduce((n,t)=>n+t.buttons,0),columns:data.screens.reduce((n,t)=>n+t.columns,0),
 samples:data.screens.reduce((n,t)=>n+t.samples,0),overlap:data.screens.filter(t=>t.circlesCanOverlap).map(t=>[t.level,t.id]),minColumn:Math.min(...data.screens.map(t=>t.minColumn))}
 console.log(data.summary,data.masters,data.groups)
 json('source/checks',data)
}
main().catch(e=>{console.error(e);process.exitCode=1})
