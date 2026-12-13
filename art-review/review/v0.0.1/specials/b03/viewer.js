'use strict'
;(function(){
 const $=s=>document.getElementById(s),q=SortGallery,api=SortLayers
 const root='../../../../../',phone=$('phone'),sample=$('sample'),device=$('device')
 const select=(container,k)=>container.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)))

 const load=async f=>{const img=new Image();img.src=root+f;await img.decode();return img}
 const windows=q.windows
 let group='L1',mode='full',view,original,ready='',hide={},seq=0,targets=[]
 const index=()=>sample.value+'_'+device.value
 function choices(k){
  group=k;select($('group'),k);sample.replaceChildren()
  for(const a of q.samples)if(a.group===k)sample.add(new Option(a.title,a.id))
 }
 function hideControls(){
  for(const f of $('toggles').children)f.disabled=mode==='original'||mode==='base'&&f.dataset.slot==='ui'
  $('hit').disabled=mode==='base'
  const compare=$('mode').querySelector('[data-k="original"]')
  if(compare)compare.disabled=!view?.a.hero
  $('reset').disabled=mode==='original'
  select($('mode'),mode)
 }
 function panel(){
  const {a}=view,label=api.keys(view.e,a),$t=$('toggles')
  $t.replaceChildren()
  const makeList=(title,keys,slot)=>{
   if(!keys.length)return
   const fs=document.createElement('fieldset'),name=document.createElement('legend')
   name.textContent=title;fs.dataset.slot=slot;fs.append(name)
   for(const k of new Set(keys)){
    const row=document.createElement('label'),toggle=document.createElement('input')
    toggle.type='checkbox';toggle.checked=!hide[k];toggle.value=k
    toggle.onchange=()=>{hide[k]=!toggle.checked;paint()}
    row.append(toggle,label[k]);fs.append(row)
   }
   $t.append(fs)
  }
  const rows=group=>Object.keys(group).filter(k=>label[k])
  makeList('窗景、带身与柜体',rows(api.base),'base')
  makeList('台面、工位与道具',rows(api.station),'ui')
  makeList('库存、仪表与反馈',rows(api.moving),'ui')
  hideControls()
 }
 function guides(g,o){
  g.save()
  for(const r of [o.wx,o.dy,[0,0,o.W,o.inset],[0,o.H-o.bottom,o.W,o.bottom]]){
   g.fillStyle='#f23e4550';g.fillRect(...r);g.strokeStyle='#fd5454';g.strokeRect(...r)
  }
  for(const {rect,circle}of targets){
   g.beginPath()
   if(rect)g.rect(...rect)
   else g.arc(...circle,0,Math.PI*2)
   g.strokeStyle='#2e1f15';g.lineWidth=3;g.stroke()
   g.strokeStyle=circle?'#9ffff7':'#ffdb70';g.lineWidth=1.5;g.stroke()
  }
  g.restore()
 }
 function paint(){
  if(ready!==index()||mode==='original'&&!original)return
  const {o,e,a}=view
  const g=phone.getContext('2d')
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,o.W,o.H)
  view.render(g,{mode,hide,original})
  if($('hit').checked&&mode!=='base')guides(g,o)
  $('status').textContent=o.W+' × '+o.H+'　·　'+a.title+'　·　'+(mode==='original'?'原稿':mode==='base'?'空台':q.routes[index()].files.length+' 件纹理')
  phone.dataset.ready=ready+'_'+mode
 }
 async function change(clear=true){
  const tag=++seq,id=index(),n=sample.value,i=+device.value
  phone.dataset.ready='';delete $('status').dataset.error
  $('status').textContent='正在读取本地分件…'
  try{
   if(clear){
    ready='';original=null;hide={};targets=[];mode='full'
    $('toggles').replaceChildren();hideControls()
    const {files}=q.routes[id]
    const loaded=await Promise.all(files.map(async f=>[f,await load(f)]))
    if(tag!==seq)return
    const scene=api.bind(q,n,i,Object.fromEntries(loaded))
    view={o:scene.e.o,a:scene.s,e:scene.e,render:scene.render}
    targets=scene.e.hits
    phone.width=2*view.o.W;phone.height=2*view.o.H;phone.style.width=view.o.W+'px'
    phone.setAttribute('aria-label','第 '+view.a.level+' 关'+' · '+view.a.title)
    ready=id;panel()
   }
   if(mode==='original'&&!original){
    const reference=await load(view.e.source.replace('/plates/','/hd/'))
    if(tag!==seq)return
    original=reference
   }
   hideControls();paint()
  }catch(err){
   if(tag!==seq)return
   $('status').dataset.error='1';$('status').textContent='无法绘制，请保留 art-review 的完整目录。'
   console.error(err)
  }
 }
 function match(){
  const {innerWidth:w,innerHeight:h}=window
  if(w>600)return 0
  const score=windows.map(s=>{const [x,y]=s.split('x').map(Number);return Math.abs(x-w)+Math.abs(y-h)*.42})
  return score.indexOf(Math.min(...score))
 }
 for(const [i,s]of windows.entries())device.add(new Option(s.replace('x',' × '),i))
 device.value=match()
 $('group').onclick=ev=>{const k=ev.target.dataset.k;if(k&&group!==k){choices(k);change()}}
 $('mode').onclick=ev=>{const k=ev.target.dataset.k;if(k&&ready===index()){mode=k;change(false)}}
 sample.onchange=device.onchange=()=>change()
 $('hit').onchange=()=>paint()
 $('reset').onclick=()=>{if(ready===index()){hide={};mode='full';panel();paint()}}
 const requested=new URLSearchParams(location.search).get('sample')
 const start=q.samples.find(s=>s.id===requested)||q.samples[0]
 choices(start.group);sample.value=start.id;change()
})()
