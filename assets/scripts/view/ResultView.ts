import type { Node } from 'cc';
import { buildDailyLeaderboard, dailyRankTier } from '../core/daily';
import { getLevel, gradeTargets, MAX_STARS, S_MAX_OVERFLOW } from '../core/levels';
import type { Settlement, Mode } from '../core/types';
import { getAdBackend, rewardedAdsEnabled } from '../platform/ad';
import type { FacilityId } from '../core/meta';
import { recommendUpgrade, hasAffordableFacilityUpgrade, todayKey, type campaignGoal, type SaveData, type RunMetaRewardSummary, type DailyEndlessSummary } from '../platform/storage';
import { resultActor } from './ActorView';
import { picture } from './clay';
import type { Frame } from './layout';
import { stationery, ink, white, pine, wine, muted } from './MetaSurface';
import { reducedMotion } from './TapProxy';
import { arrive, challengeLayout, resultLayout } from './resultLayout';

type Action='home'|'levels'|'again'|'next'|'board'|'up'|'video';
export interface ResultData {
  mode:Mode; levelId:number; tier:string; save:SaveData; s:Settlement;
  reward:RunMetaRewardSummary|null; daily:DailyEndlessSummary|null;
  goal:ReturnType<typeof campaignGoal>; chapterPraise:number; record:boolean; discounted:boolean;
  need?:FacilityId;
  detail:boolean; toggle:()=>void;
  doubled:boolean; available:boolean; note:string;
}

