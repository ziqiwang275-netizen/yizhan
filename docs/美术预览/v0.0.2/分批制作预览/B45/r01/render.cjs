'use strict'
// 从项目根目录运行。sample.cjs 取样后，node render.cjs <取样目录> video | ./movie <新文件.mp4>
// node render.cjs <取样目录> gif 输出两个同步慢放片段。只读源图集、录制帧和事件。
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const atlas=require(path.resolve('assets/resources/clay/frames.json')),tex={}
const src=process.argv[2],mode=process.argv[3]||'test'
const limit=x=>Math.max(0,Math.min(1,x)),step=(x,a,b)=>limit((x-a)/(b-a))
function smooth(x,a,b){let v=step(x,a,b);return v*v*(3-2*v)}
function tile(c,group,key,x,y,w,h){
 const [u,v,a,b]=atlas[group][key]
 c.drawImage(tex[group],u,v,a,b,x-w/2,y-h/2,w,h)
}
const art=(c,...a)=>tile(c,'common',...a)
function rect(c,x,y,w,h,r,color){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
}
function label(c,str,x,y,s,col,max=999,font='bold @px "Hiragino Sans GB", "PingFang SC",sans-serif'){
 c.fillStyle=col;c.font=font.replace('@',s);c.textAlign='center';c.textBaseline='middle'
 c.fillText(str,x,y,max)
}
function gem(c,x,y,s,color){
 c.beginPath(); c.moveTo(x,y-s)
 for(const [dx,dy] of [[.22,-.23],[.82,0],[.22,.23],[0,1],[-.22,.23],[-.82,0],[-.22,-.23]]) c.lineTo(x+s*dx,y+s*dy)
 c.closePath();c.fillStyle=color;c.fill()
}
// 顶部抬起，深处仍贴手。列名和数量行留空，触点保持原位置和中性色。
function drag(c,m,f){
 const p=f.held,r=m.cols[0]
 if(!p)return
 const near=p.y<r.top+p.s*.52, u=near?smooth(p.ty,r.y-65,r.y+18):0
 const w=p.s*(1-.225*u),h=w*.902*p.sy
 const y=near?Math.min(p.y,r.y-h*.5-9):p.y
 const x=p.x,dy=y+h*.5
 if(u>.05){
   c.save();c.globalAlpha=u
   c.beginPath();c.moveTo(x-6,dy-.5);c.lineTo(x,dy+6);c.lineTo(x+6,dy-.5);c.closePath()
   c.lineJoin='round';c.lineWidth=2;c.strokeStyle='#70421f';c.stroke()
   c.fillStyle='#ffedbd';c.fill();c.restore()
 }
 if(f.aim>=0&&p.ty>r.top+9){
   c.beginPath();c.arc(p.tx,p.ty,6,0,Math.PI*2)
   c.lineWidth=3;c.strokeStyle='#47301a88';c.stroke();c.lineWidth=1.6;c.strokeStyle='#fff7da';c.stroke()
 }
 c.save();c.translate(x,y);c.rotate(-p.angle*Math.PI/180)
 c.shadowColor='#45200099';c.shadowBlur=7;c.shadowOffsetY=4
 tile(c,p.kind==='vip'?'common':m.theme,p.key,0,0,w,h)
 c.restore()
}
function ship(c,m,f,a){
 const r=m.cols[a.zone],age=Math.max(0,f.t-a.born),x=r.x+r.w/2,floor=r.top+r.slots*r.row-5
 if(f.used[a.zone]||f.aim===a.zone||age>=.48)return
 const close=smooth(age,.015,.095), tape=smooth(age,.09,.145), press=smooth(age,.16,.209)-smooth(age,.21,.251)
 const hop=smooth(age,.21,.26)-smooth(age,.26,.305)
 const fly=step(age,.265,.48),fade=1-smooth(age,.372,.48)
 const s=Math.min(r.w*.82,r.row*1.36),lift=(.19*fly+.81*fly*fly)*r.row*2.42
 c.save()
 c.beginPath();c.rect(r.x,r.top,r.w,floor+3-r.top);c.clip()
 c.globalAlpha=fade
 art(c,'contact',x,floor,s*(1.1-.65*fly),6)
 if(fly>0){
   const streak=c.createLinearGradient(0,floor-lift,0,floor)
   streak.addColorStop(0,'#ffdf89ca');streak.addColorStop(1,'#ffd16200')
   for(const k of [-1,0,1]) rect(c,x+s*.26*k-1.5,floor-lift,3,lift*(k?1:.7),1.5,streak)
 }
 c.save(); c.translate(x,floor-lift)
 const intro=.42+.52*smooth(age,-.012,.066),size=s*intro*(1-.31*fly)
 c.scale(size*(1+.062*press-.03*hop),size*(1-.165*press+.072*hop))
 art(c,'seal_body',0,-.425,1,.85)
 for(const side of [-1,1]){
   c.save();c.translate(.47*side,-.74);c.rotate(side*(1-close)*1.24)
   art(c,'seal_flap',-side*.236,0,.5,.24)
   c.restore()
 }
 if(tape>0)art(c,'seal_tape',0,-.865+.205*tape,.23,.41*tape)
 if(close>0)art(c,'seal_label',0,-.345,.55*close,.42*close)
 if(a.marked||age>=.19999){
   const ink=1+.22*(1-smooth(age,.2,.264))
   art(c,'seal_ink',0,-.35,.415*ink,.336*ink)
 }
 c.restore()
 if(a.lead&&age>.055&&age<.322){
   const show=smooth(age,.055,.118)*(1-smooth(age,.25,.322))
   const impact=smooth(age,.118,.2),release=smooth(age,.217,.32)
   c.save(); c.globalAlpha*=show;c.translate(x,floor-s*(1.63-1.37*impact+1.51*release))
   c.rotate(-.14*(1-impact)+.19*release)
   art(c,'seal_handle',0,-.49*s,.45*s,.61*s)
   art(c,'seal_block',0,-.032*s,.67*s,.395*s)
   c.restore()
 }
 const u=step(age,.182,.442)
 if(u>0&&u<1){
   const count=a.lead?(a.strong?8:6):3
   for(let i=0;i<count;i++){
     const side=i%2?1:-1,idx=Math.floor(i/2)
     const dx=(.14+.105*idx+.105*Math.sin(u*Math.PI))*s*side
     const dy=s*(.73+(1.34-.298*idx)*Math.sqrt(u)+.09*side)
     gem(c,x+dx,floor-dy,(i%3===1?3.3:5)*Math.sin(Math.PI*Math.sqrt(u)),i%2?'#fff8d8':'#ffd056')
   }
 }
 c.restore()
}
// 首次落印时锁定本组第二个清空的列位，避开仍在收拢的末列，后续抓取不把回执横移到邻列。
function receipt(c,m,f,g){
 const t=f.t-g.born-.2
 if(!g.struck||t<-.0001||t>=.58)return
 const z=g.anchor,r=m.cols[z],w=r.w-4,h=g.alert?63:46
 const free=(r.slots-f.used[z])*r.row
 assert(f.aim!==z&&free>=h+15,'回执应避开目标列和新货')
 const fade=1-smooth(t,.461,.58),scale=.84+.16*smooth(t,0,.062)+.036*(smooth(t,0,.06)-smooth(t,.06,.122))
 const y=r.top+(g.vip?15:7)+h/2+5*(1-smooth(t,0,.09))-4*(1-fade)
 c.save();c.translate(r.x+r.w*.5,y);c.globalAlpha=fade;c.scale(scale,scale);c.translate(-w/2,-h/2)
 rect(c,-1,0,w+2,h+2,7,'#703512')
 rect(c,0,0,w,h,6,g.chain>1?'#ffc04c':'#edb275')
 rect(c,1.5,1.5,w-3,h-3,5,'#fff7db')
 rect(c,2,2,w-4,18,4,'#0f5e49')
 label(c,g.chain>1?g.chain+'连包':'已发货',w/2,11,13,'#fff8d8',w-6,'@px GameRound')
 label(c,'+'+g.points,w/2,33,19,'#45240e',w-5,'@px Score')
 if(g.alert){
   rect(c,2,h-19,w-4,17,4,'#ae351d')
   label(c,'危急×2',w/2,h-10,12,'#fffce6',w-6,'@px GameRound')
 }
 if(g.vip)art(c,'rack_crown',w/2,2,34,30)
 c.restore()
}
const scenes=[
 ['single','跨列拖动与单件发货','第 56 关  ·  拖动时观察列名和数量，松手后看封箱与盖章', [8,74], [16,32,48,51,55,58]],
 ['rush','三连包后立即再抓','第 56 关  ·  三笔发货合计 +8160，随后再次抓取生鲜件', [4,42], [9,16,18,22,26,31]],
 ['peak','小屏连续补货','第 99 关  ·  360 × 640  观察前两列的连续入架与发货', [], [20,30,56,104]]
]
function sheet(before,after,m,scene,i,gif,slow){
 const [key,title,note]=scene
 const crop=gif?(key==='rush'?[0,278,254,358]:[0,150,390,488]):[0,0,m.w,m.h]
 const [x,y,w,h]=crop,W=gif?880:1280,side=gif?428:600,top=gif?53:103
 const H=gif?Math.round(h*side/w)+top+8:1440
 const canvas=createCanvas(W,H),c=canvas.getContext('2d')
 const ht=Math.round(h*side/w)
 c.fillStyle='#f6ecd8';c.fillRect(0,0,W,H)
 rect(c,0,0,W,gif?top-5:58,0,'#114c40')
 const speed=slow?'0.5×':'1×'
 if(!gif){
   rect(c,20,10,91,38,19,'#ffcf72')
   label(c,'B45',65,29,24,'#52331e')
   label(c,'0'+(scenes.indexOf(scene)+1)+'    '+title,640,29,28,'#fff8e5')
   label(c,'同步播放   '+speed,1150,29,22,'#ffdd90')
 }else label(c,speed,W/2,24,17,'#ffda8c')
 for(let n=0;n<2;n++){
   const cx=W*(n?.75:.25),left=cx-side/2
   const d=gif?24:81
   label(c,n?'改版后':'改版前',cx,d,gif?21:24,gif?(n?'#ffda8c':'#fff9e8'):(n?'#00624c':'#805132'))
   c.save()
   rect(c,left-2,top-2,side+4,ht+4,13,n?'#1c7860':'#b08a62')
   c.beginPath();c.roundRect(left,top,side,ht,11);c.clip()
   c.imageSmoothingQuality='high'
   c.drawImage(n?after:before,2*x,2*y,2*w,2*h,left,top,side,ht)
   c.restore()
 }
 if(!gif){
   const foot=top+ht
   label(c,note,W/2,(foot+H)/2,24,'#573921')
   if(key==='peak'){
     label(c,'21 次投放   /   5 次发货',W/2,foot+77,34,'#115b49')
     label(c,'优先显示手中包裹与新入架商品，旧箱提前退场',W/2,foot+187,25,'#6d5237')
   }
   rect(c,0,H-6,W*(i+1)/m.frames.length,6,0,'#e9953f')
 }
 return canvas
}
async function run(){
 GlobalFonts.registerFromPath('assets/resources/clay/round.ttf','GameRound')
 GlobalFonts.registerFromPath('assets/resources/clay/score.ttf','Score')
 for(const group of ['common','fresh','mega'])tex[group]=await loadImage(atlasPath(group))
 for(const scene of scenes){
   const [key,,,range,tests]=scene,dir=path.join(src,key)
   for(const replay of (mode==='video'&&key!=='peak'?[false,true]:[false])){
   const m=JSON.parse(fs.readFileSync(path.join(dir,'track.json'))),anchors=new Map()
   const gif=mode==='gif',test=mode==='test',pics=[],slow=gif||replay||test&&key!=='peak'
   if(gif&&!range.length)continue
   for(const [i,f] of m.frames.entries()){
     for(const g of f.groups)if(g.struck){
       if(!anchors.has(g.born)){
         const zones=f.fx.filter(a=>Math.abs(a.group-g.born)<.001).sort((a,b)=>a.born-b.born)
         anchors.set(g.born,zones.find(a=>!a.lead)?.zone??g.zone)
       }
       g.anchor=anchors.get(g.born)
     }
     if(test&&!tests.includes(i)||gif&&(i<range[0]||i>range[1]))continue
     const original=await loadImage(path.join(dir,i+'.jpg'))
     assert(original.width===2*m.w&&original.height===2*m.h)
     let after=original
     if(f.bare){
       const base=await loadImage(path.join(dir,i+'b.jpg'))
       after=createCanvas(original.width,original.height)
       const c=after.getContext('2d');c.drawImage(base,0,0);c.scale(2,2)
       for(const a of f.fx)ship(c,m,f,a)
       for(const g of f.groups)receipt(c,m,f,g)
       drag(c,m,f)
     }
     const board=sheet(original,after,m,scene,i,gif||test&&key!=='peak',slow)
     if(test){fs.writeFileSync(path.join(src,key+i+'.jpg'),board.toBuffer('image/jpeg',96));continue}
     const raw=Buffer.from(board.data())
     if(gif){pics.push(raw);continue}
     for(let j=0;j<(slow?2:1);j++)if(!process.stdout.write(raw))await require('events').once(process.stdout,'drain')
   }
   if(gif){
      const width=880,height=pics[0].length/width/4
      await require('sharp')(Buffer.concat(pics),{raw:{width,height:height*pics.length,pageHeight:height,channels:4}})
       .gif({loop:0,delay:pics.map((_,i)=>i===pics.length-1?550:i%3===1?60:70),effort:3,dither:.22})
       .toFile(path.join(__dirname,key+'.gif'))
   }
   console.error(key,slow,anchors.size)
   }
 }
}
run().catch(err=>{console.error(err);process.exitCode=1})

