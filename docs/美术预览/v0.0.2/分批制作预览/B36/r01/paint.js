'use strict'
globalThis.Shop=(()=>{
 const {profiles,chapters,facilities,tasks,rewards,days,book}=B36
 const ink='#382319',pine='#104b3c',wine='#892923',muted='#614336',white='#fffdf3',mint='#164e42',cream='#fff2d6',gold='#ffdb73'
 const {min,max,round}=Math
 async function load(read){
  const im={}
  await Promise.all(Object.entries(B36.files).map(async([k,path])=>im[k]=await read(path)))
  return im
 }
 function render(g,im,id,s,down='',audit=null){
  const cfg=B36.windows[id],{W:w,H:h,v,nav:n,inset,bottom}=cfg,c=w/2,tiny=h===640,foot=h-bottom-56
  const hits=[],p=profiles[s.profile],u=s.view,box=(x,y,w,h,r,col,line=0)=>{
   g.beginPath();g.roundRect(x,y,w,h,r)
   if(line){g.lineWidth=line;g.strokeStyle=col;g.stroke()}else{g.fillStyle=col;g.fill()}
  }
  const hit=(key,x,y,w,h,off=false)=>hits.push({key,x,y,w,h,off})
  function txt(str,x,y,size,col=ink,limit=1000,align='center',floor=12){
   let t=String(str)
   const font=()=>{g.font=size+'px Round, sans-serif'}
   font()
   while(size>floor&&g.measureText(t).width>limit+.15){size--;font()}
   const width=g.measureText(t).width
   if(audit)audit({t,size,width,limit,col,x,y,align,g})
   const ref=g.measureText('关'),b=y+(ref.actualBoundingBoxAscent-ref.actualBoundingBoxDescent)/2
   g.textBaseline='alphabetic';g.textAlign=align;g.fillStyle=col;g.fillText(t,x,b,limit)
  }
  function icon(k,x,y,w,h=w){
   const data=B36.bookFrames[k],a=data?im.atlas:im[k]
   const [i,j,b,d]=data||[0,0,a.width,a.height],scale=min(w/b,h/d)
   g.drawImage(a,i,j,b,d,x-b*scale/2,y-d*scale/2,b*scale,d*scale)
  }
  function tile(k,x,y,w,h,r=16){
   const a=im[k],z=Math.floor(min(a.width,a.height)*.40),edge=min(r,w*.48,h*.48)
   const X=[0,z,a.width-z,a.width],Y=[0,z,a.height-z,a.height],xx=[x,x+edge,x+w-edge,x+w],yy=[y,y+edge,y+h-edge,y+h]
   for(let i=0;i<3;i++)for(let j=0;j<3;j++)g.drawImage(a,X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j],xx[i],yy[j],xx[i+1]-xx[i]+.23,yy[j+1]-yy[j]+.23)
  }
  function slab(k,x,y,w,h,r=15){
   box(x+.6,y+2,w-1,h-1,r*.76,'#3f251842');tile(k,x,y,w,h,r)
  }
  function btn(key,label,x,y,w,h,k='cream',sym='',off=false,pt=17){
   hit(key,x,y,w,h,off)
   const dy=down===key&&!off?3:0,cy=y+h*.47+dy/2
   slab(off?'biscuit':k,x,y+dy,w,h-dy,min(h*.4,19))
   if(sym)icon(sym,x+19,cy,18)
   if(off)box(x+1,y+1,w-2,h-3,12,'#eff5ed66')
   txt(label,x+w*.5+(sym?10:0),cy,pt,off?'#574330':ink,w-(sym?33:12),'center',14)
  }
  function line(x,y,X,Y,col='#ae7748',width=1){
   g.save();g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=col;g.setLineDash([3,3]);g.lineWidth=width;g.stroke();g.restore()
  }
  function chip(label,x,y,b,color=pine,fg=white,pt=14){
   box(x,y,b,21,8,color);txt(label,x+b/2,y+10,pt,fg,b-4)
  }
  function bank(){
   for(const [i,r] of cfg.resources.entries()){
    const {x,y,w,h}=r,cy=y+h*.45
    slab('pill',x,y,w,h,h/2);icon(['cash','heart','star'][i],x+17,cy,tiny?22:25)
    txt([s.cash,s.praise,p.stars+'/297'][i],x+w-10,cy,tiny?17:19,ink,w-41,'right',16)
   }
  }
  function header(){
   tile('jade',-12,0,w+24,h,18)
   const y=inset+4,ww=cfg.dy[0]-20
   g.drawImage(im.street,0,0,w,n-6);g.drawImage(im.leaves,-14,-8,91,75)
   box(0,n-5,w,3,1,'#79502b');box(0,n-6,w,2,1,'#ffdc95')
   slab('cream',11,y,ww,35,16)
   const sym={levels:'flag',rank:'cup',up:'upgrade',sign:'calendar',task:'task',book:'book'}[u]
   icon(sym,32,y+16,28)
   const title=u==='levels'?'第 '+(s.ch+1)+' 章 · '+chapters[s.ch].title:u==='book'?'包裹图鉴  '+s.collected.length+' / 30':Route.names[u]
   txt(title,45+(ww-40)/2,y+16,u==='levels'?20:22,pine,ww-43,'center',16)
   const [mx,my,mw,mh]=cfg.dy
   box(mx,my,mw,mh,18,'#193c36ed');box(mx+mw/2,my+7,1,mh-14,0,'#ffffff83')
   for(let i=-1;i<=1;i++)box(mx+mw*.25-2+7*i,my+mh/2-2,4,4,2,white)
   box(mx+mw*.74-7,my+mh/2-7,14,14,7,white,2);box(mx+mw*.74-2,my+mh/2-2,4,4,2,white)
   g.drawImage(im.counter_top,0,foot-6,w,h-foot+6)
   box(c-54,h-9,108,4,2,'#33251a')
   if(u!=='levels')bank()
   if(u==='rank'||u==='task'){
    btn('back','首页',12,foot,w*.30,48,'cream','back')
    btn(u==='task'?'sign':'start',u==='task'?'前往每日签到':days[s.day].boards[s.rank].attempts?'再战今日爆单':'立即冲榜',20+w*.30,foot,w*.70-32,48,'coral',u==='task'?'calendar':'flame',false,19)
   }else btn('back','返回主界面',c-94,foot,188,48,'cream','back')
  }
  function levels(){
   const a=chapters[s.ch],need=max(0,a.need-p.stars),bh=(foot-n-96)/5
   btn('prior','上章',12,n,83,48,'cream','prev',!s.ch)
   btn('later','下章',w-95,n,83,48,'cream','next',s.ch===9)
   box(101,n,w-202,48,12,'#124a3d')
   txt(a.theme,c,n+12,16,white,w-212)
   icon('star',c-(need?61:41),n+34,19);txt(need?p.stars+' / '+a.need+' · 差 '+need:p.stars+' 星章',c+10,n+34,15,gold,w-232)
   for(const [i,l] of a.levels.entries()){
    const wide=l.id===99,b=wide?w-24:(w-32)/2,x=12+i%2*(b+8),y=n+56+Math.floor(i/2)*(bh+8)
    const active=l.id===p.current,open=p.unlocked[l.id-1],rec=p.records[l.id],pressed=down==='go'+l.id&&open
    const sep=x+b-(wide?105:tiny?59:65),m=(x+sep)/2+1,rx=(sep+x+b)/2-1
    const main=sep-x-7,dy=pressed?2:0
    hit('go'+l.id,x,y,b,bh,!open)
    slab(active?'apricot':open?'cream':'mint',x,y+dy,b,bh-dy,15)
    if(active){box(x+1.4,y+dy+1,b-2.8,bh-dy-3,12,'#ffe791',2.5);box(x+4,y+dy+3.5,b-8,bh-dy-9,10,'#87391d',1.4)}
    line(sep,y+8,sep,y+bh-9,open?'#a46539':'#37685b')
    for(const Y of [y+1,y+bh-2])box(sep-3,Y-3,6,6,3,'#216355')
    let name=wide?'第 99 关 · 终极总 Boss':'第 '+l.id+' 关'
    const tag=({tutorial:'教学',boss:'Boss',rush:'冲分'})[l.type]||'普通'
    if(wide&&!active)icon('crown',x+24,y+bh*.23,27)
    if(active){
     icon('flag',x+15,y+bh*.23+dy,min(19,bh*.26))
     txt(name,m+12,y+bh*.23+dy,wide?20:18,ink,main-24,'center',15)
    }else txt(name,m+(wide?8:0),y+bh*.23+dy,wide?20:18,ink,main-(wide?24:0))
    txt(tag+' · '+l.duration+'s',m,y+bh*.49+dy,tiny?14:15,muted,main)
    txt('目标 '+l.targetScore,m,y+bh*.74+dy,tiny?14:16,pine,main)
    const span=b-(sep-x)-6
    if(active)chip('当前',rx-22,y+bh-26,44,pine,white,14)
    if(rec){
     const top=active?bh-26:bh
     icon(rec.grade,rx,y+top*.32,min(46,top*.49))
     for(let j=0;j<3;j++)icon(j<rec.stars?'full':'empty',rx+(j-1)*min(16,span/3),y+top*.73,min(16,top*.27))
    }else if(!open){
     icon('lock',rx,y+bh*.31,min(34,bh*.37))
     txt(need?'本章':'先过',rx,y+bh*.616,14,ink,span)
     txt(need?'未解锁':(l.id-1)+' 关',rx,y+bh*.813,13,ink,span)
    }else{
     icon(!wide?'clock':'crown',rx,y+(bh-23)*.47,min(39,(bh-28)*.78))
     if(!active)txt('开始',rx,y+bh*.78,15,pine,span)
    }
   }
  }
  function up(){
   const y0=n+v.rh+(tiny?28:36),b=(foot-y0-48)/6
   txt(s.msg||'设施升级   ·   每次提升 1 级',c,n+v.rh+(tiny?13:18),15,white,w-24)
   facilities.forEach((f,i)=>{
    const y=y0+i*(b+8),cy=y+b/2,L=s.levels[i],cur=f.states[L],next=f.states[L+1],ok=Route.canBuy(s,i)
    const x=tiny?63:70,tx=w-(tiny?104:110),bw=w-19-tx
    slab('cream',12,y,w-24,b,14)
    icon(f.id,(x+12)/2,cy,tiny?41:47)
    txt(f.name,x,y+b*.216,17,ink,tx-x-57,'left',16)
    txt('Lv.'+L+'/'+f.maxLevel,tx-6,y+b*.216,14,pine,54,'right')
    txt('当前  '+cur.short,x,y+b*.49,14,muted,tx-x-6,'left')
    txt(next?'下级  '+next.short:'已升至满级',x,y+b*.752,14,pine,tx-x-6,'left')
    const bh=min(57,b-11),key='buy'+i,dy=ok&&down===key?2:0
    hit(key,tx,cy-bh/2,bw,bh,!ok)
    slab(ok?'coral':next?'biscuit':'mint',tx,cy-bh/2+dy,bw,bh-dy,13)
    if(!next){icon('check',tx+15,cy,17);txt('已满级',tx+bw/2+10,cy-1,16,pine,bw-24)}
    else{
     icon('cash',tx+17,cy-bh*.213+dy,21)
     txt(cur.cost,tx+bw*.60,cy-bh*.213+dy,17,ink,bw-28)
     txt(ok?'升级':'差 '+(cur.cost-s.cash),tx+bw/2,cy+bh*.186+dy,16,ok?ink:wine,bw-7)
    }
   })
  }
  function bookPage(){
   const top=n+v.rh+23,bw=(w-48)/4,sy=top+52,bottom=foot-(tiny?76:109),pg=bottom-56
   const cw=(w-40)/3,rh=(pg-sy-32)/4,items=Route.shelf(s),total=Math.ceil(Route.list(s.filter).length/12)
   txt('已领 '+s.collected.length*20+' / 600 好评',c,top-12,14,white,w-44)
   Route.tabs.forEach((t,i)=>btn('tab'+i,t+' '+Route.list(i).length,12+i*(bw+8),top,bw,44,s.filter===i?'coral':'cream','',false,16))
   const active=items.find(e=>e.id===s.selected)||items[0]
   for(let i=0;i<12;i++){
    const x=12+i%3*(cw+8),y=sy+Math.floor(i/3)*(rh+8),cx=x+cw/2,e=items[i]
    if(!e){box(x,y,cw,rh,11,'#103f3848');box(x+2,y+2,cw-4,rh-4,10,'#b6e5c455',1);continue}
    const known=s.collected.includes(e.id),chosen=e===active,dy=down===e.id?2:0
    hit(e.id,x,y,cw,rh)
    slab(chosen?'apricot':known?'cream':'oat',x,y+dy,cw,rh-dy,13)
    if(chosen){
     box(x+1,y+1,cw-2,rh-2,11,'#ffdf71',2.4)
     box(x+4,y+4,cw-8,rh-8,8,pine,2)
    }
    const img=(known?'card_':'lock_')+e.id
    if(tiny){
     icon(img,x+23,y+rh*.48+dy,33,34)
     const name=known?e.name:'未解锁'
     if(name.length>4){
      txt(name.slice(0,3),x+cw*.666,y+rh*.32,14,ink,cw-48)
      txt(name.slice(3),x+cw*.666,y+rh*.65,14,ink,cw-48)
     }else txt(name,x+cw*.664,y+rh*.47,14,ink,cw-47)
    }else{
     icon(img,cx,y+(rh-27)*.5+dy,min(62,rh-36))
     txt(known?e.name:'未解锁',cx,y+rh-20+dy,15,known?ink:muted,cw-12)
    }
    if(!known)icon('lock',x+cw-13,y+13,tiny?12:17)
   }
   btn('prev','上页',12,pg,90,48,'cream','prev',!s.page)
   btn('next','下页',w-102,pg,90,48,'cream','next',s.page===total-1)
   txt((s.page+1)+' / '+total,c,pg+22,19,white,w-214)
   const known=s.collected.includes(active.id),bh=foot-bottom-8,dx=tiny?19:91
   slab('cream',12,bottom,w-24,bh,17)
   if(!tiny)icon((known?'card_':'lock_')+active.id,53,bottom+bh/2,65,65)
   const title=known?active.name+'  ·  '+active.trait:'尚未收集  ·  '+active.name
   const tip=known?active.quip:'遇到对应包裹并完成对局，解锁后好评 +20'
   const a=dx+(w-dx-20)/2
   txt(title,a,bottom+bh*(tiny?.29:.268),16,pine,w-dx-20)
   let cut=Math.ceil(tip.length/2)
   if(/[，。！？、」]/.test(tip[cut]))cut++
   let lines=tip.length>(tiny?22:Math.floor((w-dx-21)/14))?[tip.slice(0,cut),tip.slice(cut)]:[tip]
   lines.forEach((l,i)=>txt(l,a,bottom+bh*.638+(i-(lines.length-1)/2)*17,14,ink,w-dx-20))
  }
  function banner(title,sub,iconName,ht){
   const y=n+v.rh+5
   slab('mint',12,y,w-24,ht,17)
   icon(iconName,47,y+ht*.45,min(50,ht*.75))
   txt(title,78,y+ht*.305,tiny?17:20,pine,w-149,'left')
   txt(sub,78,y+ht*.661,14,ink,w-145,'left')
   icon('desk_left',w-47,y+ht*.5,min(66,ht*.94))
   return y+ht+8
  }
  function taskPage(){
   const top=banner('每日 0 点刷新',s.msg||'全部完成可领 600 钞票','task',tiny?63:89)
   const rh=(foot-top-24)/3
   for(const [i,t] of tasks.entries()){
    const y=top+i*(rh+8),x=w-110,cy=y+rh*.5,ok=Route.available(s,i),done=s.claimed[i]
    slab('cream',12,y,w-24,rh,18)
    icon(['clock','flame','check'][i],45,y+rh*.28,min(43,rh*.35))
    txt(t.title,74,y+rh*.195,tiny?20:22,pine,w-200,'left')
    txt(t.desc,74,y+rh*.39,15,ink,w-193,'left')
    line(28,y+rh*.534,w-30,y+rh*.534)
    const track=x-92
    box(28,y+rh*.765-6,track,12,6,'#ccad83')
    if(s.progress[i])box(29,y+rh*.765-5,(track-2)*s.progress[i]/t.target,10,5,'#15775b')
    txt(s.progress[i]+' / '+t.target,x-35,y+rh*.765,16,pine,60)
    icon('cash',x+16,y+rh*.273,27)
    txt('+'+t.rewardCash,x+59,y+rh*.273,20,ink,61)
    btn('claim'+i,done?'已领取':ok?'领取':'进行中',x,y+rh*.72-24,85,48,'coral',done?'check':'',!ok,16)
   }
  }
  function signPage(){
   const top=banner('累计已签 '+s.total+' 天',s.msg||'7 日循环  ·  断签不重置','calendar',tiny?61:85)
   const count=s.total%7||(+s.signed*7),cw=(w-40)/3,rh=(foot-top-80)/3
   for(const [i,r] of rewards.entries()){
    const today=i===count&&!s.signed,done=i<count,last=i===6
    const x=12+i%3*(cw+8),y=top+Math.floor(i/3)*(rh+8),b=last?w-24:cw,m=x+b/2
    slab(today?'apricot':done?'mint':'cream',x,y,b,rh,16)
    if(today)box(x+3,y+3,b-6,rh-7,11,'#88351c',2)
    for(const v of [x+15,x+b-15])icon('rivet',v,y+10,9)
    if(last){
     icon('heart',x+b*.175,y+rh*.49,min(72,rh*.62))
     txt('第 7 天',m-14,y+rh*.29,19,ink,105)
     txt('+'+r.amount+' 好评',m-14,y+rh*.64,23,wine,127)
     chip(done?'本轮已领':today?'今日可领':'满 7 天领取',x+b-111,y+rh*.5-11,95)
    }else{
     txt('第 '+r.day+' 天',m,y+rh*.19,16,ink,cw-19)
     icon('cash',m-22,y+rh*.47,28)
     txt(r.amount,m+15,y+rh*.47,20,ink,48)
     if(done)icon('check',m-20,y+rh*.76,18)
     txt(done?'已签':today?'今日可领':'待解锁',m+(done?8:0),y+rh*.76,15,pine,cw-13)
    }
   }
   btn('receive',s.signed?'今日已签到，明天再来':'立即签到   +'+rewards[count].label,26,foot-56,w-52,48,'coral',s.signed?'check':'',s.signed,19)
  }
  function rankPage(){
   const a=days[s.day],b=a.boards[s.rank],y=n+v.rh+5,bh=tiny?111:157
   slab('cream',12,y,w-24,bh,18)
   g.drawImage(im[a.card],474,10,114,112,21,y+bh*.225-20,41,40)
   txt(a.title,67,y+bh*.148,tiny?18:21,pine,w-158,'left')
   chip(a.tag,w-91,y+bh*.14-10,67)
   txt(a.key+'   ·   无设施加成',67,y+bh*.341,14,muted,w-87,'left')
   line(25,y+bh*.48,w-25,y+bh*.48)
   const rank=b.rank?'第 '+b.rank+' 名':b.attempts?'未上榜':'未挑战'
   for(const [i,[label,value]] of [['今日最佳',b.score],['今日排名',rank],['历史最高',b.history||'--']].entries()){
    const x=18+(w-36)*(i+.5)/3
    txt(label,x,y+bh*.61,14,muted,(w-36)/3)
    txt(value,x,y+bh*.814,tiny?18:22,i===1?wine:ink,(w-39)/3)
   }
   const top=y+bh+4,bottom=foot-8,rh=(bottom-top-(tiny?23:33)-(tiny?24:36))/10
   const col=[w*.105,w*.19,w*.53,w*.682,w-24],head=tiny?23:33
   function cells(vals,Y,colr,isHeader=false,player=false){
    vals.forEach((value,i)=>{
     const limit=[43,w*.261,54,45,w*.187][i]
     let t=String(value),size=isHeader?14:i===4?16:tiny?14:16
     if(i===1){
      g.font=size+'px Round, sans-serif'
      if(g.measureText(t).width>limit){
       while(t.length&&g.measureText(t+'…').width>limit)t=t.slice(0,-1)
       t+='…'
      }
     }
     if(i===0&&!isHeader&&value===1)icon('crown',col[0],Y,min(26,rh-3))
     else txt(t,col[i],Y,size,i===4&&!isHeader&&!player?gold:colr,limit,i===4?'right':i===1?'left':'center')
    })
   }
   cells(['名次','驿站店长','存活','连击','得分'],top+head/2,white,true)
   for(const [i,r] of b.rows.entries()){
    const yy=top+head+i*rh
    box(12,yy,w-24,rh-2,7,r.isPlayer?'#ffe79c':i<3?'#184d40':i%2?'#125749':'#164f43')
    cells([r.rank,r.name,r.duration+'s',r.maxCombo,r.score],yy+rh/2-1,r.isPlayer?ink:white,false,r.isPlayer)
   }
   const note=b.rank?b.tier+(b.rank>10?'  ·  未进前 10 名':'  ·  今日第 '+b.rank+' 名'):['超重件拖到磅秤，急件优先','点问号扫码，按商品归类','大件占两格，易碎件点货架加固','上下双传送带','退货件投异常箱'][s.day]
   box(12,bottom-(tiny?23:33),w-24,tiny?23:33,7,'#114b40')
   txt(note,c,bottom-(tiny?11:17),15,gold,w-32)
  }
  function home(){
   g.drawImage(im[id+'home'+s.mode],0,0,w,h)
   bank()
   const ch=Math.ceil(p.current/10),label=s.mode?'每日无尽':'第 '+ch+' 章   ·   '+chapters[ch-1].title
   txt(label,c,v.my,16,pine,w-48)
   txt(s.mode?'进入今日爆单':(p.current===1?'开始':'继续')+'第 '+p.current+' 关',c-16,v.by,tiny?29:34,ink,w-137)
   txt('已收集 '+s.collected.length+' 种包裹',c,h-bottom-12,14,ink,146)
   const dots=Route.dots(s)
   cfg.targets.forEach(({x,y,w:b,h:d},i)=>{
    const key=['levels','rank','relax',s.mode?'rank':'go'+p.current,'up','book','task','sign'][i]
    hit(key,x,y,b,d)
    if(i>=4&&dots[i-4])icon('dot',x+b-12,y+4,16)
    if(down===key)box(x+1,y+1,b-2,d-2,12,pine,2)
   })
  }
  if(u==='home')home()
  else{
   header()
   ;({levels,up,task:taskPage,sign:signPage,book:bookPage,rank:rankPage})[u]()
  }
  return hits
 }
 return {render,load}
})()