export function drawResult(root:Node,f:Frame,data:ResultData,go:Record<Action,()=>void>) {
  const {s,save,levelId:id,daily:d,tier,chapterPraise,mode}=data;
  const z=mode==='relax',win=s.cleared,end=win&&!getLevel(id+1);
  const level=getLevel(id);
  const {B,A,S}=gradeTargets(level??{targetScore:0,chapter:0});
  const {stars,nextChapter,recommended:nextId,replay}=data.goal;
  const gap=win&&mode==='challenge'?data.goal.gap:0;
  const complete=stars===MAX_STARS;
  const idle=!z&&s.manualHandled===0;
  const ads=rewardedAdsEnabled();
  const reward=d??data.reward;
  const up=hasAffordableFacilityUpgrade(save);
  const pick=mode==='challenge'&&!idle?recommendUpgrade(save,data.need):null;
  const upgradeLabel = pick?.saving ? '还差 '+(pick.cost-save.cash) :
    (d?'闯关升级 ':'去强化  ')+(pick?.cost??up.cheapestCost);
  const showUpgrade=up.affordable||pick?.targeted||(pick?.id==='clerk' && !save.facilities.clerk && data.goal.latest>=31);
  // 无现金时仍提示正常补贴条件。关闭广告后不显示翻倍或额度占位。
  const showOffer=!idle && !!reward && (ads || !reward.cashEarned);
  const hasActions=showOffer||showUpgrade;
  const loss = s.packScore + s.placeScore - s.score;
  const card=mode==='challenge'&&!idle?challengeLayout(f,hasActions,loss>0?7:6):null;
  const {w,n,tiny,bh,last,main,actions,back,hero,topY:legacyTop,boxH}=resultLayout(f,z||!hasActions);
  const topY=card?.desk??legacyTop;
  const k=f.k,c=w/2,x=14,b=w-28,inner=b-30,cy=n+hero*.5;
  const header=stationery(root,f,false,true);
  // 街景保持原比例，柜台遮住街景下缘。阿柴位于台面和结算单之间。
  const side=Math.max(w,topY+12),lip=tiny?22:30;
  picture(root,'home','street',0,(topY+12-side)*k,side*k,side*k);
  if(card||idle) {
    const van=w*(card ? .25 : .21);
    picture(root,'home','van',(w-van-5)*k,(topY-van*.91-18)*k,van*k,van*.91*k);
  }
  picture(root,'home','counter_top',0,topY*k,w*k,f.height-topY*k);
  picture(root,'home','counter',-4*k,(topY-lip*.48)*k,(w+8)*k,lip*k);
  picture(root,'home','counter_lip',0,f.height-15*k,w*k,16*k);
  if(card)picture(root,'home','leaf',-17*k,-4*k,113*k,89*k,'fit');
  if(card||idle)picture(root,'home','flowers',21*k,(topY-64)*k,63*k,68*k,'fit');
  const cap=Math.min(188,f.titleRight/k-14);
  if(data.note)header.chip(data.note,14,f.top/k+5,cap,wine);
  else if(idle)header.chip(d?'今日爆单':'闯关挑战',14,f.top/k+5,Math.min(108,cap),'#083a32','#fff2d6');

  // 评级取本局，榜单取当日最好成绩。重排不再进入发奖流程。
  const today=save.dailyEndless.today;
  const board=d&&!idle?buildDailyLeaderboard(d.dateKey,d.todayBest,today.bestDuration,today.bestCombo):null;
  const rollover=d&&d.dateKey!==todayKey();
  const rank=dailyRankTier(s.score);
  const medals:Record<string,string>={'👑':'legend','💎':'platinum','🥇':'gold','🥈':'silver','🥉':'bronze'};
  const record=d?.isNewAllTimeBest?'刷新历史最佳':d?.isNewDailyBest?'刷新今日最佳':'';
  const title=d?'今日爆单':z?'整理完成':win?end?'全部通关':'第 '+id+' 关通过':s.failed?'爆仓了':'时间到';
  const dogW=card?card.dogW:idle?Math.min(hero*1.42,w*.64):Math.min(hero*1.12,w*(z?.51:.39));
  const dogCenter=idle||card?c:w-dogW/2-2;
  const actor=resultActor(root,idle?'loss':z?'rest':win||d?'win':'loss',dogCenter*k,(topY+(card?9:3))*k,dogW*k);
  const stamps:Array<(ms:number)=>void>=[];
  const gradeMark=(key:string,mx:number,my:number,size:number)=>{
    const grade=header.icon(key,mx,my,size);
    stamps.push(ms=>{const t=arrive(ms,195),a=.67+.33*t+.12*Math.sin(Math.PI*t);
      grade.setScale(a,a,1);grade.angle=(1-t)*10;});
  };
  if(card) {
    if(win)for(const [gx,gy,sz,rot] of [[-.49,.54,22,-6],[-.39,.66,13,5],[.31,.73,23,-14],[.41,.65,13,10]]){
      const spark=picture(root,'actor','shine',(c+gx*dogW)*k,(topY-gy*dogW)*k,sz*k,sz*k,'fit');
      spark.angle=rot;
      stamps.push(ms=>{const f=arrive(ms-70,260);spark.setScale(f,f,1);});
    }
    header.slab('cream',18,card.cardY,w-36,card.height,24);
    header.slab(win?'jade':'apricot',c-125,card.cardY-26,250,57,22);
    header.txt(win?title:'第 '+id+' 关 · '+title,c,card.cardY+1,25,win?white:'#592411',224);
  } else if(!idle) {
    const med=tiny?56:70,panelW=w*(z?.49:.59);
    const tt=panelW-(z?16:med+20),textX=x+panelW-tt/2-8;
    header.slab('jade',x,n+2,panelW,hero-7,18);
    if(d)gradeMark('grade_'+medals[rank.icon],x+med/2+8,cy,med);
    header.txt(title,textX,cy-hero*.29,tiny?18:22,white,tt,'center',16);
    header.txt(z?s.placed:s.score,textX,cy-2,tiny?30:39,'#ffea95',tt,'center',24);
    header.txt(z?tier+'  ·  已上架':rank.name,textX,cy+hero*.26,tiny?16:18,white,tt);
  }
  let done=false;
  const animate=(ms:number)=>{
    if(done)return;
    if(reducedMotion())ms=330;
    stamps.forEach(draw=>draw(ms));
    done=ms>=330;
  };

  const {buttons,box,slab,ticketBtn,control,line,icon,txt}=stationery(root,f,true);
  if(!card)slab('cream',x,topY,b,boxH,18);
  const bad=!z&&!d&&!win;
  const remain=Math.max(1,Math.ceil((level?.duration??0)-s.duration));
  const hint=board?
    rollover?'跨日 · 成绩计入开局日':(board.playerRank===1?'模拟榜首 · '+(record||'保持第一'):board.playerRank?'模拟榜第 '+board.playerRank+' 名 · 超越 '+board.beatPercent+'%':'本局未得分，暂未上榜'):
    gap?'还差 '+gap+' 颗星章解锁第 '+nextChapter+' 章':win&&complete?'全 '+MAX_STARS+' 星达成！':
    end?'已通关 · 还差 '+(MAX_STARS-stars)+' 星满星':
    s.failed?'溢出满格 · 还剩 '+remain+' 秒':!win?'未达 B 线 · 还差 '+s.shortfall+' 分':
    s.grade==='B'?'距 A 级还差 '+(A-s.score)+' 分':
    s.grade==='A'?(s.overflow>S_MAX_OVERFLOW?'S 级需溢出 ≤ 1 次':'距 S 级还差 '+(S-s.score)+' 分'):
    data.record?'刷新本关最佳成绩！':'本关已通过';
  // 展开和收起只切换统计内容，到账区高度与开关热区保持不变。
  const basic=!chapterPraise&&!data.reward?.unlockedCodex.length&&!data.daily?.unlockedCodex.length&&!data.doubled&&!data.discounted;
  const credit=z?0:basic?45:Math.max(boxH*.255,data.reward?.unlockedCodex.length&&chapterPraise?73:60);
  const bay=back-credit;
  const toggleY=card?card.divider-3:bay-(z?55:48);
  const short=f.compact||tiny,head=topY+(short&&data.detail?5:8),headH=short?(data.detail?28:35):47;
  const badge=bad?(s.failed?'receipt_overflow':'clock'):gap?'star':d?'crown':z?'cup':'receipt_medal';
  const badgeSize=headH+3,warm='#73371f';
  let y=head+headH+(data.detail?3:5);
  if(card){
    const {cardY,divider,t}=card;
    const top=cardY+34,room=divider-top;
    if(data.detail)y=top;
    else if(win){
      const sy=top+room*.28;
      gradeMark(s.grade,c-81,sy,48+19*t);
      txt(s.score,c+29,sy,35+12*t,pine,161);
      for(let i=0;i<3;i++){
        const earned=i<s.stars;
        const star=icon(earned?'full':'empty',c+(i-1)*(35+8*t),top+room*.625-(i===1?5:0),(i===1?34:27)+10*t);
        if(earned)stamps.push(ms=>{
          const a=arrive(ms-i*90,150),scale=.62+.38*a+.18*Math.sin(a*Math.PI);
          star.active=a>0;star.setScale(scale,scale,1);
        });
      }
      const hy=top+room*.865;
      const showCrown=data.record&&s.grade==='S'&&!gap&&!end;
      const labelW=txt(hint,c+(showCrown?15:0),hy,15+2*t,warm,w-88);
      if(showCrown)icon('crown',c-labelW/2-3,hy,23);
    }else if(s.failed){
      // 爆仓即使得分过线仍失败，不把已满的分数条当作通关进度。
      icon(badge,c,top+room*.20,29+10*t);
      txt(hint,c,top+room*.53,18+4*t,wine,w-70);
      txt('本局 '+s.score,c,top+room*.80,17,pine,w-70);
    }else{
      const center=top+room*.29;
      icon(badge,c-116,center,36+9*t);
      txt('还差 '+s.shortfall+' 分过关',c+24,center,20+5*t,wine,w-144);
      const labelY=top+room*.60;
      txt('本局 '+s.score,c-121,labelY,16,pine,115,'left');
      txt('过关分 '+B,c+121,labelY,16,warm,120,'right');
      box(c-121,labelY+18,242,10,5,'#ddc6a0');
      if(s.score>0)box(c-121,labelY+18,Math.min(242,242*s.score/B),10,5,'#22866a');
    }
    line(x+24,divider,w-x-24,divider,'#c8a875');
  } else if(idle) {
    txt('本局未计成绩',c,head+(short?18:26),short?23:29,pine,inner);
    txt('手动分拣至少 1 件才计成绩',c,head+(short?47:62),short?15:17,muted,inner);
    y=head+(short?65:85);
  } else if(z) {
    y=head+8;
  } else {
    box(25,head,w-50,headH,12,bad?'#9f3926':gap?'#85431c':d?'#1e5871':pine);
    icon(badge,33+badgeSize/2,head+headH*.47,badgeSize);
    txt(hint,(w+badgeSize+5)/2,head+headH/2,short?16:19,white,w-69-badgeSize);
  }
  if(d&&board) {
    const h=short?18:23;
    const chase=board.nextRankName?'距「'+board.nextRankName+'」还差 '+board.gapToNext+' 分':
      '挑战历史最佳 '+(d.allTimeBest+1);
    txt(s.score<d.todayBest&&!data.detail?'刷新今日最佳还差 '+(d.todayBest+1-s.score)+' 分':chase,c,y+h*.4,short?14:16,warm,inner);
    y+=h;
    if(data.detail) {
      txt(d.dateKey+'   '+board.seedTag+'   ·   第 '+d.attemptsToday+' 次',c,y+h*.4,14,warm,inner);
      y+=h;
    }
  } else if(data.detail&&!idle&&!z) {
    const h=short?17:card?23:26;
    ['B 线 '+B,'A 线 '+A,'S 线 '+S].forEach((val,i)=>
      txt(val,c+(i-1)*(w-51)/3,y+h*.4,short?14:15,warm,(w-62)/3));
    y+=h;
  }
  const props=s.propsUsed;
  type Row=[string,string|number,string,string|number];
  const packs:Row=['打包',s.packs+' 次','最高链','×'+s.maxChain];
  const placed:Row=z?['上架',s.placed+' 件','最高连击',s.maxCombo]:
    ['手动 / 自动',s.manualHandled+' / '+(s.placed-s.manualHandled),'最高连击',s.maxCombo];
  const rows:Row[]=idle?[
    ['手动分拣',s.manualHandled,'自动分拣',s.placed-s.manualHandled],packs,
    ['最高连击',s.maxCombo,'万能件',s.vipPlaced??0],
    ['溢出',s.overflow+' 次','用时',s.duration.toFixed(1)+' 秒']
  ]:d?[
    ['存活',s.duration.toFixed(1)+' 秒','本局',s.score],
    ['今日最佳',d.todayBest,'历史最佳',d.allTimeBest],packs,placed,
    ['万能件',s.vipPlaced??0,record||'今日挑战',record?'':d.attemptsToday+' 次']
  ]:[
    ['打包分',s.packScore,'放置分',s.placeScore],packs,placed,
    ['放错 / 弹回',s.wrong+' / '+s.rejected,'万能件',s.vipPlaced??0],
    ['溢出',s.overflow+' 次','用时',s.duration.toFixed(1)+' 秒'],
    z?['分拣得分',s.score,'节奏',tier]:['本关最佳',save.records[id]?.bestScore??'--',
      ads?'喘息/清仓/帮手':'喘息',ads?props.breath+' / '+props.clear+' / '+props.helper:props.breath]
  ];
  // 急件超时扣分后，分项合计应与本局总分一致。
  if (card && loss > 0) rows.splice(1, 0, ['急件超时', '-'+loss, '本局', s.score]);
  // 结算只读。切换时保留相同的奖励区和底部按钮，不再次调用对局结算。
  if(!data.detail&&!card) {
    // 只把首屏需要的数字放大，完整统计仍在明细。
    const stats=idle ? [['手动分拣',s.manualHandled+' / 1','shelf']] as const
      : d ? [['存活',s.duration.toFixed(1)+' 秒','clock'],['最高连击',s.maxCombo,'flame']] as const
      : [['打包',s.packs,'clear'],['最高连击',s.maxCombo,'flame']] as const;
    const top=y+2,h=toggleY-top-5,step=(w-64)/stats.length;
    stats.forEach(([label,value,symbol],i)=>{
      const cx=32+(i+.5)*step;
      if(i)line(cx-step/2,top+h*.15,cx-step/2,top+h*.85,'#c8a875');
      icon(symbol,cx,top+h*.235,Math.min(74,h*.39));
      txt(value,cx,top+h*.575,Math.min(32,h*.24),pine,step-15);
      txt(label,cx,top+h*.82,h<100?14:17,muted,step-9);
    });
  } else if(data.detail) {
    const step=(toggleY-y-4)/rows.length,span=(w-72)/2,pt=Math.min(16,step*.81);
    rows.forEach(([a,v,m,l],i)=>{
      const cy=y+step*(i+.5);
      if(i%2===0)box(24,y+i*step,w-48,step,5,'#f5e3c1');
      const cell=(left:number,name:string,val:number|string)=>{
        if(val===''){txt(name,left+span/2,cy,14,pine,span);return;}
        // 先量本局数字，再把剩余宽度给翻译后的标签。
        const used=txt(val,left+span,cy,pt,pine,span*.545,'right');
        txt(name,left,cy,pt,muted,span-used-4,'left');
      };
      cell(29,a,v);cell(c+7,m,l);
    });
    line(c,y,c,toggleY-4,'#c08e56');
  }

  animate(0);
  const half=(b-10)/2;
  if(idle) {
    line(x+11,bay-1,w-x-11,bay-1);
    txt('本局未获得奖励',c,bay+credit*.44,16,muted,inner);
    if(up.affordable)ticketBtn('up',upgradeLabel,x,actions,b,bh,go.up,'mint','upgrade',false,false,true);
  } else if(!z&&reward) {
    const cash=reward.cashEarned,bonus=data.doubled?cash:0;
    const book=reward.unlockedCodex.map(e=>e.name).join('、');
    if(card) {
      const praise=reward.praiseFromCodex+chapterPraise;
      const note=book?'图鉴解锁 '+book:chapterPraise?'本章首通':data.discounted?'重复通关  ·  钞票为一半':'';
      const rewardY=card.divider+(card.videoY-card.divider)*(note ? .36 : .5);
      const cashX=praise?c-41:c+17;
      icon('cash',cashX-51,rewardY,29);
      txt('+'+(cash+bonus),cashX,rewardY,22,pine,70);
      if(praise){
        icon('heart',c+30,rewardY,27);
        txt('+'+praise,c+77,rewardY,22,pine,69);
      }
      if(note)txt(note,c,card.videoY-15,15,warm,w-80);
    }else{
      const notes:string[]=[];
      if(book)notes.push('图鉴「'+book+'」好评 +'+reward.praiseFromCodex);
      if(chapterPraise)notes.push('章节首通  ·  好评 +'+chapterPraise);
      if(!notes.length&&(bonus||data.discounted))notes.push(bonus?'视频奖励 +'+bonus:'重复通关  ·  钞票为一半');
      const top=bay+3,h=credit-12,width=w-54,dy=(h-4)/(notes.length+1),first=top+2+dy/2;
      line(x+11,bay-1,w-x-11,bay-1);
      box(27,top,width,h,10,'#ffdf99');
      const rewardWidth=txt('+'+(cash+bonus),c+16,first,short?18:22,pine,width-92);
      icon('cash',c-rewardWidth/2-5,first,Math.min(26,dy+3));
      if(notes.length&&dy>23)line(36,first+dy/2,w-36,first+dy/2,'#d89c55');
      notes.forEach((note,i)=>txt(note,c,first+dy*(i+1),short?14:15,i?wine:ink,width-14));
    }
    const split=showUpgrade&&showOffer;
    const offer=split?(card?half-14:half):card?238:b;
    const offerX=card?(split?x+14:c-offer/2):x;
    const offerY=card?.videoY??actions,offerH=card?44:bh;
    if(showOffer && (!cash||bonus||!data.available)) {
      txt(bonus?'已追加 +'+bonus:cash?'视频次数已用完':'手动满3件可获补贴',offerX+offer/2,offerY+offerH/2,16,ink,offer-6);
    } else if(showOffer && card) {
      const mock=getAdBackend().isMock;
      control('video',offerX,offerY,offer,44,false,go.video,()=>{
        const m=offerX+offer/2;
        box(offerX,offerY+3,offer,42,16,'#c6a970');
        box(offerX,offerY+1,offer,41,16,'#e4efd7');
        icon('video',offerX+20,offerY+21,21);
        if(showUpgrade){
          txt((mock?'模拟':'视频')+' ×2  +'+cash,m,offerY+21,15,pine,offer-62);
        }else{
          txt((mock?'模拟视频 · 再领 ':'看视频 · 再领 ')+cash,m,offerY+21,15,pine,156);
          icon('cash',m+94,offerY+21,23);
        }
      });
    } else if(showOffer) ticketBtn('video',(getAdBackend().isMock?'模拟':'视频')+' ×2  +'+cash,offerX,offerY,offer,offerH,go.video,'mint','video',false,true,true);
    if(showUpgrade){
      const left=split?c+5:c-offer/2,mid=left+offer/2;
      control('up',left,offerY,offer,offerH,false,go.up,()=>{
        slab('mint',left,offerY,offer,offerH,16);
        icon('upgrade',left+21,offerY+offerH*.5,27);
        txt(upgradeLabel,mid,offerY+offerH*.28,16,ink,offer-76);
        txt(pick?.name??up.cheapestName??'',mid,offerY+offerH*.697,13,pine,offer-76);
      });
    }
  }
  const full=(key:Action,title:string,sym:string)=>ticketBtn(key,title,card?23:x,card?.main??main,card?w-46:b,card?.mainH??bh,go[key],'coral',sym,false,false,true);
  const slots=win&&replay!==id?3:2;
  const cell=(w-38)/slots,footY=card?.last??last;
  function footButton(i:number,key:string,title:string,action:()=>void){
    ticketBtn(key,title,23+i*cell,footY,cell-8,45,action,'cream','',false,true,true);
  }
  const secondary=(key:Action,title:string,sym:string,left=x,width=b)=>{
    if(card)footButton(key==='levels'?0:2,key,title,go[key]);
    else ticketBtn(key,title,left,last,width,bh,go[key],'cream',sym,false,width===half,true);
  };
  if(z) {
    full('again','再来一次 · '+tier,'retry');
    secondary('home','返回首页','back');
  } else if(d) {
    full('again',rollover?'挑战新一日':'再战今日 · 同一题','retry');
    secondary('board','今日爆单榜','crown',x,half);
    secondary('home','返回首页','back',c+5,half);
  } else if(win&&replay===id) {
    full('again','再试一次 · 补星','retry');
    secondary('levels','返回选关','back');
  } else if(!win) {
    full('again','重玩本关','retry');
    secondary('levels','返回关卡列表','back');
  } else {
    const advance=replay?'补星 · 第 '+nextId+' 关':nextId===id+1?'下一关 · 第 '+nextId+' 关':'继续第 '+nextId+' 关';
    full(complete?'board':'next',complete?'前往每日爆单榜':advance,complete?'crown':'play');
    if(end&&!complete)secondary('board','今日爆单榜','crown',x,half);
    else secondary('again','重玩本关','retry',x,half);
    secondary('levels','返回选关','back',c+5,half);
  }
  if(card){
    footButton(1,'detail',data.detail?'收起明细':'查看明细',data.toggle);
    return {buttons,actor,animate};
  }
  const toggleW=Math.min(inner,162);
  control('detail',c-toggleW/2,toggleY,toggleW,44,false,data.toggle,()=>{
    box(c-toggleW/2,toggleY+3,toggleW,36,18,'#91b89b');
    box(c-toggleW/2+1,toggleY+4,toggleW-2,34,17,data.detail?'#c1dcc2':'#e0ead1');
    const gap=7,size=15;
    const used=txt(data.detail?'收起明细':'查看明细',c-(gap+size)/2,toggleY+21,16,pine,toggleW-45);
    const arrow=icon('next',c+(used+gap)/2,toggleY+21,size);
    arrow.angle=data.detail?90:-90;
  });
  return {buttons,actor,animate};
}
