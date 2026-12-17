import type { Game } from '../core/game';

/** 判负和计分是两件事。教学关仍参与原有倍率计算，但不显示爆仓预警。 */
export function overflowState(game: Game) {
  if (game.mode === 'relax') return 'relax';
  if (game.noFail) return 'protected';
  if (game.settlement?.failed) return 'failed';
  return game.phase === 'playing' && game.overflowLimit - game.overflow === 1 ? 'critical' : 'normal';
}

export function hudClock(game: Game) {
  if (game.mode === 'relax') return { text: '', last: false };
  if (game.mode === 'daily') {
    const sec = Math.floor(game.time);
    const pad = (n: number) => String(n).padStart(2, '0');
    return { text: pad(Math.floor(sec / 60)) + ':' + pad(sec % 60), last: false };
  }
  const sec = Math.ceil(game.timeLeft);
  return { text: sec + 's', last: sec <= 10 };
}

export function urgentClock(left: number, total: number) {
  return {
    seconds: Math.ceil(left),
    ratio: Math.max(0, Math.min(1, left / total)),
    late: left < total * 0.35,
  };
}
