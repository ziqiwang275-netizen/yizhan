'use strict'
const {createCanvas,file:local,json,load}=require('./source.cjs')
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events')
const assert=require('node:assert/strict'),fs=require('node:fs')
const track=[
 ['home',3200,'模式与主按钮联动',[[640,'daily'],[1540,'relax'],[2460,'challenge']]],
 ['levels',2500,'锁定原因与当前关',[[760,'lv26']]],
 ['lesson',3200,'拖到同字货架',[]],
 ['rack',3520,'三连包与临界提醒',[]],
 ['final',2050,'英文标题与六位目标',[]],
 ['breath',2600,'效果、成本与取消',[[1440,'cancel']]],
 ['revive',1950,'保留项目与复活收益',[]],
 ['win',4400,'展开明细，再回到奖励',[[1180,'stats'],[2930,'closeStats']]],
 ['upgrades',2450,'升级扣款与余额',[[800,'shelf']]],
 ['tasks',2350,'领取中与到账',[[820,'claim0']]],
 ['checkin',2400,'当日签到与印章',[[850,'sign']]],
 ['daily',1950,'个人成绩与追赶目标',[]],
 ['book',1900,'图鉴收集进度',[]],
 ['detail',1800,'收藏特性与说明',[]]
]
const center=([x,y,w,h])=>[x+w/2,y+h/2]
async function main(){
 const fps=30,W=1128,H=1080,file=local('compare.mp4')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 const c=createCanvas(W,H),g=c.getContext('2d'),cuts=[]
 let count=0
 try{
  for(const [id,end,note,events]of track){
   const v=await load(id,0)
   cuts.push({id,title:v.page.title,start:count/fps})
   const gesture=B11Contact.create({targets:()=>v.targets,confirm:id=>UI17.perform(v,id)})
   let touch=null,start
   for(let j=0;j<Math.ceil(end*fps/1000);j++){
    const t=Math.round(j*1000/fps)
    UI17.advance(v,1000/fps)
    if(id==='home'||id==='rack'||id==='final')v.time=t
    for(const e of events){
     const [at,k]=e
     if(t>=at&&!e.down){
      e.down=true;touch=center(v.targets.find(a=>a.id===k).rect);assert(gesture.begin(1,k,t,false))
     }
     if(t>=at+200&&!e.done){e.done=true;gesture.end(1,t,false,true);touch=null}
    }
    v.depths=gesture.frame(t,false)
    if(id==='lesson'&&t>600&&t<1980){
     start??=center(v.pickBox)
     const u=Math.min(1,(t-600)/1300),p=(1-Math.cos(Math.PI*u))/2
     const dest=center(v.o.layout.cells[1][0])
     touch=v.drag=[start[0]+(dest[0]-start[0])*p-22*Math.sin(Math.PI*p),start[1]+(dest[1]-start[1])*p]
    }else if(id==='lesson'&&v.drag){
     v.correct=UI17.contains(v.goal,...v.drag);UI17.perform(v,'parcel');assert(v.landed);touch=null
    }
    g.fillStyle='#10352f';g.fillRect(0,0,W,H)
    UI17.text(g,'驿站不慌     /     B17     '+v.page.title,18,31,24,505,'#fff6dd','left')
    UI17.text(g,note,W-18,31,22,520,'#a7ebd3','right')
    for(const refined of [false,true]){
     const x=refined?572:16
     g.save();g.translate(x,62);g.scale(1.5,1.5);g.beginPath();g.rect(0,0,360,640);g.clip()
     UI17.paint(g,v,!refined)
     if(refined&&touch){
      g.beginPath();g.arc(...touch,13,0,Math.PI*2);g.fillStyle='#fff7d872';g.fill()
      g.strokeStyle='#133c38';g.lineWidth=2;g.stroke()
     }
     g.restore()
     UI17.text(g,refined?'B17   交互校样':'原稿参考',x+270,1050,22,450,refined?'#a7ebd3':'#ffda8b')
     g.fillStyle=refined?'#a7ebd3':'#ffda8b';g.fillRect(x,1074,540*t/end,4)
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
 json('movie',{...meta,cuts,sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')})
 console.log(meta)
}
main().catch(e=>{console.error(e);process.exitCode=1})
