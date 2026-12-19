import { uiText, english } from './localization';
/** B47 配送票、经营卡和收藏册，只向 AppFlow 返回已有动作。 */
import type { Node } from 'cc';
import { getSortTheme, sortThemeForChapter } from '../core/categories';
import { buildDailyLeaderboard, buildDailyLevel, dailyRankTier, nextDailyTier } from '../core/daily';
import { chapterLevels, CHAPTER_COUNT, gradeTargets, MAX_STARS } from '../core/levels';
import {
  CHECK_IN_REWARDS, CODEX_ENTRIES, CODEX_REWARD_PRAISE, DAILY_TASKS, FACILITIES,
  upgradeCost, type DailyTaskId, type FacilityId,
} from '../core/meta';
import {
  canCheckInToday, checkInCycleDay, CHAPTER_STARS, ensureDailyEndlessToday, ensureDailyTasks,
  recommendUpgrade, campaignGoal, isDailyTaskClaimable, isUnlocked, todayKey, type SaveData,
} from '../platform/storage';
import type { Frame } from './layout';
import { briefEffect, entries, shelf, tabs, type CodexFilter } from './metaLayout';
import { gold, ink, muted, pine, surface, white, wine } from './MetaSurface';

export type { CodexFilter } from './metaLayout';
const {min,max}=Math;

