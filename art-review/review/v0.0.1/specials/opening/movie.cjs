'use strict'
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {fs,hash}=require('../b13/phase3/source.cjs')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {file,assert,save,view,createCanvas}=require('./render.cjs')
async function main(){
 const dest=file('proof/opening.mp4'),fps=30,cuts=[],width=1464,height=1360
 fs.mkdirSync(file('proof'),{recursive:true})
 const pipe=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(pipe,'close')
 let frames=0
 try{
  const c=createCanvas(width,height),g=c.getContext('2d')
  for(const [id,index,act]of [['L99',null,'库存直放'],['L99',null,'清仓选列'],['L4'],['L4',3],['L10'],['L99'],['L99',9],['L99',3]]){
   const v=await view(id,0,index),name=act||v.r.event?.name||v.r.study?.name||'开场',trial=act?PropArt.make(v):null
   cuts.push({id,name,index,firstFrame:frames})
   g.fillStyle='#10352f';g.fillRect(0,0,width,height)
   for(const k of [0,1])label(g,v.r.name+' · '+name+'    /    '+(k?'低动效':'普通动效'),360+744*k,41,34,'heading',k?'#ace9ce':'#ffda8b','center')
   for(let j=0;j<fps*4;j++){
    if(trial){
     PropArt.tick(trial,1000/fps)
     if(j===12)trial.press=act==='库存直放'?'breath':'clear'
     if(j===16){
      trial.pressed=trial.press;trial.press=null;trial.release=trial.clock
      PropArt.activate(v,trial,trial.pressed)
     }
     if(act==='清仓选列'&&j===43)PropArt.activate(v,trial,'ad')
     if(act==='清仓选列'&&j===75)PropArt.activate(v,trial,'zone1')
    }
    for(const k of [0,1]){
     g.save();g.translate(744*k,80);g.scale(2,2)
     g.beginPath();g.rect(0,0,360,640);g.clip()
     Opening.render(g,v,act?0:Math.round(j*1000/fps),{low:!!k,trial})
     g.restore()
    }
    if(!pipe.stdin.write(Buffer.from(c.data())))await once(pipe.stdin,'drain')
    frames++
    if(frames%40===0)global.gc?.()
   }
  }
 }finally{pipe.stdin.end()}
 const [code]=await done;assert.equal(code,0)
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames,r_frame_rate,codec_name:format=duration','-of','json',dest],{windowsHide:true}))
 const [s]=meta.streams
 assert.equal(meta.streams.length,1);assert.deepEqual([s.width,s.height,+s.nb_read_frames,s.r_frame_rate,+meta.format.duration],[width,height,960,'30/1',32])
 save('movie.json',JSON.stringify({...meta,cuts,sha256:hash(fs.readFileSync(dest))},null,2)+'\n')
 console.log(s)
}
main().catch(e=>{console.error(e);process.exitCode=1})
