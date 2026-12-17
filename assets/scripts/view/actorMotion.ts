import { homeIdle, STAMP_AT, type Dispatch } from './clayMotion';

// B35 R01。场景时钟用秒，校样动作关键帧用毫秒。
const clamp = (t: number) => Math.max(0,Math.min(1,t));
const step = (t: number,a: number,b: number) => .5-.5*Math.cos(Math.PI*clamp((t-a)/(b-a)));
const beat = (t: number,a: number,b: number,c: number,d: number) => step(t,a,b)-step(t,c,d);

export function lobbyPose(seconds: number, low=false) {
  const p = homeIdle(seconds,low);
  if (low) return p;
  const time = seconds*1000%10800;
  p.tail+=.35*beat(time,2270,2770,2890,3350)-.14*beat(time,3350,3520,3570,3920);
  p.flick+=.7*beat(time,9010,9120,9170,9340);
  // 接箱嵌入原 10.8 秒待机循环，避免进出首页反复触发。
  const t=time-6000;
  if (t>=0 && t<=2200) {
    p.look=beat(t,60,237,1360,1650);
    p.grip=beat(t,273,495,1380,1640);
    p.tilt=beat(t,495,845,1040,1340);
    p.headDip=beat(t,154,510,1100,1560)-.16*beat(t,1540,1680,1690,1900);
    p.tail=.89*beat(t,1340,1510,1540,1760)-.3*beat(t,1760,1840,1870,2070);
    p.settle=beat(t,1280,1340,1350,1500);
    p.blink=beat(t,1220,1290,1365,1470);
    p.flick=.7*beat(t,710,820,850,1010);
  }
  return p;
}

/** 直接跟随 B34 的分组和首次落章。中断后不从历史事件补播。 */
export class DeskMotion {
  private group: Dispatch | null = null;
  private multi = false;
  private alert = false;
  private changed = -1;
  private from = 0;
  private tension = 0;
  private gaze = 0;
  private head = 0;
  private drag = 0;
  private last = -1;

  receive(group: Dispatch, lead: boolean) {
    if (lead) { this.group=group; this.multi=false; }
    else if (group===this.group) this.multi=true;
  }

  interrupt() {
    this.group=null;
    this.multi=this.alert=false;
    this.tension=this.from=this.gaze=this.head=this.drag=0;
    this.last=this.changed=-1;
  }

  sample(now: number, alert: boolean, target: number|null, dragging: boolean, low: boolean) {
    const dt=this.last<0 ? 0 : Math.max(0,now-this.last);
    this.last=now;
    if (alert!==this.alert) {
      this.alert=alert;
      this.from=this.tension;
      this.changed=now;
      if (alert && this.group?.struck && now-this.group.born>STAMP_AT+.035) this.group=null;
    }
    this.tension=low ? +alert : this.from+(+alert-this.from)*step(now-this.changed,0,alert?.15:.2);
    const tense=this.tension;
    this.head+=(this.gaze-this.head)*(1-Math.exp(-dt*11));
    this.gaze+=((target??0)-this.gaze)*(1-Math.exp(-dt*36));
    this.drag+=(+dragging-this.drag)*(1-Math.exp(-dt*19));
    const room=low ? 0 : 1-.76*this.drag, free=room*(1-tense);
    const direction=this.head*free;
    const g=this.group;
    const elapsed=g ? now-g.born : -1;
    const age=g && g.struck && elapsed-dt<STAMP_AT-1e-8 ? 200 : elapsed*1000;
    if (elapsed>.94) this.group=null;
    const grip=beat(age,46,131,140,200)*free;
    const after=this.multi ? beat(age,300,470,491,718)-.36*beat(age,718,782,800,939) : 0;
    return {
      gaze:(low?0:this.gaze)*(1-tense)-tense, gazeY:target===null?0:-12*room,
      turn:22*direction, roll:.098*direction, tense, grip,
      tap:beat(age,149,200,235,340)*(low?.46:room),
      joy:beat(age,216,342,369,584)*free,
      blink:Math.max(beat(age,208,277,364,483),beat(now*1000%3600,1760,1830,1870,1950))*free,
      breath:(1-Math.cos(now*Math.PI/1.8))*4*free,
      wag:(beat(age,216,311,326,448)-.24*beat(age,448,514,532,666)+after)*free,
      ear:(beat(age,135,258,304,447)+.72*after)*free,
      twitch:room*(Math.abs(this.gaze-this.head)-.54*tense)
    };
  }
}

export type ResultAct = 'win'|'loss'|'rest';
type Point=[number,number];
const knots = {
  win:[[0,0],[200,140],[460,416],[635,460],[965,820],[1580,1500]],
  loss:[[0,0],[480,421],[620,450],[900,730],[1130,881],[1530,1210],[1830,1500]],
  rest:[[0,0],[310,245],[680,522],[1090,826],[1710,1380],[1910,1500]]
};

