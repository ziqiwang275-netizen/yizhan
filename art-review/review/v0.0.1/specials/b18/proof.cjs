'use strict'
const {load,createCanvas,save,file,assert}=require('./source.cjs')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const {mid,mix}=SortMotion
const W=756,H=748,fps=30,track=[]
const movie=file('../b18/continuous.mp4')
const sheet=createCanvas(1440,640),board=sheet.getContext('2d')
async function produce(){
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',movie],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close'),c=createCanvas(W,H),g=c.getContext('2d')
 let count=0,snaps=0
 try{
  for(const id of Training18.ids){
   const views=await Promise.all([load(id),load(id)])
   views[1].low=true
   const [a,b]=views.map(v=>v.practice)
   const start=count
   async function frame(pointer){
    g.fillStyle='#123a33';g.fillRect(0,0,W,H)
    UI17.text(g,'驿站不慌   /   B18 + B19',12,25,19,350,'#ffda8b','left')
    UI17.text(g,views[0].page.title,W-12,25,20,350,'#fff8df','right')
    for(const [i,v]of views.entries()){
     const x=12+372*i
     g.save();g.translate(x,48);g.beginPath();g.rect(0,0,360,640);g.clip()
     UI17.paint(g,v)
     if(pointer){
      g.beginPath();g.arc(...pointer[i],16,0,Math.PI*2);g.fillStyle='#fff7d894';g.fill()
      g.strokeStyle='#133c38';g.lineWidth=2;g.stroke()
     }
     g.restore()
     UI17.text(g,i?'低动效':'普通动效',x+180,718,17,220,i?'#a7ebd3':'#ffdf9a')
    }
    assert.equal(a.frame.score,b.frame.score)
    if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
    count++
    for(const v of views)UI17.advance(v,1000/fps)
   }
   async function hold(n){for(let j=0;j<n;j++)await frame()}
   function snap(){
    board.save();board.translate(360*snaps++,0);board.beginPath();board.rect(0,0,360,640);board.clip()
    UI17.paint(board,views[0]);board.restore()
   }
   async function drop(bad=false){
    const pairs=[a,b].map(c=>{
     const p=mid(c.touch),q=bad?mid(c.v.o.layout.targets[0]):mid(c.goal)
     assert(c.begin(p));return [p,q]
    })
    for(let j=0;j<=21;j++){
     const u=(1-Math.cos(Math.PI*j/21))/2
     const pts=pairs.map(([[x,y],[l,t]])=>[mix(x,l,u)-11*Math.sin(Math.PI*u),mix(y,t,u)])
     a.move(pts[0]);b.move(pts[1]);await frame(pts)
    }
    a.end();b.end()
   }
   async function tap(){
    const pts=[a,b].map(c=>mid(c.touch))
    a.begin(pts[0]);b.begin(pts[1])
    for(let j=0;j<4;j++)await frame(pts)
    a.end();b.end()
   }
   await hold(id==='L4'?123:14)
   if(id==='L1'){await drop(true);await hold(2)}
   if(id==='L14'){snap();await tap();await hold(25);snap()}
   await drop()
   if(id==='L4'){await hold(17);snap();await tap()}
   if(id==='L2'){await hold(23);await drop()}
   if(id==='L56'){await hold(10);snap();await hold(10);await drop();await hold(18);await drop()}
   await hold(id==='L24'?60:39)
   assert.equal(a.s.phase,'done',id)
   track.push({id,start:start/fps,end:count/fps,score:a.frame.score})
   global.gc?.()
  }
 }finally{ff.stdin.end()}
 assert.equal((await done)[0],0);assert.equal(snaps,4)
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames,r_frame_rate,codec_name:format=duration','-of','json',movie],{windowsHide:true}))
 const stream=meta.streams[0]
 assert.deepEqual([stream.width,stream.height,stream.r_frame_rate,+stream.nb_read_frames],[W,H,'30/1',count])
 save('../b18/proof.png',sheet.toBuffer('image/png'))
 save('../b18/movie.json',JSON.stringify({...meta,track},null,2)+'\n')
 console.log(meta)
}
produce().catch(e=>{console.error(e);process.exitCode=1})
