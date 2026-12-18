import type { SortThemeId } from '../core/types';

// B12 / B38 的营业循环。所有时间为毫秒，独立于包裹进度、得分和模拟速度。
export const WINDOW_LOOP=10800;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>.5-.5*Math.cos(Math.PI*clamp(v));
const arc=(t:number,a:number,b:number,c:number)=>ease((t-a)/(b-a))*ease((c-t)/(c-b));
const span=(t:number,a:number,b:number,c:number,d:number)=>ease((t-a)/(b-a))*ease((d-t)/(d-c));

function tape(t:number) {
  return arc(t,840,1780,2720)+.14*arc(t,2510,2870,3410)+.46*arc(t,6870,7720,8620);
}
function hem(t:number) {
  return .42*(arc(t,1230,2590,4040)-.115*arc(t,3910,4320,4990)+.32*arc(t,7120,8060,9110)-.035*arc(t,9030,9420,10000));
}
function gust(t:number) {
  return arc(t,660,1520,2190)-.42*arc(t,2190,2790,3370)+.14*arc(t,3370,3920,4510)
    -.40*arc(t,6840,7550,8180)+.12*arc(t,8180,8780,9420);
}
const stroke=(t:number)=>ease((t-1110)/1250)*ease((4440-t)/1440);

export function windowPose(theme:SortThemeId,ms:number,amount:number) {
  const t=(ms%WINDOW_LOOP+WINDOW_LOOP)%WINDOW_LOOP,k=clamp(amount);
  const phase=2*Math.PI*t/WINDOW_LOOP;
  switch(theme) {
    case 'promo': return {theme,phase,k,tip:k*tape(t),curl:k*tape(t-157),kick:k*span(t,2490,2800,2830,3280)};
    case 'fresh': return {theme,phase,k,first:k*hem(t),next:k*.79*hem(t-263),flash:(t-(t<7100?1420:7100))/1800};
    case 'night': return {theme,phase,k,a:-.222*k*gust(t),b:-.168*k*gust(t-184)};
    case 'mega': return {theme,phase,k,jaw:10.5*k*stroke(t),load:10.5*k*stroke(t-52),
      lift:k*(span(t,1230,2470,2950,4350)+.48*span(t,6810,7900,8060,9340))};
    case 'region': {
      const u=clamp((t-2360)/2480),wave=2*Math.PI*u,drift=ease(u);
      const x=.292+.21*drift+.011*Math.sin(wave),p=u+.065*Math.sin(wave)-.009*Math.sin(2*wave);
      const y=-3+68*p-3.5*Math.sin(Math.PI*p);
      const yaw=.34-.57*Math.sin(wave-.72)+.11*Math.sin(2*wave+.4);
      const depth=.19+.81*Math.abs(Math.cos(wave+.27));
      // 在木框、窗楣及窗台附近隐去叶片，防止出窗或压住关号。
      const alpha=.72*k*span(y,5,12,44,51)*ease((Math.abs(x-.324)-.012)/.021);
      const shine=k*(span(t,2430,3190,3520,4760)+.42*span(t,8450,9200,9290,10300));
      const extra=(start:number,duration:number)=>{
        const t0=clamp((t-start)/duration),wave=3*Math.PI*t0;
        return {dx:76*t0+6*Math.sin(wave),y:1+55*t0-4*Math.sin(4*Math.PI*t0),
          yaw:.52+.83*Math.sin(wave),depth:.17+.83*Math.abs(Math.cos(t0*6.7)),
          alpha:.9*k*span(t0,0,.16,.82,1)};
      };
      return {theme,phase,k,x,y,yaw,depth,alpha,shine,drift,near:extra(425,2690),far:extra(6640,2920)};
    }
  }
}

// 抓取从当前强度收静。快速再抓、取消不能截短上一笔发货或放错的留白。
export class WindowFocus {
  private start=-Infinity;
  private from=1;
  private held=false;
  private quiet=-Infinity;

  sample(ms:number) {
    const fall=this.from*(1-ease((ms-this.start)/180));
    return this.held?fall:fall+(1-fall)*ease((ms-this.quiet)/760);
  }

  press(ms:number) {
    this.from=this.sample(ms);
    this.start=ms;
    this.held=true;
  }

  release(ms:number,delay:number) {
    if(!this.held)return;
    this.held=false;
    this.quiet=Math.max(this.quiet,ms+delay,this.start+180);
  }

  strength(ms:number,stop:boolean,urgent:boolean) {
    return stop?0:this.sample(ms)*(urgent?.45:1);
  }
}
