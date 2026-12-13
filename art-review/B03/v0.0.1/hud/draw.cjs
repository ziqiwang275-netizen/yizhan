'use strict'
// PLAY-08 · Independent HUD composition. All dimensions are logical pixels.
const path = require('node:path')
const {loadImage} = require('@napi-rs/canvas')
const k = require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const {block, label, rect, ellipse, center, shade, fade, ink, cocoa} = k
const red = '#a52924'
const icons = {}

async function load() {
  icons.rivet = k.im.rivet || await loadImage(path.join(k.base,'png/rivet.png'))
  for (const key of ['clock', 'cup', 'flame']) {
    icons[key] = await loadImage(path.resolve(__dirname, '../../../B02/v0.0.1/tokens/png', key + '.png'))
  }
}

// Use the shared B01 font metrics. Condense only if an exceptional number exceeds its slot.
function text(g, value, x, y, size, max, token = 'heading', color = ink) {
  const s = String(value)
  const [,weight,,step] = k.type[token]
  g.save()
  g.font = weight + ' ' + size + 'px "Noto Sans SC","Microsoft YaHei",sans-serif'
  const width = step ? Array.from(s, ch => /\d/.test(ch) ? step*size : g.measureText(ch).width)
    .reduce((a,b)=>a+b,0) : g.measureText(s).width
  const fit = Math.min(1, max / Math.max(1,width))
  g.translate(x,y)
  g.scale(fit,1)
  label(g,s,0,0,size,token,color,'center',max / fit)
  g.restore()
}

function meter(g, x, y, width, charge, active) {
  rect(g,x,y,width,4.8,2.4,fade(g,y,4.8,'#976242','#dcb78f','#e7c79e'))
  if (charge > 0) {
    const n = Math.min(1,charge)*(width-1.6)
    rect(g,x+.8,y+.5,n,3.7,2,active ? '#98400a' : '#165640')
    rect(g,x+.8,y+.6,n,2.4,1.3,active ? '#f6b32d' : '#40b592')
  }
}
function comboPlate(g, x, y, w, h, n, fraction, flowLeft, danger) {
  const flow = flowLeft>0, tight = flow && danger
  const z = tight ? Math.min(24,h*.41) : Math.min(30,h*.48)
  const flameW = n === 0 || n >= 100 ? 0 : Math.min(w*.312,z*.98)
  const size = n>=100 ? 14 : n>=10 ? 15 : 16
  const left = x + flameW*.23
  const plateWidth = w - flameW*.23
  const cy = y-(tight ? h*.153 : z*.16)
  // At zero the label and empty track sit directly in the main plate.
  // A prop can grant flow even before the first successful placement.
  if (n || flow) {
    shade(g,1.3,1,()=>block(g,left,cy-z/2,plateWidth,z,z/2,'gold',2.0))
    rect(g,left,cy-z/2,plateWidth,z-2,z/2,'#eeaa2e24')
  }
  if (flameW) shade(g,1,1,()=>center(g,icons.flame,x+flameW/2,cy-1,flameW))
  text(g,n ? n+' 连击' : '连击',x+(w+flameW)/2-(flameW ? 1.7 : 0),cy-.7,
    n ? size : 14,w-flameW-7,'heading',n?ink:cocoa)
  if (tight) {
    // The warning occupies the right tag. Keep both boost values together
    // inside the combo column without moving the clock or pause button.
    const baseline=y+h*.235
    meter(g,x+3.5,baseline-2.3,w-51,fraction,true)
    text(g,'×2  '+Math.ceil(flowLeft)+'s',x+w-22,baseline,13.5,41,'multiplier','#693009')
  } else meter(g,x+3.5,cy+z/2+2,w-7,fraction,flow)
}
function slots(g,cx,y,width,h,used,limit,risk) {
  const danger = risk && used>=limit-1
  const labelText = danger ? (used>=limit?'爆仓':'警报') : !risk && used>limit ? '溢出 '+used : '溢出'
  text(g,labelText,cx,y-h*.14,danger?16:14,width-5,'heading',danger?red:ink)
  const gap = limit>3?2.5:4.2
  const side = Math.min(h*.235,13,(width-9-(limit-1)*gap)/limit)
  for(let i=0;i<limit;i++) {
    const r = side*.5, x = cx+(i-(limit-1)/2)*(side+gap), cy = y+h*.165
    const filled = i<used
    ellipse(g,x,cy,r,r,filled&&risk ? '#932c1d' : '#64391e')
    if (!filled) {
      ellipse(g,x,cy,r-1.6,r-1.6,fade(g,cy-r,side,'#c17e4e','#ffe6c7','#ffefd7'))
    } else {
      ellipse(g,x,cy,r-.65,r-.65,risk ?
        fade(g,cy-r,side,'#ffa184','#cd342d','#9d1f22') : '#a96c43')
      rect(g,x-.8,cy-r*.68,1.6,r*.8,.8,'#ffffff')
      ellipse(g,x,cy+r*.49,.85,.85,'#ffffff')
    }
  }
}
function clock(g,x,y,w,h,seconds,daily) {
  const count=Math.max(0,daily?Math.floor(seconds):Math.ceil(seconds))
  if (daily) {
    const mmss=String(Math.floor(count/60)).padStart(2,'0')+':'+String(count%60).padStart(2,'0')
    text(g,'已用时',x+w/2,y-h*.15,12,w-4,'badge',cocoa)
    text(g,mmss,x+w/2,y+h*.14,17,w-3,'timer')
    return
  }
  const urgent = count<=10
  if (urgent) {
    const rh=Math.min(34,h*.66)
    shade(g,1.2,1.2,()=>rect(g,x+2,y-rh/2,w-4,rh,rh/2,red))
  }
  const icon = Math.min(h*.43,w*.325)
  const start=x+(urgent?6:5)
  center(g,icons.clock,start+icon/2,y-1,icon)
  const available=w-2*(start-x)-icon-1
  text(g,count+'s',start+icon+1+available/2,y,19,available,'timer',urgent?'#ffffff':ink)
}
function pauseButton(g, x,y,h) {
  const edge=Math.min(37,h*.65)
  shade(g,2.2,1.4,()=>block(g,x-edge/2,y-edge/2,edge,edge,edge*.39,'jade',3.2))
  center(g,k.im.pause,x,y-.9,edge*.68)
  shade(g,.9,.9,()=>center(g,k.im.pause_cream,x,y-1.5,edge*.62),'#24362694')
}
function tag(g, x, y, w, h, name, bg, color=ink, size=13) {
  const draw = () => {
    if (bg==='warning') rect(g,x-w/2,y,w,h,h*.46,red)
    else block(g,x-w/2,y,w,h,h*.46,bg,Math.min(2.5,h*.10))
  }
  shade(g,1.4,1,draw,'#6d320d43')
  text(g,name,x,y+h*.48,size,w-10,'heading',color)
}
function nameplate(g,cx,y,w,h,caption) {
  shade(g,1.6,1.2,()=>block(g,cx-w/2,y,w,h,h*.44,'mint',2.8))
  const pin=Math.min(7,h*.24)
  for(const dir of [-1,1]) center(g,icons.rivet,cx+dir*(w/2-10),y+h*.45,pin)
  text(g,caption,cx,y+h*.46,h>=27?17:16,w-30)
}