export function buildLevelsScreen(root: Node,f: Frame,save: SaveData,ch: number,name: string,
  change: (chapter:number)=>void, start: (id:number)=>void,back: ()=>void) {
  const {w,c,n,tiny,levelH:h,buttons,btn,txt,icon,box,disk,tile,slab,control,line,chip}=
    surface(root,f,save,'第 '+ch+' 章 · '+name,'flag',back);
  const {stars,recommended:current,replay,gap}=campaignGoal(save);
  const threshold=CHAPTER_STARS[ch-1], need=max(0,threshold-stars);
  const chapter=chapterLevels(ch);
  const earned=chapter.reduce((sum,l)=>sum+(save.records[l.id]?.stars??0),0);
  const theme=getSortTheme(sortThemeForChapter(ch)).badge.split(' ').pop()!;
  btn('prior','上章',12,n,83,48,()=>change(ch-1),'cream','prev',ch===1);
  btn('later','下章',w-95,n,83,48,()=>change(ch+1),'cream','next',ch===CHAPTER_COUNT);
  box(101,n,w-202,48,12,'#124a3d');
  txt(theme,c,n+12,16,white,w-212);
  icon('star',c-(need?61:41),n+34,19);
  const progress=need?stars+' / '+threshold+' · 差 '+need:gap?'补星 · 差 '+gap:
    stars===MAX_STARS?'全 '+MAX_STARS+' 星':'本章 '+earned+' / '+chapter.length*3;
  txt(progress,c+10,n+34,15,gold,w-232);
  chapter.forEach((level,i)=>{
    const {id,type,duration}=level;
    const wide=id===99,b=wide?w-24:(w-32)/2,x=12+i%2*(b+8),y=n+56+Math.floor(i/2)*(h+8);
    const active=id===current,open=isUnlocked(save,id),rec=save.records[id];
    const stub=wide?102:tiny?56:65,sep=x+b-stub,m=(x+sep)/2,rx=sep+stub/2-1;
    const main=b-stub-11,span=stub-8;
    control('go'+id,x,y,b,h,!open,()=>start(id),()=>{
      if(open)slab(active?'apricot':'cream',x,y,b,h);
      else tile('locked_ticket',x,y,b,h,16);
      if(active) {
        box(x+.7,y+.8,b-1.4,h-2.4,13,'#ffda65',3);
        box(x+3.5,y+3.4,b-7,h-8.3,10,'#9e411a',1.6);
      }
      box(sep+3,y+5,span,h-12,9,active?'#fff1c5':open?'#e2aa5635':'#6faa983d');
      line(sep,y+6,sep,y+h-6,open?'#ae7648':'#568872');
      for(const yy of [y,y+h-1])disk(sep,yy,3.8,'#1f6356');
      const title=wide?'第 99 关 · 终极总 Boss':'第 '+id+' 关';
      const tag=type==='tutorial'?'教学':type==='boss'?'Boss':type==='rush'?'冲分':'普通';
      if(active) {
        const ht=tiny?22:27,cy=y+h*.239;
        box(x+7,cy-ht/2,main,ht,7,'#8b3217');
        disk(x+19.5,cy,9,'#ffe6a0');
        icon('flag',x+19.5,cy,15);
        txt(title,m+10,cy,wide?19:17,white,main-21);
      } else txt(title,m,y+h*.224,19,open?ink:'#234438',main);
      txt(tag==='普通'?duration+'s':tag+' · '+duration+'s',m,y+h*.507,15,open?'#73371f':'#395444',main);
      const targetW=min(main,wide?145:120);
      if(open)box(m-targetW/2,y+h*.748-10.5,targetW,21,7,active?'#fff2c9':'#c5e6c595');
      const {B,A,S}=gradeTargets(level);
      const goal=!rec?'B '+B:rec.stars===1?'A '+A:rec.stars===2?'S '+S:'最佳 '+(rec.bestScore??0);
      txt(goal,m,y+h*.748,16,pine,targetW-3);
      // 终章通关后当前票仍展示真实评级与星章，不能被开始标记覆盖。
      const badgeH=tiny?19:22;
      if(active) {
        const width=min(70,stub-13);
        chip(replay?'补星':'当前',rx-width/2,y+h*(rec ? .823 : .73)-badgeH/2,width,pine,white,14,badgeH);
      }
      if(!open) {
        icon('lock',rx,y+h*.266,min(33,h*.338));
        txt(need?'本章':'先过',rx,y+h*.57,13.5,pine,span);
        txt(need?'未解锁':(id-1)+' 关',rx,y+h*.788,14,ink,span);
      } else if(rec) {
        const room=active?h*.823-badgeH/2:h,d=min(17.5,span/3,room*.31);
        icon(rec.grade,rx,y+room*.346,min(45,room*.485));
        for(let j=0;j<3;j++)icon(j<rec.stars?'full':'empty',rx+(j-1)*d,y+room*.745,d);
      } else {
        if(wide)icon('crown',rx,y+h*.34,min(55,h*.49));
        else {
          const r=min(21,h*.208);
          disk(rx,y+h*.34,r,'#79351e');
          icon('play',rx+1,y+h*.34,r*1.08);
        }
        if(!active)txt('开始',rx,y+h*.75,15,pine,span);
      }
    });
  });
  return buttons;
}

