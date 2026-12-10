/**
 * 难度模拟脚本：按 bot 水平批量跑第 1 章 10 关，输出通关率与评级分布。
 *
 * 用法：npm run build && node tools/simulate.mjs
 * 用途：验证难度模型，并为 15.4 的难度校准提供基线数据。
 */

import { BOT_PROFILES, simulateLevel } from '../.typecheck/assets/scripts/core/bot.js';
import { CHAPTER_1, beltTime, packFrequency } from '../.typecheck/assets/scripts/core/levels.js';

const RUNS = Number(process.env.RUNS ?? 200);

console.log(`《驿站不慌》第 1 章难度模拟（每关每档 ${RUNS} 局）\n`);

console.log('关  类型      打包间隔  beltTime  目标分');
for (const lv of CHAPTER_1) {
  const peak = lv.waves.length ? Math.max(...lv.waves.map((w) => w.rate)) : 1;
  const packEvery = 1 / packFrequency(lv.slotsPerZone, lv.spawnInterval / peak);
  console.log(
    [
      String(lv.id).padStart(2),
      lv.type.padEnd(8),
      `${packEvery.toFixed(1)}s`.padStart(8),
      `${beltTime(lv.spawnInterval, peak).toFixed(1)}s`.padStart(9),
      String(lv.targetScore).padStart(7),
    ].join('  '),
  );
}

console.log('\n关  bot    通关率  失败率   均分   均溢出  均打包  最高链  均连击  S/A/B/C');
for (const lv of CHAPTER_1) {
  for (const profile of BOT_PROFILES) {
    const s = simulateLevel(lv, profile, RUNS);
    const g = s.gradeDist;
    console.log(
      [
        String(lv.id).padStart(2),
        profile.name.padEnd(4),
        `${(s.clearRate * 100).toFixed(0).padStart(5)}%`,
        `${(s.failRate * 100).toFixed(0).padStart(5)}%`,
        s.avgScore.toFixed(0).padStart(6),
        s.avgOverflow.toFixed(2).padStart(6),
        s.avgPacks.toFixed(1).padStart(6),
        s.avgMaxChain.toFixed(1).padStart(6),
        s.avgMaxCombo.toFixed(1).padStart(6),
        `  ${g.S}/${g.A}/${g.B}/${g.C}`,
      ].join('  '),
    );
  }
  console.log('');
}
