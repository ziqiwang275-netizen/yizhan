'use strict'
// Use saved sizing data, not the art-review page's CSS scale or image DPR.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../../..')
const batches=['B01','B02','B03','B04','B05','B06','B07','B08']
const folder=b=>path.join(root,'art-review',b,'v0.0.1')
const read=(b,name)=>JSON.parse(fs.readFileSync(path.join(folder(b),name+'.json'),'utf8'))
const out=(f,s)=>fs.writeFileSync(path.join(__dirname,f),s)
const csv=(f,rows)=>out(f,'\uFEFF'+rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const std=read('B01','mobile/source/measurements').windows
const round=n=>+n.toFixed(3),min=a=>Math.min(...a)
const sep=([x,y,w,h],[a,b,c,d])=>[Math.max(x-a-c,a-x-w),Math.max(y-b-d,b-y-h)]
async function measure(){
 const {createCanvas,loadImage}=require('@napi-rs/canvas'),src=path.join(folder('B04'),'meter')
 const meter=require(path.join(src,'meter.js')),g=createCanvas(430,210).getContext('2d'),icons={}
 for(const [key,p]of Object.entries(meter.files))icons[key]=await loadImage(path.resolve(src,p))
 const rows=[],boxes=[],warnings=[],checks=[],ref={},views={}
 function view(batch,id,o,hits){
  const base=std.find(w=>w.id===o.id),{width:W,height:H,inset,bottom}=base
  assert.equal(o.W??o.width,W);assert.equal(o.H??o.height,H)
  for(const k of ['inset','bottom','wx','dy'])if(o[k]!=null)assert.deepEqual(o[k],base[k])
  const group=batch+' '+id
  ;(views[group]??=[]).push(o.id)
  const check=(pass,message)=>{if(!pass)warnings.push([group,o.id,message])}
  const rects=hits.map(({rect:r,name,column=false},i)=>{
   const [x,y,w,h]=r
   check(r.length===4&&r.every(Number.isFinite)&&w>0&&h>0,name+' invalid')
   check(x>=0&&y>=inset&&x+w<=W+.001&&y+h<=H-bottom+.001,name+' safe area')
   check(column||w>=44&&h>=44,name+' < 44')
   for(const host of ['wx','dy'])check(Math.max(...sep(r,base[host]))>=0,name+' '+host)
   const gaps=[]
   for(const other of hits.slice(0,i)){
    const delta=sep(r,other.rect)
    check(Math.max(...delta)>=-.001,name+' overlaps '+other.name)
    if(!column&&!other.column)gaps.push(Math.hypot(...delta.map(v=>Math.max(v,0))))
   }
   const item=[batch,id,o.id,name,column?'整列投放':'独立目标',...r.map(round),gaps.length?round(min(gaps)):'']
   rows.push(item)
   return r
  })
  if(!o.layout)return
  const {boxW,cells,targets}=o.layout
  for(const [i,col]of cells.entries())for(const [x,y,w,h]of col){
   const [a,b,c,d]=targets[i]
   check(x>=a-.01&&x+w<=a+c+.01&&y>=b-.01&&y+h<=b+d+.01,'shelf geometry')
   check(boxW<=w&&boxW*.891<=h+.01,'shelf fit')
  }
  for(const l of o.lanes){
   check(l.cy-l.boxW*.891/2>=o.work-1&&l.cy+l.boxW*.891/2<=o.sy,'belt fit')
  }
  const values=[o.lanes[0].boxW,boxW,min(targets.map(r=>r[2])),min(cells.flat().map(r=>r[3]))].map(round)
  boxes.push([batch,id,o.id,targets.length,cells[0].length,...values])
  if(batch==='B03')ref[o.level+o.id]={cells,targets,rects}
  if(batch==='B04'&&['第2关','six'].includes(id)){
   const prev=ref[(id==='six'?56:2)+o.id]
   assert.deepEqual(targets,prev.targets);assert.deepEqual(cells,prev.cells)
   assert.deepEqual(rects,prev.rects)
   checks.push(id+' '+o.id)
  }
 }
 for(const o of std){
  const primary={name:'开始分拣',rect:o.btn}
  view('B01','核心',o,[primary])
  view('B01','双带尺寸示意',o,[primary,...o.dense.cols.map((rect,i)=>({name:'货架 '+(i+1),rect,column:true}))])
 }
 for(const o of read('B01','foundation/source/windows'))for(const [key,list] of Object.entries(o.views))view('B01',key,o,list)
 for(const o of read('B02','source/windows'))view('B02','首页',o,o.targets)
 for(const a of read('B04','buttons/source/windows'))view('B04','试按',std.find(o=>o.id===a.id),
  a.items.map(b=>({name:b.name,rect:[b.x,b.y,b.w,b.h]})))
 function play(batch,id,o){
  const hits=o.hits?.slice()||[...(o.devices||[]),...o.dock]
  const {pause}=meter.draw(g,icons,o.hud)
  const prev=hits.find(b=>b.id==='pause')
  if(prev)assert.deepEqual(prev.rect,pause)
  if(o.pause)assert.deepEqual(o.pause,pause)
  if(!prev)hits.unshift({name:'暂停',rect:pause})
  const cols=o.layout.targets.map((rect,i)=>({name:'货架 '+(i+1),rect,column:true}))
  view(batch,id,o,[...hits,...cols])
 }
 for(const o of read('B03','source/windows'))play('B03','第'+o.level+'关',o)
 for(const o of read('B04','source/windows'))play('B04','第2关',o)
 for(const [key,group]of Object.entries(read('B04','pressure/source/layouts')))for(const o of group)play('B04',key,o)
 for(const o of read('B05','source/layouts'))play('B05','第4关',o)
 for(const ids of Object.values(views))assert.deepEqual([...ids].sort(),std.map(v=>v.id).sort())
 const buttons=rows.filter(r=>r[4]==='独立目标'),cols=rows.length-buttons.length
 const summary={groups:Object.keys(views).length,layouts:Object.values(views).flat().length,buttons:buttons.length,cols,
  buttonMin:[min(buttons.map(r=>r[7])),min(buttons.map(r=>r[8]))],gapMin:min(buttons.map(r=>r[9]).filter(Number.isFinite)),
  minShelf:min(boxes.map(r=>r[6])),minColumn:min(boxes.map(r=>r[7])),minReferenceColumn:min(rows.filter(r=>r[4]==='整列投放').map(r=>r[7])),matches:checks.length,warnings}
 console.log(summary)
 assert.deepEqual(warnings,[])
 csv('targets.csv',[['批次','样稿','画幅','目标','类型','左','上','宽','高','与表内前序独立目标最小间距'],...rows])
 csv('parcels.csv',[['批次','样稿','画幅','列数','格数','带上件宽','入柜件宽','最窄整列宽','最矮单格高'],...boxes])
 out('measurements.json',JSON.stringify(summary,null,2)+'\n')
}
module.exports={root,folder,read,out,csv,batches}
if(require.main===module)measure()

