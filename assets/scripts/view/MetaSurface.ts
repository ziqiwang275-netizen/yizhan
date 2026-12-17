import { DynamicAtlasManager, Label, type Node, UITransform } from 'cc';
import type { SaveData } from '../platform/storage';
import { totalStars } from '../platform/storage';
import { MAX_STARS } from '../core/levels';
import type { Frame } from './layout';
import type { Rect2D } from './coord';
import { dimensions, picture } from './clay';
import { addGraphics, patch, fillRect, fillRoundRect, makeNode, makeLabel, strokeRoundRect } from './style';
import { metaLayout } from './metaLayout';
import { reducedMotion } from './TapProxy';

export interface MetaButton {
  rect: Rect2D;
  disabled: boolean;
  setPressed: (depth: number)=>void;
  action: ()=>void;
}

export const ink='#382319',pine='#104b3c',wine='#892923',muted='#614336',white='#fffdf3',gold='#ffdb73';
const marks=['flag','crown','full','empty','night_rush','heavy_express','scan_mystery','return_storm','dual_turbo','pause','video','wait','sweep','reset','stop','alert','retry'];
const alias: Record<string,string>={check:'rack_check',rivet:'rack_rivet',desk_left:'pkg_desk',S:'grade_S',A:'grade_A',B:'grade_B',C:'grade_C'};

/** 只清理本页 Label 的位图缓存，不重置其他场景的动态合图。 */
export function releaseMenuText(root: Node) {
  for (const label of root.getComponentsInChildren(Label)) {
    if (label.cacheMode===Label.CacheMode.BITMAP && label.ttfSpriteFrame)
      DynamicAtlasManager.instance.deleteAtlasSpriteFrame(label.ttfSpriteFrame);
  }
}

export function stationery(root: Node,f: Frame,menu=false,cacheText=menu) {
  const {k,width:w}=f;
  const buttons: MetaButton[]=[];
  // 经营页和单层弹窗按底板、图鉴、徽记和文字分层，结算维持原叠放顺序。
  const paper=menu?makeNode('paper',root):root;
  const layers=menu ? [makeNode('cards',root),makeNode('marks',root),makeNode('copy',root)] : [];
  let parent=paper,overlays=layers;

  const graphics=()=>addGraphics(makeNode('detail',parent),w*k,f.height);

  function box(x:number,y:number,width:number,h:number,r:number,color:string,line=0) {
    const rgb=color.slice(0,7),a=color.length===9?parseInt(color.slice(7),16):255;
    if (line) strokeRoundRect(graphics(),x*k,y*k,width*k,h*k,r*k,rgb,line*k,a);
    else if (menu) patch(parent,x*k,y*k,width*k,h*k,rgb,r*k,a);
    else fillRoundRect(graphics(),x*k,y*k,width*k,h*k,r*k,rgb,a);
  }
  function txt(str:string|number,x:number,y:number,size:number,color=ink,limit=1000,
    align:'center'|'left'|'right'='center',floor=12) {
    const {node,label}=makeLabel(overlays[2]??parent,String(str),x*k,y*k,Math.round(size*k),color,{align,name:'metaLabel'});
    // 静态页面文本随页面整体释放。动态分数和计时仍用局内字形缓存。
    if(cacheText)label.cacheMode=Label.CacheMode.BITMAP;
    label.enableWrapText=false;
    label.updateRenderData(true);
    const width=node.getComponent(UITransform)!.width;
    if(width>limit*k) {
      const fit=limit*k/width;
      node.setScale(fit,Math.max(floor/size,fit),1);
    }
  }
  function icon(key:string,x:number,y:number,width:number,h=width) {
    const group=marks.includes(key)?'tickets':key.startsWith('card_')||key.startsWith('lock_')?'book':'common';
    const layer=group==='book'?overlays[0]:group==='tickets'||key==='lock'?overlays[1]:null;
    return picture(layer??parent,group,alias[key]??key,(x-width/2)*k,(y-h/2)*k,width*k,h*k,'fit');
  }
  function tile(key:string,x:number,y:number,width:number,h:number,r=16) {
    const group=key==='pill'?'home':'common';
    const [,,iw,ih]=dimensions(group,key);
    const scale=Math.min(r,width*.48,h*.48)*k/Math.round(Math.min(iw,ih)*.38);
    const panel=picture(parent,group,key,0,0,width*k/scale,h*k/scale,'slice');
    panel.setScale(scale,scale,1);
    panel.setPosition((x+width/2)*k,-(y+h/2)*k);
  }
  function slab(key:string,x:number,y:number,width:number,h:number,r=15) {
    box(x+.6,y+2,width-1,h-1,r*.76,'#3f251842');
    tile(key,x,y,width,h,r);
  }
  // 只移动按下的视觉层，热区始终保持在原设计位置。
  function control(key:string,x:number,y:number,width:number,h:number,disabled:boolean,action:()=>void,draw:()=>void) {
    const group=makeNode(key,paper);
    const parts=layers.map(layer=>makeNode(key,layer));
    parent=group;overlays=parts;
    draw();
    let outline:Node|undefined;
    parent=paper;overlays=layers;
    buttons.push({rect:f.rect(x,y,width,h),disabled,action,setPressed(depth){
      if (!group.isValid) return;
      const still=reducedMotion();
      const amount=still?0:Math.min(3,h*.055)*depth;
      if(still&&depth>0&&!outline) {
        outline=makeNode('contactEdge',parts[2]??group);
        const g=addGraphics(outline,width*k,h*k);
        strokeRoundRect(g,(x+1)*k,(y+1)*k,(width-2)*k,(h-3)*k,12*k,'#fff6c7',4*k);
        strokeRoundRect(g,(x+1)*k,(y+1)*k,(width-2)*k,(h-3)*k,12*k,'#104b3c',2*k);
      }
      if(outline)outline.active=still&&depth>0;
      group.setPosition(0,-(y+h)*k*amount/h);
      group.setScale(1,1-amount/h,1);
      for(const part of parts) {
        part.setPosition(group.position);
        part.setScale(group.scale);
      }
    }});
  }
  function btn(key:string,label:string,x:number,y:number,width:number,h:number,action:()=>void,
    material='cream',sym='',off=false,pt=17) {
    control(key,x,y,width,h,off,action,()=>{
      const cy=y+h*.47;
      if(off) box(x,y+1,width,h-2,14,'#dbc8a9');
      else slab(material,x,y,width,h,Math.min(h*.4,19));
      if(sym)icon(sym,x+19,cy,18);
      txt(label,x+width*.5+(sym?10:0),cy,pt,off?'#574330':ink,width-(sym?33:12),'center',14);
    });
  }
  function line(x:number,y:number,X:number,Y:number,color='#ae7748') {
    const vertical=x===X;
    if(menu){
      for(let i=0;i<(vertical?Y-y:X-x);i+=6)
        patch(parent,(x+(vertical?0:i))*k,(y+(vertical?i:0))*k,(vertical?1:3)*k,(vertical?3:1)*k,color);
      return;
    }
    const g=graphics();
    for(let i=0;i<(vertical?Y-y:X-x);i+=6)
      fillRect(g,(x+(vertical?0:i))*k,(y+(vertical?i:0))*k,(vertical?1:3)*k,(vertical?3:1)*k,color);
  }
  function chip(label:string,x:number,y:number,width:number,color=pine,fg=white,pt=14) {
    box(x,y,width,21,8,color);
    txt(label,x+width/2,y+10,pt,fg,width-4);
  }
  return {buttons,box,txt,icon,tile,slab,control,btn,line,chip,paper};
}

