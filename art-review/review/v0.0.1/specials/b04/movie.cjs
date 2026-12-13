'use strict'
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {file,assert,json,hash,bytes}=require('./common.cjs')
const {load,frame,scenes}=require('./render.cjs')
async function main(){
 await load()
 const fps=30,movie=file('proof/dispatch.mp4'),cuts=[]
 let frames=0
 const pipe=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','720x1280','-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','15','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',movie],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(pipe,'close')

 for(const id of ['dispatch','flow','wave','rush']){
  const duration=scenes[id].duration
  cuts.push({id,firstFrame:frames})
  for(let i=0;i<Math.ceil(duration*fps/1000);i++){
   const c=frame(id,0,2,{ms:Math.round(i*1000/fps)})
   if(!pipe.stdin.write(Buffer.from(c.data())))await once(pipe.stdin,'drain')
   frames++
  }
 }
 pipe.stdin.end()
 const [code]=await done
 if(code!==0)throw Error('ffmpeg '+code)

 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames,r_frame_rate,codec_name:format=duration','-of','json',movie],{windowsHide:true})),a=meta.streams[0]
 assert.equal(meta.streams.length,1)
 assert.deepEqual([a.width,a.height,+a.nb_read_frames,a.r_frame_rate],[720,1280,frames,'30/1'])
 assert(Math.abs(+meta.format.duration-frames/fps)<.002)
 json('movie',{...meta,cuts,sha256:hash(bytes('proof/dispatch.mp4'))})
 console.log(a)
}
main().catch(e=>{console.error(e);process.exitCode=1})
