'use strict'
globalThis.Art37=(()=>{

 const ink='#382319',pine='#104b3c',wine='#7c201a',muted='#614336',white='#fffdf3',mint='#164e42',cream='#fff2d6',gold='#ffea95'
 const {min,max,round}=Math
 async function load(read){
  const im={}
  await Promise.all(Object.entries(B37.files).map(async([k,path])=>im[k]=await read(path)))
  return im
 }
 function render(g,im,id,s,down='',audit=null,t=2400,low=false){
  const cfg=B37.windows[id],{W:w,H:h,v,nav:n,inset,bottom}=cfg,c=w/2,tiny=h===640,foot=h-bottom-56
  const hits=[],u=s.view,box=(x,y,w,h,r,col,line=0)=>{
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
   const data=null,a=im[k]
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
   if(sym){
    g.font=pt+'px Round, sans-serif'
    const iw=sym==='video'?24:21
    icon(sym,x+max(18,(w-g.measureText(label).width)*.5-6),cy,iw)
   }
   if(off)box(x+1,y+1,w-2,h-3,12,'#eff5ed66')
   txt(label,x+w*.5+(sym?13:0),cy,pt,off?'#574330':ink,w-(sym?37:12),'center',14)
  }
  function line(x,y,X,Y,col='#ae7748',width=1){
   g.save();g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=col;g.setLineDash([3,3]);g.lineWidth=width;g.stroke();g.restore()
  }
  function chip(label,x,y,b,color=pine,fg=white,pt=14){
   box(x,y,b,21,8,color);txt(label,x+b/2,y+10,pt,fg,b-4)
  }
  const {r,mode,key:k}=s,d=mode==='daily',z=mode==='relax',tier=B37.tiers[s.tier]
  const ease=(at,span)=>low?1:1-Math.pow(1-max(0,min(1,(t-at)/span)),3)
  function stamp(sym,x,y,size,scale=1){
   g.save();g.translate(x,y);g.scale(scale,scale);icon(sym,0,0,size);g.restore()
  }
  function top(){
   g.save();icon('leaves',30,19,94);g.translate(w,0);g.scale(-1,1);icon('leaves',30,19,94);g.restore()
   if(!s.note)chip('驿站不慌   /   '+(d?'今日爆单':z?'解压分拣':'闯关挑战'),14,inset+5,158,'#083a32',cream)
   const [x,y,b,h]=cfg.dy;box(x,y,b,h,20,'#09271fc9')
   txt('···',x+b*.25,y+h*.42,19,white);box(x+b/2,y+7,1,h-14,1,'#ffffff55')
   box(x+b*.75-7,y+h/2-7,14,14,7,white,1.5);box(x+b*.75-3,y+h/2-3,6,6,3,white)
  }
  function dialog(){
   const pause=u==='pause',rescue=u==='revive',buy=s.plate==='buy',helper=k==='helper',video=Flow37.ads(s)
   const mark=pause?'pause':rescue?'alert':buy?'breath':helper?'helper':'clear'
   const name=pause?'已暂停':rescue?'爆仓了，继续吗？':buy?'喘息救场':helper?'帮手无人机':'清仓打包'
   const caption=pause?(z?'解压分拣  ·  '+tier:d?'今日爆单  '+B37.tag:'挑战  ·  第 1 关'):rescue?(d?'今日爆单  ·  84000 分':k==='rescue'?'第 56 关  ·  65560 分':'第 99 关  ·  12345678 分'):'本局还可用 '+(k==='clear'?1:2)+' 次    ·    好评 '+s.praise
   const gap=10,bh=tiny?48:56,rows=pause||buy?3:2,info=rescue?(tiny?136:160):pause?58:88
   const W=w-44,H=(tiny?100:115)+info+rows*(bh+gap)+22,X=22,Y=round((h-H)/2)+10
   const base=Y+(tiny?88:103),by=base+info+18
   g.save();box(0,0,w,h,0,'rgba(21,25,36,'+(.59*ease(0,155))+')')
   g.translate(0,10*(1-ease(0,170)))
   slab('cream',X,Y,W,H,30)
   icon('rivet',X+21,Y+20,13);icon('rivet',w-X-21,Y+20,13)
   const sy=Y+(tiny?-2:2)
   box(c-32,sy-31,64,64,32,'#7a481453');box(c-32,sy-34,64,64,32,cream)
   icon(mark,c,sy-4,mark==='pause'?42:58)
   txt(name,c,Y+(tiny?46:50),tiny?24:27,rescue?wine:pine,W-38)
   txt(caption,c,base-18,16,muted,W-22)
   const ax=X+17,aw=W-34
   box(ax,base,aw,info,14,'#fffaf0');box(ax,base,aw,info,14,'#dcab70',1.2)
   function action(i,key,text,col='cream',sym='',off=false){
    btn(key,text,ax,by+i*(bh+gap),aw,bh,col,sym,off,i===0?19:17)
   }
   if(pause){
    txt(z?'换档会重新开始整理':d?'重开后仍是今日同一题':'本局还剩 30 秒',c,base+18,17,pine)
    txt(z?'已上架 37 件   ·   打包 12 次':d?'盲盒潮玩夜市   ·   已用时 02:51':'当前 0 分   ·   目标 200 分',c,base+40,15,muted)
    action(0,'resume','继续分拣','coral','next')
    action(1,z?'tier':'again',z?'切换到'+B37.tiers[(s.tier+1)%3]:d?'重开今日 · 同一题':'重开本关','mint','retry')
    action(2,z?'end':'back',z?'结束整理':d?'返回每日爆单榜':'返回关卡列表')
   }else if(rescue){
    txt(d?'保留分数和连击，继续冲榜':'已过 B 线，还要坚持 '+(k==='rescue'?7:114)+' 秒',c,base+21,17,wine,aw-10)
    line(ax+12,base+40,ax+aw-12,base+40)
    ;['清空带上包裹','溢出归零','停带 6 秒'].forEach((label,i)=>{
     const x=ax+aw/6*(1+2*i)
     icon(['sweep','reset','stop'][i],x,base+info*.49,tiny?36:46)
     txt(label,x,base+info-43,14,ink,aw/3-3)
    })
    txt('货架、分数和连击保留   ·   每局 1 次',c,base+info-17,14,pine,aw-6)
    action(0,'video','看视频复活 · 模拟','coral','video')
    action(1,'quit','放弃，进入结算')
   }else{
    txt(buy?'传送带暂停 10 秒':helper?'接下来 5 件自动上架':'选择一列有包裹的货架',c,base+20,18,pine)
    txt(buy?'同时获得 6 秒得分 ×2':helper?'计得分和连击':'看完视频后打包，计分计链',c,base+43,15,ink)
    txt(buy?(s.praise<50?'好评不足，还差 1':'兑换消耗 50 好评'):helper?'立即使用  ·  消耗 1 次道具视频':'选列前取消不扣次数',c,base+68,15,wine)
    if(buy)action(0,'buy',s.praise<50?'还差 1 好评':'用 50 好评兑换','coral','heart',s.praise<50)
    action(+buy,'video',video?(helper?'看视频获取':buy?'看视频获取':'选货架')+' · 余 '+video+'/2 · 模拟':'道具视频次数已用完',buy&&s.praise>=50?'mint':'coral','video',!video)
    action(+buy+1,'cancel','取消')
   }
   g.restore()
  }
  function result(){
   tile('jade',-12,-12,w+24,h+24,20);box(0,0,w,h,0,'#002f2722');top()
   const win=r.cleared,end=r.id===99&&win,modeKey=z?'rest':win||d?'win':'loss'
   const bh=tiny?44:h===932?59:52,lower=h-bottom-8,actions=lower-(z?2:3)*(bh+8)+8
   const back=actions-11,hero=(tiny?103:h===932?183:157)+(z?(tiny?28:58):0),topY=n+hero,boxH=back-topY
   const x=14,b=w-28,inner=b-30,cy=n+hero*.5
   const title=d?'每日爆单':z?'整理完成':win?end?'全部通关':'第 '+r.id+' 关通过':r.failed?'爆仓了':'时间到'
   const dogW=min(hero*1.09,w*(z?.51:.38)),dogX=w-dogW-2
   const actor=Act.sample(modeKey,t,low)
   Rig35.result(g,im,modeKey,actor.pose,dogX,topY-dogW*.81,dogW)
   const med=tiny?60:76,mx=x+med/2+4,textX=z?dogX*.55:(mx+med/2+dogX)/2,tt=dogX-(z?12:mx+med/2)-8
   if(!z)stamp(d?r.medal:r.grade,mx,cy,med,.76+.24*ease(0,195))
   txt(title,textX,cy-hero*.295,tiny?20:24,white,tt,'center',18)
   txt(z?r.placed+' 件':r.score,textX,cy-2,tiny?32:41,gold,tt,'center',26)
   if(z||d)txt(z?tier+'  ·  已上架':r.tier,textX,cy+hero*.27,tiny?16:18,white,tt)
   else for(let i=0;i<3;i++){
    const a=i<r.stars?ease(i*90,150):1
    stamp(i<r.stars&&a?'full':'empty',textX+(i-1)*(tiny?29:36),cy+hero*.275,tiny?26:32,i<r.stars?.7+.3*a:1)
   }
   slab('cream',x,topY,b,boxH,27)
   const bad=!z&&!d&&!win
   const hint=z?'这次打包 '+r.packs+' 次，辛苦了！':d?(r.rank===1?'今日榜首  ·  '+r.record:'今日第 '+r.rank+' 名   ·   超越 '+r.beat+'% 店长'):
    r.gap?'还差 '+r.gap+' 颗星章解锁第 2 章':end?'99 关全部通过！':r.failed?'溢出满格 · 还剩 '+r.remain+' 秒':!win?'未达 B 线 · 还差 '+r.shortfall+' 分':r.grade==='A'&&r.score>=r.target*1.5?'已达 S 线，溢出需 ≤ 1 次':r.record?'刷新本关最佳成绩！':'本关已通过'
   const lead=z?boxH*.21:d?boxH*.285:boxH*.215,credit=z?0:boxH*.255
   const y=topY+lead
   const bay=back-credit,step=(bay-y-(z?20:8))/(d?5:6)
   const left=x+17,right=w-left
   const hx=tiny?16:20
   txt(hint,c,topY+lead*(d?.23:.34),hx,bad?wine:pine,inner)
   if(!d&&!z){
    ;['B 线 '+r.target*.6,'目标 '+r.target,'S 线 '+r.target*1.5].forEach((val,i)=>txt(val,c+(i-1)*inner/3,topY+lead*.72,tiny?14:16,muted,inner/3-3))
   }else if(d){
    txt(r.diff?'距「'+r.above+'」还差 '+r.diff+' 分':'今日最高 '+r.today+' 分',c,topY+lead*.51,tiny?14:16,muted,inner)
    txt(B37.day+'   '+B37.tag+'   ·   第 '+r.attempts+' 次',c,topY+lead*.79,14,muted,inner)
   }else txt('解压分拣   ·   '+tier+'档',c,topY+lead*.71,16,muted)
   line(left,y,right,y)
   const rows=d?[
    ['存活',r.duration.toFixed(1)+' 秒','本局',r.score],
    ['今日最佳',r.today,'历史最佳',r.history],
    ['打包',r.packs+' 次','最高链','×'+r.maxChain],
    ['上架',r.placed+' 件','最高连击',r.maxCombo],
    ['万能件',r.vipPlaced,r.record||'今日挑战',r.record?'':r.attempts+' 次']
   ]:[
    ['打包分',r.packScore,'放置分',r.placeScore],
    ['打包',r.packs+' 次','最高链','×'+r.maxChain],
    ['上架',r.placed+' 件','最高连击',r.maxCombo],
    ['放错 / 弹回',r.wrong+' / '+r.rejected,'万能件',r.vipPlaced],
    ['溢出',r.overflow+' 次','用时',r.duration.toFixed(1)+' 秒'],
    z?['分拣得分',r.score,'节奏',tier]:['通关率',r.rate+'%','喘息/清仓/帮手',r.propsUsed.breath+' / '+r.propsUsed.clear+' / '+r.propsUsed.helper]
   ]
   rows.forEach(([a,v,m,l],i)=>{
    const cy=y+4+step*(i+.5),pt=tiny?14:16
    const cell=(x,X,name,val)=>{
     const accent=d&&i<2||z&&i===5
     if(val===''){txt(name,(x+X)/2,cy,pt,pine,X-x);return}
     const width=min(name.length>=8?X-x-49:78,name.length*pt)
     txt(name,x,cy,pt,muted,width,'left',12)
     txt(val,X,cy,accent?pt+2:pt,accent?pine:ink,X-x-width-2,'right',13)
    }
    cell(left,c-10,a,v);cell(c+10,right,m,l)
   })
   if(!z){
    box(x+10,bay,b-20,credit-9,13,'#ffdf96')
    line(left,bay,right,bay,'#906036')
    const reward=credit-9,lines=2+!!r.chapter,dy=reward/(lines+1)
    icon('cash',left+14,bay+dy,24)
    txt('到账 +'+(r.cash+s.bonus),left+30,bay+dy,tiny?16:19,pine,inner*.51-32,'left',15)
    txt('共 '+(r.total+s.bonus)+' 钞票',right-7,bay+dy,tiny?14:16,ink,inner*.48,'right',14)
    if(r.book)txt('图鉴「'+r.book+'」好评 +'+r.praise,c,bay+dy*2,tiny?14:16,ink,inner)
    if(r.chapter)txt('章节首通  ·  好评 +'+r.chapter,c,bay+dy*3,tiny?14:16,wine,inner)
    if(!r.book&&!r.chapter)txt(s.bonus?'含视频奖励 +'+s.bonus:k==='repeat'?'重复通关  ·  钞票为一半':'本局分拣奖励',c,bay+dy*2,14,muted,inner)
   }else{
    line(left,back-7,right,back-7)
   }
   const half=(b-10)/2,last=lower-bh,main=last-bh-8
   const full=(key,title,color,sym)=>btn(key,title,x,main,b,bh,color,sym,false,20)
   if(!z){
    const two=!!r.upgrade,offer=two?half:b
    if(s.bonus||s.used===3){
     box(x,actions,offer,bh,13,'#083c30')
     txt(s.bonus?'已追加 +'+s.bonus:'视频次数已用完',x+offer/2,actions+bh/2,16,white,offer-6)
    }else btn('video','模拟 ×2  +'+r.cash,x,actions,offer,bh,'mint','video',false,16)
    if(two){
     const y=actions+(down==='up'?3:0)
     hit('up',c+5,actions,half,bh)
     slab('mint',c+5,y,half,actions+bh-y,16)
     icon('upgrade',c+24,y+bh*.48,23)
     txt('去强化  '+r.cost,c+half/2+14,y+bh*.28,16,ink,half-36)
     txt(r.upgrade,c+half/2+14,y+bh*.69,13,'#09382c',half-36)
    }
   }
   if(z){
    full('again','再来一次 · '+tier,'coral','retry')
    btn('home','返回首页',x,last,b,bh)
   }else if(d){
    full('again','再战今日 · 同一题','coral','retry')
    btn('board','今日爆单榜',x,last,half,bh,'cream','cup')
    btn('home','返回首页',c+5,last,half,bh)
   }else if(!win||r.gap){
    full('again','重玩本关','coral','retry')
    btn('levels',r.gap?'返回选关 · 补星章':'返回关卡列表',x,last,b,bh)
   }else{
    full(end?'board':'next',end?'前往每日爆单榜':'下一关 · 第 '+(r.id+1)+' 关','coral',end?'cup':'next')
    btn('again','重玩本关',x,last,half,bh,'cream','retry')
    btn('levels','返回选关',c+5,last,half,bh)
   }
  }
  if(u==='result'||s.r)result()
  else{
   g.drawImage(im[id+(u==='pick'?'pick':s.plate)],0,0,w,h)
   if(u==='direct')hit('use',16,cfg.ty,(w-50)/3,h-cfg.ty-bottom-6)
   if(u==='pick')hit('first',...cfg.first)
   if(!s.busy&&['pause','prop','revive'].includes(u))dialog()
  }
  if(s.busy||s.exit){
   hits.length=0
   const busy=!!s.busy,ok=!busy&&!s.exit.includes('未扣'),color=ok?pine:wine
   const y=round(h*.5)-48
   box(0,0,w,h,0,'#1313208a')
   slab('cream',13,y,w-26,96,22)
   icon(busy?'wait':ok?'done':'failed',c,y+24,38)
   txt(busy?'模拟视频播放中…':s.exit,c,y+66,18,busy?pine:color,w-54)
  }else if(s.note){
   if(u==='result'){
    box(10,inset+2,cfg.dy[0]-16,28,12,wine)
    txt(s.note,cfg.dy[0]*.5+2,inset+16,15,white,cfg.dy[0]-24)
   }else{box(16,n,w-32,32,12,wine);txt(s.note,c,n+16,16,white)}
  }
  return hits
 }
 return {load,render}
})()