// Identical interval allocation in every mode keeps important values stationary.
function draw(g, opts) {
  const {width:w,y=0,h=94,mode='challenge',level=2,score=0,goal=0,
    combo=0,seconds=0,overflow=0,limit=3,packed=0,flowLeft=0,chain=0,
    tier='悠闲',wave=Math.floor(seconds/30)+1} = opts
  const daily=mode==='daily',relax=mode==='relax'
  const risk=!relax && (daily || level!==1)
  const danger=risk && overflow>=limit-1
  const flow=flowLeft>0
  const charge=flow?flowLeft/7:opts.charge??((combo%12)/12)
  const H=Math.max(48,Math.round(h*.61))
  const zone=[Math.round(w*.246),Math.round(w*.478),Math.round(w*.65),w-54]
  const [a,b,c,d]=zone
  const buttonX=w-29
  const cy=H*.47
  const pause=[buttonX-24,y+Math.round(H/2)-24,48,48]
  g.save()
  g.beginPath()
  g.rect(0,y,w,h)
  g.clip()
  g.translate(0,y)
  shade(g,2.2,2,()=>block(g,4,0,w-8,H,H*.46,'cream',H*.074))
  for(const x of (relax?[a,b,d]:zone)){
    rect(g,x-.65,H*.18,1.3,H*.57,1,'#c8844988')
  }
  const sx=(a+9)/2
  const readout=relax?'轻松分拣':daily?'每日无尽':'目标 '+goal
  const font=String(score).length>=6?19:String(score).length>=5?21:Math.min(25,H*.425)
  text(g,score,sx,cy-H*.12,font,a-15,'score')
  text(g,readout,sx,cy+H*.22,H<52?12:13,a-15,'heading')
  comboPlate(g,a+5,cy,b-a-10,H,combo,charge,flowLeft,danger)
  if (relax) {
    const mid=(b+d)/2
    center(g,icons.cup,mid-38,cy,Math.min(31,H*.59))
    text(g,'不会失败',mid+15,cy-H*.12,16,d-b-48)
    text(g,'不计时',mid+15,cy+H*.19,12,d-b-48,'badge',cocoa)
  } else {
    slots(g,(b+c)/2,cy,c-b,H,overflow,limit,risk)
    clock(g,c,cy,d-c,H,seconds,daily)
  }
  pauseButton(g,buttonX,cy,H)

  const title=daily?'第 '+wave+' 波':relax?'解压 · '+tier:'第 '+level+' 关'
  const bigW=Math.round(w*(relax ? .34 : .28)),lineH=h-H-5
  const top=H+3, midY=top+lineH/2
  nameplate(g,w/2,top,bigW,lineH,title)
  const smallH=Math.min(26,lineH-1)
  const rowY=midY-smallH/2
  const sideW=(w-bigW)/2-14
  const tally=chain>=2?'已打包'+packed+' · '+chain+'连包':'已打包 '+packed
  const leftW=Math.min(sideW,chain>=2?132:Math.max(78,65+String(packed).length*7))
  tag(g,8+leftW/2,rowY,leftW,smallH,tally,'paper',cocoa,chain>=2?14:13)
  if(danger) {
    const msg=overflow>=limit?'已爆仓':'再漏 1 件就爆仓'
    tag(g,w-8-sideW/2,rowY,sideW,smallH,msg,'warning','#fff',w<390?15:16)
  } else if(flow) {
    const badgeW=Math.min(sideW,104)
    tag(g,w-8-badgeW/2,rowY,badgeW,smallH,'狂热 ×2  '+Math.ceil(flowLeft)+'s','gold',ink,13)
  }
  g.restore()
  return {pause}
}
module.exports = {load,draw}
