'use strict'
;((U,R)=>{
 const {text,icon,round,edge,add,tick,drawKey,green,light,ink,muted}=U
 const {M,Q}=R,D=M.D
 class Hierarchy{
  modes(g,v,unlocked){
   const {layout:{targets,parts},u,o:{s,W},icons:im}=v
   const b=D.boards[u.board],profile=Q.data.levels.profiles[u.levelProfile]
   const desc={
    challenge:'第 '+u.chapter+' 章   ·   '+(Math.ceil(profile.current/10)===u.chapter?'当前第 '+profile.current+' 关':'累计星章 '+profile.total+' / 297'),
    daily:D.theme+'   ·   '+(b.score?'今日第 '+b.playerRank+' 名':'今日还没挑战'),
    relax:'不限时   ·   不会失败   ·   三档节奏随心换'
   }[u.mode]
   const [,ty,,th]=targets[0].rect
   const info=(ty+th+targets[3].rect[1])/2
   const entry=this.entry
   text(g,entry?.hint??desc,W/2,info,14*s,W-22,green,'center',.25)
   for(const [i,{id,name,rect:r}]of targets.entries()){
    const [x,y,w,h]=r,d=v.depths.get(id)||0,p=v.low?0:d
    if(i===3){
     const label=entry?.label??{challenge:'选关分拣',daily:'查看今日榜',relax:'开始解压'}[u.mode]
     drawKey(g,v,id,r,label,'coral',23,true,'',()=>{
      const cx=Math.min(w/2-30*s,(label.length*11.5+10)*s)
      text(g,label,-16*s,-2*s,23*s,w-78*s,ink,'center',.85)
      round(g,cx-14*s,-16*s,28*s,29*s,14*s,'#b94827')
      round(g,cx-14*s,-17*s,28*s,28*s,14*s,'#fff2bf')
      g.beginPath();g.moveTo(cx-3*s,-9*s);g.lineTo(cx+6*s,-3*s);g.lineTo(cx-3*s,3*s);g.closePath()
      g.fillStyle=g.strokeStyle='#9d3923';g.lineJoin='round';g.lineWidth=2*s;g.fill();g.stroke()
     })
     continue
    }
    add(v,id,r,name)
    g.save();g.translate(x+w/2,y+h/2+1.7*p);g.scale(1-.018*p,1-.025*p)
    if(i<3){
     const active=!entry&&u.mode===id
     this.apply(g,v,active?'chosen':'rest')
     const l=-w/2,t=-h/2+(active?0:3*s),H=h-(active?0:5*s)
     round(g,l,t+3,w,H-1,16*s,'#99532350')
     Clay.tile(g,v.parts,active?'oat':'cream',l,t,w,H)
     if(active){
      edge(g,l+1,t+1,w-2,H-4,15*s,green,2.3*s)
      round(g,l+4*s,t+H*.548,w-8*s,H*.452-6*s,11*s,green)
      tick(g,w/2-14*s,t+13*s,10*s)
     }else if(d)edge(g,l+2,t+1,w-4,H-4,14*s,green,2*s)
     icon(g,im[['clock','flame','cup'][i]],0,t+H*.278,H*(active?.53:.48))
     text(g,name,0,t+H*.74,(active?17:16)*s,w-11*s,active?light:muted,'center',.28)
    }else{
     const size=Math.min(h*.67,w*.68)
     round(g,-size*.39,h*.19,size*.78,h*.084,5,'#71371925')
     icon(g,im[['upgrade','book','task','calendar'][i-4]],0,-h*.117,size)
     text(g,name,0,h*.35,15*s,w-3,ink,'center',.28)
     if(d)edge(g,-w/2,-h/2,w,h,14,green,2)
     if(id==='upgrade'&&entry?.affordable||id==='task'&&u.tasks.some((a,j)=>!a.claimed&&a.progress>=D.tasks[j].target)||id==='checkin'&&!u.signed){
      const X=w*.237,Y=-h*.35
      round(g,X-7*s,Y-7*s,14*s,14*s,7*s,light)
      round(g,X-5*s,Y-5*s,10*s,10*s,5*s,'#b73121')
     }
    }
    g.restore()
   }
   const [,fy,,fh]=parts.normal[1].dest,cy=(fy+fh/2)/2,total=M.catalog.entries.length
   text(g,'图鉴 '+unlocked+' / '+total,169*s,cy,13*s,114*s,ink,'right')
   round(g,181*s,cy-4*s,90*s,8*s,4*s,'#ac744a')
   round(g,181*s,cy-4*s,90*s*unlocked/total,8*s,4*s,green)
  }
  score(g,v,y,h,label,high,value){
   g.save();this.apply(g,v,'receipt')
   const H=Math.min(88,h*.393),top=y+h*.215-H/2
   round(g,36,top+2,288,H,14,'#a57a46')
   round(g,36,top,288,H,14,'#114f40')
   edge(g,39,top+3,282,H-6,12,'#c8ecc752',1)
   for(const x of [44,316])round(g,x-2,top+H/2-2,4,4,2,'#f8d299')
   text(g,label,55,top+H*(high?.325:.5),16,86,light,'left')
   if(high){
    round(g,54,top+H*.685-10,72,20,9,'#ffda89')
    text(g,high,90,top+H*.685,13,69,ink)
   }
   text(g,value,306,top+H*.50,Math.min(43,h*.226),166,'#fff1bd','right',1)
   g.restore()
  }
 }
 R.Hierarchy=Hierarchy
})(UI17,Routes17)
