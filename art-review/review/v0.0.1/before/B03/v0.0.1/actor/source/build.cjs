// PLAY-10. Reconstruct the desk pose from the approved B01 master and B02 cutouts.
'use strict'
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { createCanvas, loadImage } = require('@napi-rs/canvas')
const Zip = require('jszip')
const dir = path.resolve(__dirname, '..')
const b01 = path.resolve(dir, '../../../B01/v0.0.1')
const b02 = path.resolve(dir, '../../../B02/v0.0.1/actor/parts')
const save = (name, image) => fs.writeFileSync(path.join(dir, name + '.png'), image.toBuffer('image/png'))
const view = (w, h, draw) => {
  const c = createCanvas(w, h), g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  draw(g)
  return c
}
function clip(g, trace, draw) {
  g.save()
  g.beginPath()
  trace(g)
  g.closePath()
  g.clip()
  draw()
  g.restore()
}
function bounds(canvas) {
  const { width:w, height:h } = canvas
  const pixels = canvas.getContext('2d').getImageData(0,0,w,h).data
  let left = w, top = h, right = 0, bottom = 0
  for (let i = 0; i < w*h; i++) {
    if (pixels[i*4+3] < 4) continue
    const x=i%w, y=Math.floor(i/w)
    left=Math.min(left,x); right=Math.max(right,x)
    top=Math.min(top,y); bottom=Math.max(bottom,y)
  }
  return {left, top, right, bottom, w:right-left+1, h:bottom-top+1}
}
async function load() {
  const archive=await Zip.loadAsync(fs.readFileSync(path.join(b01, 'source/base_09_achai.ora')), {checkCRC32:true})
  const xml=await archive.file('stack.xml').async('string')
  const layers=[]
  for (const [,name,file,n,x,y] of xml.matchAll(/<layer name="([^"]*)" src="(data\/layer(\d+).png)" x="(\d+)" y="(\d+)"/g)) {
    layers[n]={name, x:+x, y:+y, image:await loadImage(await archive.file(file).async('nodebuffer'))}
  }
  assert.equal(layers.length,13)
  const render=(start,end)=>view(1254,1254,g=>{
    g.imageSmoothingEnabled=false
    for (let i=start;i<=end;i++) {
      const layer=layers[i]
      g.drawImage(layer.image,layer.x,layer.y)
    }
  })
  const a = {
    body:render(0,5), silhouette:render(6,12),
    counter:await loadImage(path.join(b01,'mobile/parts/achai_counter.png'))
  }
  for (const key of ['head','eye_l','eye_r','torso','paw_l','paw_r']) a[key]=await loadImage(path.join(b02,key+'.png'))
  return a
}
function headPlate(a) {
  return view(1254,720,g=>{
    // B01 mobile/source/layout.cjs draws the counter plate at (-202,0) with width 1050.
    // Keep its cap, cheeks and muzzle. Take only the eye sockets from HOME-13.
    const k=1254/1050
    g.drawImage(a.counter,202*k,0,640*k,566*k)
    g.globalCompositeOperation='destination-in'
    const contour=view(1254,720,p=>{
      clip(p,t=>{
        t.moveTo(0,0);t.lineTo(1254,0);t.lineTo(1254,562)
        t.lineTo(918,585);t.lineTo(829,612)
        t.bezierCurveTo(668,651,575,632,418,619)
        t.lineTo(0,555)
      },()=>p.drawImage(a.silhouette,0,0))
    })
    g.drawImage(contour,0,0)
    g.globalCompositeOperation='source-over'
    for (const [x,y] of [[540,381],[786,345]]) {
      g.drawImage(a.head,x-294-53,y-22-47,106,94,x-53,y-47,106,94)
    }
  })
}
function head(g,a,mode,left) {
  // Pivot around the neck. Mirror the face independently from the light catches.
  const angle = mode==='avatar' ? 5 : 8
  g.save()
  g.translate(mode==='avatar' ? 635 : (left?718:552),604)
  g.scale(1.09,.95)
  g.rotate((left ? 1 : -1)*angle*Math.PI/180)
  g.save()
  if(left) g.scale(-1,1)
  g.drawImage(a.plate,-640,-604)
  g.restore()
  for (const [key,x,y] of [['eye_l',540,381],['eye_r',786,345]]) {
    const u=(x-640+(left?10:4))*(left?-1:1), v=y-604-(left?1:10)
    if (key==='eye_l') g.drawImage(a[key],u-49,v-45)
    else g.drawImage(a.eye_l,u-46,v-42,92,84)
  }
  g.restore()
}
function shoulders(body) {
  // Lift the shoulder below the high cheek. The adjustment tapers off before the bib.
  const width=1254, height=850
  const uniform=view(width,height,()=>{}), ctx=uniform.getContext('2d')
  const src=body.getContext('2d').getImageData(0,0,width,height)
  const pixels=ctx.createImageData(width,height)
  for(let x=0;x<width;x++) {
    const lift=68*Math.exp(-(((x-801)/154)**2))
    for(let y=471;y<height;y++) {
      const weight=Math.max(0,Math.min(1,(712-y)/(92+lift)))
      const shift=y+lift*weight, row=Math.floor(shift), t=shift-row
      const i=4*(y*width+x), j=4*(row*width+x)
      for(let k=0;k<4;k++){
        pixels.data[i+k]=src.data[j+k]+(src.data[j+4*width+k]-src.data[j+k])*t
      }
    }
  }
  ctx.putImageData(pixels,0,0)
  return uniform
}
function uniform(g,a,compact) {
  // The far tail and apron end on the counter. The wrists sit in front of this line.
  g.save()
  g.beginPath()
  g.rect(0,0,1254,808)
  g.clip()
  if (!compact) g.drawImage(a.torso,0,151,148,107,196,684,176,128)
  g.save()
  g.translate(0,-12)
  clip(g,p=>{
    p.moveTo(312,470);p.lineTo(992,470);p.lineTo(992,822)
    p.lineTo(376,822)
    p.bezierCurveTo(321,821,309,796,327,745);p.lineTo(312,738)
  },()=>g.drawImage(a.uniform,0,0))
  if (compact) g.drawImage(a.body,573,854,195,99,557,711,218,109)
  g.restore()
  g.restore()
}
function paws(g,a) {
  // Upper arm and wrist meet under the cream cuff. Bend the forearms towards the centre.
  g.save()
  g.translate(430,779)
  g.rotate(-.13)
  g.scale(1.2,.81)
  g.translate(-78,-174)
  clip(g,p=>{
    p.moveTo(9,166)
    p.bezierCurveTo(23,106,131,82,153,158)
    p.lineTo(156,158);p.lineTo(156,242);p.lineTo(0,242);p.lineTo(0,166)
  },()=>g.drawImage(a.paw_l,0,0))
  g.restore()
  g.save()
  g.translate(938,768)
  g.rotate(.09)
  g.scale(1.25,.81)
  g.translate(-81,-164)
  clip(g,p=>{
    p.moveTo(20,148);p.bezierCurveTo(38,104,130,87,147,154)
    p.lineTo(149,233);p.lineTo(0,233);p.lineTo(0,148)
  },()=>g.drawImage(a.paw_r,0,0))
  g.restore()
}
function compose(a,mode,left) {
  return view(1254,1030,g=>{
    g.translate(0,100)
    g.save()
    if(left){g.translate(1270,0);g.scale(-1,1)}
    if (mode!=='avatar') uniform(g,a,mode==='small')
    g.restore()
    head(g,a,mode,left)
    if(left){g.translate(1270,0);g.scale(-1,1)}
    if (mode!=='avatar') paws(g,a)
  })
}
async function build() {
  const a=await load()
  a.plate=headPlate(a)
  a.uniform=shoulders(a.body)
  for (const [mode,width] of [['desk',900],['small',390],['avatar',240]]) {
    const pair=[compose(a,mode,false),compose(a,mode,true)]
    const edges=pair.map(bounds)
    const w=Math.max(...edges.map(e=>e.w)), h=Math.max(...edges.map(e=>e.h))
    const height=Math.round(h*width/w)
    for (const [i,raw] of pair.entries()) {
      const name=mode+(i?'_left':'')
      const edge=edges[i]
      assert(edge.top>1 && edge.bottom<raw.height-1 && edge.left>1 && edge.right<raw.width-1)
      const c=view(width,height,g=>g.drawImage(raw,edge.left,edge.bottom+1-h,w,h,0,0,width,height))
      save(name,c)
      const r=bounds(c)
      console.log(name,width,height,edge,'=>',r,'apron',Math.round((908-edge.bottom-1+h)*height/h))
    }
  }
}
build().catch(e=>{console.error(e);process.exitCode=1})
