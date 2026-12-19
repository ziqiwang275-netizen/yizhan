import type { Node } from 'cc';
import { buildDailyLeaderboard, dailyRankTier } from '../core/daily';
import { getLevel, gradeTargets, MAX_STARS, S_MAX_OVERFLOW } from '../core/levels';
import type { Settlement, Mode } from '../core/types';
import { getAdBackend } from '../platform/ad';
import type { FacilityId } from '../core/meta';
import { recommendUpgrade, hasAffordableFacilityUpgrade, todayKey, type campaignGoal, type SaveData, type RunMetaRewardSummary, type DailyEndlessSummary } from '../platform/storage';
import { resultActor } from './ActorView';
import { picture } from './clay';
import type { Frame } from './layout';
import { stationery, ink, white, pine, wine, muted } from './MetaSurface';
import { reducedMotion } from './TapProxy';
import { arrive, resultLayout } from './resultLayout';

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
  const up=hasAffordableFacilityUpgrade(save);
  const {w,n,tiny,bh,last,main,actions,back,hero,topY,boxH}=resultLayout(f,z||(idle&&!up.affordable));
  const k=f.k,c=w/2,x=14,b=w-28,inner=b-30,cy=n+hero*.5;
  const header=stationery(root,f,false,true);
  // 街景保持原比例，柜台遮住街景下缘。阿柴位于台面和结算单之间。
  const side=Math.max(w,topY+12),lip=tiny?22:30;
  picture(root,'home','street',0,(topY+12-side)*k,side*k,side*k);
  if(idle) {
    const van=w*.21;
    picture(root,'home','van',(w-van-5)*k,(topY-van*.91-18)*k,van*k,van*.91*k);
  }
  picture(root,'home','counter_top',0,topY*k,w*k,f.height-topY*k);
  picture(root,'home','counter',-4*k,(topY-lip*.48)*k,(w+8)*k,lip*k);
  picture(root,'home','counter_lip',0,f.height-15*k,w*k,16*k);
  if(idle)picture(root,'home','flowers',21*k,(topY-64)*k,63*k,68*k,'fit');
  const cap=Math.min(188,f.titleRight/k-14);
  if(data.note)header.chip(data.note,14,f.top/k+5,cap,wine);
  else header.chip(d?'今日爆单':z?'解压分拣':'闯关挑战',14,f.top/k+5,Math.min(108,cap),'#083a32','#fff2d6');

  // 评级取本局，榜单取当日最好成绩。重排不再进入发奖流程。
  const today=save.dailyEndless.today;
  const board=d&&!idle?buildDailyLeaderboard(d.dateKey,d.todayBest,today.bestDuration,today.bestCombo):null;
  const rollover=d&&d.dateKey!==todayKey();
  const rank=dailyRankTier(s.score);
  const medals:Record<string,string>={'👑':'legend','💎':'platinum','🥇':'gold','🥈':'silver','🥉':'bronze'};
  const record=d?.isNewAllTimeBest?'刷新历史最佳':d?.isNewDailyBest?'刷新今日最佳':'';
  const title=d?'今日爆单':z?'整理完成':win?end?'全部通关':'第 '+id+' 关通过':s.failed?'爆仓了':'时间到';
  const dogW=idle?Math.min(hero*1.42,w*.64):Math.min(hero*1.12,w*(z?.51:.39));
  const dogCenter=idle?c:w-dogW/2-2;
  const actor=resultActor(root,idle?'loss':z?'rest':win||d?'win':'loss',dogCenter*k,(topY+3)*k,dogW*k);
  const med=tiny?56:70,mx=x+med/2+8,panelW=w*(z?.49:.59);
  const tt=panelW-(z?16:med+20),textX=x+panelW-tt/2-8;
  const stamps:Array<(ms:number)=>void>=[];
  if(!idle)header.slab('jade',x,n+2,panelW,hero-7,18);
  if(!z&&!idle) {
    const grade=header.icon(d?'grade_'+medals[rank.icon]:s.grade,mx,cy,med);
    stamps.push(ms=>{const t=arrive(ms,195),a=.67+.33*t+.12*Math.sin(Math.PI*t);
      grade.setScale(a,a,1);grade.angle=(1-t)*10;});
  }
  if(!idle) {
    header.txt(title,textX,cy-hero*.29,tiny?18:22,white,tt,'center',16);
    header.txt(z?s.placed:s.score,textX,cy-2,tiny?30:39,'#ffea95',tt,'center',24);
    if(z||d)header.txt(z?tier+'  ·  已上架':rank.name,textX,cy+hero*.26,tiny?16:18,white,tt);
  }
  if(!idle&&!z&&!d)for(let i=0;i<3;i++) {
    const sx=textX+(i-1)*(tiny?29:36),sy=cy+hero*.275,size=tiny?26:32;
    const empty=header.icon('empty',sx,sy,size);
    if(i>=s.stars)continue;
    const full=header.icon('full',sx,sy,size);
    stamps.push(ms=>{
      const a=arrive(ms-i*90,150);
      full.active=a>0;
      empty.active=!full.active;
      const scale=.62+.38*a+.18*Math.sin(a*Math.PI);
      full.setScale(scale,scale,1);
    });
  }
  let done=false;
  const animate=(ms:number)=>{
    if(done)return;
    if(reducedMotion())ms=330;
    stamps.forEach(draw=>draw(ms));
    done=ms>=330;
  };
  animate(0);

  const {buttons,box,slab,ticketBtn,control,line,icon,txt}=stationery(root,f,true);
  slab('cream',x,topY,b,boxH,18);
  const bad=!z&&!d&&!win;
  const remain=Math.max(1,Math.ceil((level?.duration??0)-s.duration));
  const hint=z?'慢慢来，轻松整理':board?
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
  const toggleY=bay-(z?55:48);
  const short=f.compact||tiny,head=topY+(short&&data.detail?5:8),headH=short?(data.detail?28:35):47;
  const badge=bad?(s.failed?'receipt_overflow':'clock'):gap?'star':d?'crown':z?'cup':'receipt_medal';
  const badgeSize=headH+3,warm='#73371f';
  let y=head+headH+(data.detail?3:5);
  if(idle) {
    txt('本局未计成绩',c,head+(short?18:26),short?23:29,pine,inner);
    txt('手动分拣至少 1 件才计成绩',c,head+(short?47:62),short?15:17,muted,inner);
    y=head+(short?65:85);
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
  } else if(data.detail&&!idle) {
    const h=short?17:26;
    if(z)txt('解压分拣   ·   '+tier+'档',c,y+h*.4,15,pine,inner);
    else ['B 线 '+B,'A 线 '+A,'S 线 '+S].forEach((val,i)=>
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
    z?['分拣得分',s.score,'节奏',tier]:['本关最佳',save.records[id]?.bestScore??'--','喘息/清仓/帮手',props.breath+' / '+props.clear+' / '+props.helper]
  ];
  // 结算只读。切换时保留相同的奖励区和底部按钮，不再次调用对局结算。
  if(!data.detail) {
    const stats=idle ? [['手动分拣',s.manualHandled,'shelf'],['自动分拣',s.placed-s.manualHandled,'helper'],['完成打包',s.packs,'clear']] as const
      : d ? [['存活',s.duration.toFixed(1)+' 秒','clock'],['今日最佳',d.todayBest,'crown'],['历史最佳',d.allTimeBest,'star']] as const
      : [['上架',s.placed,'shelf'],['打包',s.packs,'clear'],['最高连击',s.maxCombo,'flame']] as const;
    const top=y+2,h=toggleY-top-5,step=(w-54)/3,cell=step-5;
    stats.forEach(([label,value,symbol],i)=>{
      const cx=c+(i-1)*step;
      box(cx-cell/2,top,cell,h,12,'#f6e4be');
      box(cx-cell/2+1,top+1,cell-2,h-4,11,'#fff8e7');
      icon(symbol,cx,top+h*.255,Math.min(52,h*.355));
      txt(label,cx,top+h*.537,h<100?14:16,muted,cell-6);
      txt(value,cx,top+h*.774,h<100?20:25,pine,cell-8);
    });
  } else {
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

  const half=(b-10)/2,reward=d??data.reward;
  if(idle) {
    line(x+11,bay-1,w-x-11,bay-1);
    txt('本局未获得奖励',c,bay+credit*.44,16,muted,inner);
    if(up.affordable)ticketBtn('up','去强化  '+up.cheapestCost,x,actions,b,bh,go.up,'mint','upgrade',false,false,true);
  } else if(!z&&reward) {
    const cash=reward.cashEarned,bonus=data.doubled?cash:0;
    const book=reward.unlockedCodex.map(e=>e.name).join('、');
    const notes:string[]=[];
    if(book)notes.push('图鉴「'+book+'」好评 +'+reward.praiseFromCodex);
    if(chapterPraise)notes.push('章节首通  ·  好评 +'+chapterPraise);
    if(!notes.length&&(bonus||data.discounted))notes.push(bonus?'视频奖励 +'+bonus:'重复通关  ·  钞票为一半');
    const top=bay+3,h=credit-12,width=w-54,dy=(h-4)/(notes.length+1),first=top+2+dy/2;
    line(x+11,bay-1,w-x-11,bay-1);
    box(27,top,width,h,10,'#ffdf99');
    icon('cash',45,first,Math.min(26,dy+3));
    txt('到账 +'+(cash+bonus),62,first,short?16:19,pine,width*.48-30,'left',15);
    txt('共 '+save.cash+' 钞票',w-37,first,short?14:16,warm,width*.52-16,'right',14);
    if(notes.length&&dy>23)line(36,first+dy/2,w-36,first+dy/2,'#d89c55');
    notes.forEach((note,i)=>txt(note,c,first+dy*(i+1),short?14:15,i?wine:ink,width-14));
    const pick=mode==='challenge'?recommendUpgrade(save,data.need):null;
    const showUpgrade=up.affordable||(pick?.id==='clerk' && !save.facilities.clerk && data.goal.latest>=31);
    const offer=showUpgrade?half:b;
    if(bonus||!data.available) {
      txt(bonus?'已追加 +'+bonus:cash?'视频次数已用完':'手动满3件可获补贴',x+offer/2,actions+bh/2,16,ink,offer-6);
    } else ticketBtn('video',(getAdBackend().isMock?'模拟':'视频')+' ×2  +'+cash,x,actions,offer,bh,go.video,'mint','video',false,true,true);
    if(showUpgrade)control('up',c+5,actions,half,bh,false,go.up,()=>{
      slab('mint',c+5,actions,half,bh,16);
      icon('upgrade',c+26,actions+bh*.5,27);
      txt(pick?.saving?'还差 '+(pick.cost-save.cash):'去强化  '+(pick?.cost??up.cheapestCost),c+5+half/2,actions+bh*.28,16,ink,half-76);
      txt(pick?.name??up.cheapestName??'',c+5+half/2,actions+bh*.697,13,pine,half-76);
    });
  }
  const full=(key:Action,title:string,sym:string)=>ticketBtn(key,title,x,main,b,bh,go[key],'coral',sym,false,false,true);
  const secondary=(key:Action,title:string,sym:string,left=x,width=b)=>
    ticketBtn(key,title,left,last,width,bh,go[key],'cream',sym,false,width===half,true);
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
