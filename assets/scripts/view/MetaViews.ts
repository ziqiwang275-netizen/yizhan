import { uiText, english } from './localization';
/** B47 配送票、经营卡和收藏册，只向 AppFlow 返回已有动作。 */
import type { Node } from 'cc';
import { getSortTheme, sortThemeForChapter } from '../core/categories';
import { buildDailyLeaderboard, buildDailyLevel, dailyRankTier, nextDailyTier } from '../core/daily';
import { chapterLevels, CHAPTER_COUNT, gradeTargets, MAX_STARS } from '../core/levels';
import {
  CHECK_IN_REWARDS, CODEX_ENTRIES, DAILY_TASKS, FACILITIES,
  upgradeCost, type DailyTaskId, type FacilityId,
} from '../core/meta';
import {
  canCheckInToday, checkInCycleDay, CHAPTER_STARS, ensureDailyEndlessToday, ensureDailyTasks,
  recommendUpgrade, campaignGoal, isDailyTaskClaimable, isUnlocked, todayKey, type SaveData,
} from '../platform/storage';
import type { Frame } from './layout';
import { briefEffect, shelf, tabs, type CodexFilter } from './metaLayout';
import { gold, ink, muted, pine, surface, white, wine } from './MetaSurface';

export type { CodexFilter } from './metaLayout';
const {min,max}=Math;

export function buildLevelsScreen(root: Node,f: Frame,save: SaveData,ch: number,name: string,
  change: (chapter:number)=>void, start: (id:number)=>void,back: ()=>void) {
  const {w,c,n,tiny,levelH:h,buttons,btn,txt,icon,box,disk,tile,slab,control}=
    surface(root,f,'第 '+ch+' 章 · '+name,'flag',back);
  const {stars,recommended:current,gap}=campaignGoal(save);
  const threshold=CHAPTER_STARS[ch-1], need=max(0,threshold-stars);
  const chapter=chapterLevels(ch);
  const earned=chapter.reduce((sum,l)=>sum+(save.records[l.id]?.stars??0),0);
  const theme=getSortTheme(sortThemeForChapter(ch)).badge.split(' ').pop()!;
  btn('prior','上章',12,n,83,48,()=>change(ch-1),'cream','prev',ch===1);
  btn('later','下章',w-95,n,83,48,()=>change(ch+1),'cream','next',ch===CHAPTER_COUNT);
  box(101,n,w-202,48,12,'#124a3d');
  txt(theme,c,n+11,15,white,w-212);
  icon('star',c-(need?64:50),n+30,17);
  const progress=need?stars+' / '+threshold+' · 差 '+need:gap?'补星 · 差 '+gap:
    stars===MAX_STARS?'全 '+MAX_STARS+' 星':'本章 '+earned+' / '+chapter.length*3;
  txt(progress,c+10,n+30,14,gold,w-232);
  const fraction=need?stars/threshold:earned/(chapter.length*3);
  box(c-59,n+41,118,3,1.5,'#427968');
  if(fraction>0)box(c-59,n+41,118*fraction,3,1.5,gold);
  chapter.forEach((level,i)=>{
    const {id,type}=level;
    const wide=id===99,b=wide?w-24:(w-32)/2,x=12+i%2*(b+8),y=n+56+Math.floor(i/2)*(h+8);
    const active=id===current,open=isUnlocked(save,id),rec=save.records[id];
    control('go'+id,x,y,b,h,!open,()=>start(id),()=>{
      const cx=x+b/2,cy=y+h/2,side=b-4,lh=h-5;
      const title=wide?'第 99 关 · 终极总 Boss':'第 '+id+' 关';
      const dy=min(17,h*.18);
      if(!open) {
        tile('locked_ticket',x+2,y+2,side,lh,16);
        icon('lock',cx-(wide?105:46),cy-1,25);
        txt(title,cx+14,cy-1,19,'#2c5b4b',side-52);
      } else {
        slab(active?'coral':'cream',x+2,y+2,side,lh,18);
        for(const px of [x+1.5,x+b-1.5])disk(px,cy,3.5,'#1f6356');
        if(active){
          box(x+4,y+4,b-8,lh-5,16,'#ffdc82',2.5);
          const rad=min(22,h*.23);
          disk(x+b-34,cy,rad,'#7b3018');
          icon('play',x+b-32,cy,rad*1.05);
        }
        const mid=active?cx-22:cx;
        txt(title,mid,cy-dy,tiny?18:active?22:21,active?'#55210e':ink,side-(active?57:38));
        if(rec?.stars){
          // 补星与终章重玩仍能看到已取得的星级。
          const step=min(active?24:30,h*.31);
          for(let j=0;j<3;j++)icon(j<rec.stars?'full':'empty',mid+(j-1)*step,cy+dy-(j===1?4:1),step*(j===1?1:.85));
        }else{
          const cw=min(side-69,116);
          box(mid-cw/2,cy+3,cw,24,10,'#ffe9bf');
          txt('过关分 '+gradeTargets(level).B,mid,cy+15,15,'#632813',cw-4);
        }
      }
      if(!wide && !active && (type==='rush'||type==='boss'))
        icon(type==='rush'?'flame':'crown',type==='rush'?x+20:x+b-21,y+20,22);
    });
  });
  return buttons;
}

