import type { Node } from 'cc';
import { buildDailyLeaderboard, dailyRankTier } from '../core/daily';
import { getLevel } from '../core/levels';
import type { Settlement, Mode } from '../core/types';
import { getAdBackend } from '../platform/ad';
import { hasAffordableFacilityUpgrade, type SaveData, type RunMetaRewardSummary, type DailyEndlessSummary } from '../platform/storage';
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
  gap:number; chapterPraise:number; record:boolean; discounted:boolean;
  detail:boolean; toggle:()=>void;
  doubled:boolean; available:boolean; note:string;
}

export function drawResult(root:Node,f:Frame,data:ResultData,go:Record<Action,()=>void>) {
  const {s,save,levelId:id,daily:d,tier,gap,chapterPraise,mode}=data;
  const z=mode==='relax',win=s.cleared,end=win&&!getLevel(id+1);
  const level=getLevel(id),target=level?.targetScore??0;
  const {w,n,tiny,bh,last,main,actions,back,hero,topY,boxH}=resultLayout(f,z);
  const k=f.k,c=w/2,x=14,b=w-28,inner=b-30,cy=n+hero*.5;
  const header=stationery(root,f,false,true);
  header.tile('jade',-12,-12,w+24,f.height/k+24,20);
  header.box(0,0,w,f.height/k,0,'#002f2722');
  picture(root,'home','leaf',-17*k,-24*k,94*k,86*k);
  picture(root,'home','leaf',(w-77)*k,-24*k,94*k,86*k).setScale(-1,1,1);
  const cap=Math.min(188,f.titleRight/k-14);
  if(data.note)header.chip(data.note,14,f.top/k+5,cap,wine);
  else header.chip(d?'今日爆单':z?'解压分拣':'闯关挑战',14,f.top/k+5,Math.min(108,cap),'#083a32','#fff2d6');

  // 评级取本局，榜单取当日最好成绩。重排不再进入发奖流程。
  const today=save.dailyEndless.today;
  const board=d?buildDailyLeaderboard(d.dateKey,d.todayBest,today.bestDuration,today.bestCombo):null;
  const rank=dailyRankTier(s.score);
  const medals:Record<string,string>={'👑':'legend','💎':'platinum','🥇':'gold','🥈':'silver','🥉':'bronze'};
  const record=d?.isNewAllTimeBest?'刷新历史最佳':d?.isNewDailyBest?'刷新今日最佳':'';
  const title=d?'今日爆单':z?'整理完成':win?end?'全部通关':'第 '+id+' 关通过':s.failed?'爆仓了':'时间到';
  const dogW=Math.min(hero*1.09,w*(z?.51:.38)),dogX=w-dogW-2;
  const actor=resultActor(root,z?'rest':win||d?'win':'loss',(dogX+dogW/2)*k,topY*k,dogW*k);
  const med=tiny?60:76,mx=x+med/2+4,textX=z?dogX*.55:(mx+med/2+dogX)/2,tt=dogX-(z?12:mx+med/2)-8;
  const stamps:Array<(ms:number)=>void>=[];
  if(!z) {
    const grade=header.icon(d?'grade_'+medals[rank.icon]:s.grade,mx,cy,med);
    stamps.push(ms=>{const t=arrive(ms,195),a=.67+.33*t+.12*Math.sin(Math.PI*t);
      grade.setScale(a,a,1);grade.angle=(1-t)*10;});
  }
  header.txt(title,textX,cy-hero*.295,tiny?20:24,white,tt,'center',18);
  header.txt(z?s.placed:s.score,textX,cy-2,tiny?32:41,'#ffea95',tt,'center',26);
  if(z||d)header.txt(z?tier+'  ·  已上架':rank.name,textX,cy+hero*.27,tiny?16:18,white,tt);
  else for(let i=0;i<3;i++) {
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

  const {buttons,box,disk,slab,ticketBtn,control,line,icon,txt}=stationery(root,f,true);
  slab('cream',x,topY,b,boxH,18);
  const bad=!z&&!d&&!win;
  const remain=Math.max(1,Math.ceil((level?.duration??0)-s.duration));
  const hint=z?'慢慢来，轻松整理':board?
    (board.playerRank===1?'今日榜首  ·  '+(record||'保持第一'):board.playerRank?'今日第 '+board.playerRank+' 名   ·   超越 '+board.beatPercent+'% 店长':'本局未得分，暂未上榜'):
    gap?'还差 '+gap+' 颗星章解锁第 '+getLevel(id+1)?.chapter+' 章':end?'99 关全部通过！':
    s.failed?'溢出满格 · 还剩 '+remain+' 秒':!win?'未达 B 线 · 还差 '+s.shortfall+' 分':
    s.grade==='A'&&s.score>=target*1.5?'已达 S 线，溢出需 ≤ 1 次':data.record?'刷新本关最佳成绩！':'本关已通过';
  // 展开和收起只切换统计内容，到账区高度与开关热区保持不变。
  const basic=!chapterPraise&&!data.reward?.unlockedCodex.length&&!data.daily?.unlockedCodex.length&&!data.doubled&&!data.discounted;
  const credit=z?0:basic?45:Math.max(boxH*.255,data.reward?.unlockedCodex.length&&chapterPraise?73:60);
  const bay=back-credit;
  const toggleY=bay-(z?55:48);
  const short=f.compact||tiny,head=topY+(short&&data.detail?5:8),headH=short?(data.detail?28:35):47;
  const badge=bad?(s.failed?'receipt_overflow':'clock'):gap?'star':d?'crown':z?'cup':'receipt_medal';
  const badgeSize=headH+3,warm='#73371f';
  box(25,head,w-50,headH,12,bad?'#9f3926':gap?'#85431c':d?'#1e5871':pine);
  icon(badge,33+badgeSize/2,head+headH*.47,badgeSize);
  txt(hint,(w+badgeSize+5)/2,head+headH/2,short?16:19,white,w-69-badgeSize);
  let y=head+headH+(data.detail?3:5);
  if(d&&board) {
    const h=short?18:23;
    txt(board.playerRank&&board.nextRankName?'距「'+board.nextRankName+'」还差 '+board.gapToNext+' 分':'今日最高 '+d.todayBest+' 分',c,y+h*.4,short?14:16,warm,inner);
    y+=h;
    if(data.detail) {
      txt(d.dateKey+'   '+board.seedTag+'   ·   第 '+d.attemptsToday+' 次',c,y+h*.4,14,warm,inner);
      y+=h;
    }
  } else if(data.detail) {
    const h=short?17:26;
    if(z)txt('解压分拣   ·   '+tier+'档',c,y+h*.4,15,pine,inner);
    else ['B 线 '+Math.ceil(target*.6),'目标 '+target,'S 线 '+Math.ceil(target*1.5)].forEach((val,i)=>
      txt(val,c+(i-1)*(w-51)/3,y+h*.4,short?14:15,warm,(w-62)/3));
    y+=h;
  }
  const props=s.propsUsed;
  type Row=[string,string|number,string,string|number];
  const packs:Row=['打包',s.packs+' 次','最高链','×'+s.maxChain];
  const placed:Row=['上架',s.placed+' 件','最高连击',s.maxCombo];
  const rows:Row[]=d?[
    ['存活',s.duration.toFixed(1)+' 秒','本局',s.score],
    ['今日最佳',d.todayBest,'历史最佳',d.allTimeBest],packs,placed,
    ['万能件',s.vipPlaced??0,record||'今日挑战',record?'':d.attemptsToday+' 次']
  ]:[
    ['打包分',s.packScore,'放置分',s.placeScore],packs,placed,
    ['放错 / 弹回',s.wrong+' / '+s.rejected,'万能件',s.vipPlaced??0],
    ['溢出',s.overflow+' 次','用时',s.duration.toFixed(1)+' 秒'],
    z?['分拣得分',s.score,'节奏',tier]:['通关率',Math.round((level?.clearRate??0)*100)+'%','喘息/清仓/帮手',props.breath+' / '+props.clear+' / '+props.helper]
  ];
  // 结算只读。切换时保留相同的奖励区和底部按钮，不再次调用对局结算。
  if(!data.detail) {
    const stats=d ? [['存活',s.duration.toFixed(1)+' 秒','clock'],['今日最佳',d.todayBest,'crown'],['历史最佳',d.allTimeBest,'star']] as const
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
  if(!z&&reward) {
    const cash=reward.cashEarned,bonus=data.doubled?cash:0;
    const book=reward.unlockedCodex.map(e=>e.name).join('、');
    const notes:string[]=[];
    if(book)notes.push('图鉴「'+book+'」好评 +'+reward.praiseFromCodex);
    if(chapterPraise)notes.push('章节首通  ·  好评 +'+chapterPraise);
    if(!notes.length&&(bonus||data.discounted))notes.push(bonus?'视频奖励 +'+bonus:'重复通关  ·  钞票为一半');
    const top=bay+3,h=credit-12,width=w-54,dy=(h-4)/(notes.length+1),first=top+2+dy/2;
    line(x+11,bay-1,w-x-11,bay-1);
    for(const edge of [x,w-x])disk(edge,bay-1,5,'#165348');
    box(27,top,width,h,10,'#ffdf99');
    icon('cash',45,first,Math.min(26,dy+3));
    txt('到账 +'+(cash+bonus),62,first,short?16:19,pine,width*.48-30,'left',15);
    txt('共 '+save.cash+' 钞票',w-37,first,short?14:16,warm,width*.52-16,'right',14);
    if(notes.length&&dy>23)line(36,first+dy/2,w-36,first+dy/2,'#d89c55');
    notes.forEach((note,i)=>txt(note,c,first+dy*(i+1),short?14:15,i?wine:ink,width-14));
    const up=hasAffordableFacilityUpgrade(save),offer=up.affordable?half:b;
    if(bonus||!data.available) {
      box(x,actions,offer,bh,13,'#083c30');
      txt(bonus?'已追加 +'+bonus:'视频次数已用完',x+offer/2,actions+bh/2,16,white,offer-6);
    } else ticketBtn('video',(getAdBackend().isMock?'模拟':'视频')+' ×2  +'+cash,x,actions,offer,bh,go.video,'mint','video',false,true);
    if(up.affordable)control('up',c+5,actions,half,bh,false,go.up,()=>{
      slab('mint',c+5,actions,half,bh,16);
      icon('upgrade',c+26,actions+bh*.5,27);
      txt('去强化  '+up.cheapestCost,c+half/2+18,actions+bh*.28,16,ink,half-41);
      txt(up.cheapestName??'',c+half/2+18,actions+bh*.697,13,pine,half-41);
    });
  }
  const full=(key:Action,title:string,sym:string)=>ticketBtn(key,title,x,main,b,bh,go[key],'coral',sym);
  const secondary=(key:Action,title:string,sym:string,left=x,width=b)=>
    ticketBtn(key,title,left,last,width,bh,go[key],'cream',sym,false,width===half);
  if(z) {
    full('again','再来一次 · '+tier,'retry');
    secondary('home','返回首页','back');
  } else if(d) {
    full('again','再战今日 · 同一题','retry');
    secondary('board','今日爆单榜','crown',x,half);
    secondary('home','返回首页','back',c+5,half);
  } else if(!win||gap) {
    full('again','重玩本关','retry');
    secondary('levels',gap?'返回选关 · 补星章':'返回关卡列表','back');
  } else {
    full(end?'board':'next',end?'前往每日爆单榜':'下一关 · 第 '+(id+1)+' 关',end?'crown':'play');
    secondary('again','重玩本关','retry',x,half);
    secondary('levels','返回选关','back',c+5,half);
  }
  const toggleW=Math.min(inner,162);
  control('detail',c-toggleW/2,toggleY,toggleW,44,false,data.toggle,()=>{
    box(c-toggleW/2,toggleY+3,toggleW,36,18,'#91b89b');
    box(c-toggleW/2+1,toggleY+4,toggleW-2,34,17,data.detail?'#c1dcc2':'#e0ead1');
    txt(data.detail?'收起明细':'查看明细',c-10,toggleY+21,16,pine,toggleW-45);
    const arrow=icon('next',c+toggleW/2-27,toggleY+21,15);
    arrow.angle=data.detail?90:-90;
  });
  return {buttons,actor,animate};
}
