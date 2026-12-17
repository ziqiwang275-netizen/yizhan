import type { Node } from 'cc';
import { DeskMotion, resultPose, type ResultAct } from './actorMotion';
import type { CatWidget } from './art';
import { picture } from './clay';
import { addGraphics, fillCircle, makeNode, setNodeAlpha, strokePoly } from './style';
import { reducedMotion } from './TapProxy';

const deg = -180 / Math.PI;
function part(parent: Node, key: string, x: number, y: number, w: number, h: number) {
  return picture(parent,'actor',key,x,y,w,h);
}

// 头部以颈部为转轴，眼睛、口鼻、耳根和帽檐都跟随头部。
function face(parent: Node, desk: boolean, loss=false) {
  const neck=makeNode('neck',parent);
  const root=makeNode('headParts',neck,desk?-640:-624,desk?-604:-566);
  const ear=(key: string,x: number,y: number,px: number,py: number,w: number,h: number)=>{
    const n=makeNode(key+'Pivot',root,x,y);
    part(n,key,px-x,py-y,w,h);
    return n;
  };
  const left=ear('ear_l',desk?432:410,desk?215:235,294,22,205,356);
  const right=ear('ear_r',desk?818:832,desk?190:236,702,21,235,285);
  part(root,desk?'face':'head',294,22,699,629);
  const muzzle=desk||loss ? part(root,'muzzle',555,413,258,210) : null;
  function eye(scale: number) {
    const n=makeNode('gaze',root);
    const pupil=part(n,'eye',-49,-45,98,90);
    const lid=makeNode('lid',n);
    strokePoly(addGraphics(lid,80,40),[[-31,6],[-16,loss?8:-5],[0,loss?8:-9],[16,loss?6:-6],[31,3]],'#492919',13,false);
    return (x: number,y: number,b: number)=>{
      n.setPosition(x,-y);
      lid.active=b>.65;
      pupil.active=!lid.active;
      pupil.setScale(scale,Math.max(.05,1-b)*scale,1);
    };
  }
  const eyeL=eye(1),eyeR=eye(desk?.942:1);
  const cap=desk ? null : makeNode('capPivot',root,594,215);
  if (cap) part(cap,'cap',-190,-193,458,250);
  const bead=desk ? makeNode('sweat',root,861,242) : null;
  if (bead) {
    const g=addGraphics(bead,92,108);
    fillCircle(g,0,9,38,'#327ca0');
    fillCircle(g,0,8,33,'#78dafa');
    fillCircle(g,-6,-12,24,'#78dafa');
    fillCircle(g,-12,-4,9,'#f5ffff');
  }
  return {neck,left,right,eyeL,eyeR,cap,muzzle,bead};
}

export function deskActor(parent: Node,x: number,bottom: number,width: number) {
  const node=makeNode('counterAChai',parent,x,bottom);
  node.setScale(width/950,width/950,1);
  const root=makeNode('parts',node,-578,-833);
  const tail=makeNode('tailPivot',root,354,792);
  part(tail,'tail',-158,-138,189,190);
  const shirt=makeNode('shirtPivot',root,0,808);
  part(shirt,'shirt',312,-282,680,282);
  const f=face(root,true);
  f.neck.setScale(1.09,.95,1);
  function paw(side: number) {
    const left=side<0,foot=left?54:62;
    const pad=makeNode(left?'padL':'padR',root);
    const joint=makeNode('wrist',pad,0,-foot);
    joint.setScale(left?1.2:1.25,.81,1);
    part(joint,left?'paw_l':'paw_r',left?-78:-81,left?-74:-64,158,140);
    return (tap: number,tense: number,grip: number)=>{
      const squeeze=.17*tap+.065*tense;
      pad.setPosition((left?430:938)-side*(19*tense+6*grip),-((left?779:768)+foot-17*grip));
      pad.setScale(1+.55*squeeze,1-squeeze,1);
      joint.angle=deg*((left?-.13:.09)-side*.06*tense);
    };
  }
  const l=paw(-1),r=paw(1);
  const motion=new DeskMotion();
  return {node,motion,redraw(now: number,alert: boolean,target: number|null,drag: boolean) {
    const p=motion.sample(now,alert,target,drag,reducedMotion());
    const {tense,joy,grip}=p;
    tail.angle=deg*(.52*p.wag-.11*tense);
    shirt.setScale(1,1+(p.breath+29*tense+7*joy-12*grip)/282,1);
    f.neck.setPosition(552+p.turn-30*tense,-604+p.breath-34*tense-15*grip+23*joy);
    f.neck.angle=deg*(-.14+p.roll+.19*tense-.035*joy+.03*grip);
    f.left.angle=deg*(.23*tense-.065*p.ear);
    f.right.angle=deg*(-.14*tense+.125*p.twitch+.09*p.ear);
    const dy=p.gazeY-10-3*joy-5*tense;
    f.eyeL(540+12*p.gaze,381+dy,p.blink);
    f.eyeR(786+12*p.gaze,345+dy,p.blink);
    for (const n of [f.muzzle!,f.bead!]) {
      n.active=tense>0;
      if (n.active) setNodeAlpha(n,tense);
    }
    l(p.tap,tense,grip);
    r(p.tap,tense,grip);
  }};
}

