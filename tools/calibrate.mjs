/**
 * 关卡校准脚本：对全部 99 关跑 4 档 bot，计算目标分与通关率，写入 assets/scripts/core/tuning.ts。
 *
 * 用法：npm run build && node tools/calibrate.mjs
 *
 * 校准口径：
 * - targetScore = 熟练 bot 均分 ÷ 1.2，取整到 100
 *   （使熟练 bot 稳定拿 A、高手拿 S、新手落在 B 附近）
 * - clearRate   = 混合人群通关率（新手 40% / 普通 35% / 熟练 20% / 高手 5%）
 *
 * 注意：目标分依赖计分模型。若装置实装或计分规则变更，必须重新校准。
 */

import { writeFileSync } from 'node:fs';
import { BOT_PROFILES, POPULATION_MIX, clearRateAt, simulateLevel } from '../.typecheck/assets/scripts/core/bot.js';
import { LEVELS, beltTime } from '../.typecheck/assets/scripts/core/levels.js';

const RUNS = Number(process.env.RUNS ?? 200);

// 保护：低样本会让目标分严重偏离（实测 RUNS=10 时第 2 关目标分从 2700 掉到 1700），
// 而本脚本会**直接覆盖** tuning.ts。因此低于 60 局时拒绝写入。
if (RUNS < 60) {
  console.error(
    `拒绝校准：RUNS=${RUNS} 过小。目标分对样本量敏感，低样本会破坏已校准的数据。\n` +
      '正式校准请用 RUNS≥120；调试可加 DRY_RUN=1 只打印不写回。',
  );
  if (process.env.DRY_RUN !== '1') process.exit(1);
}
const rows = [];

for (const lv of LEVELS) {
  const stats = {};
  for (const p of BOT_PROFILES) stats[p.name] = simulateLevel(lv, p, RUNS);

  // 基准档位：**默认用「熟练」**（保证评级梯度：新手 B、熟练 A、高手 S）。
  // 但当熟练**无法维持本关**（溢出失败率 > 40%）时，改用能维持的最弱档位——
  // 第 51 关起熟练 100% 溢出，其均分被失败局拉低，会导致目标分随关卡倒挂。
  //
  // 判据必须用**溢出失败率**而非通关率：通关率依赖目标分，
  // 用它选基准会形成「目标分 ← 基准档位 ← 通关率 ← 目标分」的循环依赖。
  const SUSTAIN = 0.4;
  const sustain = (name) => stats[name].overflowFailRate <= SUSTAIN;
  const ref =
    sustain('熟练')
      ? BOT_PROFILES.find((p) => p.name === '熟练')
      : (BOT_PROFILES.find((p) => sustain(p.name)) ?? BOT_PROFILES[BOT_PROFILES.length - 1]);
  const skilled = stats[ref.name];
  // 教学关保持手工目标分，不参与自动校准（保证「认真玩过必然达标」）
  const target =
    lv.type === 'tutorial'
      ? lv.targetScore
      : Math.max(100, Math.round(skilled.avgScore / 1.2 / 100) * 100);

  const peak = lv.waves.length ? Math.max(...lv.waves.map((w) => w.rate)) : 1;
  const bt = beltTime(lv.spawnInterval, peak);

  // 用**当次算出的目标分**重算各档通关率（不能用关卡里旧的 targetScore）
  for (const p of BOT_PROFILES) stats[p.name].clearRate = clearRateAt(stats[p.name], target);

  // 混合人群通关率
  let mixed = 0;
  for (const part of POPULATION_MIX) {
    mixed += stats[part.profile].clearRate * part.weight;
  }

  rows.push({
    id: lv.id,
    chapter: lv.chapter,
    type: lv.type,
    zones: lv.zones,
    slots: lv.slotsPerZone,
    interval: lv.spawnInterval,
    beltTime: bt,
    rescue: lv.rescueInterval,
    target,
    clearRate: Number(mixed.toFixed(2)),
    novice: stats['新手'],
    normal: stats['普通'],
    skilled: stats['熟练'],
    expert: stats['高手'],
    ref: ref.name,
  });
}

// 校验 beltTime 硬约束
const violations = rows.filter((r) => r.beltTime < 2.0);
if (violations.length > 0) {
  console.error('beltTime 硬约束违反：', violations.map((v) => `第${v.id}关 ${v.beltTime.toFixed(2)}s`));
  process.exit(1);
}
// 冻结时长必须小于 beltTime，否则目标为被冻结列的包裹必然溢出
const freezeViolations = rows.filter((r) => r.rescue >= r.beltTime);
if (freezeViolations.length > 0) {
  console.error(
    '易碎件冻结时长 ≥ beltTime（结构性死局）：',
    freezeViolations.map((v) => `第${v.id}关 冻结${v.rescue}s ≥ beltTime${v.beltTime.toFixed(2)}s`),
  );
  process.exit(1);
}

const tuning = {};
for (const r of rows) tuning[r.id] = { targetScore: r.target, clearRate: r.clearRate };

const body = `/**
 * 关卡目标分与通关率（由 tools/calibrate.mjs 自动生成，请勿手改）。
 *
 * 校准口径：
 * - targetScore = 熟练 bot 均分 ÷ 1.2，取整到 100
 * - clearRate   = 按混合人群（新手 40% / 普通 35% / 熟练 20% / 高手 5%）估算
 */

export interface LevelTuning {
  targetScore: number;
  clearRate: number;
}

export const TUNING: Record<number, LevelTuning> = ${JSON.stringify(tuning, null, 2)};
`;
if (process.env.DRY_RUN === '1') {
  console.log('\n[DRY_RUN] 未写回 tuning.ts');
} else {
  writeFileSync(new URL('../assets/scripts/core/tuning.ts', import.meta.url), body, 'utf8');
}

console.log(`已校准 ${rows.length} 关（每关每档 ${RUNS} 局）\n`);
console.log('关  章  类型      分区×格  间隔    beltTime  冻结    目标分   基准  通关率  新手  普通  熟练  高手');
for (const r of rows) {
  console.log(
    [
      String(r.id).padStart(2),
      String(r.chapter).padStart(2),
      r.type.padEnd(8),
      `${r.zones}×${r.slots}`.padStart(6),
      `${r.interval.toFixed(2)}s`.padStart(7),
      `${r.beltTime.toFixed(1)}s`.padStart(8),
      `${r.rescue.toFixed(1)}s`.padStart(6),
      String(r.target).padStart(8),
      r.ref.padStart(4),
      `${Math.round(r.clearRate * 100)}%`.padStart(7),
      `${Math.round(r.novice.clearRate * 100)}%`.padStart(5),
      `${Math.round(r.normal.clearRate * 100)}%`.padStart(5),
      `${Math.round(r.skilled.clearRate * 100)}%`.padStart(5),
      `${Math.round(r.expert.clearRate * 100)}%`.padStart(5),
    ].join('  '),
  );
}
