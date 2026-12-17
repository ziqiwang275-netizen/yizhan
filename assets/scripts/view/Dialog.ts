import type { Node } from 'cc';
import { getAdBackend } from '../platform/ad';
import { inRect, type Point2D } from './coord';
import type { Frame } from './layout';
import { makeNode, setNodeAlpha, setDesignPos } from './style';
import { releaseMenuText, stationery, muted, pine, wine, type MetaButton } from './MetaSurface';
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
    const {w,h,tiny,bh,info,height,y,base,by,ax,aw}=layout,c=w/2;
    this.shade=makeNode('shade',this.root);
    stationery(this.shade,f).box(0,0,w,h,0,'#10202bb0');
    this.card=makeNode('card',this.root);
    this.pivotY=(y+height/2)*f.k;
    const body=makeNode('sheet',this.card,-w*f.k/2,-this.pivotY);
    const ui=stationery(body,f,true);
    this.buttons=ui.buttons;
    const {box,icon,txt,slab,btn}=ui;
    slab('cream',22,y,w-44,height,30);
    for(const x of [43,w-43])icon('rivet',x,y+20,11);
    const sy=y+(tiny?-2:2);
    box(c-32,sy-31,64,64,32,'#7a481453');
    box(c-33,sy-35,66,66,33,kind==='revive'?'#9b342a':'#246c57');
    box(c-30,sy-32,60,60,30,'#fff5de');
    icon(mark,c,sy-4,mark==='pause'?42:58);
    txt(title,c,y+(tiny?46:50),tiny?24:27,kind==='revive'?wine:pine,w-82);
    txt(caption,c,base-18,16,muted,w-66);
    box(ax,base,aw,info,14,'#fffaf0');

    let index=0;
    function action(key:string,text:string,handler:()=>void,material='cream',sym='',off=false) {
      const pos=by+index*(bh+10);
      if(material==='cream'&&!off) {
        ui.control(key,ax,pos,aw,bh,false,handler,()=>{
          txt(text,c,pos+bh*.47,17,muted,aw-8);
        });
      } else btn(key,text,ax,pos,aw,bh,handler,material,sym,off,material==='coral'?20:17);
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
    if(this.busy)return;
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
