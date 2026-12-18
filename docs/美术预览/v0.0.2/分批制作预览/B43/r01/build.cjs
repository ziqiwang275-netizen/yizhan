'use strict'
// 独立校样。只读图集和分层样本，在逻辑像素下排版，输出倍率 2。
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const table=require(path.resolve('assets/resources/clay/frames.json')).common
for (const f of ['score','round'])assert(GlobalFonts.registerFromPath(path.resolve('assets/resources/clay/'+f+'.ttf'),'yizhan'+f))
const icons={fresh:['chilled','sip','kit','floral','oven','hot'],night:['beauty','digital','play','wear','pets','tunes'],mega:['beauty','meal','digital','clothing','bookpen','pets']}
const pine='#104e40',ink='#382316',paper='#fff7df'
const src=process.argv[2],pics={},checks=[]
let atlas
function sheet(w,h,fn){
 const c=createCanvas(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high'
 if(fn)fn(g)
 return c
}
function save(name,c){fs.writeFileSync(path.join(__dirname,name+'.png'),c.toBuffer('image/png'))}
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function rect(g,x,y,w,h,r,c){rr(g,x,y,w,h,r);g.fillStyle=c;g.fill()}
function stroke(g,color,w){g.strokeStyle=color;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke()}
function grad(g,y,h,...cs){const v=g.createLinearGradient(0,y,0,y+h);cs.forEach((c,i)=>v.addColorStop(i/(cs.length-1),c));return v}
function text(g,t,x,y,size,color,f='yizhanround',align='center'){
 g.font=f==='caption'?'bold '+size+'px "Hiragino Sans GB","Noto Sans CJK SC",sans-serif':size+'px '+f
 g.textAlign=align;g.textBaseline='alphabetic';g.fillStyle=color
 const m=g.measureText(t)
 g.fillText(t,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
 return m.width
}
function sprite(g,key,x,y,w,h=w){
 const [u,v,a,b]=table[key],s=Math.min(w/a,h/b)
 g.drawImage(atlas,u,v,a,b,x-a*s/2,y-b*s/2,a*s,b*s)
}
function pill(g,key,x,y,w,h){
 const [u,v,a,b]=table[key],x0=Math.round(b*.36),y0=Math.round(b*.38)
 const r=Math.min(w*.21,h*.36)
 const X=[0,x0,a-x0,a],Y=[0,y0,b-y0,b],U=[x,x+r,x+w-r,x+w],V=[y,y+r,y+h-r,y+h]
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   g.drawImage(atlas,u+X[i],v+Y[j],X[i+1]-X[i],Y[j+1]-Y[j],U[i],V[j],U[i+1]-U[i]+.14,V[j+1]-V[j]+.14)
}
function signs(g,m){
 const small=m.h<760,measures=[]
 m.zones.forEach(({x,y,w,stackTop},i)=>{
   const cx=x+w/2,top=y+1,base=stackTop-20,height=base-top
   const glyph='rack_'+icons[m.theme][i],word=m.labels[i]
   pill(g,'rack_plaque'+i,x-.5,top,w+1,height)
   const size=small?16.5:22
   sprite(g,glyph,cx,top+size/2+1.1,size)
   let pt=m.en?(small?14:15):(small?15:16)
   g.font=pt+'px yizhanround'
   while(g.measureText(word).width>w-3){pt-=.25;g.font=pt+'px yizhanround'}
   assert(pt>=13,word)
   let width
   if(m.en){
     g.textBaseline='alphabetic';g.textAlign='center';g.fillStyle='#2f201c'
     width=g.measureText(word).width;g.fillText(word,cx,base-(small?5:6))
   }else width=text(g,word,cx,base-(small?9.8:11.5),pt,'#2f201c')
   assert(width<=w-3)
   measures.push([word,pt,Math.round(width*10)/10])
 })
 return measures
}
const late=(left,total)=>left<total*.35
function clockBox(m,p){
 const lesson=!!m.step,short=m.h<760
 const next=m.pkgs.filter(t=>t!==p&&t.lane===p.lane&&t.kind==='urgent')
 const gap=Math.min(...next.map(o=>Math.abs(o.x-p.x)))
 const w=lesson?58:Math.min(m.stopped?54:48,Math.floor(gap-3))
 const h=lesson?26:short?20:23
 const x=Math.min(m.w-w-2,Math.max(2,p.x-w/2))
 const y=lesson?p.y-p.size*.44-h+1:Math.max(m.hudBottom+2,p.y-(short?26:p.size*.44+13))
 return {x,y,w,h}
}
function timer(g,r,p,stop,guide){
 const {x,y,w,h}=r
 const ratio=Math.max(0,Math.min(1,p.left/p.total)),red=late(p.left,p.total)
 const color=red?'#fffbee':ink,nt=Math.ceil(p.left)+'s'
 const fs=guide?19:h===20?16:17
 const status=red?['#d74935','#b52120','#961820']:['#ffe9a9','#ffda73','#ffbf45']
 const compact=stop&&w<45
 const sym=guide?20:stop?13:w<42?12:h===20?15:17
 g.save();g.translate(x,y)
 rect(g,0,.5,w,h-.5,7,red?'#6b181e':'#81421b')
 rect(g,.65,0,w-1.3,h-1.45,6.4,grad(g,0,h,...status))
 rr(g,.65,0,w-1.3,h-1.45,6.4);stroke(g,red?'#ffbb88':'#fff6c1',.85)
 const cy=(h-4.5)*.5
 const tx=compact?(w-10)/2:stop?w/2+.55:(w+sym+1)/2
 if(!compact)sprite(g,'rushBolt',guide?14:stop||w<42?8:10,cy+.25,sym)
 const tw=text(g,nt,tx,cy-.20,fs,color,'yizhanscore')
 assert(tx+tw/2<w-(stop?11:1.4))
 if(stop)for(const u of [w-10,w-6])rect(g,u,cy-4.4,2.5,8.8,1.1,color)
 rect(g,4,h-3.5,w-8,2.2,1.1,red?'#601821':'#6e3419')
 rect(g,4,h-3.5,Math.max(2,(w-8)*ratio),2.2,1.1,red?'#ffdc69':'#fffdea')
 if(red)for(const a of [6,10,14])rect(g,w-a,h-3.85,1.5,2.85,.65,'#fff6d0')
 g.restore()
 return fs
}
function outline(g,b,r,c,s){
 rr(g,b.x,b.y,b.w,b.h,r);stroke(g,c,s)
}
function guide(g,m,r){
 const p=m.pkgs[0],z=m.zones[m.step.target],pause=m.pause
 const half=p.size*.5+4
 const t=r?r.y-4:p.y-half
 const a={x:p.x-(r?r.w/2+4:half),y:t,w:r?r.w+8:2*half,h:p.y+half-t}
 const holes=[{...pause,r:14},{...a,r:11}]
 if(z)holes.push({...z,r:9})
 g.save();g.beginPath();g.rect(0,0,m.w,m.cardY)
 for(const q of holes)g.roundRect(q.x,q.y,q.w,q.h,q.r)
 g.fillStyle='rgba(15,30,49,.53)';g.fill('evenodd');g.restore()
 for(const [c,s] of [['#713909',4.8],['#ffda53',3.1],['#fff7c7',1]])outline(g,a,11,c,s)
 if(z){
   const b={x:z.x+1.3,y:z.y+1.2,w:z.w-2.6,h:z.h-2.4}
   outline(g,b,9,'#105847',4.2);outline(g,b,9,'#fff4b2',1.65)
   const slot={x:z.x+5,y:z.stackTop+(z.slots-z.used-1)*z.row+2,w:z.w-10,h:z.row-6}
   rect(g,slot.x,slot.y,slot.w,slot.h,6,'#ffdd5959')
   outline(g,slot,6,'#613314',3.7)
   g.save();g.setLineDash([7,4]);outline(g,slot,6,'#ffe169',2.2);g.restore()
   const X=slot.x+slot.w/2,Y=slot.y+slot.h/2
   const y0=z.stackTop+5,x0=p.x
   for(const [w,c]of [[6.4,'#673410'],[3.6,'#ffe577']]){
     g.beginPath();g.moveTo(x0,y0);g.bezierCurveTo(x0,y0+(Y-y0)*.42,X,Y-(Y-y0)*.42,X,Y)
     g.moveTo(X-8,Y-8);g.lineTo(X,Y);g.lineTo(X+8,Y-8);stroke(g,c,w)
   }
   rect(g,(x0+X)/2-4,(y0+Y)/2-4,8,8,4,'#a25d26')
   rect(g,(x0+X)/2-3,(y0+Y)/2-3,6,6,3,'#fff9de')
 }
 const s=m.h<760?32:40
 sprite(g,'pkg_hand',a.x+a.w+s*.095,p.y+p.size*.29,s)
 assert(a.y>m.hudBottom&&a.y+a.h<m.zones[0].y)
 if(r)assert(r.x>a.x&&r.x+r.w<a.x+a.w&&r.y>a.y&&r.y+r.h<a.y+a.h)
 return {timerLit:!!r,target:z?m.step.target:null}
}
function paint(m){
 const stats={key:m.key,labels:[],clocks:[]}
 const c=sheet(m.w*2,m.h*2,g=>{
   g.drawImage(m.base,0,0);g.scale(2,2)
   if(m.zones.length===6)stats.labels=signs(g,m)
   for(const p of m.pkgs)if(p.kind==='urgent'){
     const r=clockBox(m,p)
     const pt=timer(g,r,p,m.stopped,!!m.step)
     assert(r.y>=m.hudBottom&&r.y+r.h<=p.y-p.size*.14+.1)
     for(const b of stats.clocks)assert(b.x+b.w+2<=r.x||r.x+r.w+2<=b.x||r.y>=b.y+b.h||b.y>=r.y+r.h)
     stats.clocks.push({...r,pt,seconds:Math.ceil(p.left),late:late(p.left,p.total)})
   }
   if(m.step){
     stats.spot=guide(g,m,stats.clocks[0])
     const a=m.cardY*2,h=m.h*2-a
     g.drawImage(m.old,0,a,m.w*2,h,0,a/2,m.w,h/2)
   }
 })
 checks.push(stats)
 return c
}

const titles={14:'扫码教学',33:'急件教学',51:'双带引导',56:'六列货架',78:'停带',99:'临界告警'}
function head(g,w,title,desc){
 rect(g,0,0,w,95,0,pine);rect(g,30,22,102,50,15,'#ffcd74')
 text(g,'B43',81,46,31,ink,'caption')
 text(g,title,155,46,33,paper,'caption','left')
 text(g,desc,w-32,47,22,'#e2f3de','caption','right')
}
function board(w,h,title,sub,fn){
 return sheet(w,h,g=>{
   rect(g,0,0,w,h,0,'#f8efde')
   head(g,w,title,sub)
   text(g,'改版前',w*.25,132,30,'#725239','caption')
   text(g,'改版后',w*.75,132,30,pine,'caption')
   fn(g)
 })
}
function pair(g,m,x,y,w,h,crop,r=15){
 for(const [i,pic] of [m.old,m.after].entries()){
   const dx=x+i*g.canvas.width*.5
   g.save();rr(g,dx,y,w,h,r);g.clip()
   g.drawImage(pic,...crop.map(n=>n*2),dx,y,w,h);g.restore()
 }
}
function full(key){
 const m=pics[key],W=4*m.w+112
 const c=board(W,m.h*2+198,'第 '+m.id+' 关   /   '+titles[m.id],(m.en?'英文':'中文')+'   ·   '+m.w+' × '+m.h+'   /   离线对照',g=>{
   pair(g,m,28,166,m.w*2,m.h*2,[0,0,m.w,m.h],0)
 })
 save('compare-'+key,c)
}
function overview(){
 const W=1440,bw=672
 const rows=[
   ['zh33-390x845','01   急件教学',[126,166,228,109]],
   ['en56-360x640','02   英文六列',[0,130,360,155]],
   ['zh99-360x640','03   中文六列',[0,130,360,155]],
   ['en78-360x640','04   停带',[0,130,360,97]]
 ]
 const h=rows.reduce((a,[,,r])=>a+Math.round(r[3]*bw/r[2])+66,168)
 save('overview',board(W,h,'急件、教学与六列货架','R01   /   局部放大对照',g=>{
   let y=160
   for(const [key,title,crop]of rows){
    const bh=Math.round(crop[3]*bw/crop[2])
    for(const i of [0,1]){
     const x=W/4+i*W/2
     rect(g,x-bw/2,y,bw,bh+48,18,i?'#daecda':'#f0dec6')
     text(g,title,x,y+23,22,i?pine:'#664835','caption')
    }
    pair(g,pics[key],24,y+47,bw,bh,crop)
    y+=bh+66
   }
 }))
}
function build(){
 assert(!late(1.4,4)&&late(1.399,4))
 assert(checks.find(s=>s.key.startsWith('zh14')).spot.target===null)
 assert(checks.filter(t=>t.key.includes('33-')).every(t=>t.spot.timerLit))
 assert(checks.filter(t=>t.key.includes('51-')).every(t=>t.spot.target===1))
 overview()
 for(const key of ['zh33-390x845','en56-360x640','zh99-360x640','en78-360x640','zh51-360x640','zh14-390x845'])full(key)
 const rows=['en33-360x640','en99-360x640','en78-360x840','zh56-430x932','zh51-390x845']
 const h=rows.map(k=>pics[k].h/pics[k].w*264)
 save('sizes',sheet(1432,Math.ceil(Math.max(...h))+174,g=>{
  rect(g,0,0,g.canvas.width,g.canvas.height,0,'#f8efde')
  head(g,g.canvas.width,'补充画幅与语言','R01   /   改版后')
  rows.forEach((k,i)=>{
   const {w,h:height,after,id,en}=pics[k],x=22+i*281
   text(g,(en?'EN':'中文')+'  ·  '+w+' × '+height,x+132,125,22,ink,'caption')
   g.drawImage(after,x,154,264,h[i])
  })
 }))
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(checks,null,1)+'\n')
}

;(async()=>{
 atlas=await loadImage(atlasPath("common"))
 for(const name of fs.readdirSync(src).filter(a=>a.endsWith('.json'))){
  const m=JSON.parse(fs.readFileSync(path.join(src,name)))
  m.base=await loadImage(path.join(src,m.key+'-stage.png'))
  m.old=await loadImage(path.join(src,m.key+'-before.png'))
  m.after=paint(m)
  pics[m.key]=m
  
 }
 await build()
 console.log(checks.length,checks.flatMap(t=>t.clocks).length,checks.flatMap(t=>t.labels).length)
})().catch(e=>{console.error(e);process.exitCode=1})
