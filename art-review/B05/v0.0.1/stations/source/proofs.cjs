'use strict'
// Art plates, cropped detail and synchronized motion from the same local renderer.
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {load,frame,layouts,fx,src,out,png}=require('./render.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const folder=src('proofs'),fps=60
const paper='#14312c',ink='#fafffc',mint='#93eccb',muted='#b5d4c8',gold='#ffe399',edge='#41675c'
const write=(g,text,x,y,size,col=ink,side='left',max=Infinity)=>
  label(g,text,x,y,size,size>17?'heading':'body',col,side,max)
const pick=(id,i=1)=>layouts[fx.family(id)][i]
const detail=[]
function plate(w,h){
  const c=createCanvas(w,h),g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  rect(g,0,0,w,h,0,paper)
  return {c,g}
}
function cut(g,c,x,y,w,h,dx,dy,dw,dh){
  assert(x>=0&&y>=0&&x+w<=c.width+.1&&y+h<=c.height+.1)
  assert(dx>=0&&dy>=0&&dx+dw<=g.canvas.width&&dy+dh<=g.canvas.height)
  assert(Math.abs(w/h-dw/dh)<.001,'crop aspect ratio')
  g.drawImage(c,x,y,w,h,dx,dy,dw,dh)
}
function overview(){
  const w=1490,h=1028,margin=25,stride=365,width=345,height=148
  const {c,g}=plate(w,h)
  write(g,'驿站不慌    /    特殊件处理',margin,40,29)
  write(g,'B05    ·    390 × 845    /    局部放大',w-margin,40,18,muted,'right')
  const groups=[
    ['第 24 关','超重件','先称重，再转到对应货架',[
      ['weigh',1970,'磅秤','称重中','称重需要 800 毫秒'],
      ['lock',2880,'磅秤','目标列还在锁定','面单已显形，包裹留在秤上'],
      ['busy',1930,'磅秤','磅秤被占用','保留上一件，退回新件'],
      ['need',1930,'提示','直接拖上货架','提示先称重，箱体回带']
    ]],
    ['第 33 关','急件','拖起后继续读秒，停带时冻结',[
      ['rush',220,'急件','双短翼和闪电','秒牌置于箱顶外侧'],
      ['delay',1920,'急件','停带中','剩余 1.65 秒，显示 2s'],
      ['delay',2280,'急件','进入临界','读数仍是 2s，露出双刻线'],
      ['delay',3800,'提示','手中超时','收回拖影，扣 50 分并记一次溢出']
    ]],
    ['第 42 关','退货件','紫色退货袋送往右侧异常箱',[
      ['returns',140,'退货袋','识别退货袋','沿着回转箭头找异常箱'],
      ['returns',1660,'异常箱','退货入筐','退货袋滑入，箱盖合拢'],
      ['returns',1900,'异常箱','接收完成','计数加一，得 10 分'],
      ['reject',1900,'异常箱','普通件被拒','说明只收退货，计数不变']
    ]]
  ]
  for(const [i,[number,title,summary,items]] of groups.entries()){
    const y=85+i*315
    rect(g,margin,y-14,w-2*margin,1,0,edge)
    write(g,number,margin,y+23,21,gold)
    write(g,title,139,y+23,25)
    write(g,summary,w-margin,y+23,18,muted,'right')
    for(const [j,[id,t,focus,heading,note]] of items.entries()){
      const x=margin+j*stride
      const A=write(g,heading,x,y+66,20,mint)
      const B=write(g,(t/1000).toFixed(2)+' 秒',x+width,y+66,16,muted,'right')
      assert(A+B+15<width)
      const o=pick(id),scale=3,f=frame(o,id,t,false,scale)
      const [rx,ry,rw,rh]=focus==='异常箱'?o.bin:o.scale
      let cx=focus==='提示'?o.W*.739:rx+rw/2,cy=ry+rh/2-5,sw=176
      if(focus==='异常箱'){cy=667.25;sw=204}
      if(focus==='急件'){
        const hero=f.held||f.box
        const top=f.clock.badge[1]
        cx=hero.x;cy=(top+hero.y+hero.h/2)/2-(id==='rush'?6:0)
        sw=188
      }
      if(focus==='退货袋'){cx=f.box.x;cy=f.box.y-10.5;sw=146}
      const sh=sw*height/width
      const left=Math.max(0,Math.min(o.W-sw,cx-sw/2))
      cut(g,f.c,left*scale,(cy-sh/2)*scale,sw*scale,sh*scale,x,y+91,width,height)
      write(g,note,x,y+272,17,ink,'left',width)
      detail.push({id,t,phase:f.phase,score:f.score,combo:f.combo,overflow:f.overflow})
    }
  }
  png('proofs/overview',c)
  return {width:w,height:h,crops:detail}
}
function phones(id){
  const [title,sub,t]={
    weigh:['超重件放到磅秤','第 24 关    ·    左下磅秤',200],
    rush:['急件拖到食品货架','第 33 关    ·    读秒与双短翼',150],
    returns:['退货件放进异常箱','第 42 关    ·    右下异常箱',200]
  }[id]
  const a=layouts[fx.family(id)],m=20
  const w=m+a.reduce((n,o)=>n+o.W+m,0),h=120+Math.max(...a.map(o=>o.H))
  const {c,g}=plate(w,h)
  write(g,'驿站不慌    /    '+title,m,30,23)
  write(g,sub+'    /    '+t+' ms    /    1×',w-m,30,16,muted,'right')
  rect(g,m,55,w-2*m,1,0,edge)
  const screens=[]
  g.imageSmoothingEnabled=false
  let x=m
  for(const [i,o] of a.entries()){
    const {c:screen}=frame(o,id,t)
    assert.deepEqual([screen.width,screen.height],[o.W,o.H])
    const A=write(g,['短屏','基准屏','宽屏','长屏'][i],x,79,18,mint)
    const B=write(g,o.W+' × '+o.H,x+o.W,79,15,muted,'right')
    assert(A+B+15<o.W&&x+o.W<=w-m&&100+o.H<=h-m)
    g.drawImage(screen,x,100)
    const raw=screen.getContext('2d').getImageData(0,0,o.W,o.H).data
    assert.equal(Buffer.compare(Buffer.from(raw),Buffer.from(g.getImageData(x,100,o.W,o.H).data)),0,id+' must stay 1:1')
    screens.push({width:o.W,height:o.H,x,y:100})
    x+=o.W+m
  }
  assert.equal(x,w)
  png('proofs/'+id,c)
  return {width:w,height:h,t,screens}
}
const titles={
  weigh:'第 24 关    /    称重',lock:'称重后等解锁',busy:'磅秤被占用',need:'误投货架',
  rush:'第 33 关    /    急件',delay:'停带与超时',returns:'第 42 关    /    退货件',reject:'普通件投错'
}
function caption(id,t,f){
  if(id==='delay'){
    if(f.expired)return '扣 50 分，断连，溢出加一'
    if(f.stopped)return '停带中，急件读秒冻结'
    if(f.clock.critical)return '剩余不足 35%，秒牌转红'
    return f.held?'拖起后继续读秒':'这件还剩 2 秒'
  }
  if(!f.after)return {
    weigh:'超重件放到左下磅秤',lock:'目标列已锁，仍可先称重',busy:'秤上还有上一件',need:'未称重就拖到货架',
    rush:'留意箱顶外侧的读秒',returns:'退货袋拖进右侧异常箱',reject:'普通件拖到异常箱'
  }[id]
  if(f.phase==='weighing')return '磅秤称重中'
  if(f.phase==='locked')return '面单显形，在秤上等待解锁'
  if(f.phase==='flying')return '称重结束，转到食品区'
  return {
    weigh:'食品区已上架',lock:'解锁后自动上架',busy:'退回新件，原来的包裹留在秤上',
    need:'退回传送带，先称重',rush:'急件送达，得 '+f.points+' 分',
    returns:'异常箱收下 1 件，得 10 分',reject:'只收退货，普通件回到带上'
  }[id]
}
function film(){
  const width=1920,height=1080,top=90,margin=40,stride=470
  const {c,g}=plate(width,height)
  const groups=[['weigh','lock','busy','need'],['rush','delay','returns','reject']]
  const panels=groups.map(ids=>ids.map(id=>({id,duration:fx.timing(id).duration})))
  const frames=panels.map(row=>Math.ceil(Math.max(...row.map(q=>q.duration))*fps/1000))
  const switchAt=frames[0],duration=(frames[0]+frames[1])*1000/fps
  const layers=groups[0].map(()=>createCanvas(860,1864))
  return {width,height,duration,switchAt,panels,paint(ms){
    const i=Math.round(ms*fps/1000),page=i<switchAt?0:1
    const t=ms-(page?switchAt*1000/fps:0)
    for(const [idx,{id,duration}] of panels[page].entries()){
      if(t>=duration+1000/fps)continue
      const x=margin+idx*stride,o=pick(id,2),at=Math.min(t,duration)
      assert.deepEqual([o.W,o.H],[430,932])
      rect(g,x,0,o.W,height,0,paper)
      const pose=frame(o,id,at,false,2,layers[idx])
      write(g,titles[id],x,45,27,ink,'left',430)
      g.drawImage(pose.c,x,top,o.W,o.H)
      write(g,caption(id,at,pose),x+o.W/2,1050,21,mint,'center',o.W-8)
    }
    return c
  }}
}
function verify(file,width,height,count,ref) {
  const exec=(cmd,args)=>execFileSync(cmd,args,{windowsHide:true,maxBuffer:width*height*5})
  const data=JSON.parse(exec('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file]))
  assert.equal(data.streams.length,1)
  const [s]=data.streams
  assert.deepEqual([s.width,s.height,s.codec_name,s.pix_fmt,s.avg_frame_rate,Number(s.nb_read_frames)],
    [width,height,'h264','yuv420p',fps+'/1',count])
  assert(Math.abs(Number(s.duration)-count/fps)<.0001)
  const rgba=exec('ffmpeg',['-v','error','-ss',String(ref.i/fps),'-i',file,'-frames:v','1',
    '-pix_fmt','rgba','-f','rawvideo','pipe:1'])
  assert.equal(rgba.length,width*height*4)
  // Bound the error on a decoded review frame, including text and the critical clock.
  let yError=0
  for(let i=0;i<rgba.length;i+=4)yError+=Math.abs(.2126*(rgba[i]-ref.data[i])+
    .7152*(rgba[i+1]-ref.data[i+1])+.0722*(rgba[i+2]-ref.data[i+2]))
  const mae=yError/(width*height)
  assert(mae<4,'decoded frame luminance mismatch '+mae)
  return {width,height,fps,frames:count,seconds:Number(s.duration),bytes:fs.statSync(file).size,
    codec:s.codec_name,pixelFormat:s.pix_fmt,decodedFrame:ref.i,lumaMAE:Number(mae.toFixed(3))}
}

async function encode(name,plan) {
  const {width,height,duration,paint}=plan
  const file=path.join(folder,name+'.mp4')
  const count=Math.ceil(duration*fps/1000)
  // The mailer is inside the receiving bin 130 ms after release.
  const ref={i:plan.switchAt+Math.round(1.75*fps)}
  const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba',
    '-s',width+'x'+height,'-r',String(fps),'-i','pipe:0','-an',
    '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-c:v','libx264','-crf','15','-preset','fast','-threads','4',
    '-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(proc,'close')
  let pipeError
  proc.stdin.on('error',e=>{pipeError=e})
  try {
    for(let i=0;i<count;i++) {
      const c=paint(i*1000/fps)
      const bytes=Buffer.from(c.data())
      if(i===ref.i)ref.data=bytes
      if(pipeError)throw pipeError
      if(!proc.stdin.write(bytes))await once(proc.stdin,'drain')
    }
  } finally {
    proc.stdin.end()
  }
  const [code]=await done
  if(pipeError)throw pipeError
  assert.equal(code,0)
  const result=verify(file,width,height,count,ref)
  console.log(name+'.mp4',result)
  return result
}


async function main(){
  fs.mkdirSync(folder,{recursive:true})
  await load()
  const data={overview:overview(),weigh:phones('weigh'),rush:phones('rush'),returns:phones('returns')}
  for(const [name,{width,height}] of Object.entries(data)){
    const img=await loadImage(src('proofs/'+name+'.png'))
    assert.deepEqual([img.width,img.height],[width,height])
    console.log(name+'.png',width,height)
  }
  if(process.argv.includes('--stills'))return
  const plan=film()
  const compare=await encode('compare',plan)
  data.compare={...compare,secondSectionFrame:plan.switchAt,panels:plan.panels}
  out('proofs/checks.json',JSON.stringify(data,null,2)+'\n')
}
module.exports={overview,phones,film}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
