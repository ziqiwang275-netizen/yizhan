/**
 * P05 喘息停带时长对照。先用 tsconfig.test.json 编译，再运行
 * node tools/compare_breath.mjs [编译目录]。只在本进程切换 CommonJS 导出值。
 * 每次模拟同一关、同一技能档使用相同种子，积压 4 件才用 1 次喘息，不带设施或其他道具。
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const core = resolve(process.argv[2] ?? '.typecheck', 'assets/scripts/core');
const levels = require(resolve(core, 'levels.js'));
const { BOT_PROFILES, simulate } = require(resolve(core, 'bot.js'));
const original = levels.BREATH_DURATION;

function compare(ids, profiles, runs) {
  console.log('关卡', ids.join(','), '每关每档', runs, '局，起始种子 1000');
  const rows = [];
  for (const seconds of [0, 5, 7, 10]) {
    levels.BREATH_DURATION = seconds || original;
    for (const profile of profiles) {
      let used = 0, cleared = 0, overflow = 0, score = 0;
      const count = runs * ids.length;
      for (const id of ids) {
        for (let i = 0; i < runs; i++) {
          const s = simulate(levels.getLevel(id), profile, 1000 + i, 'challenge', 1 / 60,
            { budget: seconds ? 1 : 0, congestAt: 4, allow: ['breath'] });
          used += s.propsUsed.breath;
          cleared += Number(s.cleared);
          overflow += Number(s.failed);
          score += s.score;
        }
      }
      rows.push({ 秒: seconds, 档位: profile.name, 局数: count, 使用: used, 通关: cleared,
        爆仓: overflow, 均分: Math.round(score / count), 通关率: (100 * cleared / count).toFixed(1) + '%' });
    }
  }
  console.table(rows);
}

try {
  compare([4, 8, 10], BOT_PROFILES.slice(0, 2), 300);
  compare([4, 8, 10, 11, 14, 20, 30, 40, 50, 60, 70, 80, 90, 99], BOT_PROFILES, 50);
} finally {
  levels.BREATH_DURATION = original;
}
