/**
 * 运行 npm run calibrate，或 node tools/calibrate.mjs <tsconfig.test.json 的编译目录>。
 * 首章沿用已验收的目标分和通关率。P06 以无设施、无道具的 4 档独立对局
 * 校准其余各关。设施收益单独用 check-progression.mjs 检查。
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const core = resolve(process.argv[2] ?? '.typecheck', 'assets/scripts/core');
const { BOT_PROFILES, POPULATION_MIX, clearRateAt, simulateLevel } = require(resolve(core, 'bot.js'));
const { LEVELS, minBeltTime, BELT_TIME_MIN, RUSH_WAVE_THRESHOLD } = require(resolve(core, 'levels.js'));
const { TUNING } = require(resolve(core, 'tuning.js'));
const runs = Number(process.env.RUNS ?? 200);
const dry = process.env.DRY_RUN === '1';
if (!Number.isSafeInteger(runs) || runs < (dry ? 1 : 120)) {
  throw Error('正式校准至少需要每关每档 120 局。低样本调试请使用 DRY_RUN=1');
}

// 只看撑到计时结束的局，避免爆仓局把目标分拉低，也避免旧目标影响样本选择。
function median(stat) {
  const scores = stat.outcomes.filter(o=>!o.failed).map(o=>o.score).sort((a,b)=>a-b);
  if (!scores.length) throw Error('基准档没有完成样本，检查第 ' + stat.levelId + ' 关');
  const mid = Math.floor(scores.length / 2);
  return (scores[mid] + scores[scores.length-1-mid]) / 2;
}

// P08.1 单带积压保护对不同速度的玩家影响不同。五个压力关用四档和连续存档
// 交叉验证后的目标，其他关卡沿用原公式。重跑校准时仍按实测更新混合通过率。
const singleBeltTargets = new Map([
  [38, 17800], [40, 18600], [45, 21200], [48, 19200], [50, 22200],
]);

// P08.4 下调第 90、95、99 关目标，其余压力关沿用 P08.3。升级后的高峰会改变出件数，独立锁定目标，避免重算时重复提价。
const lateTargets = new Map([
  [55, 30000], [58, 24300], [60, 30400],
  [65, 37200], [68, 33600], [70, 36800],
  [75, 40600], [78, 38400], [80, 42400],
  [85, 45000], [88, 41100], [90, 44900],
  [95, 49600], [97, 45700], [99, 52100],
]);

function targetFor(level, stats) {
  if (lateTargets.has(level.id)) return lateTargets.get(level.id);
  if (singleBeltTargets.has(level.id)) return singleBeltTargets.get(level.id);
  // 第二章从普通档起步，第三章混合两档，之后由熟练档承接。
  const ch = level.chapter;
  const skilled = median(stats['熟练']);
  const reference = ch === 2 ? median(stats['普通'])
    : ch === 3 ? (median(stats['普通']) + skilled) / 2 : skilled;
  const factor = [.83, .86, .89, .94, .98, 1.02, 1.06, 1.1, 1.14][ch-2];
  const pressure = level.waves.filter(w=>w.rate >= RUSH_WAVE_THRESHOLD).length >= 2;
  return 100 * Math.round(reference * (factor + (ch >= 7 && pressure ? .06 : 0)) / 100);
}

const tuning = {};
console.log('关 时长 间隔 峰值窗口 目标分 混合% 新手% 普通% 熟练% 高手% 普通爆仓%');
for (const level of LEVELS) {
  const { id, chapter, duration, spawnInterval, rescueInterval } = level;
  const window = minBeltTime(level);
  if (window < BELT_TIME_MIN || rescueInterval >= window) throw Error('传送带或锁列窗口异常 L' + id);
  if (chapter === 1) {
    if (TUNING[id].targetScore !== level.targetScore) throw Error('首章校准表和配置不一致 L' + id);
    tuning[id] = TUNING[id];
    continue;
  }
  const stats = Object.fromEntries(BOT_PROFILES.map(p=>[p.name,simulateLevel(level,p,runs)]));
  const targetScore = targetFor(level,stats);
  const rates = POPULATION_MIX.map(part=>clearRateAt(stats[part.profile],targetScore));
  const mixed = rates.reduce((sum,rate,i)=>sum+rate*POPULATION_MIX[i].weight,0);
  const clearRate = Number(mixed.toFixed(2));
  if (!(targetScore>0 && clearRate>0 && clearRate<=1)) throw Error('校准结果异常 L' + id);
  tuning[id] = {targetScore,clearRate};
  console.log(id,duration,spawnInterval,window.toFixed(2),targetScore,Math.round(clearRate*100),
    ...rates.map(r=>Math.round(r*100)),Math.round(stats['普通'].overflowFailRate*100));
}

const body = `/**
 * 关卡目标分与通关率（由 tools/calibrate.mjs 自动生成，请勿手改）。
 *
 * 第一章保留 P03 校准值。P06 按无设施完成局的中位分逐章标定，P08.1 单带和 P08.3 双带压力关单独校准。
 * 通关率为新手 40%、普通 35%、熟练 20%、高手 5% 的独立模拟估计。
 */

export interface LevelTuning {
  targetScore: number;
  clearRate: number;
}

export const TUNING: Record<number, LevelTuning> = ${JSON.stringify(tuning, null, 2)};
`;
if (!dry) writeFileSync(new URL('../assets/scripts/core/tuning.ts', import.meta.url), body, 'utf8');
console.log(dry ? '仅预览，未写回' : '已写回 tuning.ts', '每关每档', runs, '局');
