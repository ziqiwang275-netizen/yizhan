/**
 * 量化道具对难度的影响。
 *
 * 用法：npm run build && node tools/prop_impact.mjs
 *
 * 做法：对同一批关卡，分别用「无道具」与「不同道具额度」跑 4 档 bot，
 * 输出得分、通关率、溢出失败率的变化。
 *
 * 道具额度（budget）代表本局可用的道具总数，受以下约束：
 * - 单局广告获取道具 ≤ 2 次（策划案 5.1）
 * - 每日免费喘息 1 次 + 好评兑换（库存有限）
 * 因此典型玩家的实际额度在 1–3 之间。
 */

import { BOT_PROFILES, simulateLevel } from '../.typecheck/assets/scripts/core/bot.js';
import { LEVELS } from '../.typecheck/assets/scripts/core/levels.js';

const RUNS = Number(process.env.RUNS ?? 80);
/** 只看代表性关卡，避免全 99 关耗时过长。 */
const SAMPLE = (process.env.LEVELS ?? '1,3,5,8,10,15,20,25,30,35,40,45,50,55,60,70,80,90,99')
  .split(',')
  .map(Number);

const BUDGETS = [0, 1, 2, 3];
/** 积压阈值：传送带达到该包裹数才用道具（被动救援）。 */
const CONGEST_AT = 4;

const rows = [];
for (const id of SAMPLE) {
  const lv = LEVELS.find((l) => l.id === id);
  if (!lv) continue;
  const byBudget = {};
  for (const b of BUDGETS) {
    byBudget[b] = {};
    for (const p of BOT_PROFILES) {
      const st = simulateLevel(lv, p, RUNS, 'challenge', { budget: b, congestAt: CONGEST_AT });
      byBudget[b][p.name] = {
        score: st.avgScore,
        clear: st.clearRate,
        overflowFail: st.outcomes.filter((o) => o.failed).length / st.outcomes.length,
      };
    }
  }
  rows.push({ id, lv, byBudget });
}

console.log(`道具影响量化（每档每关 ${RUNS} 局，积压阈值 ${CONGEST_AT} 件）\n`);

console.log('=== 得分变化（相对无道具，单位 %） ===');
console.log('关  | 新手 0/1/2/3      | 普通 0/1/2/3      | 熟练 0/1/2/3      | 高手 0/1/2/3');
for (const r of rows) {
  const cells = BOT_PROFILES.map((p) => {
    const base = r.byBudget[0][p.name].score;
    return BUDGETS.map((b) => {
      const d = base > 0 ? ((r.byBudget[b][p.name].score - base) / base) * 100 : 0;
      return `${d >= 0 ? '+' : ''}${d.toFixed(0)}`.padStart(4);
    }).join('');
  });
  console.log(`${String(r.id).padStart(2)}  | ${cells.join(' | ')}`);
}

console.log('\n=== 溢出失败率（%） ===');
console.log('关  | 新手 0/1/2/3   | 普通 0/1/2/3   | 熟练 0/1/2/3   | 高手 0/1/2/3');
for (const r of rows) {
  const cells = BOT_PROFILES.map((p) =>
    BUDGETS.map((b) => `${Math.round(r.byBudget[b][p.name].overflowFail * 100)}`.padStart(3)).join(''),
  );
  console.log(`${String(r.id).padStart(2)}  | ${cells.join(' | ')}`);
}

console.log('\n=== 通关率（%） ===');
console.log('关  | 新手 0/1/2/3   | 普通 0/1/2/3   | 熟练 0/1/2/3   | 高手 0/1/2/3');
for (const r of rows) {
  const cells = BOT_PROFILES.map((p) =>
    BUDGETS.map((b) => `${Math.round(r.byBudget[b][p.name].clear * 100)}`.padStart(3)).join(''),
  );
  console.log(`${String(r.id).padStart(2)}  | ${cells.join(' | ')}`);
}

// 汇总
console.log('\n=== 汇总（各档位跨关平均） ===');
console.log('档位  额度  得分变化%  溢出失败率%  通关率%');
for (const p of BOT_PROFILES) {
  for (const b of BUDGETS) {
    let dScore = 0;
    let ovf = 0;
    let clear = 0;
    for (const r of rows) {
      const base = r.byBudget[0][p.name].score;
      const cur = r.byBudget[b][p.name].score;
      dScore += base > 0 ? ((cur - base) / base) * 100 : 0;
      ovf += r.byBudget[b][p.name].overflowFail * 100;
      clear += r.byBudget[b][p.name].clear * 100;
    }
    const n = rows.length;
    console.log(
      `${p.name}  ${b}     ${(dScore / n).toFixed(1).padStart(6)}     ${(ovf / n).toFixed(1).padStart(6)}    ${(clear / n).toFixed(1).padStart(6)}`,
    );
  }
}