export function buildUpgradesScreen(root:Node,f:Frame,save:SaveData,toast:string|null,buy:(id:FacilityId)=>void,back:()=>void,need?:FacilityId) {
  const {w,c,n,rh,tiny,upY,upH:b,buttons,txt,icon,slab,box,chip,control}=surface(root,f,save,'驿站升级','upgrade',back);
  const pick=recommendUpgrade(save,need);
  const reasons:Record<FacilityId,string>={
    shelf:'差一点过关', conveyor:'高峰积压', scanner:'遮挡件漏出',
    packTable:'大件较多', clerk:'普通件积压', basket:'溢出爆仓',
  };
  const hint=pick && [
    ...(pick.targeted?[uiText(reasons[pick.id])]:[]),
    uiText(pick.saving?'攒钱升级':'优先升级')+' '+uiText(pick.name),
    pick.saving?save.cash+'/'+pick.cost:String(pick.cost),
  ].join(' · ');
  if(toast||hint)txt(toast||hint||'',c,n+rh+(tiny?13:18),15,white,w-24);
  FACILITIES.forEach(({id,name,maxLevel},i)=>{
    const y=upY+i*(b+8),cy=y+b/2,level=save.facilities[id]??0,cost=upgradeCost(id,level);
    const ok=cost!==null && save.cash>=cost;
    const s=tiny?42:50,x=s+23,tx=w-(tiny?104:110),bw=w-19-tx,room=tx-x-5;
    const titleY=y+b*.204,nextY=y+b*.756;
    slab('cream',12,y,w-24,b,14);
    if(pick?.id===id)box(13,y+10,4,b-20,2,pine);
    box(18,cy-s/2,s,s,10,['#c7e7b9','#ffe1a6','#c5e6f2','#ffdeb5','#cee8da','#ccdff0'][i]);
    icon(id,18+s/2,cy-1,s*.92);
    txt(name,x,titleY,17,ink,room-52,'left',16);
    chip('Lv.'+level+'/'+maxLevel,tx-54.5,titleY-8.5,49,cost===null?pine:'#e7d1a7',cost===null?white:ink,13,17);
    txt('当前  '+briefEffect(id,level),x,y+b*.49,14,muted,room,'left');
    box(x-2,nextY-9,room+2,18,5,'#d9ebc8');
    txt(cost!==null?'下级  '+briefEffect(id,level+1):'已升至满级',x+1,nextY,14,pine,room-3,'left');
    const h=max(44,min(57,b-11));
    control('buy'+i,tx,cy-h/2,bw,h,!ok,()=>buy(id),()=>{
      if(ok)slab('coral',tx,cy-h/2,bw,h,13);
      else box(tx,cy-h/2,bw,h,10,cost===null?'#cce8bb':'#f3dfb9');
      if(cost===null) {
        icon('check',tx+bw/2,cy-h*.18,19);
        txt('已满级',tx+bw/2,cy+h*.21,16,pine,bw-4);
      } else {
        icon('cash',tx+17,cy-h*.21,22);
        txt(cost,tx+bw*.605,cy-h*.21,17,ink,bw-34);
        txt(ok?'升级':'差 '+(cost-save.cash),tx+bw/2,cy+h*.186,16,ok?ink:wine,bw-7);
      }
    });
  });
  return buttons;
}

export function buildTasksScreen(root:Node,f:Frame,save:SaveData,toast:string|null,
  claim:(id:DailyTaskId)=>void,sign:()=>void,back:()=>void) {
  const {w,tiny,foot,taskH,buttons,control,txt,icon,slab,box,disk,banner}=
    surface(root,f,save,'每日任务','task',back,{label:'前往每日签到',symbol:'calendar',action:sign});
  const state=ensureDailyTasks(save);
  const sum=DAILY_TASKS.reduce((n,t)=>n+t.rewardCash,0);
  const top=banner('每日 0 点刷新',toast||'全部完成可领 '+sum+' 钞票','task',taskH);
  const rh=(foot-top-24)/3;
  DAILY_TASKS.forEach((t,i)=>{
    const y=top+i*(rh+8),x=w-110,ok=isDailyTaskClaimable(save,t.id),done=state.claimed.includes(t.id);
    const progress=min(t.target,state.progress[t.id]??0);
    slab('cream',12,y,w-24,rh,18);
    const ty=y+rh*.254,d=min(52,rh*.36);
    disk(46,ty,d*.54,['#ffde95','#ffe2b3','#c6e7c3'][i]);
    icon(['clock','flame','check'][i],46,ty,d*.83);
    txt(t.desc,78,ty,tiny?17:19,pine,x-85,'left');
    box(x,ty-16,85,32,10,'#ffe3a4');
    icon('cash',x+17,ty,24);
    txt('+'+t.rewardCash,x+54,ty,19,ink,54);
    const cy=y+rh*.72,tw=x-44,th=tiny?22:25,len=(tw-2)*progress/t.target;
    box(27,cy-th/2,tw+2,th,th/2,'#7e522e');
    box(29,cy-th/2+2,tw-2,th-3,th/2,'#96633f');
    if(len>0)box(29,cy-th/2+2,len,th-3,th/2,done?'#39705e':ok?'#086647':'#127582');
    if(len>14)box(36,cy-th/2+3,len-14,2,1,'#ffffff48');
    txt(progress+' / '+t.target,28+tw/2,cy,16,white,tw-8);
    control('claim'+i,x,cy-24,85,48,!ok,()=>claim(t.id),()=>{
      if(ok)slab('coral',x,cy-24,85,48,18);
      else box(x,cy-21,85,42,12,done?'#cde6c1':'#eddec1');
      if(done)icon('check',x+15,cy,17);
      txt(done?'已领取':ok?'领取':'进行中',x+42.5+(done?10:0),cy-1,ok?18:15,done?pine:ink,done?57:76);
    });
  });
  return buttons;
}

