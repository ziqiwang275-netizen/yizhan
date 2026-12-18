import { type Node, UITransform } from 'cc';
import type { SortThemeId } from '../core/types';
import { picture } from './clay';
import { DESIGN_W, type Frame } from './layout';
import { makeNode, addGraphics, col, patch, setNodeAlpha } from './style';
import { windowPose } from './ambientMotion';

const degrees=-180/Math.PI;

/** 仅上窗按定稿 390 × 55 局部坐标运动。台面、货架和文字不挂在该节点下。 */
export function buildWindow(parent:Node,theme:SortThemeId,f:Frame,evening=false) {
  const root=makeNode('transom',parent);
  const height=f.top+7*f.k;
  root.setScale(DESIGN_W/390,height/55,1);
  const draw=(key:string,x:number,y:number,w:number,h:number)=>picture(root,'daylight',key,x,y,w,h);
  draw(theme+(evening?'EveningSky':'Sky'),0,0,390,55);
  // 微光和帘布与天空共用图集。限制可见范围，不给整局套遮罩。
  function light(key:string,x:number,y:number,w:number,h:number,color='#ffffff',parent=root) {
    return patch(parent,x-w/2,y-h/2,w,h,color,0,255,'daylight',key);
  }
  function alpha(n:Node,value:number) {
    n.active=value>1/510;
    if(n.active)setNodeAlpha(n,value);
  }
  function leaf() {
    const n=draw('blade',0,0,16,8.74);
    return (x:number,p:{y:number;yaw:number;depth:number;alpha:number})=>{
      alpha(n,p.alpha);
      if(!n.active)return;
      n.setPosition(x,-Math.min(46,p.y));
      n.angle=degrees*p.yaw;
      n.setScale(1,p.depth,1);
    };
  }
  const {sin,cos,PI}=Math;
  let move:(pose:ReturnType<typeof windowPose>)=>void;
  if(theme==='region') {
    const sun=draw('sun',0,0,136,55),glow=draw('glint',0,0,128,92);
    const near=leaf(),far=leaf();
    const shine=draw('glint',0,0,58,48);
    const middle=draw('blade',0,0,20.24,11.04);
    move=p=>{
      if(p.theme!=='region')return;
      const wave=sin(p.phase);
      sun.setPosition(193+51*wave,-27.5);
      alpha(sun,p.k*(.13+.05*wave));
      glow.setPosition(42+42*wave,-6);
      alpha(glow,.38*p.k);
      near(53+p.near.dx,p.near);
      far(205-p.far.dx,p.far);
      shine.active=p.shine>0;
      if(shine.active){
        shine.setPosition(31+40*p.drift,-24-6*p.drift);
        setNodeAlpha(shine,.31*p.shine);
      }
      alpha(middle,p.alpha);
      if(middle.active){
        middle.setPosition(390*p.x,-p.y);
        middle.angle=degrees*p.yaw;
        middle.setScale(1,p.depth,1);
      }
    };
  } else if(theme==='promo') {
    const sun=draw('sun',0,0,94,55),ray=draw('ray',0,0,34,55);
    const dust=Array.from({length:11},()=>light('dot',0,0,1.9,1.9,'#fff8ce'));
    const glint=light('shine',330,28,7,7,'#fff4ad');
    const tail=makeNode('tapeTip',root,390*.81,55*.426);
    tail.setScale(55*.96/50,55*.96/50,1);
    const g=addGraphics(tail,56,32);
    const stroke=(color:string,width:number,tip:number,curl:number,kick:number)=>{
      g.lineWidth=width;g.strokeColor=col(color);
      g.moveTo(20,-26);g.bezierCurveTo(30,-25,43,-28+10*curl,52+6*curl,-25+16*tip-2*kick);g.stroke();
    };
    let lastTip=-1,lastCurl=-1,lastKick=-1;
    move=p=>{
      if(p.theme!=='promo')return;
      const x=66*sin(p.phase);
      sun.setPosition(128+x,-27.5);
      ray.setPosition(159+x,-27.5);
      alpha(sun,.29*p.k);alpha(ray,.17*p.k);alpha(glint,p.tip);
      dust.forEach((n,j)=>{
        n.setPosition(91+(j*47)%140+12*sin(j+p.phase),-26-16*cos(j*4.12+p.phase*2));
        alpha(n,.8*p.k);
      });
      if(lastTip===p.tip&&lastCurl===p.curl&&lastKick===p.kick)return;
      lastTip=p.tip;lastCurl=p.curl;lastKick=p.kick;
      g.clear();
      stroke('#a45920',4.2,p.tip,p.curl,p.kick);
      stroke('#ffde8c',3.4,p.tip,p.curl,p.kick);
      stroke('#fff2c1',1,p.tip,p.curl,p.kick);
    };
  } else if(theme==='fresh') {
    const hems=[0,1].map(i=>{
      const node=draw('hem'+i,(.36+i*.09)*390-.18,-4,35.46,30.25);
      node.getComponent(UITransform)!.setAnchorPoint(.5,1);
      node.setPosition(node.position.x,4);
      return node;
    });
    const sun=draw('sun',0,0,110,55),flash=draw('flash',0,0,28,23);
    const glint=light('shine',334,29,7.6,7.6,'#faffff');
    move=p=>{
      if(p.theme!=='fresh')return;
      hems.forEach((n,i)=>{
        const amount=i?p.next:p.first;
        n.angle=degrees*-.142*amount;
        n.setScale(1,1-.53*amount,1);
      });
      sun.setPosition(52+25*sin(p.phase*2),-27.5);
      alpha(sun,.17*p.k);
      const u=Math.max(0,Math.min(1,p.flash));
      flash.setPosition(319-5*cos(PI*u),-39.5);
      alpha(flash,.49*p.k*sin(PI*u)**2);
      alpha(glint,p.k*Math.max(0,1-Math.abs(u-.67)*4));
    };
  } else if(theme==='night') {
    const stars=[[82,21],[187,9],[32,6],[253,28],[373,12]].map(([x,y])=>light('shine',x,y,4.3,4.3,'#fff7c4'));
    const ring=Array.from({length:8},(_,j)=>{
      const angle=PI*j/4,y=36+28*sin(angle);
      if(y>51)return null;
      return light('glint',324+28*cos(angle),y,18,18,'#ffc463');
    });
    const lamps=[2,3].map(i=>{
      const x=.147+i*.083,y=55*(.04+.24*Math.sin((x-.11)*Math.PI*1.59)),size=55*.77;
      const node=makeNode('pendulum',root,x*390,y);
      const halo=light('glint',0,10,40,40,'#ff9935',node);
      picture(node,'daylight','lamp'+i%2,-size/2,-size*.255,size,size);
      const core=light('glint',0,10,28,28,'#fff8af',node);
      return (angle:number,phase:number,strength:number)=>{
        const power=.5+.5*cos(3*phase-1.25*i);
        node.angle=degrees*angle*1.88;
        halo.setScale(1+.38*power,1+.22*power,1);
        alpha(halo,.34*strength);
        alpha(core,(.18+power*.49)*strength);
      };
    });
    move=p=>{
      if(p.theme!=='night')return;
      stars.forEach((n,j)=>alpha(n,p.k*(.5+.5*sin(3*p.phase+j*2.45))**4));
      ring.forEach((n,j)=>{if(n)alpha(n,p.k*(88+77*cos(PI*j/4-2*p.phase))/255);});
      lamps[0](p.a,p.phase,p.k);
      lamps[1](p.b,p.phase,p.k);
    };
  } else {
    const s=55/256,x=390*.565+194*s;
    const glow=light('glint',241,14,20,20,'#ffe294'),lamp=light('dot',241.5,13.4,6.8,6.8,'#a3edbd');
    const sun=draw('sun',0,0,70,55);
    const tote=draw('tote',0,0,112*s,74*s),clamp=draw('clamp',0,0,112*s,74*s);
    patch(root,0,0,390,55,'#d8f1ff',0,38,'daylight');
    move=p=>{
      if(p.theme!=='mega')return;
      sun.setPosition(53+55*sin(p.phase),-27.5);
      alpha(sun,.23*p.k);alpha(glow,.39*p.k);alpha(lamp,p.lift);
      // 同一抓点抬起夹爪和纸箱，保留机械回程的微小时差。
      const y=10.5*p.lift-205*s;
      tote.setPosition(x,y+(p.jaw-p.load)*s);
      clamp.setPosition(x,y);
    };
  }
  draw('sill',0,52,390,6);
  let last=-1;
  const update=(ms:number,strength:number)=>{
    if(last===0&&strength===0)return;
    last=strength;
    move(windowPose(theme,ms,strength));
  };
  update(0,0);
  return update;
}
