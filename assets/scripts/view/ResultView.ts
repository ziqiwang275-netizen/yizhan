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
  const {buttons,box,tile,slab,btn,control,line,icon,txt,chip}=stationery(root,f,false,true);
  tile('jade',-12,-12,w+24,f.height/k+24,20);
  box(0,0,w,f.height/k,0,'#002f2722');
  picture(root,'home','leaf',-17*k,-24*k,94*k,86*k);
  picture(root,'home','leaf',(w-77)*k,-24*k,94*k,86*k).setScale(-1,1,1);
  const cap=Math.min(188,f.titleRight/k-14);
  if(data.note)chip(data.note,14,f.top/k+5,cap,wine);
  else chip(d?'今日爆单':z?'解压分拣':'闯关挑战',14,f.top/k+5,Math.min(108,cap),'#083a32','#fff2d6');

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
    const grade=icon(d?'grade_'+medals[rank.icon]:s.grade,mx,cy,med);
    stamps.push(ms=>{const t=arrive(ms,195),a=.67+.33*t+.12*Math.sin(Math.PI*t);
      grade.setScale(a,a,1);grade.angle=(1-t)*10;});
  }
  txt(title,textX,cy-hero*.295,tiny?20:24,white,tt,'center',18);
  txt(z?s.placed:s.score,textX,cy-2,tiny?32:41,'#ffea95',tt,'center',26);
  if(z||d)txt(z?tier+'  ·  已上架':rank.name,textX,cy+hero*.27,tiny?16:18,white,tt);
  else for(let i=0;i<3;i++) {
    const sx=textX+(i-1)*(tiny?29:36),sy=cy+hero*.275,size=tiny?26:32;
    const empty=icon('empty',sx,sy,size);
    if(i>=s.stars)continue;
    const full=icon('full',sx,sy,size);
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

  slab('cream',x,topY,b,boxH,27);
  const bad=!z&&!d&&!win;
  const remain=Math.max(1,Math.ceil((level?.duration??0)-s.duration));
  const hint=z?'慢慢来，轻松整理':board?
    (board.playerRank===1?'今日榜首  ·  '+(record||'保持第一'):board.playerRank?'今日第 '+board.playerRank+' 名   ·   超越 '+board.beatPercent+'% 店长':'本局未得分，暂未上榜'):
    gap?'还差 '+gap+' 颗星章解锁第 '+getLevel(id+1)?.chapter+' 章':end?'99 关全部通过！':
    s.failed?'溢出满格 · 还剩 '+remain+' 秒':!win?'未达 B 线 · 还差 '+s.shortfall+' 分':
    s.grade==='A'&&s.score>=target*1.5?'已达 S 线，溢出需 ≤ 1 次':data.record?'刷新本关最佳成绩！':'本关已通过';
  const lead=z?boxH*.21:d?boxH*.265:boxH*.208;
  // 展开和收起只切换统计内容，到账区高度与开关热区保持不变。
  const basic=!chapterPraise&&!data.reward?.unlockedCodex.length&&!data.daily?.unlockedCodex.length&&!data.doubled&&!data.discounted;
  const credit=z?0:basic?45:Math.max(boxH*.255,data.reward?.unlockedCodex.length&&chapterPraise?73:60);
  const y=topY+lead,bay=back-credit;
  const toggleY=bay-(z?55:48);
  const step=(toggleY-y-4)/(d?5:6);
  const left=x+17,right=w-left;
  txt(hint,c,topY+lead*(data.detail?(d?.23:.34):d?.32:.5),tiny?16:20,bad?wine:pine,inner);
  if(d&&board) {
    txt(board.playerRank&&board.nextRankName?'距「'+board.nextRankName+'」还差 '+board.gapToNext+' 分':'今日最高 '+d.todayBest+' 分',c,topY+lead*(data.detail?.51:.7),tiny?14:16,muted,inner);
    if(data.detail)txt(d.dateKey+'   '+board.seedTag+'   ·   第 '+d.attemptsToday+' 次',c,topY+lead*.79,14,muted,inner);
  } else if(data.detail) {
    if(z)txt('解压分拣   ·   '+tier+'档',c,topY+lead*.71,16,muted);
    else ['B 线 '+Math.ceil(target*.6),'目标 '+target,'S 线 '+Math.ceil(target*1.5)].forEach((val,i)=>
      txt(val,c+(i-1)*inner/3,topY+lead*.72,tiny?14:16,muted,inner/3-3));
  }
  line(left,y,right,y);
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
    const h=toggleY-y, cell=(inner+6)/3, size=Math.min(h*.335,z?64:49);
    // 三栏互不遮挡。先画分隔线，再按图集集中画图标和文字，给阿柴的表演留出绘制预算。
    for(const x of [c-cell/2,c+cell/2])line(x,y+.19*h,x,y+.82*h,'#b1885c');
    // 每日第二栏的皇冠在票券图集，另外两枚在通用图集。
    for(const i of d?[0,2,1]:[0,1,2])icon(stats[i][2],c+(i-1)*cell,y+.27*h,size);
    stats.forEach(([label,value],i)=>{
      const center=c+(i-1)*cell;
      txt(label,center,y+.55*h,tiny?14:16,muted,cell-6);
      txt(value,center,y+.78*h,tiny?20:25,pine,cell-6);
    });
  } else rows.forEach(([a,v,m,l],i)=>{
    const cy=y+2+step*(i+.5),pt=step<18?13:tiny?14:16;
    const cell=(x:number,X:number,name:string,val:number|string)=>{
      const accent=!!d&&i<2||z&&i===5;
      if(val===''){txt(name,(x+X)/2,cy,pt,pine,X-x);return;}
      const width=Math.min(name.length>=7?X-x-52:78,name.length*pt);
      txt(name,x,cy,pt,muted,width,'left',12);
      txt(val,X,cy,accent?pt+2:pt,accent?pine:ink,X-x-width-2,'right',13);
    };
    cell(left,c-10,a,v);cell(c+10,right,m,l);
  });

  const half=(b-10)/2,reward=d??data.reward;
  if(!z&&reward) {
    const cash=reward.cashEarned,bonus=data.doubled?cash:0;
    const book=reward.unlockedCodex.map(e=>e.name).join('、');
    box(x+10,bay,b-20,credit-9,13,'#ffdf96');
    line(left,bay,right,bay,'#906036');
    const dy=(credit-9)/(basic?2:book&&chapterPraise?4:3);
    icon('cash',left+14,bay+dy,24);
    txt('到账 +'+(cash+bonus),left+30,bay+dy,tiny?16:19,pine,inner*.51-32,'left',15);
    txt('共 '+save.cash+' 钞票',right-7,bay+dy,tiny?14:16,ink,inner*.48,'right',14);
    if(book)txt('图鉴「'+book+'」好评 +'+reward.praiseFromCodex,c,bay+dy*2,tiny?14:16,ink,inner);
    if(chapterPraise)txt('章节首通  ·  好评 +'+chapterPraise,c,bay+dy*(book?3:2),tiny?14:16,wine,inner);
    if(!book&&!chapterPraise&&(bonus||data.discounted))txt(bonus?'视频奖励 +'+bonus:'重复通关  ·  钞票为一半',c,bay+dy*2,14,muted,inner);
    const up=hasAffordableFacilityUpgrade(save),offer=up.affordable?half:b;
    if(bonus||!data.available) {
      box(x,actions,offer,bh,13,'#083c30');
      txt(bonus?'已追加 +'+bonus:'视频次数已用完',x+offer/2,actions+bh/2,16,white,offer-6);
    } else btn('video',(getAdBackend().isMock?'模拟':'视频')+' ×2  +'+cash,x,actions,offer,bh,go.video,'mint','video',false,16);
    if(up.affordable)control('up',c+5,actions,half,bh,false,go.up,()=>{
      slab('mint',c+5,actions,half,bh,16);
      icon('upgrade',c+24,actions+bh*.48,23);
      txt('去强化  '+up.cheapestCost,c+half/2+14,actions+bh*.28,16,ink,half-36);
      txt(up.cheapestName??'',c+half/2+14,actions+bh*.69,13,'#09382c',half-36);
    });
  } else line(left,back-7,right,back-7);
  const full=(key:Action,title:string,sym:string)=>btn(key,title,x,main,b,bh,go[key],'coral',sym,false,20);
  if(z) {
    full('again','再来一次 · '+tier,'retry');
    btn('home','返回首页',x,last,b,bh,go.home);
  } else if(d) {
    full('again','再战今日 · 同一题','retry');
    btn('board','今日爆单榜',x,last,half,bh,go.board,'cream','cup');
    btn('home','返回首页',c+5,last,half,bh,go.home);
  } else if(!win||gap) {
    full('again','重玩本关','retry');
    btn('levels',gap?'返回选关 · 补星章':'返回关卡列表',x,last,b,bh,go.levels);
  } else {
    full(end?'board':'next',end?'前往每日爆单榜':'下一关 · 第 '+(id+1)+' 关',end?'cup':'next');
    btn('again','重玩本关',x,last,half,bh,go.again,'cream','retry');
    btn('levels','返回选关',c+5,last,half,bh,go.levels);
  }
  const toggleW=Math.min(inner,162);
  control('detail',c-toggleW/2,toggleY,toggleW,44,false,data.toggle,()=>{
    box(c-toggleW/2,toggleY+3,toggleW,37,17,data.detail?'#c0dec9':'#d3ebdb');
    txt(data.detail?'收起明细':'查看明细',c-10,toggleY+21,16,pine,104);
    const arrow=icon('next',c+42,toggleY+21,15);
    arrow.angle=data.detail?90:-90;
  });
  return {buttons,actor,animate};
}
