import type { Node } from 'cc';
import { BREATH_DURATION, BREATH_PRICE, HELPER_COUNT, PROP_AD_LIMIT } from '../core/levels';
import type { PropKind } from '../core/types';
import { getAdBackend, type RunAdQuota } from '../platform/ad';
import type { SaveData } from '../platform/storage';
import { Dialog } from './Dialog';
import type { Frame } from './layout';
import { ink, pine, wine } from './MetaSurface';

export type PropAcquireMethod = 'stock' | 'free_daily' | 'praise' | 'ad';

export class PropModal extends Dialog {
  kind?:PropKind;
  constructor(parent:Node,frame:Frame) { super(parent,frame,'propModal'); }

  // 库存和今日免费由 GameView 直接使用，仅兑换或视频需要二次确认。
  open(kind:PropKind,left:number,save:SaveData,quota:RunAdQuota,
    cb:{onConfirm:(kind:PropKind,method:PropAcquireMethod)=>void;onCancel:()=>void}) {
    this.kind=kind;
    const buy=kind==='breath',helper=kind==='helper',gap=BREATH_PRICE-save.praise;
    const title=buy?'喘息救场':helper?'帮手无人机':'清仓打包';
    const caption='本局还可用 '+left+' 次'+(buy?'    ·    好评 '+save.praise:'');
    const {txt,c,base,aw,action}=this.draw('prop',buy?3:2,kind,title,caption);
    txt(buy?'传送带暂停 '+BREATH_DURATION+' 秒':helper?'接下来 '+HELPER_COUNT+' 件自动上架':'选择一列有包裹的货架',c,base+20,18,pine,aw-8);
    txt(buy?'同时获得 6 秒得分 ×2':helper?'计得分和连击':'看完视频后打包，计分计链',c,base+43,15,ink,aw-8);
    txt(buy?'停带时关卡计时继续':helper?'立即使用  ·  消耗 1 次道具视频':'选列前取消不扣次数',c,base+68,15,wine,aw-8);
    if(buy)action('buy',gap>0?'还差 '+gap+' 好评':'用 '+BREATH_PRICE+' 好评兑换',()=>cb.onConfirm(kind,'praise'),'coral','heart',gap>0);
    const n=quota.remainingFor('prop');
    const label=(kind==='clear'?'选货架':'看视频获取')+' · 余 '+n+'/'+PROP_AD_LIMIT+(getAdBackend().isMock?' · 模拟':'');
    action('video',n?label:'道具视频次数已用完',()=>cb.onConfirm(kind,'ad'),buy&&gap<=0?'mint':'coral','video',!n);
    action('cancel','取消',cb.onCancel);
  }
}
