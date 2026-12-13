'use strict'
;(function(){
 const $=s=>document.getElementById(s),q=B07Gallery,groups=['levels','dialogs','results']
 const root='../../../../../',phone=$('phone'),sample=$('sample'),device=$('device')
 const select=(container,k)=>container.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)))
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 const load=async f=>{const img=new Image();img.src=root+f;await img.decode();return img}
 const label={wood:'木台',window:'窗景',transom:'窗框',helper:'探头阿柴',rim:'木边框',felt:'青毡',
  title:'章牌',controls:'操作按钮',status:'进度提示',cards:'关卡卡片',worktop:'台面',track:'传送带',headers:'列头底托',shelves:'空柜',
  actor:'阿柴',tools:'台面工具',dock:'道具栏',labels:'道具读数',meter:'仪表',signs:'分类牌',parcels:'架上货件',queue:'带上货件',
  scrim:'遮罩',paper:'单据底纸',header:'题头提示',stats:'统计明细',reward:'奖励栏'}
 let group='levels',mode='full',view,original,ready='',hide={},seq=0,targets=[]
 const index=()=>sample.value+'_'+device.value
 function choices(k){
  group=k;select($('group'),k);sample.replaceChildren()
  for(const [n,a] of q.gallery.entries())if(a.group===k)sample.add(new Option(a.name,n))
 }
 function hideControls(){
  for(const f of $('toggles').children)f.disabled=mode==='original'||mode==='base'&&f.dataset.slot==='ui'
  $('hit').disabled=mode==='base'
  $('reset').disabled=mode==='original'
  select($('mode'),mode)
 }
 function panel(){
  const {a,e}=view,$t=$('toggles')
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
  const bg=e.parts.map(p=>B07Draw.names[p.role]||p.role)
  if(e.group==='dialogs'){
   makeList('工位与陈设',bg.filter(k=>!['signs','actor'].includes(k)),'base')
   makeList('营业状态',['actor','meter','signs',...e.board.counts.some(Boolean)?['parcels']:[],
    ...e.board.queue==='empty'?[]:['queue'],...e.labels.length?['labels']:[]],'base')
   const m=DialogFX.model(view.o,q.data.dialogs,a.id,a.live)
   makeList('弹窗与提示',[...m.notice||m.stage==='done'&&m.kind==='revive'?[]:['scrim'],...m.card?['paper']:[],'header',...m.targets.length?['controls']:[]],'ui')
  }else{
   makeList('窗景与布告板',bg,'base')
   makeList(e.group==='levels'?'关卡与导航':'结算与表演',e.group==='levels'?['title','cards','status','controls']:['paper','actor','header','stats','reward','controls'],'ui')
  }
  hideControls()
 }
 function guides(g,o){
  g.save()
  for(const r of [o.wx,o.dy,[0,0,o.W,o.inset],[0,o.H-o.bottom,o.W,o.bottom]]){
   g.fillStyle='#f23e4550';g.fillRect(...r);g.strokeStyle='#fd5454';g.strokeRect(...r)
  }
  for(const {rect,enabled}of targets){
   g.setLineDash(enabled?[]:[3,3]);g.strokeStyle='#2e1f15';g.lineWidth=3;g.strokeRect(...rect)
   g.strokeStyle='#ffdb70';g.lineWidth=1.5;g.strokeRect(...rect)
  }
  g.restore()
 }
 function paint(){
  if(ready!==index()||mode==='original'&&!original)return
  const {o,e,a}=view
  const g=phone.getContext('2d')
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,o.W,o.H)
  const {info}=view.render(g,{mode,hide,reference:original})
  if(info&&mode==='full'&&!Object.values(hide).some(Boolean))targets=info.targets
  if($('hit').checked&&mode!=='base')guides(g,o)
  $('status').textContent=o.W+' × '+o.H+'　·　'+a.name+'　·　'+(mode==='original'?'原底图':mode==='base'?'底景':(e.bytes/1024).toFixed(1)+' KiB 底层')
  phone.dataset.ready=ready+'_'+mode
 }
 async function change(clear=true){
  const tag=++seq,id=index(),n=+sample.value,i=+device.value
  phone.dataset.ready='';delete $('status').dataset.error
  $('status').textContent='正在读取本地分件…'
  try{
   if(clear){
    ready='';original=null;hide={};targets=[];mode='full'
    $('toggles').replaceChildren();hideControls()
    const files=B07Candidate.files(q,n,i)
    const loaded=await Promise.all(files.map(async f=>[f,await load(f)]))
    if(tag!==seq)return
    view=B07Candidate.bind(q,n,i,Object.fromEntries(loaded),make)
    phone.width=2*view.o.W;phone.height=2*view.o.H;phone.style.width=view.o.W+'px'
    phone.setAttribute('aria-label',view.a.name)
    ready=id;panel()
   }
   if(mode==='original'&&!original){
    const img=await load(view.e.source)
    if(tag!==seq)return
    original=img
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
  const score=q.windows.map(s=>{const [x,y]=s.split('x').map(Number);return Math.abs(x-w)+Math.abs(y-h)*.42})
  return score.indexOf(Math.min(...score))
 }
 for(const [i,s]of q.windows.entries())device.add(new Option(s.replace('x',' × '),i))
 device.value=match()
 $('group').onclick=ev=>{const k=ev.target.dataset.k;if(k&&group!==k){choices(k);change()}}
 $('mode').onclick=ev=>{const k=ev.target.dataset.k;if(k&&ready===index()){mode=k;change(false)}}
 sample.onchange=device.onchange=()=>change()
 $('hit').onchange=()=>paint()
 $('reset').onclick=()=>{if(ready===index()){hide={};mode='full';panel();paint()}}
 const requested=new URLSearchParams(location.search).get('sample')
 const n=Number(requested),start=Number.isInteger(n)&&q.gallery[n]?n:0
 choices(q.gallery[start].group);sample.value=start;change()
})()
