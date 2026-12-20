import type { Node } from 'cc';
import { getAdBackend, rewardedAdsEnabled } from '../platform/ad';
import { inRect, type Point2D } from './coord';
import type { Frame } from './layout';
import { makeNode, setNodeAlpha, setDesignPos } from './style';
import { releaseMenuText, stationery, pine, white, type MetaButton } from './MetaSurface';
import { reducedMotion } from './TapProxy';
import { arrive, dialogLayout } from './resultLayout';

export class Dialog {
  readonly root: Node;
  private buttons: MetaButton[]=[];
  private elapsed=0;
  private shade!: Node;
  private card!: Node;
  private pivotY=0;

  constructor(parent:Node,private readonly frame:Frame,name:string) {
    this.root=makeNode(name,parent);
    this.root.active=false;
  }

  get visible() { return this.root.active; }

  protected draw(kind:'pause'|'revive'|'prop',rows:number,mark:string,title:string,caption:string) {
    this.close();
    this.root.active=true;
    const f=this.frame, layout=dialogLayout(f,kind,rows);
    const {w,h,tiny,bh,height,y,base,by,ax,aw}=layout,c=w/2;
    this.shade=makeNode('shade',this.root);
    stationery(this.shade,f).box(0,0,w,h,0,'#10202bb0');
    this.card=makeNode('card',this.root);
    this.pivotY=(y+height/2)*f.k;
    const body=makeNode('sheet',this.card,-w*f.k/2,-this.pivotY);
    const ui=stationery(body,f,true);
    this.buttons=ui.buttons;
    const {box,disk,icon,txt,slab,ticketBtn}=ui;
    const [brand,stripe]={
      revive:['#9f3825','#f07840'],pause:[pine,'#2a9276'],prop:['#185b71','#549fbd'],
    }[kind];
    const hh=base-y-12,bx=ax+(tiny?28:34),sy=y+hh/2+4,r=tiny?32:38;
    const left=bx+r+8,room=w-ax-left;
    slab('cream',22,y,w-44,height,23);
    box(27,y+4,w-54,hh,15,stripe);
    box(27,y+7,w-54,hh-3,15,brand);
    disk(bx,sy+1,r,'#d7ac6a');
    disk(bx,sy-1,r,'#fff3d4');
    icon(mark,bx,sy-1,r*1.71).angle=kind==='revive'?7:kind==='pause'?4.5:0;
    txt(title,left+room/2,sy-hh*.153,tiny?22:24,white,room);
    txt(caption,left+room/2,sy+hh*.185,tiny?14:16,'#fff0be',room);

    let index=0;
    function action(key:string,text:string,handler:()=>void,material:'quiet'|'coral'|'mint'|'cream'='quiet',sym='',off=false) {
      const pos=by+index*(bh+10);
      ticketBtn(key,text,ax,pos,aw,bh,handler,material,sym,off,false,true);
      index++;
    }
    this.elapsed=0;
    this.advance(0);
    return {...ui,...layout,c,action};
  }

  advance(dt:number) {
    if(!this.visible||this.elapsed>=170)return;
    this.elapsed=reducedMotion()?170:this.elapsed+dt*1000;
    setNodeAlpha(this.shade,arrive(this.elapsed,155));
    const t=arrive(this.elapsed,170);
    const scale=.92+.08*t+.032*Math.sin(Math.PI*t);
    this.card.setScale(scale,scale,1);
    setDesignPos(this.card,this.frame.width*this.frame.k/2,this.pivotY+16*this.frame.k*(1-t));
  }

  close() {
    this.root.active=false;
    releaseMenuText(this.root);
    this.root.destroyAllChildren();
    this.buttons=[];
  }

  buttonAt(p:Point2D) {
    if(!this.visible)return;
    this.advance(1);
    return this.buttons.find(b=>!b.disabled&&inRect(p,b.rect));
  }
}

// 仅模拟后端展示定时等待。由所属页面驱动，换页即失效，重排只重建遮罩。
export class VideoWait {
  private remaining=0;
  private overlay?:Node;
  private complete?:()=>void;
  private progress?:Node;
  get busy() { return !!this.complete; }
  start(parent:Node,f:Frame,complete:()=>void) {
    if(this.busy || !rewardedAdsEnabled())return;
    if(!getAdBackend().isMock) { complete(); return; }
    this.complete=complete;
    this.remaining=1.2;
    this.draw(parent,f);
  }
  draw(parent:Node,f:Frame) {
    if(!this.busy)return;
    const {width:w,k}=f,h=f.height/k,y=h/2-48;
    this.overlay=makeNode('videoWait',parent);
    const {box,slab,icon,txt}=stationery(this.overlay,f,true,false);
    box(0,0,w,h,0,'#1313208a');
    slab('cream',13,y,w-26,96,22);
    icon('wait',w/2,y+24,38);
    txt('模拟视频播放中…',w/2,y+59,18,pine,w-54);
    box(w*.2,y+76,w*.6,5,2.5,'#e5c497');
    this.progress=makeNode('progress',this.overlay,w*.2*k,(y+76)*k);
    stationery(this.progress,f,true,false).box(0,0,w*.6,5,2.5,'#16624e');
    this.progress.setScale(1-this.remaining/1.2,1,1);
  }
  update(dt:number) {
    if(!this.complete)return;
    this.remaining=Math.max(0,this.remaining-dt);
    this.progress?.setScale(1-this.remaining/1.2,1,1);
    if(this.remaining>0)return;
    this.progress=undefined;
    const done=this.complete;
    this.complete=undefined;
    this.overlay?.destroy();
    done();
  }
}
