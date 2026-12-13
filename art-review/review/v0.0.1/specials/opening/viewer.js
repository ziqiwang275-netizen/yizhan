'use strict'
;(()=>{
 const data=OpeningData,root='../../../../../',el=id=>document.getElementById(id)
 const group=el('group'),stage=el('stage'),win=el('win'),play=el('play'),time=el('time'),phone=el('phone')
 const g=phone.getContext('2d'),low=el('low'),tip=el('tip'),status=el('status')
 const cut=el('cut')
 const scenes=Object.values(data.cases)
 const types={normal:'普通',rush:'冲刺',boss:'章末',tutorial:'教学'}
 const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 const category=r=>String(r.chapter||r.mode)
 let active,token=0,raf=0,begin=0,poster=false
 function stop(){cancelAnimationFrame(raf);raf=0;play.textContent='播放'}
 function paint(){
  if(!active)return
  const ms=+time.value
  const a=Opening.render(g,active,ms,{low:low.ariaPressed==='true',hideTip:tip.ariaPressed!=='true'})
  g.canvas.dataset.at=String(a.t)
  el('clock').value=(ms/1000).toFixed(2)+' s'
  status.textContent=a.event?(a.event.age<0?'事件前':a.event.stopped?'停带中':a.event.packed?'已发货':active.r.event.name):a.paused?'教学时停':a.note?'归类提示':a.boxes.length?'来件 '+a.boxes.length:'等待首件'
 }
 function seek(ms){poster=false;stop();time.value=ms;paint()}
 function tick(now){
  time.value=Math.min(data.span,Math.round((now-begin)/10)*10)
  paint()
  if(+time.value>=data.span)stop()
  else raf=requestAnimationFrame(tick)
 }
 function run(){
  if(!active)return
  if(raf)return stop()
  if(innerWidth<=820)phone.scrollIntoView({block:'start'})
  if(poster||+time.value===data.span)time.value=0
  poster=false
  begin=performance.now()-Number(time.value)
  play.textContent='暂停';raf=requestAnimationFrame(tick)
 }
 const picks={L3:'03　大件',L14:'14　问号件',L21:'21　换品类',L24:'24　称重',L33:'33　急件',L41:'41　单品',L42:'42　退货',L47:'47　连发',L51:'51　下带',L56:'56　六列',L61:'61　夜市',L73:'73　团购',L81:'81　催件',L83:'83　抛锚',L99:'99　终章'}
 function populate(k){
  group.value=k
  stage.replaceChildren(...scenes.filter(r=>category(r)===k).map(r=>new Option(r.name,r.key)))
 }
 async function show(key,ms,index=-1){
  const src=data.cases[key],events=src.events||[],c=events[index],r=Opening.eventCase(src,c)
  const options=events.map((t,j)=>new Option(t.sec+' 秒 · '+t.name+(t.kind==='stall'?'':' · '+t.title)+(t.same?'（同时换速）':''),j))
  cut.replaceChildren(new Option('开场四秒','-1'),...options);cut.value=String(index)
  cut.parentElement.hidden=!events.length
  const e=data.frames[r.cards[+win.value]],{W,H}=e.o
  const version=++token,prior=active?.files||{}
  stop();play.disabled=true;active=null;phone.dataset.ready='';status.textContent='载入中'
  if(group.value!==category(r)||!stage.options.length)populate(category(r))
  stage.value=key
  phone.width=W*2;phone.height=H*2;phone.style.setProperty('--w',W+'px')
  g.setTransform(2,0,0,2,0,0)
  el('title').textContent=r.name+' · '+r.title
  el('cue').textContent=c?'触发':r.lesson?'首停':'首件'
  tip.disabled=!r.tip&&!r.lesson
  el('detail').textContent=c?'事件单测 · '+c.sec+' 秒触发，倍率 '+c.before+'× → '+c.after+'×。'+(c.kind==='stall'?'传送带停 3 秒，局内时钟继续。':c.kind==='urge'?c.title+'列响铃，加固计时加快。':c.gain?'团购收到发货回执，显示本次加分。':'没有发货回执，保持原列，不加分。')+'仅布置测试所需物件，分数从零起算。':[r.chapter?types[r.type]+'关　'+r.seconds+' 秒　目标 '+r.goal:r.date||'解压 · 不计时',
    r.cols+' 列 × '+r.rows+' 格',r.lanes===2?'双带':'单带',r.scale?'磅秤':'',r.bin?'异常箱':'',
    r.lesson?'首次教学在 '+(r.lesson.ms/1000).toFixed(2)+' 秒时停':r.tip?'归类提示 2.20 秒退场':'片区分拣'].filter(Boolean).join('　')
  for(const btn of el('jump').children)btn.ariaPressed=String(btn.dataset.id===key)
  if(ms==null)poster=true
  time.value=ms??(c?910:r.lesson?4000:r.tip?1550:3300)
  const files={}
  try{
   await Promise.all(Opening.paths(data,r,e).map(async f=>{
    if(prior[f]){files[f]=prior[f];return}
    const img=new Image();img.src=root+f;await img.decode();files[f]=img
   }))
   if(token!==version)return
   active=Opening.bind(data,r,e,files,make);paint()
   play.disabled=false;phone.dataset.ready=key+'_'+win.value+(c?'_'+index:'')
   history.replaceState(null,'','#'+key+(c?'/'+index:''))
  }catch(err){
   if(token===version){status.textContent='载入失败';console.error(err)}
  }
 }
 for(const [i,c]of data.chapters.entries())group.add(new Option((i+1)+' · '+c,i+1))
 group.add(new Option('每日无尽','daily'));group.add(new Option('解压模式','relax'))
 for(const [k,label]of Object.entries(picks)){
  const b=document.createElement('button');b.dataset.id=k;b.textContent=label;b.onclick=()=>show(k);el('jump').append(b)
 }
 data.windows.forEach((w,i)=>win.add(new Option(w.replace('x',' × '),i)))
 const index=data.windows.indexOf(innerWidth+'x'+innerHeight)
 win.value=String(index<0?1:index)
 const move=n=>show(scenes[(scenes.findIndex(r=>r.key===stage.value)+n+scenes.length)%scenes.length].key)
 el('prev').onclick=()=>move(-1);el('next').onclick=()=>move(1)
 group.onchange=()=>{populate(group.value);show(stage.value)}
 stage.onchange=()=>show(stage.value);cut.onchange=()=>show(stage.value,undefined,+cut.value)
 win.onchange=()=>show(stage.value,+time.value,+cut.value)
 play.onclick=phone.onclick=run
 phone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();run()}}
 time.oninput=()=>seek(+time.value)
 el('cue').onclick=()=>{const r=data.cases[stage.value];seek(+cut.value>=0?600:r.lesson?r.lesson.ms+170:r.belt[0].birth+200)}
 el('start').onclick=()=>seek(0)
 for(const btn of [tip,low])btn.onclick=()=>{btn.ariaPressed=String(btn.ariaPressed!=='true');paint()}
 low.ariaPressed=String(matchMedia('(prefers-reduced-motion:reduce)').matches)
 el('fit').onclick=()=>{
  const b=phone.classList.toggle('small')
  el('fit').ariaPressed=String(b);el('fit').textContent=b?'还原':'缩览'
  phone.scrollIntoView({block:'start'})
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 const [part,n]=location.hash.slice(1).split('/'),key=Object.hasOwn(data.cases,part)?part:'L41'
 show(key,undefined,data.cases[key].events?.[n]?+n:-1)
})()
