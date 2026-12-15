'use strict'
const {createCanvas,file:local,label,load,save}=require('./source.cjs')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const assert=require('node:assert/strict'),fs=require('node:fs')
async function main(){
 const fps=30,W=1128,H=1080,file=local('compare.mp4')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 const c=createCanvas(W,H),g=c.getContext('2d'),cuts=[]
 let count=0
 try{
  for(const id of B16.scenes.map(s=>s.id)){
   const v=await load(id,0),s=v.scene
   cuts.push({id,title:s.title,start:count/fps})
   for(let j=0;j<Math.ceil(s.end*fps/1000);j++){
    const t=Math.round(j*1000/fps)
    g.fillStyle='#10352f';g.fillRect(0,0,W,H)
    label(g,'驿站不慌     /     B16     '+s.title,18,31,24,'heading','#faf8e9','left')
    label(g,(t/1000).toFixed(2)+' s',W-18,31,23,'heading','#a7ebd3','right')
    for(const refined of [false,true]){
     const x=refined?572:16
     g.save();g.translate(x,62);g.scale(1.5,1.5)
     g.beginPath();g.rect(0,0,360,640);g.clip()
     B16.draw(g,v,t,false,refined);g.restore()
     label(g,refined?'B16   软陶精修':'原版',x+270,1050,22,'heading',refined?'#a7ebd3':'#ffda8b','center')
     g.fillStyle=refined?'#a7ebd3':'#ffda8b';g.fillRect(x,1074,540*t/s.end,4)
    }
    if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
    if(++count%50===0)global.gc?.()
   }
  }
 }finally{ff.stdin.end()}
 assert.equal((await done)[0],0)
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames,r_frame_rate,codec_name:format=duration','-of','json',file],{windowsHide:true}))
 const [st]=meta.streams
 assert.equal(meta.streams.length,1);assert.deepEqual([st.width,st.height,st.r_frame_rate,+st.nb_read_frames],[W,H,'30/1',count])
 save('movie.json',JSON.stringify({...meta,cuts,sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')},null,2)+'\n')
 console.log(meta)
}
main().catch(e=>{console.error(e);process.exitCode=1})

