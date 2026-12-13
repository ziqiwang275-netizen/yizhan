'use strict'

// B05 L4. The local viewer, the four phones and both films use the same renderer.
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {root,out,frame,load,layouts,tracks,createCanvas,png}=require('./render.cjs')
const {rect,label}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const {loadImage}=require('@napi-rs/canvas')
const folder=path.join(root,'proofs')
const fps=60
const ink='#fafffc',mint='#93eccb',muted='#b5d4c8',paper='#14312c'
const write=(g,text,x,y,size,col=ink,side='left',max=Infinity)=>
  label(g,text,x,y,size,size>17?'heading':'body',col,side,max)
const sample=(id,t)=>tracks.clips[id].frames[Math.floor(t/tracks.level.step)]

function phones() {
  const t=1950,margin=20
  const w=margin+layouts.reduce((a,o)=>a+o.W+margin,0)
  const h=120+Math.max(...layouts.map(o=>o.H))
  const c=createCanvas(w,h),g=c.getContext('2d')
  rect(g,0,0,w,h,0,paper)
  write(g,'驿站不慌    /    点击东区货架加固',margin,30,22)
  write(g,'第 4 关    ·    教学第 2 步    /    1.95 秒    /    1×',w-margin,30,16,muted,'right')
  rect(g,margin,55,w-2*margin,1,0,'#42665e')
  const phones=[]
  let x=margin
  for(const [i,o] of layouts.entries()) {
    const {c:screen,s}=frame(o,'teach',t)
    assert(s.locked&&!s.wrapping&&s.tutorial==='tap_shelf')
    assert.deepEqual([s.score,s.packed,s.seconds],[13,0,56.32])
    assert.deepEqual([screen.width,screen.height],[o.W,o.H])
    const a=write(g,['短屏','基准屏','宽屏','长屏'][i],x,79,18,mint)
    const b=write(g,o.W+' × '+o.H,x+o.W,79,15,muted,'right')
    assert(a+b+15<o.W)
    assert(x+o.W<=w-margin&&100+o.H<=h-margin)
    g.drawImage(screen,x,100)
    // No part of the screen is clipped, scaled, tinted or covered by annotations.
    const rgba=screen.getContext('2d').getImageData(0,0,o.W,o.H).data
    assert.deepEqual(g.getImageData(x,100,o.W,o.H).data,rgba)
    phones.push({width:o.W,height:o.H,x,y:100})
    x+=o.W+margin
  }
  assert.equal(x,w)
  png('proofs/phones',c)
  console.log('phones.png',w,h)
  return {width:w,height:h,t,phones}
}

const columns=[
  ['manual','满列手动加固','400 ms'],
  ['flow','狂热加速','200 ms'],
  ['auto','满列自动加固','3.49 秒'],
  ['partial','未满列加固','400 ms']
]

function status(id,f) {
  if(f.packed)return '已发货   ·   '+f.score+' 分'
  if(f.wrapping)return id==='flow'?'加固中   ·   两倍速度':'加固中'
  if(f.locked)return id==='auto'?'已锁定   ·   等待自动加固':'已锁定   ·   点货架加固'
  if(f.zones[1].some(b=>b.kind==='fragile'&&b.wrapped))return '已解锁   ·   留在西区'
  if(f.boxes.some(b=>b.drag))return id==='partial'?'拖到西区':'拖到东区'
  return '拿起易碎件'
}

function comparison() {
  const o=layouts[2]
  assert.deepEqual([o.W,o.H],[430,932])
  const width=1920,height=1080,top=90,gap=40
  const sheet=createCanvas(width,height),g=sheet.getContext('2d')
  rect(g,0,0,width,height,0,paper)
  g.imageSmoothingQuality='high'
  const deck=columns.map(([id,title,timing],i)=>{
    const x=gap+i*(gap+o.W)
    const a=write(g,title,x,45,29)
    const b=write(g,timing,x+o.W,45,24,mint,'right')
    assert(a+b+20<o.W&&x+o.W<=width-gap)
    return {x,id,c:createCanvas(o.W*2,o.H*2),end:tracks.clips[id].duration,final:false}
  })
  const duration=Math.max(...deck.map(item=>item.end))
  return {width,height,duration,paint(t){
    for(const d of deck) {
      // Every column starts together at 1×. Shorter takes hold their last
      // complete state while the automatic rescue is still running.
      if(d.final)continue
      const at=Math.min(t,d.end)
      const {c}=frame(o,d.id,at,false,2,d.c)
      g.drawImage(c,d.x,top,o.W,o.H)
      rect(g,d.x,top+o.H,o.W,height-top-o.H,0,paper)
      write(g,status(d.id,sample(d.id,at)),d.x+o.W/2,1050,23,muted,'center',o.W-10)
      d.final=t>=d.end
    }
    return sheet
  }}
}

function teaching(){
  const o=layouts[1]
  assert.deepEqual([o.W,o.H],[390,845])
  const width=o.W*2,height=o.H*2,c=createCanvas(width,height)
  return {width,height,duration:tracks.clips.teach.duration,
    paint:t=>frame(o,'teach',t,false,2,c).c}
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
  // Bound the error on a decoded review frame, including text and all four HUDs.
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
  const ref={i:name==='teach'?117:177}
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
  const screens=phones()
  const decoded=await loadImage(path.join(folder,'phones.png'))
  assert.deepEqual([decoded.width,decoded.height],[screens.width,screens.height])
  const teach=await encode('teach',teaching())
  const compare=await encode('compare',comparison())
  const panel=columns.map(([id])=>({id,end:tracks.clips[id].duration,width:430,height:932}))
  out('proofs/checks.json',JSON.stringify({screens,teach,compare:{...compare,panel}},null,2)+'\n')
}
module.exports={phones,comparison,teaching}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
