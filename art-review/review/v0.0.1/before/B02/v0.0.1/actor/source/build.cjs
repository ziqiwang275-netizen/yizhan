// Build only the independent HOME-07 and HOME-13 review materials.
const fs=require('node:fs'), path=require('node:path')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const assert=require('node:assert/strict')
const zip=require('jszip')
const api=require('../idle.js')
const dir=path.resolve(__dirname,'..')
const base=path.resolve(dir,'../../../B01/v0.0.1')
function view(w,h,cb) {
  const c=createCanvas(w,h)
  const g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  if(cb) cb(g)
  return c
}
function write(file,c) {
  fs.writeFileSync(path.join(dir,file),c.toBuffer('image/png'))
}
function mask(g,fn) { g.beginPath(); fn(g); g.closePath(); g.clip() }
function crop(src,x,y,w,h) {
  return view(w,h,g=>{ g.imageSmoothingEnabled=false;g.drawImage(src,-x,-y) })
}
async function assemble(){
  const archive=await zip.loadAsync(fs.readFileSync(path.join(base,'source/base_09_achai.ora')),{checkCRC32:true})
  const xml=await archive.file('stack.xml').async('string')
  const layers=[]
  for(const [,name,file,n,x,y] of xml.matchAll(/<layer name="([^"]*)" src="(data\/layer(\d+).png)" x="(\d+)" y="(\d+)"/g)) {
    layers[n]={name,x:+x,y:+y,image:await loadImage(await archive.file(file).async('nodebuffer'))}
  }
  assert.equal(layers.length,13)
  const render=(start,end)=>view(1254,1254,g=>{
    g.imageSmoothingEnabled=false
    for(let i=start;i<=end;i++){
      const layer=layers[i]
      g.drawImage(layer.image,layer.x,layer.y)
    }
  })
  const parts={}, head=render(6,12), body=render(0,5)
  const box=await loadImage(path.join(base,'png/box_barcode.png'))
  const shadow=await loadImage(path.join(base,'png/parts/box_shadow.png'))
  parts.parcel=view(610,610,g=>g.drawImage(box,0,0,610,610))
  parts.shadow=view(518,55,g=>g.drawImage(shadow,0,0,518,55))
  // The ear tucks behind the cap and cheek. Two overlapping masks hide its root.
  parts.ear=view(235,285,g=>{
    g.translate(-702,-21)
    mask(g,p=>{
      p.moveTo(751,26); p.lineTo(930,26); p.lineTo(930,300)
      p.lineTo(805,241); p.lineTo(720,149); p.lineTo(735,100)
    })
    g.drawImage(head,0,0)
    // Extend the orange ear a little behind the cap during the outward flick.
    g.beginPath()
    g.moveTo(738,99);g.lineTo(742,102)
    g.quadraticCurveTo(764,127,772,159);g.lineTo(739,154);g.lineTo(727,116);g.closePath()
    g.clip()
    g.drawImage(head,757,80,39,51,723,97,53,67)
  })
  // Fill only the small eye sockets with adjacent unmarked clay, keeping the
  // boundary of each cream cheek. Independent iris patches carry the highlights.
  const plate=view(1254,1254,g=>{
    mask(g,p=>{
      p.moveTo(275,21); p.lineTo(687,21); p.lineTo(737,101)
      p.quadraticCurveTo(760,127,771,151)
      p.quadraticCurveTo(861,169,851,208)
      p.quadraticCurveTo(893,239,921,275)
      p.lineTo(1002,350); p.lineTo(1002,667);p.lineTo(275,667)
    })
    g.drawImage(head,0,0)
  })
  const pg=plate.getContext('2d')
  for (const [name,x,y,left] of [['eye_l',540,381,true],['eye_r',786,345,false]]){
    function outline(g, extra){
      if(left){
        g.moveTo(501-extra,380)
        g.bezierCurveTo(507-extra,330-extra,576+extra,332-extra,578+extra,381)
        g.quadraticCurveTo(577+extra,392,573+extra,398)
        g.bezierCurveTo(561,414,549,425,509,411)
        g.quadraticCurveTo(500-extra,396,501-extra,380)
      } else {
        g.moveTo(748-extra,341)
        g.bezierCurveTo(750-extra,294-extra,816+extra,293-extra,822+extra,341)
        g.quadraticCurveTo(824+extra,359,811,375)
        g.bezierCurveTo(799,382,780,382,753,361)
        g.quadraticCurveTo(748-extra,350,748-extra,341)
      }
    }
    parts[name]=view(98,90,g=>{
      g.translate(49-x,45-y)
      mask(g,p=>outline(p,4))
      mask(g,p=>p.ellipse(x,y,left?35:33,left?35.4:33.1,-.14,0,Math.PI*2))
      g.drawImage(head,0,0)
    })
    pg.save()
    mask(pg,p=>outline(p,1))
    if(left) pg.drawImage(head,384,271,110,109,485,321,110,109)
    else pg.drawImage(head,622,226,105,105,735,291,105,105)
    pg.restore()
  }
  parts.head=crop(plate,294,22,699,629)
  // Old cutouts include small slivers of apron and tail. Keep those behind the
  // parcel. Only the clean arm silhouettes and soft paw contact move in front.
  for (const [name,i] of [['paw_l',5],['paw_r',4]]) {
    const layer=layers[i]
    parts[name]=view(layer.image.width,layer.image.height,g=>{
      g.translate(-layer.x,-layer.y)
      mask(g,p=>{
        if(i===5) {
          p.moveTo(303,742); p.lineTo(316,723)
          p.bezierCurveTo(385,729,434,739,458,788)
          p.lineTo(434,849)
          p.bezierCurveTo(467,877,455,919,432,933)
          p.bezierCurveTo(402,978,335,972,313,925)
          p.quadraticCurveTo(302,907,310,879)
          p.lineTo(309,862);p.lineTo(307,810)
        } else {
          p.moveTo(855,786);p.lineTo(928,717);p.lineTo(969,728)
          p.bezierCurveTo(981,760,1015,808,1004,880)
          p.bezierCurveTo(1010,944,924,985,888,932)
          p.bezierCurveTo(861,899,869,875,881,858)
        }
      })
      g.drawImage(layer.image,layer.x,layer.y)
    })
  }
  // The outer shoulders stay behind the parcel. Neck and underarm bridges
  // overlap moving foreground parts by a few master pixels.
  const curl=crop(body,198,741,194,280)
  const curlContext=curl.getContext('2d')
  const fur=curlContext.getImageData(0,0,194,280)
  for(let row=0;row<280;row++) {
    const axis=104+Math.round(24*(.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,(row-220)/44)))))
    for(let col=axis;col<194;col++) {
      let src=4*(194*row+2*axis-1-col)
      const dst=4*(194*row+col)
      if(row>210 && col>126 && fur.data[src+3]<255) {
        src=4*(194*Math.min(row,247)+103-(col%19))
      }
      fur.data.copyWithin(dst,src,src+4)
    }
  }
  curlContext.putImageData(fur,0,0)
  const torso=view(812,460,g=>{
    g.translate(-198,-570)
    // Reconstruct the curl behind the moving paw. The far edge stays behind the arm.
    g.save()
    mask(g,p=>{
      p.moveTo(197,741);p.lineTo(389,741);p.lineTo(390,963)
      p.quadraticCurveTo(362,1014,304,1006);p.lineTo(197,1010)
    })
    g.drawImage(curl,198,741)
    g.restore()
    g.save()
    mask(g,p=>{
      p.moveTo(303,610);p.lineTo(975,610)
      p.lineTo(975,711);p.lineTo(944,740);p.lineTo(917,842)
      p.lineTo(881,921);p.lineTo(841,963);p.lineTo(792,1010)
      p.lineTo(460,1010);p.lineTo(408,955);p.lineTo(371,885)
      p.lineTo(340,763);p.lineTo(306,728)
    })
    g.drawImage(body,0,0)
    g.restore()
    // Under the chin, continue the collar up into the covered neck area.
    g.save()
    mask(g,p=>{
      p.moveTo(412,662);p.quadraticCurveTo(440,602,490,589)
      p.lineTo(762,585);p.lineTo(856,647)
    })
    g.drawImage(body,412,641,448,27,412,580,448,80)
    g.restore()
  })
  parts.torso=view(689,390,g=>g.drawImage(torso,0,0,689,390))
  fs.mkdirSync(path.join(dir,'parts'),{recursive:true})
  for(const [key,file] of Object.entries(api.files)){
    assert(Math.max(parts[key].width,parts[key].height)<=700)
    write(file,parts[key])
  }
  const loaded={}
  for(const [key,file] of Object.entries(api.files))loaded[key]=await loadImage(path.join(dir,file))
  const pose=(t)=>view(1000,900,g=>api.draw(g,loaded,0,0,1000,t))
  write('hold.png',pose(0))
}
assemble().catch(e=>{console.error(e);process.exitCode=1})
