// Rebuild only the small rig. The original art sources are read-only.
'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {createCanvas,loadImage}=require('@napi-rs/canvas'),Zip=require('jszip')
const dir=path.resolve(__dirname,'..')
const parts=path.join(dir,'parts')
const make=(w,h,fn)=>{
  const a=createCanvas(w,h),g=a.getContext('2d')
  g.imageSmoothingQuality='high'
  if(fn)fn(g)
  return a
}
const cut=(g,fn)=>{g.beginPath();fn(g);g.closePath();g.clip()}
function save(name,a){
  const c=make(Math.round(a.width*.5),Math.round(a.height*.5),g=>g.drawImage(a,0,0,Math.round(a.width*.5),Math.round(a.height*.5)))
  fs.writeFileSync(path.join(parts,name+'.png'),c.toBuffer('image/png'))
}
// Shoulder height and contact are inherited from PLAY-10. Only the cuffs and
// upper forearms ride the shoulders. The wrists are separate contact pieces.
async function jacket(){
  const zip=await Zip.loadAsync(fs.readFileSync(path.resolve(dir,'../../../B01/v0.0.1/source/base_09_achai.ora')),{checkCRC32:true})
  const body=make(1254,890),g=body.getContext('2d')
  for(const [i,x,y] of [[0,317,613],[4,855,722],[5,299,726]]){
    const im=await loadImage(await zip.file('data/layer'+i+'.png').async('nodebuffer'))
    g.drawImage(im,x,y)
  }
  const src=g.getImageData(0,0,1254,890).data
  const c=make(680,282),p=c.getContext('2d'),pixels=p.createImageData(680,282)
  for(let x=0;x<680;x++){
    const lift=68*Math.exp(-(((x+312-801)/154)**2))
    for(let y=0;y<282;y++){
      const v=y+538
      const fy=v+lift*Math.max(0,Math.min(1,(712-v)/(92+lift)))
      const j=Math.floor(fy),k=fy-j,i=(j*1254+x+312)*4
      for(let z=0;z<4;z++)pixels.data[(y*680+x)*4+z]=src[i+z]*(1-k)+src[i+5016+z]*k
    }
  }
  for(let x=109;x<537;x++){
    const len=Math.floor(Math.max(0,Math.min(39,x-109,537-x)))
    let y=0
    while(y<281&&pixels.data[(y*680+x)*4+3]<252)y++
    for(let n=1;n<=len&&y>=n;n++){
      const dst=((y-n)*680+x)*4,source=((y+Math.min(6,n))*680+x)*4
      pixels.data.copyWithin(dst,source,source+4)
    }
  }
  p.putImageData(pixels,0,0)
  // Continue the cuff just beyond the cut edge of layer 0. Its back hides the wrist seam.
  const fixed=make(680,282,g=>{
    g.save()
    cut(g,p=>{
      p.moveTo(10,171);p.quadraticCurveTo(11,199,38,209);p.lineTo(109,231)
      p.lineTo(130,165)
    })
    g.drawImage(c,36,157,101,21,7,170,124,53)
    g.restore()
    g.drawImage(c,0,0)
  })
  return fixed
}
function closeMouth(head){
  // Clay fill sampled from the unmarked chin to close the open smile in danger.
  // The contour meets the underside of the two pads. A soft seam sits beneath.
  const c=make(258,210),g=c.getContext('2d')
  g.drawImage(head,213,434,52,100,0,0,258,210)
  const data=g.getImageData(0,0,258,210),rgba=data.data
  for(let y=0;y<210;y++)for(let x=0;x<258;x++){
    const i=(258*y+x)*4
    const edge=Math.min(x,257-x)/24
    const l=Math.max(0,Math.min(1,edge,(209-y)/27))
    const bias=3-x*.018
    for(let j=0;j<3;j++)rgba[i+j]+=bias
    rgba[i+3]*=l
  }
  g.putImageData(data,0,0)
  const shadow=g.createLinearGradient(0,0,0,95)
  shadow.addColorStop(0,'#8e4326e0');shadow.addColorStop(.5,'#b7714b67');shadow.addColorStop(.8,'#d4915700')
  g.globalCompositeOperation='source-atop'
  g.fillStyle=shadow;g.fillRect(0,0,258,110)
  g.globalCompositeOperation='source-over'
  g.lineCap='round';g.lineJoin='round'
  g.beginPath()
  g.moveTo(24,44);g.bezierCurveTo(50,60,94,58,129,32);g.quadraticCurveTo(174,49,209,25)
  g.strokeStyle='#a36946';g.lineWidth=9;g.stroke()
  g.strokeStyle='#5a3524';g.lineWidth=6;g.stroke()
  return make(258,210,g=>{
    cut(g,p=>{p.moveTo(0,34);p.bezierCurveTo(56,57,96,56,129,27);p.quadraticCurveTo(180,46,241,0);p.lineTo(258,0);p.lineTo(258,210);p.lineTo(0,210)})
    g.drawImage(c,0,0)
  })
}
async function build(){
  fs.mkdirSync(parts,{recursive:true})
  const a={}
  for(const key of ['head','ear','paw_l','paw_r','eye_l','torso'])a[key]=await loadImage(path.resolve(dir,'../../../B02/v0.0.1/actor/parts',key+'.png'))
  assert.equal(a.head.width,699)
  save('shirt',await jacket())
  save('face',make(699,629,g=>{
    cut(g,p=>{
      p.moveTo(0,367);p.lineTo(27,342)
      p.bezierCurveTo(50,302,83,256,119,231)
      p.quadraticCurveTo(118,213,143,201)
      p.quadraticCurveTo(150,128,186,82)
      p.lineTo(193,0);p.lineTo(699,0);p.lineTo(699,541)
      p.bezierCurveTo(532,614,342,625,186,603)
      p.lineTo(0,576)
    })
    g.drawImage(a.head,0,0)
  }))
  save('ear_l',make(205,356,g=>{
    // Extend the root under the cap so raising the ear never separates it from the temple.
    g.save()
    cut(g,p=>{
      p.moveTo(17,218);p.quadraticCurveTo(18,302,57,356)
      p.lineTo(183,356);p.lineTo(201,127)
      p.lineTo(186,94);p.lineTo(164,92);p.lineTo(102,122)
    })
    g.drawImage(a.head,19,153,31,74,13,91,192,265)
    g.restore()
    cut(g,p=>{
      p.moveTo(0,0);p.lineTo(193,0);p.lineTo(174,97)
      p.quadraticCurveTo(147,128,142,197)
      p.quadraticCurveTo(92,224,33,306)
      p.lineTo(0,302)
    })
    g.drawImage(a.head,0,0)
  }))
  save('ear_r',make(235,285,g=>{
    cut(g,p=>{
      p.moveTo(0,0);p.lineTo(235,0);p.lineTo(235,239)
      p.lineTo(216,250);p.lineTo(178,245);p.quadraticCurveTo(130,186,0,176)
    })
    g.drawImage(a.ear,0,0)
  }))
  save('eye',a.eye_l)
  save('muzzle',closeMouth(a.head))
  save('tail',make(150,218,g=>{
    cut(g,p=>{p.moveTo(0,0);p.lineTo(114,0);p.lineTo(150,95);p.lineTo(150,218);p.lineTo(0,218)})
    g.drawImage(a.torso,0,-151)
  }))
  for(const side of ['l','r']){
    const left=side==='l'
    save('paw_'+side,make(158,140,g=>{
      g.translate(0,-100)
      cut(g,p=>{
        if(left){p.moveTo(9,166);p.bezierCurveTo(23,106,131,82,153,158);p.lineTo(156,158)}
        else{p.moveTo(20,148);p.bezierCurveTo(38,104,130,87,147,154)}
        p.lineTo(157,242);p.lineTo(0,242);p.lineTo(0,166)
      })
      g.drawImage(a['paw_'+side],0,0)
    }))
  }
}
build().catch(e=>{console.error(e);process.exitCode=1})