export function buildCheckInScreen(root:Node,f:Frame,save:SaveData,toast:string|null,claim:()=>void,back:()=>void) {
  const {w,foot,signH,buttons,btn,txt,icon,slab,chip,box,banner}=surface(root,f,save,'每日签到','calendar',back);
  const top=banner('累计已签 '+save.checkIn.totalDays+' 天',toast||'7 日循环  ·  断签不重置','calendar',signH);
  const count=checkInCycleDay(save),signed=!canCheckInToday(save),cw=(w-40)/3,rh=(foot-top-80)/3;
  CHECK_IN_REWARDS.forEach((r,i)=>{
    const today=i===count&&!signed,done=i<count,last=i===6;
    const x=12+i%3*(cw+8),y=top+Math.floor(i/3)*(rh+8),b=last?w-24:cw,m=x+b/2;
    slab(today?'apricot':done?'mint':'cream',x,y,b,rh,16);
    if(today)box(x+2,y+2,b-4,rh-5,12,'#9a4218',2);
    if(last) {
      icon('heart',x+b*.17,y+rh*.49,min(84,rh*.74)).angle=7;
      txt('第 7 天',w*.45,y+rh*.29,18,ink,94);
      txt('+'+r.amount+' 好评',w*.45,y+rh*.637,23,wine,w*.327);
      chip(done?'本轮已领':today?'今日可领':'满 7 天领取',w-125.5,y+rh*.49-13.5,101,pine,white,14,27);
      return;
    }
    const sy=y+rh*.196,ht=min(28,rh*.25);
    box(x+5,sy-ht/2,b-10,ht,6,today?'#8d2b17':done?'#145e49':'#eed2a3');
    for(const sx of [x+16,x+b-16]) {
      box(sx-2.7,y-1,5.4,12,2.5,'#82502a');
      box(sx-1.8,y-1,3.6,10,2,'#ffcc6b');
    }
    txt('第 '+r.day+' 天',m,sy,16,done||today?white:ink,b-26);
    const ay=y+rh*(done||today ? .512 : .615);
    icon('cash',m-24,ay,min(34,rh*.31));
    txt(r.amount,m+15,ay,21,ink,47);
    if(done) {
      icon('check',m-25,y+rh*.77,19);
      txt('已签',m+9,y+rh*.77,15,pine,b-44);
    } else if(today) {
      const ch=min(25,rh*.234);
      chip('今日可领',x+11,y+rh*.77-ch/2,b-22,'#fff1c4',wine,15,ch);
    }
  });
  btn('receive',signed?'今日已签到，明天再来':'立即签到   +'+CHECK_IN_REWARDS[count].label,26,foot-56,w-52,48,claim,'coral',signed?'check':'',signed,19);
  return buttons;
}

