'use strict'
const $=id=>document.getElementById(id),data=JSON.parse($('data').textContent)
const {modes,names,folder,link,render}=Comparison
const size=$('size'),seek=$('seek'),strip=$('strip'),play=$('play'),low=$('low'),still=$('still')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const pages=new Map(),images=new Map(),nav=document.querySelector('nav')
const notes={
 idle:'点任一关键帧看窗景。切换「静景对照」可在同一时刻只关掉环境动作。',
 lift:'0.36 秒同时拿起，0.54 秒窗景停住。各自按原速度投放，社区随后演示连包。',
 busy:'看急件秒牌、满列发货、扫码揭面和称重。急件在场时环境幅度为平时的 45%。',
 alarm:'社区和大促模拟溢出 2/3，后三景沿用原始警报。五景的环境动作均停止。'
}
const time=ms=>(ms/1000).toFixed(2),pressed=(e,v)=>e.setAttribute('aria-pressed',String(v))
const create=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
for(const win of data.windows)size.add(new Option(win.replace('x',' × '),win))
size.value=data.windows.find(w=>w===innerWidth+'x'+innerHeight)||data.windows[0]
low.checked=reduced.matches
let mode='idle',t=0,run=false,last=0,views=[],raf=0,seq=0
const cards=names.map(name=>{
 const wrap=document.createElement('figure'),cap=document.createElement('figcaption')
 const label=document.createElement('strong'),a=document.createElement('a'),sub=document.createElement('small')
 const crop=document.createElement('div'),canvas=create(1,1)
 label.textContent=name;a.textContent='单景 ↗';a.setAttribute('aria-label',name+'单景校样')
 canvas.setAttribute('aria-label',name+'回放')
 crop.className='crop';crop.append(canvas);cap.append(label,a);wrap.append(cap,crop,sub);strip.append(wrap)
 return {a,sub,canvas,g:canvas.getContext('2d')}
})
function load(n,url){
 const path=url.startsWith('data:')?url:new URL('../phase'+n+'/'+url,location.href).href
 if(!images.has(path))images.set(path,new Promise((yes,no)=>{
  const im=new Image();im.onload=()=>yes(im);im.onerror=()=>no(new Error('图片缺失'));im.src=path
 }))
 return images.get(path)
}
function scene(win,id){
 const key=win+'/'+id
 if(!pages.has(key)){
  const n=folder(id),api=sources[n],d=data.phases[n],find=url=>load(n,url)
  const open=n===1?api.Station.open(d,win,id,find):api.ShopReview.open(d,win,id,find,create)
  pages.set(key,open.then(v=>({...v,id,api,theme:n===1?'community':v.theme})))
 }
 return pages.get(key)
}
function halt(){run=false;last=0;cancelAnimationFrame(raf);raf=0}
function draw(){
 if(!views.length)return
 const clip=modes[mode],states=views.map((v,i)=>render(cards[i].g,v,mode,t,low.checked,still.checked))
 strip.dataset.levels=states.map(r=>r.level.toFixed(3)).join(',')
 strip.dataset.danger=states.map(r=>Number(r.danger)).join(',')
 strip.dataset.points=states.map(r=>r.score).join(',')
 strip.dataset.time=Math.round(t);strip.dataset.playing=+run
 seek.value=Math.round(t);$('time').value=time(t)+' / '+time(clip.duration)+' s'
 play.disabled=mode==='idle'&&(low.checked||still.checked)
 play.textContent=play.disabled?'已静止':run?'暂停':t===clip.duration?'重播':'播放'
 const active=[...$('steps').children].findLast(b=>+b.value<=t)
 for(const b of $('steps').children)b.setAttribute('aria-current',String(active===b))
}
function tick(now){
 if(!run)return
 if(last)t+=now-last
 last=now
 if(t>=modes[mode].duration){t=modes[mode].duration;halt()}
 draw()
 if(run)raf=requestAnimationFrame(tick)
}
function jump(ms){halt();t=ms;draw()}
async function show(){
 const token=++seq
 halt();views=[];t=0;play.disabled=true
 strip.dataset.ready=0;strip.style.visibility='hidden'
 const win=size.value,hash=location.hash.slice(1)
 mode=Object.hasOwn(modes,hash)?hash:'idle'
 const clip=modes[mode]
 for(const b of nav.children)pressed(b,b.value===mode)
 $('note').textContent='正在读取校样…'
 seek.max=clip.duration;seek.disabled=true
 $('steps').replaceChildren(...clip.steps.map(([ms,txt])=>{
  const b=document.createElement('button')
  b.value=ms;b.textContent=txt;b.onclick=()=>jump(ms);return b
 }))
 try{
  const selected=await Promise.all(clip.ids.map(id=>scene(win,id)))
  if(token!==seq)return
  views=selected
  const {W,H,hud}=views[0].o
  strip.style.setProperty('--w',W+'px')
  strip.style.setProperty('--ratio',W+'/'+H)
  strip.style.setProperty('--window',W+'/'+hud.y)
  cards.forEach(({a,sub,canvas,g},i)=>{
   a.href=link(clip.ids[i]);sub.textContent=clip.labels[i]
   canvas.width=W*2;canvas.height=H*2;g.scale(2,2)
  })
  seek.disabled=false;$('note').textContent=notes[mode]
  draw()
  Object.assign(strip.dataset,{mode,win,ready:1})
  strip.style.visibility=''
 }catch(error){
  if(token!==seq)return
  $('note').textContent='校样读取失败，请保留 B06、B12 的原有目录结构。';console.error(error)
 }
}
for(const [id,s]of Object.entries(modes)){
 const button=document.createElement('button')
 button.value=id;button.textContent=s.name
 button.onclick=()=>{if(id!==mode)location.hash=id;else jump(0)}
 nav.append(button)
}
function option(id,name,active){
 const b=$(id)
 strip.classList.toggle(name,active);pressed(b,active)
 b.onclick=()=>{pressed(b,strip.classList.toggle(name));strip.scrollLeft=0}
}
option('crop','windows',innerWidth<=850)
option('full','full',false)
play.onclick=()=>{
 if(run){jump(t);return}
 if(t>=modes[mode].duration)t=0
 run=true;last=0;draw();raf=requestAnimationFrame(tick)
}
seek.oninput=()=>jump(+seek.value)
size.onchange=()=>{pages.clear();images.clear();show()}
low.onchange=still.onchange=()=>jump(t)
reduced.onchange=()=>{low.checked=reduced.matches;jump(t)}
window.onhashchange=show
window.onblur=()=>jump(t)
window.onkeydown=e=>{if(e.key==='Escape')jump(t)}
document.onvisibilitychange=()=>{if(document.hidden)jump(t)}
show()
