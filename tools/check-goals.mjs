// P07：先按 check-progression.mjs 生成 P06 样本，再运行
// node tools/check-goals.mjs .typecheck progression.json > goals.json
// 固定设施与同一批种子独立重打。章节只抽取通关样本，不模拟连续存档或购买行为。
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
const require=createRequire(import.meta.url);
const root=resolve(process.argv[2],'assets/scripts');
const {runs,seed,progression}=require(resolve(process.argv[3]));
const {LEVELS}=require(root+'/core/levels');
const {BOT_PROFILES,simulate}=require(root+'/core/bot');
const {computeStationBuffs}=require(root+'/core/meta');
const {dailyRankTier,buildDailyLevel}=require(root+'/core/daily');
const {CHAPTER_STARS}=require(root+'/platform/storage');
const oldGates=[0,12,30,50,72,95,115,135,155,175];
function trial(level,growing){
  const buffs=growing?computeStationBuffs(progression[level.chapter-1].config):undefined;
  const results=Array.from({length:runs},(_,i)=>simulate(level,BOT_PROFILES[1],seed+i,'challenge',1/60,undefined,buffs));
  const passed=results.filter(s=>s.cleared);
  if(!passed.length)throw Error('无通关样本 '+level.id);
  const old=passed.map(s=>s.score>=level.targetScore*1.5&&s.overflow<=1?3:s.score>=level.targetScore?2:1);
  return {id:level.id,old,now:passed.map(s=>s.stars)};
}
function report(rows){
  const result=[];
  for(const key of ['old','now']){
    const gates=key==='old'?oldGates:CHAPTER_STARS;
    const sum=Array(10000).fill(0);
    let state=seed;
    for(let ch=1;ch<=10;ch++){
      const batch=rows.filter(r=>Math.ceil(r.id/10)===ch);
      const stars=batch.flatMap(r=>r[key]);
      for(const r of batch)for(let i=0;i<sum.length;i++){
        state=(Math.imul(1664525,state)+1013904223)>>>0;
        sum[i]+=r[key][Math.floor(state/2**32*r[key].length)];
      }
      const total=batch.length*runs;
      result.push({key,ch,pass:stars.length,total,S:stars.filter(x=>x===3).length,
        zeroS:batch.filter(r=>!r[key].includes(3)).map(r=>r.id),
        meanStars:sum.reduce((a,b)=>a+b)/sum.length,below:ch<10?sum.filter(n=>n<gates[ch]).length:null});
    }
  }
  return result;
}
function daily(profile){
  const scores=Array.from({length:365},(_,i)=>{
    const b=buildDailyLevel(new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10));
    return simulate(b.level,profile,b.seed,'daily').score;
  }).sort((a,b)=>a-b);
  const tiers={};
  for(const score of scores){
    const name=dailyRankTier(score).name;
    tiers[name]=(tiers[name]??0)+1;
  }
  return {name:profile.name,median:scores[182],oldSilver:scores.filter(s=>s>=15000).length,
    oldGold:scores.filter(s=>s>=45000).length,tiers};
}
if(isMainThread){
  const count=Math.min(10,availableParallelism());
  const groups=await Promise.all(Array.from({length:count},(_,i)=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2),workerData:{i,count}});
    w.once('error',reject);w.once('message',resolve);
  })));
  const collect=k=>groups.flatMap(g=>g[k]).sort((a,b)=>a.id-b.id);
  console.log(JSON.stringify({runs,seed,base:report(collect('base')),growth:report(collect('growth')),daily:groups.flatMap(g=>g.daily)}));
}else{
  const {i,count}=workerData;
  const levels=LEVELS.filter(l=>l.id%count===i);
  parentPort.postMessage({base:levels.map(l=>trial(l,false)),growth:levels.map(l=>trial(l,true)),
    daily:BOT_PROFILES.filter((_,n)=>n%count===i).map(daily)});
}
