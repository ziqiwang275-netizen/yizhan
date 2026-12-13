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
function crop(g,id,t,cx,cy,sw,x,y,w,h){
  const o=pick(id),scale=sw<90?5:3,sh=sw*h/w
  const {c}=frame(o,id,t,false,scale)
  const left=Math.max(0,Math.min(o.W-sw,cx-sw/2))
  cut(g,c,left*scale,(cy-sh/2)*scale,sw*scale,sh*scale,x,y,w,h)
  detail.push({id,t,from:[left,cy-sh/2,sw,sh].map(n=>+n.toFixed(2))})
}
function overview(){
  const w=1266,h=858,m=24,cell=390,step=414
  const {c,g}=plate(w,h)
  const heading=(num,title,note,y)=>{
    write(g,'第 '+num+' 关',m,y,23,gold)
    write(g,title,141,y,27)
    write(g,note,w-m,y,17,muted,'right')
    rect(g,m,y+28,w-2*m,1,0,edge)
  }
  heading(3,'大件上架','同样的双捆带，三种占位结果',36)
  const x0=m,x1=x0+step,x2=x1+step
  const first=fx.timing('large'),last=fx.timing('last'),small=fx.timing('shrink')
  const west=pick('large').layout.cells[1][0],cx=west[0]+west[2]/2
  for(const [i,a,b] of [[0,'常规大件','双捆带，占两格'],[1,'只剩一格','收拢后立即打包'],[2,'打包台缩格','绿色扣，占一格']]){
    const x=m+step*i
    const A=write(g,a,x,94,21,mint),B=write(g,b,x+cell,94,17,muted,'right')
    assert(A+B+18<cell)
  }
  crop(g,'large',first.land+720,cx,558,178,x0,119,cell,292)
  crop(g,'last',last.land+30,82,495,164,x1,119,190,292)
  crop(g,'last',last.land+300,82,495,164,x1+200,119,190,292)
  crop(g,'shrink',small.land+720,cx,558,178,x2,119,cell,292)
  const scan=fx.timing('scan'),l=pick('scan').lanes[0]
  heading(14,'遮挡件扫码','点按后继续走带，显形后才提示去向',459)
  const rows=[
    ['scan',scan.tap-350,'问号面单','点按前','不显示区名和分区色'],
    ['scan',scan.tap+255,'扫描中','255 ms','光条沿着移动的面单扫过'],
    ['scan',scan.ready+130,'揭开面单','600 ms 后','出现西区字样，再拖到货架'],
    ['auto',300,'自动显形','直接可见','省去点按和扫描动画']
  ]
  for(const [i,[id,t,a,b,note]]of rows.entries()){
    const x=m+i*310,W=288
    const A=write(g,a,x,518,21,mint),B=write(g,b,x+W,518,16,muted,'right')
    assert(A+B+15<W)
    const dt=id==='auto'?0:Math.max(0,Math.min(600,t-scan.tap))
    const center=pick(id).W*(.795-940/1080*dt/1000/l.seconds)
    crop(g,id,t,center,l.cy-.5,57.5,x,545,W,222)
    write(g,note,x,797,17,ink,'left',W)
  }
  rect(g,m,h-38,w-m*2,1,0,edge)
  write(g,'驿站不慌    /    B05    ·    大件与遮挡件',m,h-18,15,muted)
  write(g,'390 × 845    /    局部放大',w-m,h-18,15,muted,'right')
  png('proofs/overview',c)
  return {width:w,height:h,crops:detail}
}
function phones(id){
  const t=id==='large'?145:440
  const a=layouts[fx.family(id)],m=20
  const w=m+a.reduce((n,o)=>n+o.W+m,0),h=120+Math.max(...a.map(o=>o.H))
  const {c,g}=plate(w,h)
  write(g,'驿站不慌    /    '+(id==='large'?'把大件拖到西区':'点击问号包裹扫码'),m,30,23)
  write(g,(id==='large'?'第 3 关    ·    双格落点':'第 14 关    ·    点按提示')+'    /    '+t+' ms    /    1×',w-m,30,16,muted,'right')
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
function film(){
  const width=1290,height=1000,top=90,margin=30,stride=420
  const {c,g}=plate(width,height)
  const scan=fx.timing('scan'),scanAt=Math.ceil(fx.timing('large').duration/1000*fps)
  const duration=1000*scanAt/fps+scan.duration
  const cols=['large','last','shrink','scan','auto']
  const layers=Object.fromEntries(cols.map(id=>{
    const o=pick(id)
    assert.deepEqual([o.W,o.H],[390,845])
    return [id,{o,c:createCanvas(o.W*2,o.H*2),when:fx.timing(id)}]
  }))
  function draw(id,i,t,title,caption){
    const {o,c,when}=layers[id],x=margin+i*stride
    layers[id].pose=frame(o,id,Math.min(when.duration,t),false,2,c)
    write(g,title,x,45,25,ink,'left',390)
    g.drawImage(c,x,top,o.W,o.H)
    write(g,caption,x+o.W/2,967,20,mint,'center',380)
  }
  function closeup(id,sourceY,sw,centerX,top,h){
    const {c,o}=layers[id],sh=sw*h/390
    const left=Math.max(0,Math.min(o.W-sw,centerX-sw/2))
    cut(g,c,left*2,(sourceY-sh/2)*2,sw*2,sh*2,870,top,390,h)
  }
  return {width,height,duration,scanAt,paint(t){
    rect(g,0,0,width,height,0,paper)
    if(Math.round(t*fps/1000)<scanAt){
      draw('large',0,t,'第 3 关    /    常规大件','双捆带，放下占两格')
      draw('last',1,t,'只剩一格','收拢进最后一格，立即打包')
      draw('shrink',2,t,'打包台缩格','绿色扣，放下占一格')
    }else{
      t-=1000*scanAt/fps
      const active=t>=scan.tap&&t<scan.ready
      const hint=t<scan.tap?'点问号包裹扫码':active?'光条跟随包裹移动':t<scan.start?'显形后再拖到西区':t<scan.land?'把包裹拖到西区':'西区已上架'
      draw('scan',0,t,'第 14 关    /    点击扫码',hint)
      draw('auto',1,t,'自动显形','直接显示面单，可立即拖动')
      write(g,'面单细节',870,45,25)
      write(g,'原速    /    局部放大',1260,45,17,muted,'right')
      for(const [id,y] of [['scan',90],['auto',530]]){
        const {o,pose}=layers[id]
        const {settled,cell,held,box}=pose
        const p=settled?{x:cell[0]+cell[2]/2,y:cell[1]+cell[3]-o.layout.boxW*.4455-1}:held||box
        closeup(id,p.y,137,p.x,y,320)
        write(g,id==='scan'?'点击扫码    /    '+(active?'扫描中':t<scan.tap?'待点按':settled?'已上架':'已显形'):'自动显形    /    '+(settled?'已上架':'无需点按'),870,y+39+320,21,mint)
      }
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
  // Bound the error on a decoded review frame, including text and the magnified label.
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
  const ref={i:plan.scanAt+Math.round(1.08*fps)}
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
  const data={overview:overview(),large:phones('large'),scan:phones('scan')}
  for(const [name,{width,height}] of Object.entries(data)){
    const img=await loadImage(src('proofs/'+name+'.png'))
    assert.deepEqual([img.width,img.height],[width,height])
    console.log(name+'.png',width,height)
  }
  if(process.argv.includes('--stills'))return
  const plan=film()
  const compare=await encode('compare',plan)
  data.compare={...compare,firstScanFrame:plan.scanAt}
  out('proofs/checks.json',JSON.stringify(data,null,2)+'\n')
}
module.exports={overview,phones,film}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
