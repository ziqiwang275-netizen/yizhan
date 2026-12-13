// Offline calibration board, uses B01 raster references and compositing only.
const {dir, root, names, png, surface} = require('./parts.cjs')
const path = require('node:path')
const fs = require('node:fs')
const {loadImage} = require('@napi-rs/canvas')
const a = {}
const save = (name, sheet) => fs.writeFileSync(path.join(dir, name + '.png'), sheet.toBuffer('image/png'))
const ink = '#35251f', muted = '#705243', green = '#12624f'
const px = (g, image, x, y, w, h=w*image.height/image.width) => g.drawImage(image, x,y,w,h)
function clip(g, x, y, w, h, r, cb) {
  g.save()
  g.beginPath()
  g.roundRect(x,y,w,h,r)
  g.clip()
  cb()
  g.restore()
}
function text(g, msg, x, y, size=24, color=ink, weight=500) {
  g.fillStyle = color
  g.font = weight + ' ' + size + 'px "Microsoft YaHei","Noto Sans SC",sans-serif'
  g.textBaseline = 'alphabetic'
  g.fillText(msg,x,y)
}
function tint(g, w, h, fill) {
  g.fillStyle=fill
  g.fillRect(0,0,w,h)
}
function light(g, x, y, radius, hex, opacity) {
  const beam = g.createRadialGradient(x,y,0,x,y,radius)
  beam.addColorStop(0,hex)
  beam.addColorStop(1,hex + '00')
  g.save()
  g.globalAlpha = opacity
  g.fillStyle = beam
  g.fillRect(x-radius,y-radius,radius*2,radius*2)
  g.restore()
}
function object(g, img, cx, y, width, up=0, rim=false) {
  const visible = width*(1109/1254)
  const floor = (img, factor, delta) => {
    const w = visible*factor
    px(g, img, cx-w/2, y+delta-w*(img.height/img.width)/2, w)
  }
  if (rim) floor(a.rim, 1.22, visible*.034)
  floor(up ? a.hover : a.contact, up ? 1.40 : 1.16, 0)
  px(g, img, cx-width*625/1254, y-up-width*1120/1254, width)
}
// Both proofs use identical objects, camera crop, anchors and label pixels.
// Night changes only the environment layers. There is no 3D re-lighting.
function windowProof(night) {
  const w=1170, h=720, top=525, base=top+90
  return surface(w,h,g=>{
    g.drawImage(a.stage,60,523,1134,560,0,0,w,578)
    if (night) {
      const glaze=g.createLinearGradient(0,0,0,top)
      glaze.addColorStop(0,'#181d48e0')
      glaze.addColorStop(.59,'#263159c1')
      glaze.addColorStop(1,'#20243dbe')
      tint(g,w,top,glaze)
      // Soft pools on the windows of the distant buildings.
      for (const [x,y,r] of [[115,188,28],[222,215,22],[365,152,18],[687,166,25],[754,174,25],[966,146,23],[1022,90,20]]) {
        light(g,x,y,r*2.4,'#ffbc62',.20)
        light(g,x,y,r,'#ffcf81',.68)
        light(g,x,y,r*.54,'#fff9b2',.94)
      }
      light(g,0,45,345,'#ffb867',.43)
      light(g,1020,500,275,'#ffc88c',.13)
    } else {
      light(g,65,60,435,'#fff6c5',.36)
    }
    px(g,a.vignette,0,0,w,top)
    // Raised desk. Shade behind the front art; leave the labels unfiltered.
    px(g,a.dog,205,18,608)
    g.save()
    g.translate(0,top)
    px(g,a.counter,0,0,w)
    if(night) {
      const shade=g.createLinearGradient(0,0,w,0)
      shade.addColorStop(0,'#ab542221')
      shade.addColorStop(.5,'#a65b2c38')
      shade.addColorStop(1,'#42304672')
      tint(g,w,h-top,shade)
      light(g,153,63,485,'#ffcf78',.34)
    }
    g.restore()
    object(g,a.code,214,base,340,0,night)
    object(g,a.east,936,base,340,0,night)
  })
}
const materials = [
  ['哑光软陶','dog',196,184,132,86],
  ['薄荷包边','shelf',43,18,172,112],
  ['浅木层板','shelf',606,351,168,110],
  ['纸箱折边','blank',75,152,423,274],
  ['封箱胶带','blank',395,53,486,315],
  ['面单贴纸','east',223,396,310,202]
]
function board() {
  return surface(1440,1440,g=>{
    tint(g,1440,1440,'#fff8ec')
    text(g,'驿站不慌    /    B01     ·     BASE-01     12     13',54,53,23,green,700)
    text(g,'台面、材质与光影',50,123,53,ink,800)
    text(g,'左上前方主光     /     右下柔影',1030,118,25,muted,500)
    const w=654,h=402
    for (let i=0;i<2;i++) {
      const x=52+682*i
      clip(g,x,160,w,h,33,()=>px(g,i?a.night:a.day,x,160,w,h))
      text(g,i?'夜灯  ·  暖光工作台':'日光  ·  社区街景',x+4,615,31,ink,800)
      text(g,i?'只压暗远景和台面，面单与箱体保持原色。':'看帽檐、胶带和箱角上的柔光，投影向右下散开。',x+4,658,24,muted)
    }
    for (let i=0;i<materials.length;i++) {
      const [name,key,sx,sy,sw,sh] = materials[i]
      const x=52+i*226
      clip(g,x,705,206,134,21,()=>{
        g.fillStyle='#f7e6ce'
        g.fillRect(x,705,206,134)
        g.drawImage(a[key],sx,sy,sw,sh,x,705,206,134)
      })
      text(g,name,x+3,878,25,ink,700)
    }
    text(g,'同一落点的四种状态',53,964,32,ink,800)
    text(g,'接触影和悬浮影择一使用',1100,962,22,muted)
    const captions=['贴地','抬起','贴地与脚边高光','悬浮与脚边高光']
    for(let i=0;i<4;i++) {
      const x=52+339*i
      clip(g,x,993,319,215,21,()=>{
        g.fillStyle=i<2?'#f4dcb6':'#334955'
        g.fillRect(x,993,319,215)
        object(g,a.east,x+159,1164,147,i%2?38:0,i>=2)
      })
      text(g,captions[i],x+2,1253,25,ink,700)
    }
    clip(g,52,1290,1336,74,12,()=>{
      for(let x=52;x<1388;x+=446) px(g,a.counter,x,1290,446,74)
    })
    text(g,'连续三段浅木台面   ·   同一张纹理横向重复，前沿独立拆分。',54,1407,23,muted)
  })
}
function small() {
  const w=360, h=384, pad=16
  return surface(2*w+pad,h,g=>{
    tint(g,2*w+pad,h,'#fff8ec')
    for(let side=0;side<=1;side++) {
      const x=(w+pad)*side
      px(g,side?a.night:a.day,x,0,w,222)
      g.fillStyle = side?'#334955':'#f4dcb6'
      g.fillRect(x,234,w,106)
      for(const [index,size] of [36,39,43].entries()) {
        const left=x+120*index
        for(const up of [0,15]){
          const cx=left+(up?88:32)
          object(g,a.micro,cx,312,size,up,side)
          const t=size/396
          const top=312-up-size*1120/1254
          const tx=cx+(198-396*625/1254)*t
          const ty=top+235*t
          g.save()
          g.font='700 '+(179*t)+'px "Microsoft YaHei","Noto Sans SC",sans-serif'
          const m=g.measureText('东')
          text(g,'东',tx-m.width/2,ty+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,179*t,ink,700)
          g.restore()
        }
        text(g,size+' px',left+40,366,15,ink,600)
      }
    }
  })
}
async function main(){
  const inputs={
    stage:'mobile/source/stage_only.png',dog:'mobile/parts/achai_counter.png',micro:'mobile/parts/box_micro.png',
    shelf:'png/shelf.png',blank:'png/box.png',code:'png/box_barcode.png',east:'proof/box_east.png'
  }
  for(const [key,file] of Object.entries(inputs)) a[key]=await loadImage(path.join(root,file))
  for(const key of names) a[key]=await loadImage(png(key))
  a.day=windowProof(false)
  a.night=windowProof(true)
  save('day',a.day)
  save('night',a.night)
  save('proof',board())
  save('mobile',small())
}
main().catch(e=>{console.error(e);process.exitCode=1})
