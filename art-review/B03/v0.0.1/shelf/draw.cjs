// 驿站不慌 B03 · PLAY-04–07。读取 B01 原稿，无文件写入。所有外部坐标为手机逻辑像素。
const {letter}=require('../../../shared/v0.0.1/clay.cjs')
const path=require('node:path')
const {loadImage}=require('@napi-rs/canvas')
const k=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const {canvas,rect,label:text,center,fade,shade,ink,im,palette}=k
const max=Math.max,min=Math.min
const bound=(lo,v,hi)=>max(lo,min(v,hi))
const ratio=988/1109, letters='东西南北中郊'
const tint=[
  ['#FFA98F','#E47858'],['#8CCFF8','#569BC2'],['#FFDA6B','#DA9028'],
  ['#CAB1F1','#9B71BC'],['#94DBBB','#4DAD81'],['#FFBC85','#DA8050']
]
const ready={}, plates=new Map(), tickets=new Map()
async function load(){
  if(!im.shelf || !im.box || !im.lock)throw Error('B03 货架需先调用 await k.load()')
  ready.foot=await loadImage(path.join(k.root,'png/parts/box_shadow.png'))
  ready.box=canvas(440,392,g=>g.drawImage(im.box,70,132,1109,988,0,0,440,392))
  return {face}
}
// 标签角、下唇和纸面分别绘制。纹理不影响动态字面。
function face(col,w,h,board=false){
  const cache=board?plates:tickets
  const key=[col,w,h].join('_')
  if(cache.has(key))return cache.get(key)
  const light=palette.columns[col], [mid,dark]=tint[col]
  const part=canvas(w,h,g=>{
    const d=h*(board?.089:.04), r=board?min(w*.17,h*.253):h*.142
    rect(g,0,0,w,h,r,fade(g,0,h,light,mid,dark))
    rect(g,0,0,w,h-d,r,fade(g,0,h-d,'#fff4de',light,mid,dark))
    const q=h*.043
    rect(g,q*.67,q,w-q*1.34,h-d-q*1.55,r-q*.7,fade(g,0,h,light,mid,mid))
    if(board){
      const glaze=g.createLinearGradient(0,0,w,h)
      glaze.addColorStop(0,'#fffbd631');glaze.addColorStop(.42,'#fff9e500');glaze.addColorStop(1,'#974f180e')
      rect(g,0,0,w,h-d,r,glaze)
      // 左上柔光边和脚下窄阴影
      g.beginPath();g.moveTo(w*.08,h*.28);g.quadraticCurveTo(w*.1,h*.12,w*.2,h*.12)
      g.strokeStyle='#fff7e243';g.lineWidth=h*.027;g.lineCap='round';g.stroke()
    } else {
      const pad=h*.081
      rect(g,pad,pad,w-2*pad,h-2*pad-d*.57,r*.74,fade(g,0,h,'#fffcf5','#fff7e8','#ffecd6'))
    }
    const pixels=g.getImageData(0,0,w,h)
    let seed=8637
    const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
    for(let j=0;j<pixels.data.length;j+=4){
      const v=(rnd()+rnd()-1)*(board?10:5)
      for(let z=0;z<3;z++)pixels.data[j+z]+=v
    }
    g.putImageData(pixels,0,0)
  })
  if(cache.size>=64)cache.clear()
  cache.set(key,part)
  return part
}
const itemName=t=>/^[东西南北中郊]区$/.test(t)?t[0]:t
function box(g,{cx,cy,w,col=0,label=letters[col],angle=0,shadow=true,symbols=null,item=symbols?.[col],badge=null,progress=null}){
  const h=w*ratio, t=itemName(label||'')
  const tiny=w<50, wide=t.length>1
  const fw=w*(item?.739:wide?(tiny?.867:.792):(tiny?.706:.646)),fh=w*(item?.618:tiny?.565:.511)
  const centerY=w*.106
  g.save()
  if(shadow)center(g,ready.foot,cx,cy+h*.492,w*1.135,w*.114)
  g.translate(cx,cy);g.rotate(angle)
  center(g,ready.box,0,0,w,h)
  const tag=face(col,Math.round(240*fw/fh),240)
  shade(g,w*.015,w*.014,()=>center(g,tag,0,centerY,fw,fh),'#6c2f1078')
  const wordY=centerY-.009*w
  const b=min(fh*.8,fw*.85)
  if(item){
    const s=b/max(item.width,item.height)
    center(g,item,0,wordY,item.width*s,item.height*s)
  } else if(t) {
    const textSize=min(wide?fw*.434:fw*.71,fh*.826)
    if(/^[东西南北中郊]$/.test(t))letter(g,t,0,wordY,textSize,ink)
    else text(g,t,0,wordY,textSize,'zone',ink)
  }
  if(badge)center(g,badge,w*.34,-h*.299,w*.246,w*.246)
  const bar=w*(badge?.56:.8)
  if(progress!=null){
    rect(g,-w*.4,-h*.471,bar,w*.064,w*.032,'#694838')
    if(progress>0)rect(g,-w*.4,-h*.471,bar*min(progress,1),w*.064,w*.032,'#f7d56b')
  }
  g.restore()
  return {w,h,
    // 均以箱体中心为原点，跟随 angle 一起旋转。
    item:[-b/2,wordY-b/2,b,b],badge:[w*.217,-h*.299-w*.123,w*.246,w*.246],
    progress:[-w*.4,-h*.471,bar,w*.064]}
}
// 柜体只在首尾格使用外圈。重复中段沿 B01 原稿层板中心拼接。
// 挂牌后方的窄条来自原柜顶木沿，切口落在同一物理像素线上。
function cabinet(g,x,y,w,h,cols,rows,drawer){
  const q=Math.max(1,Math.hypot(g.getTransform().a,g.getTransform().b))
  const snap=v=>Math.round(v*q)/q
  const step=w/cols, trim=bound(6,step*.137,17)
  const band=bound(26,min(step*.373,h*.134),54)
  // 6 格短屏优先收薄上下框；26 高的列牌保留 16 号字。
  const compact=rows===6?bound(0,(280-h)/26,1):0
  const trimY=bound(6.5,min(h/rows*.158,trim*1.18),19)*(1-compact)+5*compact
  const reserve=h-band-trimY*2-rows*56
  const extra=drawer&&reserve>=24?min(37,reserve):0
  const ih=h-2*trimY-band-extra, row=ih/rows
  const top=y+trimY+band
  const gap=w*12/1040, span=(w-gap*(cols-1))/cols, pitch=span+gap
  const X=Array.from({length:cols+1},(_,i)=>snap(i===0?x:i===cols?x+w:x+i*pitch-gap*.5))
  const Y=Array.from({length:rows+1},(_,j)=>snap(top+j*row))
  const cells=[],targets=[],heads=[]
  for(let i=0;i<cols;i++){
    const sx=i===0?[13,98,507]:i===cols-1?[895,1304,1388]:[507,895]
    const xx=i===0?[X[i],snap(x+trim),X[i+1]]:i===cols-1?[X[i],snap(x+w-trim),X[i+1]]:[X[i],X[i+1]]
    function blit(sy,ey,dy,fy){
      if(fy<=dy)return
      for(let j=1;j<sx.length;j++){
        g.drawImage(im.shelf,sx[j-1],sy,sx[j]-sx[j-1],ey-sy,
          xx[j-1],dy,xx[j]-xx[j-1],fy-dy)
      }
    }
    blit(18,101,snap(y),snap(y+trimY))
    blit(95,104,snap(y+trimY),Y[0])
    const half=step*.04
    const left=i===0?xx[1]:X[i]+half, right=i===cols-1?xx[1]:X[i+1]-half
    heads.push([left,y+trimY-.072*band,right-left,band*.988])
    cells[i]=[]
    for(let j=0;j<rows;j++){
      const [start,end]=j===0?[109,412]:j===rows-1?[704,1005]:[412,704]
      blit(start,end,Y[j],Y[j+1])
      const a=Y[j]+row*(j===0?.013:.045)
      const b=Y[j+1]-row*(j===rows-1?.013:.044)
      cells[i][rows-1-j]=[left,a,right-left,b-a]
    }
    if(extra>0){
      const y0=Y[rows],y1=snap(y+h-trimY),m=(right+left)/2
      blit(230,244,y0,y1)
      rect(g,left,y0+1,right-left,y1-y0-2,4,'#8d4e27')
      k.block(g,left+1,y0+2,right-left-2,y1-y0-4,4,'wood',2,!!im.counter_top)
      rect(g,m-13,y0+extra*.34,26,extra*.21,5,'#884922')
      rect(g,m-12,y0+extra*.42,24,extra*.15,4,'#ab6031')
    }
    blit(1005,1103,snap(y+h-trimY),snap(y+h))
    targets.push([x+i*pitch,y,span,h-extra])
  }
  return {cells,heads,targets,drawer:extra,compact}
}
function ring(g,x,y,w,h,rad,color,line,dash=[]){
  g.save();g.beginPath();g.roundRect(x,y,w,h,rad)
  g.setLineDash(dash);g.lineCap='round';g.lineWidth=line;g.strokeStyle=color;g.stroke();g.restore()
}
function hoverCell(g,[x,y,w,h]){
  const z=min(w,h),cx=x+w/2
  const ow=min(.85*w,h*1.29),oh=h*.55
  const dash=bound(4,z*.111,11),line=bound(1.6,z*.033,3.3)
  const draw=()=>ring(g,cx-ow*.5,y+h*.932-oh,ow,oh,z*.109,'#FFF6A0',line,[dash,dash*.89])
  shade(g,z*.103,0,()=>shade(g,z*.028,0,draw,'#ffd018'),'#ffbd13')
  center(g,im.hover||ready.foot,cx,y+h*.787,min(w*.78,h*1.15),h*.232)
}
function rack(g,{x,y,w,h,cols,rows,labels,symbols=null,counts=[],hover=-1,locked=[],selectable=[],cleared=[],warn=true,drawer=cols===2,capacity=false}){
  g.save()
  const result=cabinet(g,x,y,w,h,cols,rows,drawer),{cells,heads}=result
  const usable=min(...cells.flat().map(([,,cw,ch])=>min(cw*.844,ch*(.934+.035*result.compact)/ratio)))
  const boxW=min(usable,w*(cols>=5?.125:.216))
  result.boxW=boxW
  for(let i=0;i<cols;i++){
    const [hx,hy,hw,hh]=heads[i], tx=hx+hw/2
    const isClear=cleared.includes(i), n=isClear?0:bound(0,counts[i]||0,rows)
    const lock=!isClear&&locked.includes(i), choose=n>0&&selectable.includes(i)
    const active=i===hover&&!lock&&n<rows
    const almost=n===rows-1&&warn&&!lock&&!active&&!choose
    const t=labels?.[i]??letters[i]+'区'
    const tag=face(i,Math.round(hw*4),Math.round(hh*4),true)
    const counter=capacity&&hw>=92
    const useW=hw-(counter?32:0)
    const type=min(hh*.631,useW*.84/t.length,29)
    shade(g,hh*.068,hh*.059,()=>g.drawImage(tag,hx,hy,hw,hh),'#6c2e0c6e')
    if(/^[东西南北中郊]区$/.test(t))letter(g,t,hx+useW/2,hy+hh*.474,type*.98,ink)
    else text(g,t,hx+useW/2,hy+hh*.474,type,'zone',ink)
    if(counter){
      rect(g,hx+hw-36,hy+hh*.455-9,32,18,8,'#fff7e7e6')
      text(g,n+'/'+rows,hx+hw-20,hy+hh*.455,12,'badge')
    }
    if(almost){
      const [sx,sy,sw,sh]=cells[i][n]
      const thickness=min(sw,sh)*.065
      rect(g,sx+1,sy+sh-thickness,sw-2,thickness,thickness/2,fade(g,sy+sh-thickness,thickness,'#ffd16400','#ffea7e','#fffbc6'))
      rect(g,tx-hw*.25,hy+hh*.927,hw*.5,max(1.5,hh*.052),2,'#ffeb93')
    }
    if(active)hoverCell(g,cells[i][n])
    for(let row=0;row<n;row++){
      const [px,py,pw,ph]=cells[i][row]
      box(g,{cx:px+pw/2,cy:py+ph-boxW*ratio*.497,w:boxW,col:i,label:t,symbols})
    }
    if(isClear){
      const [px,py,pw,ph]=cells[i][0]
      const bottom=py+ph
      rect(g,px,bottom-ph*.72,pw,ph*.72,2,fade(g,bottom-ph*.72,ph*.72,'#fff7c500','#fff6b857'))
      for(const [ox,oy,r] of [[.30,.18,.051],[.66,.28,.067],[.51,.42,.034]]){
        g.save();g.translate(px+pw*ox,bottom-ph*oy);g.rotate(.75)
        rect(g,-ph*r,-ph*r,ph*r*2,ph*r*2,ph*r*.38,'#fff5c6');g.restore()
      }
    }
    if(choose){
      const [,,sw,sh]=cells[i][0],sy=cells[i][rows-1][1]
      const height=cells[i][0][1]+sh-sy
      ring(g,hx+1,sy+1,sw-2,height-2,min(7,sw*.12),'#12624f',3.7)
      ring(g,hx+1,sy+1,sw-2,height-2,min(7,sw*.12),'#bcffc9',1.9)
    }
    if(lock){
      const [lx,ly,lw,lh]=cells[i][max(0,n-1)]
      const edge=bound(18,min(lh,lw)*.417,29)
      const cx=lx+lw-edge*.45,cy=ly+edge*.35
      shade(g,1.5,1,()=>k.ellipse(g,cx,cy,edge*.54,edge*.54,'#cbe7fb'),'#692d1260')
      center(g,im.lock,cx,cy,edge*.96)
    }
  }
  g.restore()
  return result
}
module.exports={load,rack,box}