export function buildCodexScreen(root:Node,f:Frame,save:SaveData,filter:CodexFilter,request:number,selected:string|null,
  selectFilter:(key:CodexFilter)=>void,change:(page:number)=>void,select:(id:string)=>void,back:()=>void) {
  const count=save.codexUnlocked.length,capacity=CODEX_ENTRIES.length;
  const {w,c,foot,tiny,top,detail,pageY,cellY,cellH:rh,buttons,btn,txt,icon,slab,box,disk,chip,control}=
    surface(root,f,save,'包裹图鉴  '+count+' / '+capacity,'book',back);
  const bw=(w-48)/4,cw=(w-40)/3;
  const {items,total,page,active}=shelf(filter,request,selected);
  txt('已领 '+count*CODEX_REWARD_PRAISE+' / '+capacity*CODEX_REWARD_PRAISE+' 好评',c,top-12,14,white,w-44);
  tabs.forEach(([key,title],i)=>btn('tab'+i,title+' '+entries(key).length,12+i*(bw+8),top,bw,44,
    ()=>selectFilter(key),filter===key?'coral':'cream','',false,16));
  for(let i=0;i<12;i++) {
    const x=12+i%3*(cw+8),y=cellY+Math.floor(i/3)*(rh+8),cx=x+cw/2,e=items[i];
    if(!e) {
      box(x,y,cw,rh,11,'#103f3848');
      box(x+2,y+2,cw-4,rh-4,10,'#b6e5c455',1);
      continue;
    }
    const known=save.codexUnlocked.includes(e.id),chosen=e===active;
    control(e.id,x,y,cw,rh,false,()=>select(e.id),()=>{
      if(known)slab(chosen?'apricot':'cream',x,y,cw,rh,13);
      else {
        box(x,y,cw,rh,11,'#0e433b');
        box(x+1.4,y+2,cw-2.8,rh-3,10,'#82b6a2');
        box(x+4,y+5,cw-8,rh-9,8,'#b5d3b9');
      }
      if(chosen)box(x+1,y+1,cw-2,rh-3,11,'#ffdc5c',2.6);
      if(!known) {
        icon('lock_'+e.id,cx-5,y+rh/2,min(cw*.57,rh*.7));
        disk(x+cw-15,y+15,10,'#fff3c9');
        icon('lock',x+cw-15,y+14,15);
      } else if(rh<76) {
        icon('card_'+e.id,x+23,y+rh/2-1,min(37,rh-12));
        const name=e.name;
        if(!english()&&name.length>4) {
          txt(name.slice(0,3),x+cw*.685,y+rh*.34,14,pine,cw-49);
          txt(name.slice(3),x+cw*.685,y+rh*.66,14,pine,cw-49);
        } else txt(name,x+cw*.686,y+rh/2,15,ink,cw-52);
      } else {
        const art=min(rh-31,cw-10);
        icon('card_'+e.id,cx,y+art/2+2,art);
        chip(e.name,x+7,y+rh-26.5,cw-14,chosen?pine:'#f0d5a6',chosen?white:ink,15);
      }
    });
  }
  btn('prev','上页',12,pageY,90,48,()=>change(page-1),'cream','prev',page===0);
  btn('next','下页',w-102,pageY,90,48,()=>change(page+1),'cream','next',page===total-1);
  txt((page+1)+' / '+total,c,pageY+22,19,white,w-214);
  const known=save.codexUnlocked.includes(active.id),bh=foot-detail-8,dx=tiny?19:91;
  slab('cream',12,detail,w-24,bh,17);
  if(!tiny)icon((known?'card_':'lock_')+active.id,53,detail+bh/2,65);
  const title=known?active.name+'  ·  '+active.trait:'尚未收集  ·  '+active.name;
  const tip=known?active.quip:'手动处理对应包裹，结算时解锁，好评 +'+active.rewardPraise;
  const a=dx+(w-dx-20)/2;
  txt(title,a,detail+bh*(tiny?.29:.268),16,pine,w-dx-20);
  const detailText=english()&&known?'Collected  ·  +'+active.rewardPraise+' likes':uiText(tip);
  txt(detailText,a,detail+bh*.68,14,ink,w-dx-20);
  return buttons;
}

const hints: Record<string,string>={
  heavy_express:'超重件拖到磅秤，急件优先', scan_mystery:'点问号扫码，按商品归类',
  night_rush:'大件占两格，易碎件点货架加固', dual_turbo:'上下双传送带', return_storm:'退货件投异常箱',
};

