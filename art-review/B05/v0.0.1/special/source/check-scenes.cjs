'use strict'
// Check actual sprite use, route labels and callouts in the full composition.
const assert=require('node:assert/strict')
const {load,frame,layouts,im,fx,out,createCanvas}=require('./render.cjs')
async function check(){
 await load()
 const names=new Map(Object.entries(im).map(([name,key])=>[key,name]))
 const report={scope:'offline Canvas',frames:0,hidden:0,sizes:[]}
 for(const [i,size] of layouts.large.entries()){
  const {W,H}=size,c=createCanvas(W,H),g=c.getContext('2d')
  const draw=g.drawImage.bind(g),label=g.fillText.bind(g)
  const sprites=[],texts=[]
  g.drawImage=(sprite,...args)=>{sprites.push(names.get(sprite));draw(sprite,...args)}
  g.fillText=(text,...args)=>{texts.push(String(text));label(text,...args)}
  for(const id of ['large','last','shrink','scan','auto'])for(const low of [true,false]){
   const q=fx.timing(id),o=layouts[fx.family(id)][i],l=o.lanes[0]
   const moments=[0,400,q.start,q.start+350,q.land-1,q.duration,
    ...[0,32,70,146,180,237,300,405,420,630].map(delta=>q.land+delta)]
   if(id==='scan')moments.push(799,800,801,870,1010,1232,1300,1370,1399,1399.999,1400,1401,1552)
   for(const t of moments.sort((a,b)=>a-b)){
    sprites.length=texts.length=0
    const f=frame(o,id,t,low,1,c)
    assert.equal(g.getTransform().a,1)
    assert.deepEqual(f.pause.slice(2),[48,48])
    for(const [,y,,height] of [o.wx,o.dy])assert(y+height<=f.pause[1])
    if(low)assert(!f.stamp&&!f.particles)
    if(id==='scan'&&t<1400){
     assert.equal(f.zone,null);assert.equal(f.cell,null)
     assert(!sprites.includes('scanZone1')&&sprites.includes('scanCover'))
     assert(!texts.some(s=>s.includes('西')))
     assert.equal(f.guide,t<800?'scan':null);report.hidden++
     if(t>=800)assert(sprites.includes('scanBeam'))
    }
    if(id==='auto'||id==='scan'&&t>=1400){
     assert(!sprites.includes('scanCover')&&!sprites.includes('scanBeam'))
     assert(sprites.includes('scanZone1'))
     if(id==='auto')assert(!sprites.includes('scanRoll')&&!f.guide)
    }
    if(id==='scan'&&t===1400){
     assert.equal(f.guide,'reveal');assert.equal(f.zone,1)
     assert(Math.abs(f.box.x-W*l.positions[1]+.6*W*940/1080/l.seconds)<.01)
    }
    if(id==='large'){
     const [a,b]=o.layout.cells[1]
     assert.equal(f.cell[1],b[1]);assert.equal(f.cell[1]+f.cell[3],a[1]+a[3])
     assert.equal(f.slots,2)
    }
    assert.equal(sprites.includes('bigClasp'),id==='shrink'&&t>=q.land)
    if(id==='last'){
     assert.deepEqual(f.cell,o.layout.cells[0][3])
     if(t===q.land+300&&!low){
      assert(f.stamp&&sprites.includes('seal_handle'))
      // The meter paints its digits individually to keep their widths stable.
      assert.equal(texts.slice(0,3).join(''),'146')
      assert.deepEqual(texts.filter(t=>t.startsWith('+')),['+146'])
     }
    }else assert(!f.stamp)
    report.frames++
   }
  }
  report.sizes.push({W,H,beltWidth:W*.116,largeWidth:size.layout.boxW,scanWidth:layouts.scan[i].layout.boxW})
 }
 out('checks/scenes.json',JSON.stringify(report,null,2)+'\n')
 console.log(report)
}
check().catch(e=>{console.error(e);process.exitCode=1})
