import { DAILY_THEMES } from '../core/daily';
import type { Game } from '../core/game';
import { gradeTargets, S_MAX_OVERFLOW } from '../core/levels';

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

// 进度条始终使用同一刻度，过线后只切换追分提示，不让进度倒退。
export function scoreTrack({score,level,manualHandled,overflow}:Pick<Game,'score'|'level'|'manualHandled'|'overflow'>) {
  const {B,A,S}=gradeTargets(level);
  const needsManual=score>=B && manualHandled===0;
  const passed=score>=B && !needsManual;
  const label=needsManual?'需手动分拣':!passed?'过关分 '+B:score<A?'A 线 '+A:
    overflow>S_MAX_OVERFLOW?'A 级 · 溢出超限':score<S?'S 线 '+S:'已达 S 线';
  return {passed,label,ratio:Math.max(0,Math.min(1,score/Math.max(1,S))),
    marks:[B,A].map(value=>({at:value/Math.max(1,S),lit:passed&&score>=value}))};
}

/** 公告和胶囊使用同一套安全区。预留最多 2% 的弹性余量。 */
export function announcementFrame(width:number,right:number,top:number) {
  const w=Math.min(width-16,right-9);
  return {x:9+w/2,y:top+22,w:w-6,h:34};
}

// 与停带、加倍、警报并存时只占左侧关号宽度，右侧状态不被遮挡。
export function briefNotice(message:string) {
  const loss=message.match(/扣 (\d+) 分.*溢出 \+(\d+)/);
  if(loss)return '急件 -'+loss[1]+'\n溢出 +'+loss[2];
  if(message.startsWith('VIP'))return 'VIP\n万能件';
  if(message.includes('放错'))return '放错了\n放'+message.split('应放').pop();
  if(message.includes('好评使用'))return '喘息生效\n-'+message.match(/\d+/)?.[0]+' 好评';
  if(message.includes('本局次数'))return message.slice(0,2)+'\n次数用完';
  if(message.includes('免费喘息'))return '免费喘息\n已生效';
  if(message.includes('模拟广告'))return message.slice(0,2)+'生效\n模拟广告';
  if(message.includes('未扣'))return message.split('，')[0]+'\n未扣次数';
  if(message.includes('非空列'))return '点有货列\n清仓打包';
  if(message.includes('没有可打包'))return '货架为空';
  if(message.includes('重新选列'))return '请重新\n选择货架';
  if(message.includes('视频次数')||message.includes('广告获取'))return '视频次数\n已用完';
  if(message.includes('泡泡纸'))return '点货架\n加固';
  if(message.length<=4)return message;
  const mid=Math.ceil(message.length/2);
  return message.slice(0,mid)+'\n'+message.slice(mid);
}

export function urgentClock(left: number, total: number) {
  return {
    seconds: Math.ceil(left),
    ratio: Math.max(0, Math.min(1, left / total)),
    late: left < total * 0.35,
  };
}

// 题目与档位按关卡原始名称匹配，切换语言不改变映射。
export function modeGuide(mode: Game['mode'], label?: string) {
  if (mode==='relax') {
    switch (label) {
      case '悠闲': return {badge:'tierEasy', icon:'cup', hint:'慢慢来，轻松整理'};
      case '舒缓': return {badge:'tierMild', icon:'hintLarge', hint:'留心大件包裹'};
      case '轻快': return {badge:'tierBrisk', icon:'hintFragile', hint:'易碎件上架后点列加固'};
    }
  }
  if (mode==='daily') {
    switch (DAILY_THEMES.find(t=>t.title===label)?.id) {
      case 'night_rush': return {badge:'night_rush', icon:'hintFragile', hint:'易碎件上架后点列加固'};
      case 'scan_mystery': return {badge:'scan_mystery', icon:'pkg_covered', hint:'点问号扫码，再按商品归类'};
      case 'heavy_express': return {badge:'heavy_express', icon:'hintHeavy', hint:'超重件先称重'};
      case 'return_storm': return {badge:'rtnMail', icon:'rtnMail', hint:'退货投异常箱'};
      case 'dual_turbo': return {badge:'dual_turbo', icon:'dual_turbo', hint:'留心上下两条传送带'};
    }
  }
  return null;
}
