'use strict'
// Offline rehearsal only. Opening and B15 fixtures supply poses, scores and event order.
;((root)=>{
 const R=Routes17,U=UI17,H=Handling19,M=SortMotion
 const routes=[
  [1,'拿起与上架','拿起亮框里的西区箱，拖到西区。试着在回带途中重新拿起。'],
  [2,'满列发货','先放西区，再将下一件送至东区。看满列合盖、封箱与落章。'],
  [3,'大件入柜','看清加宽带。东区仅剩一格时也能收下这件大件。'],
  [4,'易碎加固','冲分牌退场后等待易碎件。先上架，再点击锁住的货架。'],
  [14,'扫码显形','先点问号件，等面单显形再拖动。滑出再松手会取消。'],
  [24,'超重称重','送到左下磅秤，观察称重、转入货架和落位。'],
  [33,'急件优先','拖动急件经过列牌。秒牌随行，教学时停期间保持读数。'],
  [42,'退货入箱','将退货袋送入右下异常箱，观察箱盖和件数。'],
  [51,'双带分拣','先处理下带，观察商品与生鲜列牌的对应关系。'],
  [56,'高峰三连包','按录制次序试拖三件。先用 VIP 补生鲜列，帮手接两列，再接上带急件和下带烘焙件。']
 ]
 const ids=routes.map(([n])=>'L'+n),group='连续分拣'
 for(const [n,title,note]of routes){
  const id='L'+n,p={id,group,n,title:n+' · '+title,note}
  R.pagesById[id]=p;R.pages.push(p)
 }
 const {load,preset}=R,{perform,game,advance}=U
 const alias={lesson:'L1',rush:'L4',rack:'L56'}
 R.preset=id=>{
  const u=preset(id)
  if(id==='home'||id==='levels')u.chapter=1
  return u
 }
 R.load=async(id,i,read,make,u=R.preset(id),keep)=>{
  const page=R.pagesById[id],n=page.n
  if(!n)return load(id,i,read,make,u)
  u.level=n;u.chapter=Math.ceil(n/10);u.mode='challenge'
  const canSee=k=>R.Q.data.levels.profiles[k].pages[u.chapter-1].cards.some(c=>c.id===n&&c.enabled)
  if(!canSee(u.levelProfile))u.levelProfile=['route','promo','fresh','night'].find(canSee)
  const v=await load(n===56?'rack':'selected',i,read,make,u)
  Object.assign(v,{id,page})
  const a=v.art,r=a.r
  if(n!==56){
   // Reuse the B16 texture cache. Only the revealed faces, lock and bin tick may be new.
   const extra=n===14?['region0']:n===24?['promo_parcel1']:n===4?['lock']:n===42?['rtnCheck']:[]
   for(const k of extra)if(!a.im[k]){
    const ref=OpeningData.library[k],src=ref.page||ref
    const pic=a.files[src]||await read('../../../../../'+src)
    let img=pic
    if(ref.crop){
     const [x,y,w,h]=ref.crop
     img=make(w,h);img.getContext('2d').drawImage(pic,x,y,w,h,0,0,w,h)
    }
    a.im[k]=img
   }
   if(n===14)a.im.scanZone0=a.im.region0
   Object.assign(a,{o:v.o,id:n,props:PropArt.make(a)})
  }
  const returning=u.rehearsal?.id===id?u.rehearsal:null
  delete u.rehearsal
  v.practice=new Session(v,keep?.practice?.s??returning?.state)
  v.time=n===56?1160:v.practice.s.phase==='intro'?v.practice.s.now:r.lesson.ms
  return v
 }
 U.game=(g,v)=>{
  if(v.practice)return v.practice.draw(g)
  const state=game(g,v)
  if(v.id==='props'&&v.u.rehearsal&&!v.paused&&!v.trial.modal&&!v.trial.pick){
   const y=v.o.inset
   U.add(v,'returnDrill',[6,y,106,44],'返回教学')
   U.cue(g,v,[8,y+2,102,35],'返回教学')
  }
  return state
 }
 U.advance=(v,dt)=>{
  if(v.practice&&!v.paused)v.practice.tick(dt)
  return advance(v,dt)
 }
 U.perform=(v,k)=>{
  if(k==='returnDrill'&&v.u.rehearsal&&v.targets.some(t=>t.id===k))return v.u.rehearsal.id
  if(v.practice&&v.targets.some(t=>t.id===k)){
   if(k==='tryProps'){
    v.u.rehearsal={id:v.id,state:{...v.practice.s}}
    return 'props'
   }
   if(k==='nextDrill')return ids[ids.indexOf('L'+v.practice.n)+1]||'win'
   if(k==='repeat')return v.id
   if(k==='practiceAction'){v.practice.keyboard();return}
  }
  const next=perform(v,k)
  if(next==='selected'&&ids.includes('L'+v.u.level))return 'L'+v.u.level
  return alias[next]||next
 }
 class Session{
  constructor(v,previous){
   this.v=v
   this.n=v.art.r.level
   this.data=TrainingSamples[this.n]
   this.s=previous?{...previous,hand:null,back:null,press:null,error:''}:
    {phase:this.n===4?'intro':this.n===14?'scan':'drag',index:0,now:0,born:0,error:'',until:0}
   if(previous?.phase==='flight')this.s.from={...previous.from,x:previous.from.x*v.o.W/previous.W,y:previous.from.y*v.o.H/previous.H}
   Object.assign(this.s,{W:v.o.W,H:v.o.H})
  }
  phase(p){this.s.phase=p;this.s.born=this.s.now}
  moving(){
   const s=this.s
   return !!(s.hand||s.back||s.error||s.now<s.settle||!['drag','scan','wrap','done'].includes(s.phase))
  }
  tick(dt){
   const {s,n,v}=this
   s.delta=dt;s.now+=dt
   if(s.now>=s.until)s.error=''
   if(s.back&&s.now-s.back.born>=s.back.duration)s.back=null
   if(n===56){H.tickPeak(s);return}
   const age=s.now-s.born
   switch(s.phase){
    case 'intro':
     v.time=Math.min(v.art.r.lesson.ms,age)
     if(v.time===v.art.r.lesson.ms)this.phase('drag')
     break
    case 'scanning':if(age>=600)this.phase('drag');break
    case 'wrapping':if(age>=400)this.arrive();break
    case 'weighing':
     if(age>=800){
      const [x,y,w,h]=v.o.scale
      this.fly({x:x+w*.20,y:y+h*.38,w:36*v.o.s})
     }
     break
    case 'flight':
     if(age>=145){
      if(n===4)this.phase('wrap')
      else this.arrive()
     }
     break
    case 'land':
     if(n===2&&s.index===0&&age>=350){s.index++;this.phase('drag')}
     else if(age>=680)this.phase('done')
   }
  }
  arrive(){this.phase('land')}
  fly(p){this.s.from={...p};this.phase('flight')}
  setup(){
   const {s,v,n,data}=this
   if(n===56)return H.peak(v,s)
   const {r}=v.art,o=v.o,l=r.lesson
   const landed=['land','done'].includes(s.phase),locked=['wrap','wrapping'].includes(s.phase)
   const z=n===2&&s.index?0:data.zone,age=s.now-s.born
   const f={low:v.low,t:l.ms+s.now,travel:l.ms/1000/r.travel,seconds:r.seconds-l.ms/1000,
    score:0,combo:0,overflow:0,chain:0,packed:0,flowLeft:0,stock:r.stock.map(a=>a.slice()),boxes:[],packs:[]}
   if(n===2&&s.index){f.stock[1].push(1);Object.assign(f,data.steps[0])}
   let b
   for(const p of r.belt){
    if(p.id===l.id&&(landed||locked||s.index||['flight','weighing'].includes(s.phase)))continue
    const focus=p.id===l.id
    const item={...p,p:(l.ms-p.birth+10)/1000/r.travel,face:p.face??(focus?data.zone:0),total:p.urgent,left:p.urgent-(l.ms-p.birth+10)/1000}
    if(n===2&&s.index)item.p+=2.2/r.travel
    if(n===14&&focus){
     if(s.phase==='scanning')item.scan=age
     if(s.phase==='drag')item.kind='normal'
    }
    f.boxes.push(item);if(focus)b=item
   }
   if(n===2&&s.index&&!landed&&s.phase!=='flight'){
    b={...data.extra,face:0,kind:'normal'};f.boxes.push(b)
   }
   for(const item of f.boxes)item.pos=M.belt(o,item)
   if(s.phase==='weighing')f.weigh=age
   if(locked){
    f.stock[z].push(z);Object.assign(f,data.steps[0])
    f.lock={z,duration:400,waiting:s.phase==='wrap',until:f.t+400-(s.phase==='wrap'?0:age)}
   }
   if(landed){
    const outcome=n===2?data.steps[s.index]:data.steps.at(-1)
    Object.assign(f,outcome)
    if(n!==42)f.stock[z].push(n===2?z:r.belt.find(a=>a.id===l.id).face??z)
    if(f.packed){
     f.chain=1;f.packs=[{z,at:f.t-age,stock:f.stock[z],points:f.score-(n===2||n===4?data.steps[0].score:0)}];f.stock[z]=[]
    }else f.land={z:n===42?-2:z,at:f.t-age,gain:f.score}
   }
   return {f,b,z}
  }
  begin(p){
   const {s,v,b}=this
   if(!this.touch||!M.hit(this.touch,...p))return false
   if(s.phase==='drag'){
    H.hand(v,s,b,p);return true
   }
   if(['scan','wrap'].includes(s.phase)){s.press=true;s.error='';return true}
   return false
  }
  move(p){
   const {s,v}=this
   if(s.press&&!M.hit(this.touch,...p))s.press=false
   H.move(v,s,p)
  }
  cancel(){
   const {s,b,v}=this
   if(s.hand)H.retract(v,s,b,'cancel',-1)
   s.press=false
  }
  end(){
   const {s,v,n,b,z}=this
   if(s.press){s.press=false;this.phase(s.phase==='wrap'?'wrapping':'scanning');return}
   if(!s.hand)return
   const target=s.hand.zone,dest=n===24?-3:n===42?-2:z
   if(target!==dest){
    const why=target===-1?'cancel':this.frame.lock?.z===target?'locked':n===56&&b.kind!=='vip'?'wrong':'miss'
    H.retract(v,s,b,why,target);return
   }
   const p=H.pos(v,s,b)
   s.hand=null
   if(n===56)H.commitPeak(s)
   else if(n===24)this.phase('weighing')
   else if(n===42)this.arrive()
   else this.fly(p)
  }
  keyboard(){
   if(!this.touch)return
   this.begin(M.mid(this.touch))
   if(this.s.hand)this.move(M.mid(this.goal))
   this.end()
  }
  info(){
   const {s,touch,goal,frame}=this
   return {phase:s.phase,step:s.index,outcome:s.error||'',touch:touch?.join(',')||'',goal:goal?.join(',')||'',held:!!s.hand,returning:!!s.back,score:frame?.score??0,packed:frame?.packed??0}
  }
  draw(g){return root.TrainingPaint(g,this)}
 }
 root.Training18={Session,routes,ids}
})(globalThis)
