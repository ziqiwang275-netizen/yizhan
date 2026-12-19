/**
 * P06 固定种子独立闯关对照。编译后运行
 * node tools/check-progression.mjs .typecheck 200 81000 > progression.json
 * P08：追加 --all，覆盖 1–99 关，三组设施都跑四档，保留原有字段。
 * 各关不使用道具或复活。成长档是按章固定的设施快照，不代表连续闯关存档。
 */
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const require = createRequire(import.meta.url);
const core = resolve(process.argv[2] ?? '.typecheck', 'assets/scripts/core');
const { LEVELS, minBeltTime } = require(resolve(core, 'levels.js'));
const { BOT_PROFILES, simulate } = require(resolve(core, 'bot.js'));
const { FACILITIES, computeStationBuffs, upgradeCost } = require(resolve(core, 'meta.js'));
const runs = Number(process.argv[3] ?? 200), seed = Number(process.argv[4] ?? 81000);
if (!Number.isSafeInteger(runs) || runs < 1 || !Number.isSafeInteger(seed)) throw Error('局数或种子不正确');

// 顺序为货架、传送带、扫码枪、打包台、店员、容错篮。
const all=process.argv.includes('--all');
const progression = [
  [0,0,0,0,0,0], [1,1,0,0,0,0], [1,1,1,1,0,0],
  [1,2,1,1,0,0], [1,2,1,1,0,1], [1,2,1,1,1,1],
  [2,2,2,1,1,1], [2,3,2,1,1,1], [2,3,2,2,1,1], [2,3,2,2,1,2],
];
function station(levels) {
  const ids = ['shelf','conveyor','scanner','packTable','clerk','basket'];
  const config = Object.fromEntries(ids.map((key,i)=>[key,levels[i]]));
  const cost = ids.reduce((sum,key)=>sum+Array.from({length:config[key]},(_,i)=>upgradeCost(key,i))
    .reduce((a,b)=>a+b,0),0);
  return {cost,config,buffs:computeStationBuffs(config)};
}
const full = computeStationBuffs(Object.fromEntries(FACILITIES.map(f=>[f.id,f.maxLevel])));
function measure(level, profile, buffs) {
  let pass=0, failed=0, score=0;
  const grades={S:0,A:0,B:0,C:0};
  for(let i=0;i<runs;i++){
    const result=simulate(level,profile,seed+i,'challenge',1/60,undefined,buffs);
    pass+=Number(result.cleared);
    failed+=Number(result.failed);
    score+=result.score;
    grades[result.grade]++;
  }
  return {pass,failed,mean:Math.round(score/runs),grades};
}
function inspect(level) {
  const {id,chapter,duration,spawnInterval,targetScore,waves}=level;
  const growth=station(progression[chapter-1]);
  const base=BOT_PROFILES.map(profile=>measure(level,profile));
  const normal=BOT_PROFILES.find(p=>p.name==='普通');
  const byStation=all?{
    byGrowth:BOT_PROFILES.map(p=>measure(level,p,growth.buffs)),
    byFull:BOT_PROFILES.map(p=>measure(level,p,full)),
  }:null;
  const normalIndex=BOT_PROFILES.indexOf(normal);
  return {id,chapter,duration,spawnInterval,targetScore,waves,minBeltTime:minBeltTime(level),
    base,cost:growth.cost,...byStation,
    growth:byStation?.byGrowth[normalIndex]??measure(level,normal,growth.buffs),
    full:byStation?.byFull[normalIndex]??measure(level,normal,full)};
}

if(isMainThread) {
  const count=Math.min(10,availableParallelism());
  const jobs=Array.from({length:count},(_,index)=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{index,count},argv:process.argv.slice(2)});
    worker.once('message',resolve);
    worker.once('error',reject);
  }));
  const rows=(await Promise.all(jobs)).flat().sort((a,b)=>a.id-b.id);
  console.log(JSON.stringify({runs,seed,profiles:BOT_PROFILES.map(p=>p.name),progression:progression.map(station),rows}));
} else {
  const {index,count}=workerData;
  parentPort.postMessage(LEVELS.filter(l=>(all||l.id>=10) && l.id%count===index).map(inspect));
}
