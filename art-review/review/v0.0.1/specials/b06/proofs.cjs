'use strict'
const {assert,createCanvas,art,windows,json,proof,csv}=require('./common.cjs')
const {load,frame,scenes,diff,entry,m,files}=require('./render.cjs')
const kit=art('B01','foundation/source/kit.cjs')
async function main(){
 await load()
 const states=[],wind=[],catalog=[['编号','商品','主题','归列','轨道','零起下标','图集','图集源区']]
 const page=createCanvas(1580,1306),g=page.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,page.width,page.height)
 const label=(t,x,y,size,color='#f4fbf7',align='left')=>kit.label(g,t,x,y,size,'heading',color,align)
 label('驿站不慌   /   商品面单与归列',24,40,28)
 label('66 款商品　·　72 个主题位置',1554,40,19,'#ace9ce','right')
 const ids=new Set()
 for(const [col,n]of ['fresh-twin','night-open','mega-arrival'].entries()){
  const s=scenes[n],group=s.group,items=m.data[group].items,atlas=m.keys[group].atlas
  const left=24+col*520
  label(m.groups[group],left,96,23,'#ffda8b')
  for(const [i,item]of items.entries()){
   const rect=m.data[group].atlas.sprites['parcel'+i],x=left+(i%4)*124,y=179+(i>>2)*191
   assert.equal(item.zone,i>>2)
   if(i%4===0){
    g.fillStyle='#23534b';g.fillRect(left,y-54,485,2)
    label(item.label,left,y-28,18,'#ace9ce')
   }
   g.drawImage(files[atlas],...rect,x+8,y-8,101,90)
   label(item.name,x+59,y+107,19,'#f4fbf7','center')
   ids.add(item.id)
   catalog.push([item.id,item.name,m.groups[group],item.label,n,i,atlas,rect.join(' ')])
   for(const [j,win]of windows.entries())for(const low of [false,true]){
    const e=entry(n,j)
    const out=frame(n,j,1,{low,item:i,ms:s.land+300}),a=out.stats
    assert.equal(a.item,i)
    assert.equal(e.o.rack.labels[a.z],item.label)
    assert.equal(a.z,item.zone)
    assert(a.receipt,item.name)
    states.push({n,win,low,item:i,id:item.id,z:a.z,score:a.score,receipt:a.receipt})
    out.width=1
   }
   if(i%4===0)global.gc?.()
  }
 }
 assert.equal(ids.size,66);assert.equal(catalog.length,73)
 proof('goods',page);csv('goods',catalog);json('states',states)
 for(const [n,s]of Object.entries(scenes)){
  const sheet=createCanvas(1630,1060),ctx=sheet.getContext('2d')
  ctx.fillStyle='#10352f';ctx.fillRect(0,0,sheet.width,sheet.height)
  kit.label(ctx,m.groups[s.group]+'   /   '+s.title+'   /   '+s.ms+' ms',24,34,24,'heading','#ffda8b','left')
  let x=15
  for(const [i,win]of windows.entries()){
   const e=entry(n,i)
   kit.label(ctx,win.replace('x',' × '),x,76,18,'heading','#ace9ce','left')
   ctx.drawImage(frame(n,i),x,99);x+=e.W+20
   if(!e.wind)continue
   const alarm=['night-rush','mega-finale','modes-dual_turbo'].includes(n)
   for(const [ms,low]of [[s.first,false],[s.first,true],[s.land,false]]){
    const a=frame(n,i,1,{ms,low}),b=frame(n,i,1,{ms,low,wind:false})
    assert.deepEqual(a.stats,b.stats)
    const delta=diff(a,b),moving=!alarm&&!low&&ms===s.first
    assert.equal(delta.changed>0,moving,n+' '+win+' '+ms+' low '+low)
    const [u,v,w,h]=e.wind.anchor.box
    if(moving){
     const p=a.data(),q=b.data()
     for(let j=0;j<e.W*e.H;j++){
      if(j%e.W>=Math.floor(u)-1&&j%e.W<=Math.ceil(u+w)+1&&Math.floor(j/e.W)>=Math.floor(v)-1&&Math.floor(j/e.W)<=Math.ceil(v+h)+1)continue
      assert.equal(p.readUInt32LE(j*4),q.readUInt32LE(j*4))
     }
    }
    wind.push({n,win,ms,low,alarm,moving,changed:delta.changed})
    a.width=b.width=1
   }
  }
  proof('phones/'+n,sheet)
  global.gc?.()
 }
 json('wind',wind);console.log(states.length,wind.length)
}
main().catch(e=>{console.error(e);process.exitCode=1})
