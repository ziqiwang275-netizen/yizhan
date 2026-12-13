'use strict'
;(function(root){
 const {draw,round,paper,text,button,icon,ink,muted,contact,secondary}=root.StationChrome
 const names={all:'全部',normal:'普通',special:'特殊',weird:'奇葩'}
 const unit=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-unit(x))**3
 const pagesize=12
 function model(o,d,l={}){
  const {W,H,s,bottom,gridY,gridEnd}=o,p=d.profiles[l.profile||'mixed'],filter=l.filter||'all'
  const list=f=>d.entries.filter(e=>f==='all'||e.category===f)
  const group=list(filter),pages=Math.ceil(group.length/pagesize),page=Math.min(pages-1,Math.max(0,l.page||0))
  const targets=[],items=[],tabs=[],nav=[]
  function add(dest,act,label,rect,enabled=true,extra={}){
   const target={act,label,rect,enabled,...extra}
   dest.push(target);targets.push(target);return target
  }
  const x0=14*s,gap=8*s,w=W-x0*2,ty=gridY+34*s,th=46*s,gy=ty+th+gap
  const tw=(w-gap*3)/4
  for(const [i,k]of Object.keys(names).entries()){
   const name=names[k]+' '+list(k).length
   add(tabs,'tab-'+k,name,[x0+(tw+gap)*i,ty,tw,th],true,{selected:filter===k})
  }
  const cw=(w-gap*2)/3,ch=(gridEnd-gy-3*gap-7*s)/4
  for(let i=0;i<12;i++){
   const e=group[page*12+i],rect=[x0+i%3*(cw+gap),gy+Math.floor(i/3)*(ch+gap),cw,ch]
   if(!e){items.push({rect});continue}
   const unlocked=p.ids.includes(e.id)
   add(items,e.id,e.name+'，'+(unlocked?'已收集':'未收集'),rect,true,{e,unlocked,selected:e.id===l.selected})
  }
  const more=pages>1,ny=H-bottom-53*s,nh=48*s
  if(more){
   add(nav,'prev','上一页',[x0,ny,54*s,nh],page>0)
   add(nav,'next','下一页',[x0+122*s,ny,54*s,nh],page<pages-1)
  }
  add(nav,'back','返回首页',[more?W-x0-142*s:W/2-82*s,ny,more?142*s:164*s,nh])
  const active=items.find(t=>t.e&&t.selected)
  const h=392*s,y=Math.round((o.inset+43+H-bottom-h)/2),card=[W/2-149*s,y,298*s,h]
  if(l.detail&&active){
   targets.splice(0)
   add([],'close','合上详情',[W/2-98*s,y+h-68*s,196*s,50*s])
  }
  return {items,tabs,nav,active,filter,page,pages,card,targets,p,detail:!!(l.detail&&active)}
 }
 function rim(g,r,width,col){
  g.beginPath();g.roundRect(...r,12);g.lineWidth=width;g.strokeStyle=col;g.stroke()
 }
 function feedback(g,t,l,paint){
  const [x,y,w,h]=t.rect,q=l.press===t.act&&t.enabled?l.push||0:0,a=l.low?0:q
  g.save()
  g.translate(x+w/2,y+h/2+1.7*l.scale*a);g.scale(1-.012*a,1-.025*a);g.translate(-w/2,-h/2)
  paint(w,h,a)
  if(q&&l.low)rim(g,[2,2,w-4,h-4],3,ink)
  g.restore()
 }
 function tint(g,y,h,a,b){
  const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f
 }
 function card(g,im,t,s,l){
  const hide=im.hide||{}
  if(!t.e){
   if(hide.paper)return
   const [x,y,w,h]=t.rect
   round(g,x,y,w,h,12*s,'#1b665337')
   g.setLineDash([4*s,5*s]);rim(g,t.rect,1.1*s,'#fff7d959');g.setLineDash([])
   return
  }
  feedback(g,t,l,(w,h)=>{
   const {e,unlocked,selected}=t
   const r=13*s
   if(!hide.paper){
    if(unlocked)paper(g,im,0,0,w,h,13*s)
    else{
     contact(g,0,0,w,h,r)
     round(g,0,0,w,h,r,'#778e86')
     round(g,0,0,w,h-3*s,r,tint(g,0,h,'#f3f7e9','#a4c0b6'))
     const clay=g.createLinearGradient(0,0,w*.55,h)
     clay.addColorStop(0,'#eef4e7');clay.addColorStop(.52,'#dce9e1');clay.addColorStop(1,'#c7d9d2')
     round(g,2*s,2*s,w-4*s,h-7*s,r-2*s,clay)
    }
   }
   if(selected&&!hide.selection){
    rim(g,[1.5*s,1.5*s,w-3*s,h-4*s],3*s,'#a34d19')
    rim(g,[4*s,4*s,w-8*s,h-9*s],2*s,'#ffbd53')
   }
   const n=Math.min(w*.73,h-25*s),cx=w/2,cy=(h-18*s)/2
   if(!hide.objects)icon(g,im[(unlocked?(l.detail&&l.reveal&&selected?'detail':'card'):'lock')+e.id],cx,cy,n)
   if(!hide.copy)text(g,unlocked?e.name:'未收集',cx,h-15*s,14*s,w-9*s,unlocked?ink:'#334b51')
   if(!unlocked&&!hide.copy)icon(g,im.lock,w-13*s,13*s,19*s)
   if(selected&&!hide.selection){
    round(g,3*s,3*s,18*s,18*s,9*s,'#f7d56b')
    icon(g,im.check,12*s,12*s,16*s)
   }
  })
 }
 function split(s){
  const chars=Array.from(s)
  if(chars.length<=17)return [s]
  const comma=chars.findIndex((c,i)=>i>=6&&i<=15&&'，。！、'.includes(c))
  const end=comma>0?comma+1:Math.ceil(chars.length/2)
  return [chars.slice(0,end).join(''),chars.slice(end).join('')]
 }
 function detail(g,im,o,m,l){
  const {e,unlocked}=m.active,{s,W,H}=o,[x,y,w,h]=m.card
  const age=l.ms??1000,p=l.low?1:out(age/185),fresh=l.reveal&&unlocked
  const t=fresh?(l.low?1:unit((age-90)/290)):1
  const hide=im.hide||{}
  g.save()
  if(!hide.scrim)g.drawImage(im.scrim,0,0,W,H)
  g.translate(x,y+(1-p)*14*s);g.scale(s,s)
  if(!hide.detailPaper)paper(g,im,0,0,298,392,23)
  if(!hide.detailText){
   const cat=names[e.category]+'件',number=String(e.no).padStart(2,'0')
   text(g,cat+'   /   '+number,24,27,14,132,muted,'left')
   text(g,unlocked?(fresh?'新收录':'已收集'):'未收集',273,27,15,110,unlocked?'#1c654f':'#475858','right')
  }
  if(!hide.detailArt){
   const f=g.createRadialGradient(149,113,30,149,113,95)
   f.addColorStop(0,'#fffefa');f.addColorStop(1,unlocked?'#ffe4a1':'#dbe6dd')
   round(g,64,38,170,154,72,f)
   if(!unlocked||t<1)icon(g,im['lock'+e.id],149,115,144)
   if(unlocked){
    g.save()
    if(t<1){g.beginPath();g.rect(70,188-149*out(t),158,151*out(t));g.clip()}
    icon(g,im['detail'+e.id],149,115,144)
    g.restore()
    if(t>0&&t<1){
     const sy=188-149*out(t)
     round(g,77,sy-2,144,4,2,'#fffbd3')
     for(const i of [-1,1]){
      g.save();g.translate(149+77*i,sy+2);g.rotate(Math.PI/4)
      round(g,-4,-4,8,8,1.7,'#ef9633');g.restore()
     }
    }
   }else{
    round(g,126,93,46,46,23,'#fff3dd')
    icon(g,im.lock,149,115,40)
   }
  }
  if(!hide.detailText){
   text(g,e.name,149,213,21,247)
   text(g,unlocked?e.trait:'解锁可得 '+e.rewardPraise+' 好评',149,240,15,258,'#1e5949')
   const lines=unlocked?split(e.quip):['遇到对应类型的包裹，','完成本局后即可收录。']
   lines.forEach((word,i)=>text(g,word,149,282+(i-(lines.length-1)/2)*21,14,260,muted))
  }
  g.restore()
  if(!hide.close)feedback(g,m.targets[0],l,(bw,bh)=>button(g,im,0,0,bw,bh,'合上详情','mint',0,s))
 }
 function render(g,im,o,d,l={}){
  const m=model(o,d,l),{s,W,H,gridY}=o
  l={...l,scale:s}
  const n=m.p.ids.length
  draw(g,im,{...o,title:'包裹图鉴',cash:l.long?999999:3680,praise:l.long?999999:140+n*d.reward})
  const hide=im.hide||{},top=gridY+16*s
  if(!hide.counts){
   text(g,'已收集 '+n+' / '+d.entries.length,21*s,top,15*s,132*s,ink,'left')
   text(g,'已领 '+n*d.reward+' / '+d.reward*d.entries.length+' 好评',W-21*s,top,14*s,173*s,ink,'right')
  }
  if(!hide.tabs)for(const tab of m.tabs)feedback(g,tab,l,(w,h)=>{
   const on=tab.selected
   contact(g,0,0,w,h,18*s)
   secondary(g,on?im.selectedKey:im.stMint,0,0,w,h)
   const cy=h/2-2.5*s
   if(on)icon(g,im.check,14*s,cy,14.5*s)
   text(g,tab.label,w/2+(on?8*s:0),cy,14*s,w-(on?28:12)*s,ink)
  })
  g.save()
  if(l.turn&&!l.low){
   const age=unit((l.ms??1000)/205),p=out(age)
   g.translate(14*s*l.turn*(1-p),0);g.globalAlpha=.4+.6*p
   const start=m.items[0].rect[1]
   g.beginPath();g.rect(9*s-14*s*l.turn*(1-p),start-2,W-18*s,o.gridEnd-start+2);g.clip()
  }
  m.items.forEach(t=>card(g,im,t,s,l));g.restore()
  if(!hide.nav){
   for(const t of m.nav)feedback(g,t,l,(w,h)=>{
    if(t.act==='back')button(g,im,0,0,w,h,t.label,'mint',0,s)
    else{
     secondary(g,t.enabled?im.stMint:im.stOff,0,0,w,h)
     icon(g,im[t.act],w/2,h/2-2*s,24*s)
    }
   })
   if(m.pages>1)text(g,(m.page+1)+' / '+m.pages,102*s,H-o.bottom-30*s,16*s,60*s)
  }
  if(m.detail)detail(g,im,o,m,l)
  if(l.back){
   round(g,W/2-88*s,gridY+1,176*s,30*s,15*s,'#153e36')
   text(g,'返回首页',W/2,gridY+16*s,15*s,152*s,'#fff2da')
  }
  return m
 }
 const api={model,render,names,split}
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.CatalogFX=api
})(globalThis)
