import type { Node } from 'cc';
import { BREATH_DURATION, BREATH_PRICE, HELPER_COUNT, PROP_AD_LIMIT } from '../core/levels';
import type { PropKind } from '../core/types';
import { getAdBackend, rewardedAdsEnabled, type RunAdQuota } from '../platform/ad';
import type { SaveData } from '../platform/storage';
import { Dialog } from './Dialog';
import type { Frame } from './layout';
import { ink, pine, wine } from './MetaSurface';
import { english } from './localization';

export type PropAcquireMethod = 'stock' | 'free_daily' | 'praise' | 'ad';

export class PropModal extends Dialog {
  kind?:PropKind;
  constructor(parent:Node,frame:Frame) { super(parent,frame,'propModal'); }

  // 库存和今日免费由 GameView 直接使用，仅兑换或视频需要二次确认。
  open(kind:PropKind,left:number,save:SaveData,quota:RunAdQuota,
    cb:{onConfirm:(kind:PropKind,method:PropAcquireMethod)=>void;onCancel:()=>void}) {
    const ads=rewardedAdsEnabled();
    if(!ads && kind!=='breath')return;
    this.kind=kind;
    const buy=kind==='breath',helper=kind==='helper',gap=BREATH_PRICE-save.praise;
    const title=buy?'停带加分':helper?'自动上架 '+HELPER_COUNT+' 件':'选列打包';
    const caption='道具剩余 '+left+' 次'+(buy?' · 好评 '+save.praise:'');
    const {txt,box,icon,c,base,ax,aw,action}=this.draw('prop',buy&&ads?3:2,kind,title,caption);
    if(buy) {
      const cell=(aw-6)/2,en=english();
      ['传送带暂停 '+BREATH_DURATION+' 秒','同时获得 6 秒得分 ×2'].forEach((text,i)=>{
        const x=ax+i*(cell+6);
        box(x,base,cell,53,10,i?'#ffe4a7':'#d6ebef');
        icon(i?'flame':'stop',x+(en?cell/2:21),base+(en?15:26),en?24:29);
        txt(text,x+cell/2+(en?0:16),base+(en?39:26),en?14:16,ink,cell-(en?5:40));
      });
    } else {
      txt(helper?'计得分和连击':'选择非空货架，看视频打包',c,base+16,18,pine,aw-6);
    }
    const note=buy?'停带时关卡计时继续':helper?'看完视频自动使用':'取消选列不扣次数';
    txt(note,c,base+(buy?73:49),15,buy?wine:ink,aw-6);
    if(buy)action('buy',gap>0?'还差 '+gap+' 好评':'用 '+BREATH_PRICE+' 好评兑换',()=>cb.onConfirm(kind,'praise'),'coral','heart',gap>0);
    if(ads) {
      const n=quota.remainingFor('prop');
      const label=(kind==='clear'?'选货架':'看视频获取')+' · 余 '+n+'/'+PROP_AD_LIMIT+(getAdBackend().isMock?' · 模拟':'');
      action('video',n?label:'道具视频次数已用完',()=>cb.onConfirm(kind,'ad'),buy&&gap<=0?'mint':'coral','video',!n);
    }
    action('cancel','取消',cb.onCancel);
  }
}
