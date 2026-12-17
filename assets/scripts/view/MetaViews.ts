import { uiText, english } from './localization';
/** B36 R01。绘制配送票、经营卡和收藏册，只向 AppFlow 返回已有动作。 */
import type { Node } from 'cc';
import { getSortTheme, sortThemeForChapter } from '../core/categories';
import { buildDailyLeaderboard, buildDailyLevel, dailyRankTier } from '../core/daily';
import { chapterLevels, CHAPTER_COUNT } from '../core/levels';
import {
  CHECK_IN_REWARDS, CODEX_ENTRIES, CODEX_REWARD_PRAISE, DAILY_TASKS, FACILITIES,
  upgradeCost, type DailyTaskId, type FacilityId,
} from '../core/meta';
import {
  canCheckInToday, checkInCycleDay, CHAPTER_STARS, ensureDailyEndlessToday, ensureDailyTasks,
  highestUnlockedLevel, isDailyTaskClaimable, isUnlocked, todayKey, totalStars, type SaveData,
} from '../platform/storage';
import type { Frame } from './layout';
import { briefEffect, entries, shelf, tabs, type CodexFilter } from './metaLayout';
import { gold, ink, muted, pine, surface, white, wine } from './MetaSurface';

export type { CodexFilter } from './metaLayout';
const {min,max}=Math;

export function buildLevelsScreen(root: Node,f: Frame,save: SaveData,ch: number,name: string,
  change: (chapter:number)=>void, start: (id:number)=>void,back: ()=>void) {
  const {w,c,n,tiny,levelH:h,buttons,btn,txt,icon,box,slab,control,line,chip}=
    surface(root,f,save,'第 '+ch+' 章 · '+name,'flag',back);
  const stars=totalStars(save), threshold=CHAPTER_STARS[ch-1], need=max(0,threshold-stars);
  const current=highestUnlockedLevel(save);
  const theme=getSortTheme(sortThemeForChapter(ch)).badge.split(' ').pop()!;
  btn('prior','上章',12,n,83,48,()=>change(ch-1),'cream','prev',ch===1);
  btn('later','下章',w-95,n,83,48,()=>change(ch+1),'cream','next',ch===CHAPTER_COUNT);
  box(101,n,w-202,48,12,'#124a3d');
  txt(theme,c,n+12,16,white,w-212);
  icon('star',c-(need?61:41),n+34,19);
  txt(need?stars+' / '+threshold+' · 差 '+need:stars+' 星章',c+10,n+34,15,gold,w-232);
  chapterLevels(ch).forEach((level,i)=>{
    const {id,type,duration,targetScore}=level;
    const wide=id===99,b=wide?w-24:(w-32)/2,x=12+i%2*(b+8),y=n+56+Math.floor(i/2)*(h+8);
    const active=id===current,open=isUnlocked(save,id),rec=save.records[id];
    const sep=x+b-(wide?105:tiny?59:65),m=(x+sep)/2+1,rx=(sep+x+b)/2-1;
    const main=sep-x-7,span=x+b-sep-6;
    control('go'+id,x,y,b,h,!open,()=>start(id),()=>{
      if(open)slab(active?'apricot':'cream',x,y,b,h);
      else box(x,y,b,h-1,13,'#bbd8bf');
      if(active) {
        box(x+1.4,y+1,b-2.8,h-3,12,'#ffe791',2.5);
        box(x+4,y+3.5,b-8,h-9,10,'#87391d',1.4);
      }
      line(sep,y+8,sep,y+h-9,open?'#a46539':'#37685b');
      for(const yy of [y+1,y+h-2])box(sep-3,yy-3,6,6,3,'#216355');
      const title=wide?'第 99 关 · 终极总 Boss':'第 '+id+' 关';
      const tag=type==='tutorial'?'教学':type==='boss'?'Boss':type==='rush'?'冲分':'普通';
      if(wide&&!active)icon('crown',x+24,y+h*.23,27);
      if(active)icon('flag',x+15,y+h*.23,min(19,h*.26));
      txt(title,m+(active?12:wide?8:0),y+h*.23,wide?20:18,ink,main-(active||wide?24:0),'center',15);
      txt(tag==='普通'?duration+'s':tag+' · '+duration+'s',m,y+h*.49,tiny?14:15,muted,main);
      txt('目标 '+targetScore,m,y+h*.74,tiny?14:16,pine,main);
      if(active)chip('当前',rx-22,y+h-26,44,'#104b3c');
      if(rec) {
        const room=active?h-26:h;
        icon(rec.grade,rx,y+room*.32,min(46,room*.49));
        for(let j=0;j<3;j++)icon(j<rec.stars?'full':'empty',rx+(j-1)*min(16,span/3),y+room*.73,min(16,room*.27));
      } else if(!open) {
        icon('lock',rx,y+h*.31,min(34,h*.37));
        txt(need?'本章':'先过',rx,y+h*.616,14,ink,span);
        txt(need?'未解锁':(id-1)+' 关',rx,y+h*.813,13,ink,span);
      } else {
        icon(wide?'crown':'clock',rx,y+(h-23)*.47,min(39,(h-28)*.78));
        if(!active)txt('开始',rx,y+h*.78,15,pine,span);
      }
    });
  });
  return buttons;
}

