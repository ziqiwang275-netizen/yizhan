'use strict'
// Offline B11 review only. Use the same scene clocks and drawing code as the interactive page.
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {code,data,local}=require('../build.cjs')
const {label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const api={};vm.runInNewContext(code,api)
const file=path.join(__dirname,'comparison.mp4'),fps=60,W=764,H=784
const clues={
 dispatch:'先看东区落章，再看下一件和南区二连包。',
 relay:'东区发货后立即接两件，旧章让出空格。',
 many:'三列依次发货，合签 +905，主章只压一次。',
 retry:'西区放错，回带途中重抓，改投东区。',
 rush:'合签 +8160，保留警报、急件秒牌与下一件。'
}
async function main(){
 const load=url=>loadImage(url.startsWith('data:')?url:local(url))
 const standard=await api.B11Sort.open(data.standard,'360x640',load)
 const rush=await api.B11Pressure(data.pressure,'360x640',load)
 const {scenes}=api.B11Sort
 const shots=['dispatch','relay','many','retry','rush'].map(key=>({key,a:0,b:key==='rush'?rush.duration:scenes[key].duration,rate:1}))
 shots.push({key:'relay',a:740,b:1350,rate:.25},{key:'many',a:810,b:1530,rate:.25})
 const c=createCanvas(W*2,H*2),g=c.getContext('2d');g.scale(2,2)
 const word=(s,x,y,sz,color='#fffdf3',align='left')=>label(g,s,x,y,sz,'heading',color,align)
 const mint='#a5ecd2',gold='#ffda84'
 function view(key,t,low){
  const x=low?388:16
  g.save();g.translate(x,76);g.beginPath();g.rect(0,0,360,640);g.clip()
  const frame=key==='rush'?rush.render(g,t,low):standard.render(g,key,t,low)
  g.restore()
  return frame.stats
 }
 assert.equal(view('rush',1510,false).ticketSum,8160)
 assert.equal(view('many',1140,false).receipts[0].gain,905)
 assert.equal(view('relay',1160,true).counts[0],2)
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',c.width+'x'+c.height,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 let total=0
 try{
  for(const [index,{key,a,b,rate}]of shots.entries()){
   const frames=Math.ceil((b-a)*fps/(1000*rate))
   console.log(key,rate,frames,'start',(total/fps).toFixed(3))
   for(let i=0;i<frames;i++){
    const t=a+i*1000*rate/fps
    g.fillStyle='#113830';g.fillRect(0,0,W,H)
    word(String(index+1).padStart(2,'0')+'   '+scenes[key].title,16,24,21)
    word('驿站不慌    /    B11    ·    '+(rate===1?'原速':'0.25× 慢放'),W-16,24,16,rate===1?mint:gold,'right')
    word('常规',16,57,16,mint);word('低动效',388,57,16,mint)
    const normal=view(key,t,false),low=view(key,t,true)
    if(key!=='rush'){
     assert.equal(normal.points,low.points)
     assert.deepEqual(normal.counts,low.counts)
    }
    assert.equal(low.particles,0)
    word(clues[key],16,744,17,gold)
    word((t/1000).toFixed(3)+' s',W-16,744,16,mint,'right')
    // Dots are fixed source-time cues. The playhead follows the actual frame clock.
    g.fillStyle='#427465';g.fillRect(16,769,W-32,3)
    const progress=ms=>16+(W-32)*(ms-a)/(b-a)
    g.fillStyle=mint;g.fillRect(16,769,progress(t)-16,3)
    for(const [ms]of key==='rush'?rush.steps:scenes[key].steps){
     if(ms<a||ms>b)continue
     g.fillStyle=t>=ms?mint:'#7eaa98';g.beginPath();g.arc(progress(ms),770,3.5,0,Math.PI*2);g.fill()
    }
    g.fillStyle=gold;g.beginPath();g.arc(progress(t),770,5,0,Math.PI*2);g.fill()
    if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
    total++
   }
  }
 }finally{ff.stdin.end()}
 assert.equal((await done)[0],0)
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,codec_type,width,height,avg_frame_rate,nb_frames,duration','-of','json',file],{windowsHide:true,encoding:'utf8'}))
 assert.equal(meta.streams.length,1)
 const s=meta.streams[0]
 assert.equal(s.codec_type,'video');assert.equal(s.codec_name,'h264')
 assert.equal(s.avg_frame_rate,'60/1');assert.equal(Number(s.nb_frames),total)
 assert.equal(s.width,W*2);assert.equal(s.height,H*2)
 assert(Math.abs(Number(s.duration)-total/fps)<.001)
 console.log(s)
}
main().catch(e=>{console.error(e);process.exitCode=1})
