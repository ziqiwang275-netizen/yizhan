'use strict'
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {file,assert,json,hash,bytes}=require('./common.cjs')
const {load,frame,scenes}=require('./render.cjs')
async function clip(name,ids){
 const fps=30,movie=file('proof/'+name+'.mp4'),cuts=[]
 let frames=0
 const pipe=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','720x1280','-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','15','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',movie],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(pipe,'close')

 for(const id of ids){
  const duration=scenes[id].duration
  cuts.push({id,firstFrame:frames})
  for(let i=0;i<Math.ceil(duration*fps/1000);i++){
   const c=frame(id,0,2,{ms:Math.round(i*1000/fps)})
   if(!pipe.stdin.write(Buffer.from(c.data())))await once(pipe.stdin,'drain')
   c.width=1;frames++
   if(frames%40===0)global.gc?.()
  }
 }
 pipe.stdin.end()
 const [code]=await done
 if(code!==0)throw Error('ffmpeg '+code)

 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames,r_frame_rate,codec_name:format=duration','-of','json',movie],{windowsHide:true})),a=meta.streams[0]
 assert.equal(meta.streams.length,1)
 assert.deepEqual([a.width,a.height,+a.nb_read_frames,a.r_frame_rate],[720,1280,frames,'30/1'])
 assert(Math.abs(+meta.format.duration-frames/fps)<.002)
 return {name,...meta,cuts,sha256:hash(bytes('proof/'+name+'.mp4'))}

}
async function main(){
 await load()
 const rows=[]
 for(const [key,ids]of Object.entries({
  themes:['promo-five','fresh-twin','night-open','mega-arrival'],
  daily:['modes-night_rush','modes-scan_mystery','modes-heavy_express','modes-return_storm','modes-dual_turbo'],
  relax:['modes-easy','modes-mild','modes-brisk']
 })){
  rows.push(await clip(key,ids));console.log(key,rows.at(-1).format.duration)
 }
 json('movie',rows)
}
main().catch(e=>{console.error(e);process.exitCode=1})