export function buildUpgradesScreen(root:Node,f:Frame,save:SaveData,toast:string|null,buy:(id:FacilityId)=>void,back:()=>void) {
  const {w,c,n,rh,tiny,upY,upH:b,buttons,txt,icon,slab,box,control}=surface(root,f,save,'驿站升级','upgrade',back);
  if(toast)txt(toast,c,n+rh+(tiny?13:18),15,white,w-24);
  FACILITIES.forEach(({id,name,maxLevel},i)=>{
    const y=upY+i*(b+8),cy=y+b/2,level=save.facilities[id]??0,cost=upgradeCost(id,level);
    const ok=cost!==null && save.cash>=cost;
    const x=tiny?63:70,tx=w-(tiny?104:110),bw=w-19-tx;
    slab('cream',12,y,w-24,b,14);
    icon(id,(x+12)/2,cy,tiny?41:47);
    txt(name,x,y+b*.216,17,ink,tx-x-57,'left',16);
    txt('Lv.'+level+'/'+maxLevel,tx-6,y+b*.216,14,pine,54,'right');
    txt('当前  '+briefEffect(id,level),x,y+b*.49,14,muted,tx-x-6,'left');
    txt(cost!==null?'下级  '+briefEffect(id,level+1):'已升至满级',x,y+b*.752,14,pine,tx-x-6,'left');
    const h=max(44,min(57,b-11));
    control('buy'+i,tx,cy-h/2,bw,h,!ok,()=>buy(id),()=>{
      if(ok)slab('coral',tx,cy-h/2,bw,h,13);
      else box(tx,cy-h/2,bw,h,13,cost===null?'#c8e7d2':'#efdbb5');
      if(cost===null) {
        icon('check',tx+15,cy,17);
        txt('已满级',tx+bw/2+10,cy-1,16,pine,bw-24);
      } else {
        icon('cash',tx+17,cy-h*.213,21);
        txt(cost,tx+bw*.60,cy-h*.213,17,ink,bw-28);
        txt(ok?'升级':'差 '+(cost-save.cash),tx+bw/2,cy+h*.186,16,ok?ink:wine,bw-7);
      }
    });
  });
  return buttons;
}

export function buildTasksScreen(root:Node,f:Frame,save:SaveData,toast:string|null,
  claim:(id:DailyTaskId)=>void,sign:()=>void,back:()=>void) {
  const {w,tiny,foot,taskH,buttons,btn,txt,icon,slab,line,box,banner}=
    surface(root,f,save,'每日任务','task',back,{label:'前往每日签到',symbol:'calendar',action:sign});
  const state=ensureDailyTasks(save);
  const sum=DAILY_TASKS.reduce((n,t)=>n+t.rewardCash,0);
  const top=banner('每日 0 点刷新',toast||'全部完成可领 '+sum+' 钞票','task',taskH);
  const rh=(foot-top-24)/3;
  DAILY_TASKS.forEach((t,i)=>{
    const y=top+i*(rh+8),x=w-110,ok=isDailyTaskClaimable(save,t.id),done=state.claimed.includes(t.id);
    const progress=min(t.target,state.progress[t.id]??0);
    slab('cream',12,y,w-24,rh,18);
    icon(['clock','flame','check'][i],45,y+rh*.28,min(43,rh*.35));
    txt(t.desc,74,y+rh*.28,tiny?17:19,pine,w-188,'left');
    line(28,y+rh*.534,w-30,y+rh*.534);
    const track=x-92;
    box(28,y+rh*.765-6,track,12,6,'#ccad83');
    if(progress)box(29,y+rh*.765-5,(track-2)*progress/t.target,10,5,'#15775b');
    txt(progress+' / '+t.target,x-35,y+rh*.765,16,pine,60);
    icon('cash',x+16,y+rh*.273,27);
    txt('+'+t.rewardCash,x+59,y+rh*.273,20,ink,61);
    btn('claim'+i,done?'已领取':ok?'领取':'进行中',x,y+rh*.72-24,85,48,()=>claim(t.id),'coral',done?'check':'',!ok,16);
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
    if(today)box(x+3,y+3,b-6,rh-7,11,'#88351c',2);
    for(const v of [x+15,x+b-15])icon('rivet',v,y+10,9);
    if(last) {
      icon('heart',x+b*.175,y+rh*.49,min(72,rh*.62));
      txt('第 7 天',m-14,y+rh*.29,19,ink,105);
      txt('+'+r.amount+' 好评',m-14,y+rh*.64,23,wine,127);
      chip(done?'本轮已领':today?'今日可领':'满 7 天领取',x+b-111,y+rh*.5-11,95);
    } else {
      txt('第 '+r.day+' 天',m,y+rh*.19,16,ink,cw-19);
      icon('cash',m-22,y+rh*.47,28);
      txt(r.amount,m+15,y+rh*.47,20,ink,48);
      if(done)icon('check',m-20,y+rh*.76,18);
      if(done||today)txt(done?'已签':'今日可领',m+(done?8:0),y+rh*.76,15,pine,cw-13);
    }
  });
  btn('receive',signed?'今日已签到，明天再来':'立即签到   +'+CHECK_IN_REWARDS[count].label,26,foot-56,w-52,48,claim,'coral',signed?'check':'',signed,19);
  return buttons;
}

