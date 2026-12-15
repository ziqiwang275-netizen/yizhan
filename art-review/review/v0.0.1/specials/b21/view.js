'use strict'
;(()=>{
 const $=s=>document.getElementById(s)
 const {data,levels,summary:s,globalDiff}=Review
 const group=$('group'),page=$('page')
 let id='home',pair=true,variant='new'
 const states={new:'新档',resume:'续玩',daily:'每日',relax:'解压',old:'B20 对照'}
 const go=k=>{location.hash=k}
 function show(){
  const hash=location.hash.slice(1)
  const item=data.find(t=>t.id===hash)
  const tab=hash==='chapters'?'levels':['changes','assets'].includes(hash)?hash:'pages'
  for(const b of document.querySelectorAll('nav button')){
   $(b.dataset.view).hidden=tab!==b.dataset.view
   b.setAttribute('aria-pressed',String(tab===b.dataset.view))
  }
  if(tab!=='pages')return
  if(item)id=item.id
  const r=data.find(t=>t.id===id)
  group.value=r.group
  page.replaceChildren(...data.filter(t=>t.group===r.group).map(t=>new Option(t.title,t.id)))
  page.value=id
  $('count').textContent=(data.indexOf(r)+1)+' / '+data.length
  $('before').hidden=!pair||!r.shot
  $('paired').hidden=!r.shot
  $('paired').textContent=pair?'只看新稿':'前后对照'
  if(r.shot)$('old').src='runtime/'+id+'.png'
  const entry=id==='home'&&variant!=='old'
  $('art').src=entry?'screens/entry-'+variant+'-1.webp':r.preview
  $('edition').textContent=entry?'B21 · '+states[variant]:'B20 · 软陶'
  $('test').href='../b20/index.html#'+id
  $('info').innerHTML='<em>'+r.decision+'</em><h1>'+r.title+'</h1><p class="note">'+(r.shot?'工程图来自 Cocos Web。两版进度与时点可不同。':'此页仅有代码核对与独立校样，未取工程截图。')+'</p>'
  $('states').replaceChildren()
  if(id==='home')for(const [k,v]of Object.entries(states)){
   const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-pressed',String(k===variant))
   b.onclick=()=>{variant=k;show()};$('states').append(b)
  }
  $('detail').innerHTML='<article><h2>当前游戏</h2><p>'+r.actual+'</p><div id="source">'+r.entry+' · '+r.source.split('#')[1]+'</div></article>'+
   '<article><h2>美术方案</h2><p>'+r.design+'</p><p class="note">'+r.fx+'</p></article>'+
   '<article><h2>验收重点</h2><p>'+r.check+'</p>'+(r.group==='连续分拣'?'<p class="note">'+r.note+'</p>':'')+'</article>'
 }
 for(const g of new Set(data.map(p=>p.group)))group.add(new Option(g,g))
 group.onchange=()=>go(data.find(r=>r.group===group.value).id)
 page.onchange=()=>go(page.value)
 for(const b of document.querySelectorAll('nav button'))b.onclick=()=>go(({pages:id,levels:'chapters'})[b.dataset.view]||b.dataset.view)
 for(const k of ['prev','next'])$(k).onclick=()=>go(data[(data.findIndex(r=>r.id===id)+(k==='prev'?-1:1)+data.length)%data.length].id)
 $('paired').onclick=()=>{pair=!pair;show()}
 $('diff').innerHTML=globalDiff.map((a,i)=>'<div class="panel"><h2>'+String(i+1).padStart(2,'0')+'　'+a.name+'</h2><p>'+a.actual+'</p><p class="note">'+a.design+'</p><article><p>'+a.check+'</p></article><small>'+a.entry+' · '+a.source.split('#')[1]+'</small></div>').join('')
 const chapter=$('chapter'),query=$('query')
 chapter.add(new Option('全部章节',''))
 for(let i=1;i<=10;i++)chapter.add(new Option('第 '+i+' 章',i))
 function list(){
  const q=query.value.trim()
  const rows=levels.filter(r=>(!chapter.value||r.chapter===+chapter.value)&&(!q||r.id===Number(q)||r.labels.join('').includes(q)))
  $('total').textContent=rows.length+' 关'
  $('tbody').innerHTML=rows.map(r=>'<tr><td>'+r.id+'</td><td>'+r.title+'</td><td>'+({tutorial:'教学',boss:'Boss',normal:'普通',rush:'冲分'}[r.mode]||r.mode)+'</td><td>'+r.cols+' / '+r.lanes+'</td><td>'+r.seconds+' 秒</td><td>'+r.goal+'</td><td>'+r.labels.join(' · ')+'</td><td><a href="../opening/index.html#L'+r.id+'">开场</a>'+(r.practice?'　<a href="#L'+r.id+'">练习</a>':'')+'</td></tr>').join('')
 }
 chapter.onchange=query.oninput=list;list()
 $('stats').innerHTML='<h2>'+s.active+' 份主选　·　'+s.tiers.选配+' 份分景选配　·　'+s.pages+' 张图集 / '+s.slots+' 个切片</h2><p>'+s.tiers.基础+' 份基础候选 + 18 份软陶材质 + 1 份扩充字体。旧首页 '+s.tiers.旧首页+' 份、旧重排图集 '+s.tiers.旧图集+' 份仅供对照。</p><p class="note">四档 644 组校样共读取 '+s.inputs+' 份源图。最高单组源图解码估算 '+s.peak[5]+' MiB，未计临时画布和 GPU 副本。工程包体、内存与真机帧率仍待实测。</p>'
 $('font').textContent='刷新最佳成绩！　恭喜通关　BOSS　0123456789　×2　+8160　'+Review.added
 $('tiles').innerHTML=Review.materials.map(m=>'<div><img loading="lazy" src="../b16/'+m.src+'" alt="'+m.key+'">'+m.role+'<small>'+m.width+' × '+m.height+'　'+(m.slice?'四边 '+m.slice:'整图')+'</small></div>').join('')
 addEventListener('hashchange',()=>{show();window.scrollTo(0,0)});show()
})()