export function surface(root: Node,f: Frame,save: SaveData,title: string,symbol: string,back: ()=>void,
  extra?: {label:string;symbol:string;action:()=>void}) {
  const layout=metaLayout(f);
  const {w,n,foot,tiny,rh,titleW}=layout;
  const {k}=f,c=w/2;
  const {buttons,box,txt,icon,tile,slab,control,btn,line,chip,paper}=stationery(root,f,true);
  function banner(title:string,sub:string,sym:string,h:number) {
    const y=layout.bannerY;
    slab('mint',12,y,w-24,h,17);
    icon(sym,47,y+h*.45,Math.min(50,h*.75));
    txt(title,78,y+h*.305,tiny?17:20,pine,w-149,'left');
    txt(sub,78,y+h*.661,14,ink,w-145,'left');
    icon('desk_left',w-47,y+h*.5,Math.min(66,h*.94));
    return y+h+8;
  }

  // 门店远景用原比例裁出树梢和天空，不把整条街压进一条窄缝。
  picture(paper,'home','street',0,-w*.08*k,w*k,w*k);
  tile('jade',-20,n-6,w+40,f.height/k,12);
  picture(paper,'home','leaf',-14*k,-8*k,91*k,75*k);
  box(0,n-5,w,3,1,'#79502b');
  box(0,n-6,w,2,1,'#ffdc95');
  const y=f.top/k+4;
  slab('cream',11,y,titleW,35,16);
  icon(symbol,32,y+16,28);
  txt(title,45+(titleW-40)/2,y+16,symbol==='flag'?20:22,pine,titleW-43,'center',16);
  picture(paper,'home','counter_top',0,(foot-6)*k,w*k,f.height-(foot-6)*k);
  if(symbol!=='flag') {
    const values=[save.cash,save.praise,totalStars(save)+'/'+MAX_STARS];
    const a=Math.round((w-38)*.355),b=Math.round((w-38)*.30);
    let x=12;
    [a,b,w-38-a-b].forEach((width,i)=>{
      slab('pill',x,n,width,rh,rh/2);
      icon(['cash','heart','star'][i],x+17,n+rh*.45,tiny?22:25);
      txt(values[i],x+width-10,n+rh*.45,tiny?17:19,ink,width-41,'right',16);
      x+=width+7;
    });
  }
  if(extra) {
    btn('back','首页',12,foot,w*.30,48,back,'cream','back');
    btn('forward',extra.label,20+w*.30,foot,w*.70-32,48,extra.action,'coral',extra.symbol,false,19);
  } else btn('back','返回首页',c-94,foot,188,48,back,'cream','back');
  return {...layout,c,buttons,box,txt,icon,slab,control,btn,line,chip,banner};
}