export function buildUpgradesScreen(root:Node,f:Frame,save:SaveData,toast:string|null,buy:(id:FacilityId)=>void,back:()=>void,need?:FacilityId) {
  const {w,n,rh,tiny,upY,upH:b,buttons,txt,icon,slab,box,chip,control}=surface(root,f,'驿站升级','upgrade',back);
  const pick=recommendUpgrade(save,need);
  const reasons:Record<FacilityId,string>={
    shelf:'差一点过关', conveyor:'高峰积压', scanner:'遮挡件漏出',
    packTable:'大件较多', clerk:'普通件积压', basket:'溢出爆仓',
  };
  // 只有升级需要随时对照余额。保留定向推荐原因，价格只在对应操作旁出现。
  const hint=pick && [
    ...(pick.targeted?[uiText(reasons[pick.id])]:[]),
    uiText(pick.saving?'攒钱升级':'优先升级')+' '+uiText(pick.name),
  ].join(' · ');
  const purse=tiny?105:122;
  slab('pill',12,n,purse,rh,rh/2);
  icon('cash',32,n+rh*.45,26);
  txt(save.cash,12+purse-12,n+rh*.45,19,ink,purse-42,'right');
  txt(toast||hint||'设施升级 · 每次提升 1 级',purse+25,n+rh*.46,16,white,w-purse-40,'left');
  FACILITIES.forEach(({id,name,maxLevel},i)=>{
    const y=upY+i*(b+8),cy=y+b/2,level=save.facilities[id]??0,cost=upgradeCost(id,level);
    const ok=cost!==null && save.cash>=cost;
    const s=tiny?42:50,x=s+23,tx=w-(tiny?104:110),bw=w-19-tx,room=tx-x-5;
    // 已经升级过的设施需要对照现有加成。初始级与满级只说明一项效果。
    const compare=level>0&&cost!==null;
    const titleY=y+b*(compare?.215:.32),nextY=y+b*(compare?.76:.68);
    slab(pick?.id===id?'mint':'cream',12,y,w-24,b,14);
    box(18,cy-s/2,s,s,10,['#c7e7b9','#ffe1a6','#c5e6f2','#ffdeb5','#cee8da','#ccdff0'][i]);
    icon(id,18+s/2,cy-1,s*.92);
    txt(name,x,titleY,17,ink,room-52,'left',16);
    chip('Lv.'+level+'/'+maxLevel,tx-54.5,titleY-8.5,49,cost===null?pine:'#e7d1a7',cost===null?white:ink,13,17);
    if(compare)txt('当前 '+briefEffect(id,level),x,y+b*.49,14,muted,room,'left');
    txt(cost===null?briefEffect(id,level):'下级 '+briefEffect(id,level+1),x,nextY,compare?14:tiny?15:16,pine,room,'left');
    const h=max(44,min(57,b-11));
    control('buy'+i,tx,cy-h/2,bw,h,!ok,()=>buy(id),()=>{
      if(ok)slab(pick?.id===id?'coral':'cream',tx,cy-h/2,bw,h,13);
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
    surface(root,f,'每日任务','task',back,{label:'前往每日签到',symbol:'calendar',action:sign});
  const state=ensureDailyTasks(save);
  const remaining=DAILY_TASKS.filter(t=>!state.claimed.includes(t.id)).reduce((n,t)=>n+t.rewardCash,0);
  const top=banner(toast||(remaining?'剩余奖励 '+remaining+' 钞票':'已全部领取'),'每日 0 点刷新','task',taskH);
  const rh=(foot-top-24)/3;
  DAILY_TASKS.forEach((t,i)=>{
    const y=top+i*(rh+8),x=w-110,ok=isDailyTaskClaimable(save,t.id),done=state.claimed.includes(t.id);
    const progress=min(t.target,state.progress[t.id]??0);
    slab(done?'mint':'cream',12,y,w-24,rh,18);
    const ty=y+rh*.30,d=min(52,rh*.36);
    disk(46,ty,d*.54,['#ffde95','#ffe2b3','#c6e7c3'][i]);
    icon(['clock','flame','check'][i],46,ty,d*.83);
    txt(t.desc,78,ty,tiny?17:19,pine,w-108,'left');
    const cy=y+rh*.69,tw=x-56,th=10,len=tw*progress/t.target;
    box(30,cy+9,tw,th,5,'#dac39c');
    if(len>0)box(30,cy+9,len,th,5,ok||done?'#238467':'#127582');
    txt(progress+' / '+t.target,30,cy-9,17,ink,tw-6,'left');
    control('claim'+i,x-5,cy-24,95,48,!ok,()=>claim(t.id),()=>{
      if(ok)slab('coral',x-5,cy-24,95,48,18);
      if(done) {
        icon('check',x+11,cy,21);
        txt('已领取',x+54,cy,16,pine,64);
      }else{
        icon('cash',x+11,cy-(ok?10:0),23);
        txt('+'+t.rewardCash,x+54,cy-(ok?10:0),18,ink,56);
        if(ok)txt('领取',x+42.5,cy+9,15,ink,76);
      }
    });
  });
  return buttons;
}

export function buildCheckInScreen(root:Node,f:Frame,save:SaveData,toast:string|null,claim:()=>void,back:()=>void) {
  const {w,foot,signH,buttons,btn,txt,icon,slab,chip,box,banner}=surface(root,f,'每日签到','calendar',back);
  const top=banner('累计已签 '+save.checkIn.totalDays+' 天',toast||'7 日循环  ·  断签不重置','calendar',signH);
  const count=checkInCycleDay(save),signed=!canCheckInToday(save),cw=(w-40)/3,rh=(foot-top-80)/3;
  CHECK_IN_REWARDS.forEach((r,i)=>{
    const today=i===count&&!signed,done=i<count,last=i===6;
    const x=12+i%3*(cw+8),y=top+Math.floor(i/3)*(rh+8),b=last?w-24:cw,m=x+b/2;
    slab(today?'apricot':done?'mint':'cream',x,y,b,rh,16);
    if(today)box(x+2,y+2,b-4,rh-5,12,'#9a4218',2);
    if(last) {
      const marked=today||done,tx=w*(marked ? .45 : .60);
      icon('heart',x+b*(marked ? .17 : .28),y+rh*.49,min(84,rh*.74)).angle=7;
      txt('第 7 天',tx,y+rh*.29,18,ink,94);
      txt('+'+r.amount+' 好评',tx,y+rh*.637,23,wine,w*.327);
      if(marked)chip(done?'本轮已领':'今日可领',w-125.5,y+rh*.49-13.5,101,pine,white,14,27);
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
      icon('check',m,y+rh*.77,22);
    } else if(today) {
      const ch=min(25,rh*.234);
      chip('今日可领',x+11,y+rh*.77-ch/2,b-22,'#fff1c4',wine,15,ch);
    }
  });
  btn('receive',signed?'今日已签到，明天再来':'立即签到',26,foot-56,w-52,48,claim,'coral',signed?'check':'',signed,19);
  return buttons;
}

export function buildCodexScreen(root:Node,f:Frame,save:SaveData,filter:CodexFilter,request:number,selected:string|null,
  selectFilter:(key:CodexFilter)=>void,change:(page:number)=>void,select:(id:string)=>void,back:()=>void) {
  const count=save.codexUnlocked.length,capacity=CODEX_ENTRIES.length;
  const {w,c,foot,tiny,top,detail,pageY,cellY,cellH:rh,buttons,btn,txt,icon,slab,box,disk,chip,control}=
    surface(root,f,'包裹图鉴  '+count+' / '+capacity,'book',back);
  const bw=(w-48)/4,cw=(w-40)/3;
  const {items,total,page,active}=shelf(filter,request,selected);
  tabs.forEach(([key,title],i)=>btn('tab'+i,title,12+i*(bw+8),top,bw,44,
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
        icon('lock_'+e.id,cx,y+rh/2,min(cw*.63,rh*.74));
        if(chosen){
          disk(x+cw-15,y+15,10,'#fff3c9');
          icon('lock',x+cw-15,y+14,15);
        }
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
  const {w,c,foot,tiny,bannerY:y,buttons,txt,icon,slab,box,disk,chip}=surface(root,f,'今日爆单','cup',back,
    {label:today.attempts?'再战今日爆单':'立即冲榜',symbol:'flame',action:start});
  const bh=tiny?129:172;
  slab('cream',12,y,w-24,bh,18);
  icon(bundle.theme.id,43,y+bh*.23,min(bh*.4,49));
  txt(bundle.theme.title,78,y+bh*.15,22,pine,w-173,'left');
  chip(bundle.seedTag,w-92,y+bh*.15-11,68,pine,white,14,22);
  txt(key+' · 模拟榜 · 无设施加成',78,y+bh*.345,14,muted,w-100,'left');
  const rank=board.playerRank;
  const place=rank?'第 '+rank+' 名':today.attempts?'未上榜':'未挑战';
  const stats=[['今日最佳',today.bestScore],['今日排名',place]];
  stats.forEach(([label,value],i)=>{
    const b=(w-48)/2,x=20+i*(b+8);
    box(x,y+bh*.49,b,bh*.435,9,i===1?'#ffe0ad':'#dfebca');
    txt(label,x+b/2,y+bh*.61,14,ink,b-5);
    txt(value,x+b/2,y+bh*.811,tiny?18:22,i===1?wine:pine,b-5);
  });
  const top=y+bh+4,bottom=foot-8,head=tiny?23:33,rh=(bottom-top-head-(tiny?24:36))/10;
  const col=[w*.135,w*.245,w-31],limits=[49,w*.38,w*.27];
  ['名次','驿站店长','得分'].forEach((label,i)=>txt(label,col[i],top+head/2,15,white,limits[i],i===0?'center':i===1?'left':'right'));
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
    txt(r.name,col[1],cy,size,fg,limits[1],'left');
    txt(r.score,col[2],cy,tiny?17:19,podium||r.isPlayer?'#753511':gold,limits[2],'right');
  });
  const next=nextDailyTier(today.bestScore);
  const goal=next?'距'+next.name+'还差 '+(next.min-today.bestScore)+' 分':
    '挑战历史最佳 '+(save.dailyEndless.allTime.bestScore+1);
  const note=rank?dailyRankTier(today.bestScore).name+' · '+goal:hints[bundle.theme.id];
  box(12,bottom-head,w-24,head,7,'#0c4235');
  txt(note,c,bottom-head/2,15,gold,w-32);
  return buttons;
}
