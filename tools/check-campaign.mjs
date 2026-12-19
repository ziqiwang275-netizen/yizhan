/**
 * P08 连续闯关与真实存档收支。先用 tsconfig.test.json 编译，再运行
 * node tools/check-campaign.mjs .typecheck 200 410000 > campaign.json
 * --snapshots 额外输出第一个样本的关键关卡开局存档，仅供独立试玩副本使用。
 * 各条路线对同关同次尝试复用种子；标准四档在全通后继续测补星，结果另记 chase。
 * 每个样本独立内存存档。固定档位，默认每十局视为一天。无广告、无复活。
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const require = createRequire(import.meta.url);
const root = resolve(process.argv[2] ?? '.typecheck', 'assets/scripts');
const { BOT_PROFILES, simulateGame } = require(root+'/core/bot');
const { LEVELS, CHAPTER_CLEAR_PRAISE, BREATH_PRICE, chapterBossLevelId } = require(root+'/core/levels');
const { FACILITIES, DAILY_TASKS, computeStationBuffs, totalMaxUpgradeCost, upgradeCost } = require(root+'/core/meta');
const store = require(root+'/platform/storage');
const count = Number(process.argv[3] ?? 200), seed = Number(process.argv[4] ?? 410000);
assert(Number.isSafeInteger(count) && count>0 && Number.isSafeInteger(seed));
const snapshots=process.argv.includes('--snapshots');
const strategies = [
  ...BOT_PROFILES.map((profile,index)=>({name:profile.name, index, chase:true})),
  {name:'普通·不升级', index:1, noShop:true},
  {name:'普通·只领闯关奖励', index:1, noDaily:true},
  {name:'普通·重试用喘息', index:1, breath:true},
  {name:'新手·重试用喘息', index:0, breath:true},
  {name:'新手·优先雇店员', index:0, hireFrom:1},
  {name:'新手·第31关起存钱雇店员', index:0, hireFrom:31},
  {name:'新手·第11关起普通', index:0, learn:true},
  {name:'新手·按推荐升级', index:0, guided:true, chase:true},
  {name:'普通·按推荐升级', index:1, guided:true, chase:true},
];

function reset(){
  const memory = new Map();
  store.setStorageBackend({
    getItem:key=>memory.get(key)??null,
    setItem:(key,value)=>memory.set(key,value),
    removeItem:key=>memory.delete(key),
  });
  return store.loadSave();
}

function campaign(strategy, sample){
  let save = reset();
  const ledger = {pass:0, fail:0, sign:0, tasks:0, spent:0, codex:0, chapters:0, signPraise:0, usedPraise:0};
  const progress = [], purchases = [], retries = {}, gates = [];
  const grades = {S:0,A:0,B:0,C:0};
  let runs=0, seconds=0, best=0, stuck=0, longest=0, free=0, replays=0, overflow=0;
  let blocked=0, fullAt=0, fullRun=0, secondAt=0, before40=null;
  let story=null, need;
  const starts=snapshots && sample===0?{}:undefined;
  const chase=strategy.chase;
  const tries = new Map();
  // 连续 5 局既未首通也未补到星就结束这一份样本。3 次上限从同一路径取前缀判定。
  while(stuck<5){
    if(best===LEVELS.length && !story){
      story={...snapshot(),retries:{...retries},grades:{...grades},ledger:{...ledger}};
      if(!chase)break;
    }
    const goal=store.campaignGoal(save);
    if(goal.finished && !goal.replay)break;
    const id=goal.recommended, level=LEVELS[id-1];
    assert(store.isUnlocked(save,id));
    const replay=Boolean(goal.replay);
    if(!replay)assert.equal(id,best+1);
    if(replay){
      replays++;
      if(!goal.finished)gates.push({after:best,missing:goal.gap,id});
    }
    if(best===10 && !replay && !secondAt)secondAt=runs;
    const day=new Date(2026,0,1+Math.floor(runs/10),12);
    if(!strategy.noDaily && runs%10===0){
      const bonus=store.claimCheckIn(save,day);
      ledger[bonus.currency==='cash'?'sign':'signPraise']+=bonus.amount;
      assert.equal(store.claimCheckIn(save,day),null);
    }
    // 保留最低价基线。推荐组按强化页建议攒钱，购买后重新计算下一项。
    const hiring=strategy.hireFrom!==undefined && best+1>=strategy.hireFrom && !save.facilities.clerk;
    if(hiring && save.cash>=upgradeCost('clerk',0)){
      const hire=store.upgradeFacility(save,'clerk');
      assert(hire.ok);
      ledger.spent+=hire.cost;
      purchases.push([best+1,runs+1,'clerk',1,hire.cost]);
    }
    if(!strategy.noShop && (!hiring||save.facilities.clerk)){
      for(;;){
        const next=strategy.guided ? store.recommendUpgrade(save,need) : store.hasAffordableFacilityUpgrade(save);
        const item=strategy.guided ? next?.id : next.cheapestId;
        if(!item || (strategy.guided ? next.saving : !next.affordable))break;
        const purchase=store.upgradeFacility(save,item);
        assert(purchase.ok && purchase.cost===(strategy.guided ? next.cost : next.cheapestCost));
        need=undefined;
        ledger.spent+=purchase.cost;
        purchases.push([best+1,runs+1,item,purchase.newLevel,purchase.cost]);
        if(ledger.spent===totalMaxUpgradeCost()){fullAt=best+1;fullRun=runs+1;}
      }
    }
    if(id===40 && !before40)before40={cash:save.cash,levels:{...save.facilities},spent:ledger.spent};
    const use=strategy.breath && stuck>0 &&
      (store.canClaimFreeBreath(save,day)||save.praise>=BREATH_PRICE);
    const options=use?{budget:1,congestAt:4,allow:['breath']}:undefined;
    const index=strategy.learn && best>=10?1:strategy.index;
    const attempt=tries.get(id)??0;
    if(starts && !replay && !attempt && [10,11,31,38,40,45,48,50,51,80,90,99].includes(id)){
      starts[id]=structuredClone(save);
    }
    tries.set(id,attempt+1);
    // 同样本同关同次尝试用同一种子，避免其它关多重试造成对照错位。
    const game=simulateGame(level,BOT_PROFILES[index],seed+sample*10000+id*100+attempt,
      'challenge',1/60,options,computeStationBuffs(save.facilities));
    const s=game.settlement;
    if(strategy.guided)need=game.upgradeNeed();
    assert(s && s.duration<=level.duration+0.02 && s.manualHandled<=s.placed);
    if(s.propsUsed.breath){
      assert(use && s.propsUsed.breath===1);
      if(store.claimFreeBreath(save,day))free++;
      else {assert(store.buyBreath(save,BREATH_PRICE));ledger.usedPraise+=BREATH_PRICE;}
      assert(store.consumeBreath(save));
    }
    runs++;seconds+=s.duration;grades[s.grade]++;
    if(s.failed)overflow++;
    if(s.cleared)store.recordResult(save,id,s.grade,s.stars,s.score);
    const reward=store.grantRunMetaRewards(save,level.chapter,id,s,game.manualKinds,day);
    ledger[s.cleared?'pass':'fail']+=reward.cashEarned;
    ledger.codex+=reward.praiseFromCodex;
    if(s.cleared)ledger.chapters+=store.grantChapterPraise(save,CHAPTER_CLEAR_PRAISE)*CHAPTER_CLEAR_PRAISE;
    if(!strategy.noDaily)for(const task of DAILY_TASKS){
      ledger.tasks+=store.claimDailyTask(save,task.id,day);
      assert.equal(store.claimDailyTask(save,task.id,day),0);
    }
    assert.equal(save.cash,ledger.pass+ledger.fail+ledger.sign+ledger.tasks-ledger.spent);
    assert.equal(save.praise,ledger.codex+ledger.chapters+ledger.signPraise-ledger.usedPraise);
    assert(save.cash>=0 && save.praise>=0 && save.breathStock===0);
    const stars=store.totalStars(save);
    assert(stars>=goal.stars && stars<=297);
    if(stars>goal.stars)stuck=0;
    else {stuck++;retries[id]=(retries[id]??0)+1;}
    longest=Math.max(longest,stuck);
    if(s.cleared && !replay){
      best=id;
      if(id===chapterBossLevelId(level.chapter)){
        progress.push({id,runs,stars,seconds,cash:save.cash,spent:ledger.spent,
          levels:{...save.facilities},codex:save.codexUnlocked.length,praise:save.praise});
      }
    }
    if(stuck===5)blocked=id;
    assert(purchases.length<=FACILITIES.reduce((n,f)=>n+f.maxLevel,0));
    const restored=store.loadSave();
    assert.deepEqual(restored,save);
    save=restored;
  }
  assert.equal(Object.keys(save.records).length,best);
  assert.equal(save.praiseChapters.length,progress.length);
  if(story && chase){
    story.chase={extra:runs-story.runs,stars:store.totalStars(save),blocked,cash:save.cash,
      seconds:seconds-story.seconds};
  }
  return story??snapshot();

  function snapshot(){
    return {sample,best,blocked,runs,seconds,longest,retries,grades,overflow,replays,gates,progress,before40,
      ledger,cash:save.cash,praise:save.praise,stars:store.totalStars(save),codex:save.codexUnlocked.length,
      clerkAt:purchases.find(x=>x[2]==='clerk')?.[0]??0,upgrades:purchases.length,
      firstAt:purchases[0]?.[0]??0,fullAt,fullRun,free,secondAt,
      starts,example:sample===0?purchases.slice():undefined};
  }
}

if(isMainThread){
  const workers=Math.min(9,availableParallelism(),count);
  const parts=await Promise.all(Array.from({length:workers},(_,index)=>new Promise((done,fail)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{workers,index},argv:process.argv.slice(2)});
    w.once('message',done);
    w.once('error',fail);
  })));
  const rows=strategies.map((s,i)=>({name:s.name,
    sessions:parts.flatMap(p=>p[i]).sort((a,b)=>a.sample-b.sample)}));
  console.log(JSON.stringify({count,seed,strategies,rows}));
}else{
  const {workers,index}=workerData;
  parentPort.postMessage(strategies.map(strategy=>{
    const sessions=[];
    for(let i=index;i<count;i+=workers)sessions.push(campaign(strategy,i));
    return sessions;
  }));
}
