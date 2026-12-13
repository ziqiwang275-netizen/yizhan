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
const cues=require('./cues.json')
function overview(){
  const w=1490,h=1320,margin=25,stride=365,width=345,height=148
  const {c,g}=plate(w,h)
  write(g,'驿站不慌    /    万能件、道具与事件',margin,40,29)
  write(g,'B05    ·    390 × 845    /    局部放大',w-margin,40,18,muted,'right')
  // Each crop is a frame of the complete phone scene, never a rearranged montage.
  const groups=[
    ['VIP 万能件','普通入列与满列打包对照',[
      ['vip',180,314,254,153,'皇冠到货','冠尖只亮一次，看星标辨认万能件'],
      ['vip',1740,162,523,161,'西区入列','上架加 '+cues.vip[1].score+' 分，未满列时不封箱'],
      ['gold',1920,86,577,178,'东区满列','到达最后一格，触发一次打包'],
      ['gold',1970,65,392,146,'上架和赏金合签','合计 '+cues.vip[0].score+' 分，含 '+cues.vip[0].bonus+' 分赏金']
    ]],
    ['道具与店员','看各自能处理的对象和处理结果',[
      ['breath',1650,195,218,390,'喘息','停带 10 秒，加倍 6 秒'],
      ['clear',1150,195,482,390,'清仓选列','可选西区锁列，空列不挂封条'],
      ['helper',1820,195,275,214,'帮手接件','出勤一次，处理五件'],
      ['clerk',850,88,664,184,'店员出勤','只送普通件，连击保持不变']
    ]],
    ['事件','同一团购事件分别落在可发货列与锁列',[
      ['urge',1480,193,492,295,'催件','只有西区自动加固加速'],
      ['stall',1270,309,256,171,'快递车抛锚','停带 3 秒，挑战计时继续'],
      ['group',1100,85,580,184,'团购发货','东区可发货，打包加 '+cues.group[0].score+' 分'],
      ['skip',1100,78,391,164,'团购遇到锁列','保留原件，不落章也不计分']
    ]],
    ['模拟救场','挑战与每日无尽都在确认成功后清带',[
      ['rescue',1350,195,374,336,'爆仓','选择是否继续，保留积压'],
      ['rescue',2070,195,408,390,'等待结果','等待期间不提前清带'],
      ['rescue',2760,195,252,326,'挑战恢复','清理传送带，保留货架'],
      ['daily',2780,195,144,390,'每日无尽恢复','保留已到达的波次']
    ]]
  ]
  detail.length=0
  for(const [i,[title,summary,items]] of groups.entries()){
    const y=85+i*308
    rect(g,margin,y-14,w-2*margin,1,0,edge)
    write(g,String(i+1).padStart(2,'0'),margin,y+23,21,gold)
    write(g,title,73,y+23,25)
    write(g,summary,w-margin,y+23,18,muted,'right')
    for(const [j,[id,t,cx,cy,sw,heading,note]] of items.entries()){
      const x=margin+j*stride
      const A=write(g,heading,x,y+66,20,mint)
      const B=write(g,(t/1000).toFixed(2)+' 秒',x+width,y+66,16,muted,'right')
      assert(A+B+15<width)
      const o=pick(id),scale=3,f=frame(o,id,t,false,scale)
      assert(t<=fx.timing(id).duration)
      const sh=sw*height/width
      const left=Math.max(0,Math.min(o.W-sw,cx-sw/2))
      cut(g,f.c,left*scale,(cy-sh/2)*scale,sw*scale,sh*scale,x,y+91,width,height)
      write(g,note,x,y+270,17,ink,'left',width)
      detail.push({id,t,step:f.step,score:f.score,combo:f.combo,overflow:f.overflow})
    }
  }
  png('proofs/overview',c)
  return {width:w,height:h,crops:detail}
}
function phones(id){
  const [title,sub,t]={
    vip:['VIP 万能件到货','第 7 关    ·    皇冠与星形面单',180],
    clear:['清仓选列','第 7 关    ·    非空列可发货',1180],
    rescue:['挑战救场','第 7 关    ·    模拟确认界面',1270]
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
  vip:'VIP    /    上架',gold:'VIP    /    满列',clear:'清仓',clerk:'店员',
  group:'团购发货',skip:'团购遇到锁列',helper:'帮手',stall:'快递车抛锚',
  breath:'喘息',urge:'催件',rescue:'挑战救场',daily:'每日无尽救场'
}
function caption(id,t){
  if(id==='rescue'||id==='daily'){
    return t<800?'再漏一件就爆仓':t<980?'爆仓':t<1800?'模拟复活，保留原来的积压':
      t<2400?'等待确认':t<8400?'清带成功，停带 6 秒':id==='daily'?'保留波次，重新进件':'保留货架，重新进件'
  }
  if(t<800)return {
    vip:'普通入列，目标是西区',gold:'东区还差一格',clear:'西区已锁，南区为空',clerk:'店员只收普通件',
    helper:'一次处理五件',breath:'注意急件和磅秤',urge:'比较西区和南区的锁',
    stall:'留意挑战计时',group:'东区已有三件',skip:'东区还有两件，但已上锁'
  }[id]
  switch(id){
    case 'vip':return t<1620?'把礼箱拖往西区':'入列加 '+cues.vip[1].score+' 分，不打包'
    case 'gold':return t<1620?'把礼箱拖往东区':'共加 '+cues.vip[0].score+' 分，赏金已计入'
    case 'clear':return t<1620?'非空列可选，含锁列':'西区确认发货'
    case 'clerk':return '普通件送到西区，连击保持不变'
    case 'helper':return t<1150?'起飞接件':t<2960?'前三件送到两个货架和异常箱':'五件送达，帮手离场'
    case 'stall':return t<3800?'停带 3 秒，挑战计时继续':'小车复驶'
    case 'group':return '东区直接发货，加 '+cues.group[0].score+' 分'
    case 'skip':return '保留锁列和原件，得分不变'
    case 'urge':return t<10800?'仅西区加快自动加固':'催件结束'
    case 'breath':return t<6800?'停止进件，加倍生效':t<10800?'加倍结束，仍在停带':'恢复进件'
    default:throw Error('unknown clip '+id)
  }
}
const films={
 actions:[['vip','gold','clear','clerk'],['group','skip','helper','stall']],
 timers:[['breath','urge','rescue','daily']]
}
function film(name){
  const width=1920,height=1080,top=90,margin=40,stride=470
  const {c,g}=plate(width,height)
  const panels=films[name].map(ids=>ids.map(id=>({id,duration:fx.timing(id).duration})))
  const frames=panels.map(row=>Math.ceil(Math.max(...row.map(q=>q.duration))*fps/1000))
  const switchAt=frames.length>1?frames[0]:0,count=frames.reduce((n,m)=>n+m,0)
  const layers=panels[0].map(()=>createCanvas(860,1864))
  return {width,height,count,switchAt,panels,paint(ms){
    const i=Math.round(ms*fps/1000),page=switchAt&&i>=switchAt?1:0
    const t=ms-(page?switchAt*1000/fps:0)
    for(const [idx,{id,duration}] of panels[page].entries()){
      if(t>=duration+1000/fps)continue
      const x=margin+idx*stride,o=pick(id,2),at=Math.min(t,duration)
      assert.deepEqual([o.W,o.H],[430,932])
      rect(g,x,0,o.W,height,0,paper)
      const pose=frame(o,id,at,false,2,layers[idx])
      write(g,titles[id],x,45,27,ink,'left',430)
      g.drawImage(pose.c,x,top,o.W,o.H)
      write(g,caption(id,at),x+o.W/2,1050,21,mint,'center',o.W-8)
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
  // Compare the decoded video with an independently retained source frame.
  let yError=0
  for(let i=0;i<rgba.length;i+=4)yError+=Math.abs(.2126*(rgba[i]-ref.data[i])+
    .7152*(rgba[i+1]-ref.data[i+1])+.0722*(rgba[i+2]-ref.data[i+2]))
  const mae=yError/(width*height)
  assert(mae<4,'decoded frame luminance mismatch '+mae)
  return {width,height,fps,frames:count,seconds:Number(s.duration),bytes:fs.statSync(file).size,
    codec:s.codec_name,pixelFormat:s.pix_fmt,decodedFrame:ref.i,lumaMAE:Number(mae.toFixed(3))}
}

async function encode(name,plan) {
  const {width,height,count,paint}=plan
  const file=path.join(folder,name+'.mp4')
  const ref={i:plan.switchAt+Math.round((name==='actions'?1.1:2.66)*fps)}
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
  const args=process.argv.slice(2),single=args.find(k=>Object.hasOwn(films,k))
  const existing=src('proofs/checks.json')
  const stats=fs.existsSync(existing)?JSON.parse(fs.readFileSync(existing,'utf8')):{}
  if(!single){
    const data={overview:overview(),vip:phones('vip'),clear:phones('clear'),rescue:phones('rescue')}
    for(const [name,{width,height}] of Object.entries(data)){
      const img=await loadImage(src('proofs/'+name+'.png'))
      assert.deepEqual([img.width,img.height],[width,height])
      console.log(name+'.png',width,height)
    }
    Object.assign(stats,data)
  }
  if(!args.includes('--stills'))for(const key of single?[single]:Object.keys(films)){
    const plan=film(key)
    stats[key]={...await encode(key,plan),secondSectionFrame:plan.switchAt||null,panels:plan.panels}
  }
  out('proofs/checks.json',JSON.stringify(stats,null,2)+'\n')
}
module.exports={overview,phones,film}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})