export function buildDailyBoardScreen(root:Node,f:Frame,save:SaveData,start:()=>void,back:()=>void) {
  const key=todayKey(),bundle=buildDailyLevel(key),today=ensureDailyEndlessToday(save);
  const board=buildDailyLeaderboard(key,today.bestScore,today.bestDuration,today.bestCombo);
  const {w,c,foot,tiny,bannerY:y,buttons,txt,icon,slab,box,disk,chip}=surface(root,f,save,'今日爆单','cup',back,
    {label:today.attempts?'再战今日爆单':'立即冲榜',symbol:'flame',action:start});
  const bh=tiny?111:157;
  slab('cream',12,y,w-24,bh,18);
  icon(bundle.theme.id,43,y+bh*.23,min(bh*.4,49));
  txt(bundle.theme.title,74,y+bh*.15,21,pine,w-171,'left');
  chip(bundle.seedTag,w-91.5,y+bh*.162-11,69,pine,white,14,22);
  txt(key+' · 模拟榜 · 无设施加成',74,y+bh*.344,14,muted,w-94,'left');
  const rank=board.playerRank;
  const place=rank?'第 '+rank+' 名':today.attempts?'未上榜':'未挑战';
  const stats=[['今日最佳',today.bestScore],['今日排名',place],['历史最高',save.dailyEndless.allTime.bestScore||'--']];
  stats.forEach(([label,value],i)=>{
    const b=(w-48)/3,x=20+i*(b+4);
    box(x,y+bh*.49,b,bh*.435,9,i===1?'#ffe0ad':'#dfebca');
    txt(label,x+b/2,y+bh*.61,14,ink,b-5);
    txt(value,x+b/2,y+bh*.811,tiny?18:22,i===1?wine:pine,b-5);
  });
  const top=y+bh+4,bottom=foot-8,head=tiny?23:33,rh=(bottom-top-head-(tiny?24:36))/10;
  const col=[w*.101,w*.313,w*.532,w*.682,w*.843],limits=[35,w*.264,51,44,w*.185];
  ['名次','驿站店长','存活','连击','得分'].forEach((label,i)=>txt(label,col[i],top+head/2,14,white,limits[i]));
  board.rows.forEach((r,i)=>{
    const yy=top+head+i*rh,cy=yy+(rh-2)/2,podium=i<3,size=tiny?14:16;
    const bg=podium?['#ffe7a8','#deece7','#f8d2aa'][i]:i%2?'#105344':'#134c41';
    const fg=podium||r.isPlayer?ink:white;
    box(12,yy,w-24,rh-2,6,r.isPlayer?'#ffe79c':bg);
    if(r.isPlayer)box(12,yy,w-24,rh-2,6,pine,1.5);
    if(r.rank===1)icon('crown',col[0],cy,min(27,rh-2));
    else {
      if(podium) {
        const d=min(24,rh-3);
        disk(col[0],cy,d/2,i===1?'#597379':'#9d5123');
        disk(col[0],cy,d/2-1.5,i===1?'#f0faf9':'#ffe6b7');
      }
      txt(r.rank,col[0],cy,size,fg,limits[0]);
    }
    txt(r.name,w*.181,cy,size,fg,limits[1],'left');
    txt(r.duration+'s',col[2],cy,size,fg,limits[2]);
    txt(r.maxCombo,col[3],cy,size,fg,limits[3]);
    txt(r.score,w-23,cy,tiny?15:16,podium||r.isPlayer?'#753511':gold,limits[4],'right');
  });
  const next=nextDailyTier(today.bestScore);
  const goal=next?'距'+next.name+'还差 '+(next.min-today.bestScore)+' 分':
    '挑战历史最佳 '+(save.dailyEndless.allTime.bestScore+1);
  const note=rank?dailyRankTier(today.bestScore).name+' · '+goal:hints[bundle.theme.id];
  box(12,bottom-head,w-24,head,7,'#0c4235');
  txt(note,c,bottom-head/2,15,gold,w-32);
  return buttons;
}
