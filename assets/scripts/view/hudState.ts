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

// 星级只是一条分数线。爆仓与时间是否结束仍由 Game.settle 判断。
export function scoreTrack(score:number,target:number) {
  const threshold=Math.ceil(target*.6);
  const passed=score>=threshold;
  return {passed,threshold,ratio:Math.max(0,Math.min(1,score/Math.max(1,target))),
    label:!passed?'过关分 '+threshold:'目标 '+target};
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
