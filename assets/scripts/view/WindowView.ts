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
  let move:(pose:ReturnType<typeof windowPose>)=>void;
  if(theme==='region') {
    const shine=draw('glint',0,0,58,48);
    const leaf=draw('blade',0,0,20.24,11.04);
    move=p=>{
      if(p.theme!=='region')return;
      shine.active=p.shine>0;
      if(shine.active){
        shine.setPosition(31+40*p.drift,-24-6*p.drift);
        setNodeAlpha(shine,.12*p.shine);
      }
      leaf.active=p.alpha>0;
      if(leaf.active){
        leaf.setPosition(390*p.x,-p.y);
        leaf.angle=degrees*p.yaw;
        leaf.setScale(1,p.depth,1);
        setNodeAlpha(leaf,p.alpha);
      }
    };
  } else if(theme==='promo') {
    const tail=makeNode('tapeTip',root,390*.81,55*.426);
    tail.setScale(55*.96/50,55*.96/50,1);
    const g=addGraphics(tail,56,32);
    const stroke=(color:string,width:number,tip:number,curl:number)=>{
      g.lineWidth=width;g.strokeColor=col(color);
      g.moveTo(20,-26);g.bezierCurveTo(30,-25,43,-28+3*curl,52,-25+9*tip);g.stroke();
    };
    let lastTip=-1,lastCurl=-1;
    move=p=>{
      if(p.theme!=='promo'||(lastTip===p.tip&&lastCurl===p.curl))return;
      lastTip=p.tip;lastCurl=p.curl;
      g.clear();
      stroke('#a45920',4.2,p.tip,p.curl);
      stroke('#ffde8c',3.4,p.tip,p.curl);
      stroke('#fff2c1',1,p.tip,p.curl);
    };
  } else if(theme==='fresh') {
    const hems=[0,1].map(i=>{
      const node=draw('hem'+i,(.36+i*.09)*390-.18,-4,35.46,30.25);
      node.getComponent(UITransform)!.setAnchorPoint(.5,1);
      node.setPosition(node.position.x,4);
      return node;
    });
    move=p=>{
      if(p.theme!=='fresh')return;
      hems[0].setScale(1,1-.16*p.first/.55,1);
      hems[1].setScale(1,1-.16*p.next/.55,1);
    };
  } else if(theme==='night') {
    const lamps=[2,3].map(i=>{
      const x=.147+i*.083,y=55*(.04+.24*Math.sin((x-.11)*Math.PI*1.59)),size=55*.77;
      const node=draw('lamp'+i%2,0,0,size,size);
      node.getComponent(UITransform)!.setAnchorPoint(.5,.745);
      node.setPosition(390*x,-y);
      return node;
    });
    move=p=>{
      if(p.theme!=='night')return;
      lamps[0].angle=degrees*p.a;
      lamps[1].angle=degrees*p.b;
    };
  } else {
    const s=55/256,x=390*.565+194*s;
    const tote=draw('tote',0,0,112*s,74*s),clamp=draw('clamp',0,0,112*s,74*s);
    patch(root,0,0,390,55,'#d8f1ff',0,38,'daylight');
    move=p=>{
      if(p.theme!=='mega')return;
      tote.setPosition(x,-(205+p.load)*s);
      clamp.setPosition(x,-(205+p.jaw)*s);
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