export function buildCodexScreen(root:Node,f:Frame,save:SaveData,filter:CodexFilter,request:number,selected:string|null,
  selectFilter:(key:CodexFilter)=>void,change:(page:number)=>void,select:(id:string)=>void,back:()=>void) {
  const count=save.codexUnlocked.length,capacity=CODEX_ENTRIES.length;
  const {w,c,foot,tiny,top,detail,pageY,cellY,cellH:rh,buttons,btn,txt,icon,slab,box,control}=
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
      if(chosen||known)slab(chosen?'apricot':'cream',x,y,cw,rh,13);
      else box(x,y,cw,rh-1,12,'#bed4bc');
      if(chosen) {
        box(x+1,y+1,cw-2,rh-2,11,'#ffdf71',2.4);
        box(x+4,y+4,cw-8,rh-8,8,pine,2);
      }
      const img=(known?'card_':'lock_')+e.id;
      if(!known) {
        const size=min(63,rh-11,cw*.61);
        icon(img,cx-4,y+rh*.49,size);
        icon('lock',x+cw-14,y+14,tiny?13:16);
      } else if(tiny||rh<78) {
        icon(img,x+23,y+rh*.48,33,34);
        const name=e.name;
        if(!english()&&name.length>4) {
          txt(name.slice(0,3),x+cw*.666,y+rh*.32,14,ink,cw-48);
          txt(name.slice(3),x+cw*.666,y+rh*.65,14,ink,cw-48);
        } else txt(name,x+cw*.664,y+rh*.47,14,ink,cw-47);
      } else {
        icon(img,cx,y+(rh-27)*.5,min(62,rh-36));
        txt(e.name,cx,y+rh-20,15,ink,cw-12);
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
  const tip=known?active.quip:'遇到对应包裹并完成对局，解锁后好评 +'+active.rewardPraise;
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
  const {w,c,foot,tiny,bannerY:y,buttons,txt,icon,slab,box,line,chip}=surface(root,f,save,'今日爆单','cup',back,
    {label:today.attempts?'再战今日爆单':'立即冲榜',symbol:'flame',action:start});
  const bh=tiny?111:157;
  slab('cream',12,y,w-24,bh,18);
  icon(bundle.theme.id,41,y+bh*.225,41,40);
  txt(bundle.theme.title,67,y+bh*.148,tiny?18:21,pine,w-158,'left');
  chip(bundle.seedTag,w-91,y+bh*.14-10,67);
  txt(key+'   ·   无设施加成',67,y+bh*.341,14,muted,w-87,'left');
  line(25,y+bh*.48,w-25,y+bh*.48);
  const rank=board.playerRank;
  const place=rank?'第 '+rank+' 名':today.attempts?'未上榜':'未挑战';
  const stats=[['今日最佳',today.bestScore],['今日排名',place],['历史最高',save.dailyEndless.allTime.bestScore||'--']];
  stats.forEach(([label,value],i)=>{
    const x=18+(w-36)*(i+.5)/3;
    txt(label,x,y+bh*.61,14,muted,(w-36)/3);
    txt(value,x,y+bh*.814,tiny?18:22,i===1?wine:ink,(w-39)/3);
  });
  const top=y+bh+4,bottom=foot-8,head=tiny?23:33,rh=(bottom-top-head-(tiny?24:36))/10;
  const col=[w*.105,w*.19,w*.53,w*.682,w-24];
  function cells(vals:(string|number)[],cy:number,color:string,header=false,player=false) {
    vals.forEach((value,i)=>{
      const limit=[43,w*.261,54,45,w*.187][i];
      const size=header?14:i===4?16:tiny?14:16;
      const name=String(value),cap=Math.floor(limit/size);
      const label=i===1&&name.length>cap?name.slice(0,cap-1)+'…':name;
      if(i===0&&!header&&value===1)icon('crown',col[0],cy,min(26,rh-3));
      else txt(label,col[i],cy,size,i===4&&!header&&!player?gold:color,limit,i===4?'right':i===1?'left':'center');
    });
  }
  cells(['名次','驿站店长','存活','连击','得分'],top+head/2,white,true);
  board.rows.forEach((r,i)=>{
    const yy=top+head+i*rh;
    box(12,yy,w-24,rh-2,7,r.isPlayer?'#ffe79c':i<3?'#184d40':i%2?'#125749':'#164f43');
    cells([r.rank,r.name,r.duration+'s',r.maxCombo,r.score],yy+rh/2-1,r.isPlayer?ink:white,false,r.isPlayer);
  });
  const note=rank?dailyRankTier(today.bestScore).name+(rank>10?'  ·  未进前 10 名':'  ·  今日第 '+rank+' 名'):hints[bundle.theme.id];
  box(12,bottom-head,w-24,head,7,'#114b40');
  txt(note,c,bottom-head/2,15,gold,w-32);
  return buttons;
}
