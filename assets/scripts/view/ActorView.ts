import type { Node } from 'cc';
import { DeskMotion, resultPose, type ResultAct } from './actorMotion';
import type { CatWidget } from './art';
import { picture } from './clay';
import { addGraphics, makeNode, patch, setNodeAlpha, strokePoly } from './style';
import { reducedMotion } from './TapProxy';

const deg = -180 / Math.PI;
function part(parent: Node, key: string, x: number, y: number, w: number, h: number) {
  return picture(parent,'actor',key,x,y,w,h);
}

// 在同一图集内切换眼睑开度，眼球不做纵向压缩。
export function makeEye(parent:Node,size:number,loss=false,side?:0|1) {
  const eye=makeNode('gaze',parent),home=side!==undefined,group=home?'home':'actor';
  eye.angle=-.1*deg;
  const h=home?size:size*.92;
  const frames=Array.from({length:5},(_,i)=>
    picture(eye,group,(home?'eye'+side:'eye')+'_'+i,-size/2,-h/2,size,h));
  const lid=picture(eye,group,loss?'sad_lid':'lid',-size/2,-size/4,size,size/2);
  frames.forEach((n,i)=>n.active=i===0);
  lid.active=false;
  let last=0;
  return (x:number,y:number,b:number)=>{
    eye.setPosition(x,-y);
    const frame=Math.round(b*5);
    if(frame!==last){
      frames.forEach((n,i)=>n.active=i===frame);
      last=frame;
    }
    lid.active=b>.46;
    if(lid.active)setNodeAlpha(lid,Math.min(1,(b-.46)/.48));
  };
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
  const eyeL=makeEye(root,desk?106:97,loss),eyeR=makeEye(root,desk?101:94,loss);
  const cap=desk ? null : makeNode('capPivot',root,594,215);
  if (cap) part(cap,'cap',-190,-193,458,250);
  const bead=desk?part(root,'drop',-54,-72,108,144):null;
  if(bead)bead.angle=-.21*deg;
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
    return (p:ReturnType<DeskMotion['sample']>)=>{
      const {tap,tense,grip,joy,follow}=p;
      const squeeze=.24*tap+.078*tense;
      const raised=(left?64:53)*grip+(left?8:35)*joy+(left?0:21)*follow;
      pad.setPosition((left?430:938)-side*(25*tense+10*grip),raised-830);
      pad.setScale(1+.62*squeeze,1-squeeze,1);
      joint.angle=deg*((left?-.13:.09)-side*(.09*tense+.1*grip));
    };
  }
  const l=paw(-1),r=paw(1);
  const motion=new DeskMotion();
  return {node,motion,redraw(now: number,alert: boolean,target: number|null,drag: boolean) {
    const p=motion.sample(now,alert,target,drag,reducedMotion());
    const {tense,joy,grip}=p;
    const dip=48*p.tap-61*joy-41*tense-18*grip+17*p.release-p.breath;
    tail.angle=deg*(.91*p.wag-.17*tense);
    shirt.setScale(1,1-dip*.53/282,1);
    f.neck.setPosition(552+2*p.turn-43*tense,-604-dip);
    f.neck.angle=deg*(-.14+1.7*p.roll+.22*tense-.1*joy+.07*grip+.06*p.follow);
    f.left.angle=deg*(.35*tense-.21*p.ear);
    f.right.angle=deg*(-.21*tense+.19*p.twitch+.29*p.ear);
    const dy=p.gazeY-10-7*tense;
    f.eyeL(540+23*p.gaze,381+dy,p.blink);
    f.eyeR(786+23*p.gaze,345+dy,p.blink);
    f.bead!.setPosition(872,-240-41*p.drip);
    for (const n of [f.muzzle!,f.bead!]) {
      n.active=tense>0;
      if (n.active) setNodeAlpha(n,tense);
    }
    l(p);r(p);
  }};
}

function arm(parent: Node,sx: number,sy: number) {
  const g=addGraphics(makeNode('arm',parent),1160,960);
  return ([x,y]: number[],side: number)=>{
    const bend=side*(41+.075*Math.abs(sy-y));
    g.clear();
    const path: [number,number][]=[];
    for(let i=0;i<=8;i++) {
      const t=i/8,k=2*t*(1-t);
      path.push([sx+(x-sx)*t+k*bend,sy+(y-sy)*t+k*46]);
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
  const sparks=slip?[patch(root,0,0,116,116,'#fff4ad',0,255,'actor','shine'),
    patch(root,0,0,64,64,'#fffcea',0,255,'actor','shine')]:null;
  let previous=-1;
  const actor: CatWidget={node,redraw(_mood,time) {
    const low=reducedMotion();
    const ms=low?-2:Math.min(2100,time*1000);
    if (previous===ms) return;
    previous=ms;
    const p=resultPose(kind,ms,low);
    tail.angle=deg*.43*p.wag;
    body.setScale(1,1-p.dy*.48/282,1);
    left(p.handL,-1);
    right(p.handR,1);
    f.neck.setPosition(624+p.dx,-566-p.dy);
    f.neck.angle=deg*p.tilt;
    f.left.angle=deg*(.19*p.ear-.28*p.stretch+.13*p.nod);
    f.right.angle=deg*(-.22*p.ear+.25*p.stretch-.16*p.second);
    const dx=1.42*p.gazeX*(1-p.blink),dy=1.42*p.gazeY*(1-p.blink)+(loss?6:-4);
    f.eyeL(540+dx,381+dy,p.blink);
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
    if(sparks) {
      sparks[0].active=p.shine>0;
      sparks[1].active=p.glint>0;
      sparks[0].setPosition(909,-148+40*p.shine);
      sparks[1].setPosition(1093,-112+32*p.glint);
      sparks[0].setScale(p.shine,p.shine,1);
      sparks[1].setScale(p.glint,p.glint,1);
    }
    pawL.setPosition(p.handL[0],-p.handL[1]);
    pawR.setPosition(p.handR[0],-p.handR[1]);
    pawL.angle=deg*(-.13-.62*p.stretch);
    pawR.angle=deg*(.15+.63*p.stretch-.72*p.reach);
  }};
  actor.redraw('idle',0);
  return actor;
}
