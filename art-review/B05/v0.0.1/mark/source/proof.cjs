'use strict'
// Local component artwork only. No project runtime, storage or gameplay inputs.
const path=require('node:path'),fs=require('node:fs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const sharp=require('sharp')
const layouts=require('../../special/source/layouts.json')
const marks=require('../teach.js')
const root=path.resolve(__dirname,'..')
const px=2
const im={}
const steps=['large','scan','reveal']
const load=async(fx=marks,dir='.')=>{
  await Promise.all(Object.entries(fx.files).map(async ([key,file])=>{
    im[key]=await loadImage(path.resolve(root,dir,file))
  }))
}
function canvas(w,h,paint){
  const c=createCanvas(w*px,h*px)
  const g=c.getContext('2d')
  g.scale(px,px)
  paint(g)
  return c
}
function prepare(i,step) {
  const o=layouts[step==='large'?'large':'scan'][i]
  const lane=o.lanes[0],zone=1
  const travel=step==='reveal'?940/1080*.6/lane.seconds:0
  const boxes=lane.positions.map(pos=>({
    x:o.W*(pos-travel),y:lane.cy,w:lane.boxW,h:lane.boxW*.891
  }))
  const [[x,y,w,h],upper]=o.layout.cells[zone]
  const cell=step==='large'?[x,upper[1],w,y+h-upper[1]]:[x,y,w,h]
  const params=step==='scan'?{o,step,box:boxes[1]}:{o,step,box:boxes[1],zone,cell}
  return {o,boxes,params}
}
module.exports={layouts,marks,px,im,steps,load,prepare}
async function main(){
  const belt=require('../../../../B04/v0.0.1/belt/belt.js')
  const slot=require('../../../../B04/v0.0.1/source/slot.js')
  const large=require('../../large/parcel.js'),scan=require('../../scan/parcel.js')
  await Promise.all([load(),load(large,'../large'),load(scan,'../scan'),load(belt,'../../../B04/v0.0.1/belt')])
  for(const [id,variants] of Object.entries(layouts))for(const o of variants){
    const folder=id==='scan'?'special/plates/':'plates/base'
    im[id+o.id]=await loadImage(path.resolve(root,'..',folder+o.id+'.webp'))
  }
  function view(i,step,t,opt={}){
    const {o,boxes,params}=prepare(i,step)
    const {W,H,lanes,layout}=o
    return canvas(W,H,g=>{
      g.drawImage(im[(step==='large'?'large':'scan')+o.id],0,0,W,H)
      belt.draw(g,im,{o,stopped:true})
      function put(p,id){
        g.drawImage(im['scanZone'+id],p.x-p.w/2,p.y-p.h/2,p.w,p.h)
      }
      for(const n of [0,2])put(boxes[n],lanes[0].order[n])
      for(const [x,y,w,h] of layout.cells[0].slice(0,o.rack.counts[0])){
        const bw=layout.boxW
        put({x:x+w/2,y:y+h-1-bw*.891/2,w:bw,h:bw*.891},0)
      }
      if(step==='large')large.draw(g,im,{...params.box,zone:params.zone})
      else scan.draw(g,im,{...params.box,zone:params.zone,ms:step==='scan'?-1:600+t})
      if(params.cell)slot.rim(g,params.cell)
      marks.draw(g,im,{...params,t,...opt})
    })
  }
  const W=1152,H=996,margin=20
  const proof=canvas(W,H,g=>{
    const text=(word,x,y,sz=16,ink='#f8fff8',align='left')=>{
      g.textAlign=align
      g.fillStyle=ink
      g.font='bold '+sz+'px "Microsoft YaHei",sans-serif'
      g.fillText(word,x,y)
    }
    const mint='#ace5c5',gold='#ffe093'
    g.fillStyle='#143832'
    g.fillRect(0,0,W,H)
    text('拖放与扫码',margin,44,28)
    text('教学手势   /   360 × 640 局部',W-margin,43,17,mint,'right')
    const o=layouts.large[0]
    const crop=(c,fromY,height,x,y,w=o.W)=>g.drawImage(c,0,fromY*px,w*px,height*px,x,y,w,height)
    for(const [i,step] of steps.entries()){
      const x=margin+i*376
      text(['第 3 关   /   大件拖入两格','第 14 关   /   点问号包裹','第 14 关   /   显形后拖入货架'][i],x,88,18,gold)
      crop(view(0,step,[80,455,580][i]),o.work,o.tray-o.work,x,104)
      text(['放偏重试','点偏重试','显形后放偏重试'][i],x,536,16,mint)
      crop(view(0,step,0,{retry:true}),o.shelfEnd,o.deskH,x,550)
    }
    text('第 14 关   /   点按与涟漪',margin,648,18,gold)
    for(const [i,t] of [80,270,580].entries()){
      const x=margin+i*376
      text(t+' ms',x+360,648,14,mint,'right')
      crop(view(0,'scan',t),o.work,136,x,663)
    }
    text('减少动态   /   点按和拖动各留一个静止手势',margin,826,18,gold)
    for(const [i,step] of steps.entries()){
      crop(view(0,step,0,{reduced:true}),o.work,136,margin+i*376,845)
    }
  })
  fs.writeFileSync(path.join(root,'proof.png'),await sharp(proof.toBuffer('image/png')).resize(W).png().toBuffer())
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