function arm(parent: Node,sx: number,sy: number) {
  const g=addGraphics(makeNode('arm',parent),1160,960);
  return ([x,y]: number[],bend: number)=>{
    g.clear();
    const path: [number,number][]=[];
    for(let i=0;i<=8;i++) {
      const t=i/8,k=2*t*(1-t);
      path.push([sx+(x-sx)*t+k*bend,sy+(y-sy)*t+k*54]);
    }
    strokePoly(g,path,'#bd6b2c',110,false);
    strokePoly(g,path,'#f2a04e',101,false);
    strokePoly(g,path,'#ffb967',72,false);
  };
}

export function resultActor(parent: Node,kind: ResultAct,x: number,bottom: number,width: number): CatWidget {
  const loss=kind==='loss';
  const node=makeNode('resultAChai',parent,x,bottom);
  node.setScale(width/1160,width/1160,1);
  const root=makeNode('parts',node,-666,-854);
  picture(root,'common','rack_shadow',204,788,892,70);
  const tail=makeNode('tailPivot',root,353,719);
  part(tail,'tail',-161,-151,194,280);
  const body=makeNode('shirtPivot',root,0,814);
  part(body,'shirt',312,-282,680,282);
  const left=arm(root,410,683);
  const behind=loss?null:arm(root,872,683);
  const f=face(root,false,loss);
  const box=loss?makeNode('carton',root):null;
  if (box) part(box,'parcel',-216,-182.5,432,365);
  const right=behind??arm(root,879,684);
  const slip=kind==='win'?part(root,'slip',-148,-175,296,350):null;
  const pawL=part(root,'paw_l',-81,-72,162,144);
  const pawR=part(root,'paw_r',-81,-72,162,144);
  let previous=-1;
  const actor: CatWidget={node,redraw(_mood,time) {
    const low=reducedMotion();
    const ms=low?-2:Math.min(2100,time*1000);
    if (previous===ms) return;
    previous=ms;
    const p=resultPose(kind,ms,low);
    tail.angle=deg*.34*p.wag;
    body.setScale(1,1-p.dy*.47/282,1);
    left(p.handL,-74);
    right(p.handR,loss?92+56*p.reach:82);
    f.neck.setPosition(624,-566-p.dy);
    f.neck.angle=deg*p.tilt;
    f.left.angle=deg*(.099*p.ear-.19*p.stretch);
    f.right.angle=deg*(-.118*p.ear+.181*p.stretch);
    const dx=p.gazeX*(1-p.blink),dy=p.gazeY*(1-p.blink)+(loss?6:-4);
    f.eyeL(542+(loss?4:-4)+dx,381+dy,p.blink);
    f.eyeR(786+dx,345+dy,p.blink);
    f.cap!.angle=deg*p.cap;
    f.cap!.setPosition(594,-215+11*Math.abs(p.cap));
    if (box) {
      const {theta,hinge}=p.box;
      box.angle=deg*theta;
      box.setPosition(hinge+(647-hinge)*Math.cos(theta)+143.5*Math.sin(theta),
        -850-(647-hinge)*Math.sin(theta)+143.5*Math.cos(theta));
    }
    if (slip) { slip.setPosition(p.slip.x,-p.slip.y); slip.angle=deg*p.slip.angle; }
    pawL.setPosition(p.handL[0],-p.handL[1]);
    pawR.setPosition(p.handR[0],-p.handR[1]);
    pawL.angle=deg*(-.13-.62*p.stretch);
    pawR.angle=deg*(.15+.63*p.stretch-.72*p.reach);
  }};
  actor.redraw('idle',0);
  return actor;
}