function resultTime(k: ResultAct,ms: number) {
  const a=knots[k];
  for (let i=1;i<a.length;i++) {
    const [x,y]=a[i-1],[end,z]=a[i];
    if (ms<=end) return y+(z-y)*clamp((ms-x)/(end-x));
  }
  return 1500;
}

function turn([x,y]: Point,cx: number,cy: number,a: number): Point {
  const c=Math.cos(a),s=Math.sin(a),u=x-cx,v=y-cy;
  return [cx+c*u-s*v,cy+s*u+c*v];
}

// B07 原稿铰点。手腕位置从旋转后的单角、箱角和帽檐求出。
export function resultPose(kind: ResultAct, ms: number, low=false) {
  const t=low ? {win:760,loss:1500,rest:745}[kind] : resultTime(kind,ms);
  const win=kind==='win',loss=kind==='loss',rest=kind==='rest';
  const lift=win?step(t,108,445)+.13*beat(t,288,429,434,580):0
  const steady=loss?step(t,60,421)+.04*beat(t,295,425,440,545):1
  const reach=loss?beat(t,449,710,969,1210):0
  const cap=loss?.22*(1-step(t,730,890))-.03*beat(t,790,890,891,960):0
  const stretch=rest?beat(t,72,522,826,1380):0
  const gaze=win?beat(t,0,82,279,525):loss?beat(t,0,52,293,401):0
  const lookUp=loss?beat(t,380,450,795,1020):0
  const relax=rest?beat(t,18,94,242,403):0
  const gazeX=win?14*gaze:loss?-9*gaze+9*lookUp:0
  const gazeY=win?11*gaze:loss?13*gaze-9*lookUp:-11*relax
  const ear=win?beat(t,72,191,258,487):loss?beat(t,410,610,907,1150):beat(t,56,414,863,1360)
  const wag=win?beat(t,187,368,374,531)-.58*beat(t,518,629,640,812):
   rest?.56*beat(t,221,603,910,1430):-.32*beat(t,201,403,454,773)
  const dy=loss?42*(1-steady)+58*beat(t,438,703,939,1180):win?17*beat(t,82,147,148,241)-57*beat(t,155,391,409,631):-57*stretch
  const tilt=loss?.155*(1-steady)+.12*beat(t,428,715,892,1165):win?-.071*lift:-.094*stretch
  const blink=win?beat(t,215,365,465,610):rest?beat(t,183,430,904,1220):beat(t,719,778,829,920)
  const p={lift,steady,reach,cap,stretch,blink,loss,dy,tilt,wag,ear,gazeX,gazeY,
   handL:[0,0] as Point, handR:[0,0] as Point, box:{theta:0,hinge:458},brim:[0,0] as Point,slip:{x:0,y:0,angle:0}}
  if(loss){
   // Let the right paw release the box only after the left has braced it.
   // Use the lower outside corner on the supporting side as the hinge.
   const theta=-.33*(1-steady),hinge=theta<=0?458:836
   const boxPoint=(point: Point)=>turn(point,hinge,850,theta)
   const grip=boxPoint([851,777])
   const capEdge=turn([815,208-11*Math.abs(cap)],594,215,cap)
   const brim=turn(capEdge,624,566,tilt);brim[1]+=dy
   const arc=Math.sin(reach*Math.PI)
   p.box={theta,hinge}
   p.brim=brim
   p.handL=boxPoint([443,774])
   p.handR=[grip[0]+(brim[0]+47-grip[0])*reach+106*arc,
    grip[1]+(brim[1]+7-grip[1])*reach]
  }else if(win){
   // Grip the lower left corner. The red paw stamp stays uncovered.
   const x=990+21*lift,y=627-230*lift,angle=.16+.065*lift
   const [dx,dy]=turn([-102,131],0,0,angle)
   p.slip={x,y,angle}
   p.handL=[401,782-28*lift]
   p.handR=[x+dx,y+dy]
  }else{
   const follow=beat(t,110,563,864,1418)
   p.handL=[401-145*stretch,782-382*stretch]
   p.handR=[911+154*follow,782-373*follow]
  }
  if (!low) {
    if(win) p.wag+=.22*beat(ms,900,1090,1100,1330)
    if(rest) p.wag+=.12*beat(ms,1410,1560,1630,1830)
    p.ear+=.21*beat(ms,1510,1650,1690,1870)
    if(rest) p.blink=Math.max(blink,beat(ms,1625,1710,1790,1910))
    if(loss) p.gazeY+=6*beat(ms,1550,1670,1770,2090)
  }
  return p
}
