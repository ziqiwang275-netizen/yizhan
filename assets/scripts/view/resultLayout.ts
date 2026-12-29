import type { Frame } from './layout';

export function resultLayout(f: Frame,rest: boolean) {
  const {width:w,k}=f,n=f.nav/k,lower=f.bottom/k-8;
  const room=lower-n;
  const tiny=room<630;
  const t=Math.max(0,Math.min(1,(room-538)/170)), wide=Math.max(0,Math.min(1,(room-708)/81));
  const bh=44+8*t+7*wide;
  const last=lower-bh, main=last-bh-8, actions=rest?main:main-bh-8;
  const back=actions-11;
  const hero=103+54*t+26*wide+(rest?28+30*t:0);
  const topY=n+hero;
  return {w,n,tiny,bh,last,main,actions,back,hero,topY,boxH:back-topY};
}

/** 没有追加操作时，把该行空间还给成绩和奖励。 */
export function challengeLayout(f:Frame,hasOffer=true,rows=6){
  const {width:w,k}=f, bottom=f.bottom/k-10, nav=f.nav/k;
  const t=Math.max(0,Math.min(1,(bottom-nav-536)/170));
  const last=bottom-45, mainH=50+17*t, main=last-8-5*t-mainH;
  // 明细预留评级线和每行 18 像素。向上借用街景，展开时不移动奖励和操作区。
  const reserved=(hasOffer?56:12)+60+11*t;
  const cardEnd=main-10-8*t, height=Math.max(258+61*t,reserved+34+23+7+rows*18);
  const cardY=cardEnd-height, desk=cardY-26;
  const dogW=Math.min(w*.64,(desk-nav+12)*1.09,(desk-nav)/.85);
  const videoY=cardEnd-(hasOffer?56:12), divider=cardEnd-reserved;
  return {w,desk,dogW,main,mainH,last,videoY,divider,cardY,height,t};
}

export function dialogLayout(f:Frame,kind:'pause'|'revive'|'prop',rows:number) {
  const {width:w,k}=f,h=f.height/k,tiny=f.compact;
  const bh=tiny?48:56,info=kind==='revive'?(tiny?136:160):kind==='pause'?79:83;
  const height=(tiny?100:115)+info+rows*(bh+10)+22;
  const y=Math.min(f.bottom/k-height-4,Math.max(f.nav/k+35,Math.round((h-height)/2)+10));
  const base=y+(tiny?88:103);
  return {w,h,tiny,bh,info,height,y,base,by:base+info+18,ax:39,aw:w-78};
}

export function arrive(ms:number,duration:number) {
  return 1-Math.pow(1-Math.max(0,Math.min(1,ms/duration)),3);
}

export function rescueHint(daily:boolean,time:number,score:number,target:number) {
  if(daily)return '保留分数和连击，继续冲榜';
  const gap=Math.ceil(target*.6-score),remain=Math.max(1,Math.ceil(time));
  return gap>0?'距 B 线差 '+gap+' 分 · 还剩 '+remain+' 秒':'已过 B 线，还要坚持 '+remain+' 秒';
}

export function videoFailure(reason?:string) {
  return reason==='quota_exceeded'?'视频次数已用完':reason==='cancelled'?'已取消，未扣次数':'播放失败，未扣次数';
}
