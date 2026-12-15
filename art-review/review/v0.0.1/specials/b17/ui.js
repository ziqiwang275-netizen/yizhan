'use strict'
;((root)=>{
 const ink='#35251f',muted='#694838',green='#115743',red='#922f23',light='#fffbee'
 const round=StationChrome.round,icon=StationChrome.icon
 const {min,max}=Math
 function edge(g,x,y,w,h,r,color,l=1.6){
  g.beginPath();g.roundRect(x,y,w,h,r);g.strokeStyle=color;g.lineWidth=l;g.stroke()
 }
 function type(px){return '700 '+px+'px "Yizhan Round","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif'}
 // All inherited live text passes through the same font mapping, including measureText.
 // A drawing proxy scopes the change to this view and leaves the reference renderer untouched.
 function unified(ctx,v){
  return new Proxy(ctx,{
   set(g,k,a){
    if(k==='font'){const n=+a.match(/([\d.]+)px/)[1];a=type(max(n,12))}
    if((k==='fillStyle'||k==='strokeStyle')&&a==='#213f36')a='#142d28'
    g[k]=a;return true
   },
   get(g,k){
    if(k==='strokeText')return (str,x,y,w)=>{
     if((v.id==='rack'||v.practice?.n===56)&&/^余 \d/.test(str)){
      g.save();round(g,x-20,y-15,40,18,8,'#154c40');g.restore();return
     }
     if(!v.sampleBacking||g.strokeStyle!==g.fillStyle){
      if(w===undefined)g.strokeText(str,x,y);else g.strokeText(str,x,y,w)
     }
    }
    if(k==='fillText')return (s,x,y,w)=>{
     s=String(s)
     if(v.trace)v.trace(g,s,x,y,w)
     if(w==null)g.fillText(s,x,y);else g.fillText(s,x,y,w)
    }
    const a=g[k]
    return typeof a==='function'?a.bind(g):a
   }
  })
 }
 function text(g,s,x,y,size,limit,color=ink,align='center',bold=0){
  g.save();s=String(s)
  g.font=type(size);g.textBaseline='alphabetic';g.textAlign=align
  let m=g.measureText(s)
  if(m.width>limit&&size>12){
   g.font=type(max(12,size*limit/m.width))
   m=g.measureText(s)
  }
  const base=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  g.fillStyle=color
  if(bold){g.strokeStyle=color;g.lineJoin='round';g.lineWidth=bold;g.strokeText(s,x,base,limit)}
  g.fillText(s,x,base,limit);g.restore()
 }
 function add(v,id,rect,label,enabled=true,why=''){
  const t={id,rect,label,enabled:!!enabled,why}
  v.targets.push(t);return t
 }
 function drawKey(g,v,id,rect,title,style='mint',size=17,enabled=true,why='',paint=null){
  add(v,id,rect,title,enabled,why)
  const [x,y,w,h]=rect,d=enabled?v.depths.get(id)||0:0
  const push=v.low?0:d
  if(v.ui20&&enabled&&['back','home','levels','cancel','giveup'].includes(id))style='cream'
  g.save();g.translate(x+w/2,y+h/2+push*1.7*v.o.s);g.scale(1-.012*push,1-.025*push)
  const base=style==='coral',dark=style==='teal'
  const tone=dark?light:style==='quiet'?muted:ink
  const l=-w/2,t=-h/2
  round(g,l+1,t+3-push,w,h-2,h*.36,'#5f351a40')
  if(style==='off'){
   round(g,l,t+2,w,h-2,h*.35,'#b8a389')
   round(g,l,t,w,h-4,h*.35,'#f1e6cf')
  }else if(base){
   Clay.tile(g,v.parts,'biscuit',l,t,w,h)
   Clay.tile(g,v.parts,style,l+3,t+2,w-6,h-6)
   if(v.ui20)edge(g,l+5,t+4,w-10,h-11,Math.min(17,h*.31),'#fff2bdad',1.4)
  }else Clay.tile(g,v.parts,style==='quiet'?'oat':style,l,t,w,h)
  if(d>0)edge(g,l+3,t+3,w-6,h-9,min(13,h*.3),dark?light:green,2)
  if(paint)paint(w,h)
  else{
   const action=['back','home','levels'].includes(id)?'back':['retry','again'].includes(id)?'retry':
    ['next','resume','challenge','daily'].includes(id)?'forward':id==='stats'?'down':id==='closeStats'?'up':''
   const n=size*v.o.s,y=-h*.044
   g.font=type(n)
   const width=g.measureText(title).width
   const symbol=action&&enabled&&width+n+18<=w
   text(g,title,symbol?n*.51:0,y,n,w-16,tone,'center',base?.5:0)
   if(symbol){
    g.save();g.translate(-width/2-.12*n,y);g.scale(n/18,n/18)
    g.strokeStyle=base?ink:green;g.lineWidth=2.85;g.lineCap=g.lineJoin='round'
    g.beginPath()
    if(action==='retry'){
     g.arc(0,0,6.5,-Math.PI*.88,Math.PI*.76)
     g.moveTo(-6.5,-7);g.lineTo(-6.5,-1.8);g.lineTo(-1.2,-1.8)
    }else{
     g.rotate(({back:2,down:1,up:-1,forward:0})[action]*Math.PI/2)
     g.moveTo(-2,-5);g.lineTo(3,0);g.lineTo(-2,5)
     if(action==='back'){g.moveTo(2,0);g.lineTo(-7,0)}
    }
    g.stroke();g.restore()
   }
  }
  g.restore()
 }
 function panel(g,v,rect){
  const [x,y,w,h]=rect
  g.save();g.shadowColor='#3b231b71';g.shadowOffsetY=8;g.shadowBlur=15
  round(g,x,y,w,h,23,'#cd9359');g.restore()
  Clay.tile(g,v.parts,'cream',x,y,w,h)
  Clay.tile(g,v.parts,'paper',x+6,y+5,w-12,h-16)
  edge(g,x+7,y+6,w-14,h-18,15,'#ad6d393e',1)
  for(const p of [x+20,x+w-20])Clay.tile(g,v.parts,'pin',p-5,y+17,10,10)
 }
 const scaled=(s,...a)=>a.map(n=>n*s)
 function veil(g,v){
  if(v.ui20)return v.ui20.veil(g,v)
  round(g,0,0,v.o.W,v.o.H,0,'#122927a6')
 }
 function cue(g,v,rect,line,warning=false){
  const [x,y,w,h]=rect
  round(g,x,y,w,h,h*.4,warning?red:green)
  text(g,line,x+w/2,y+h/2,14*v.o.s,w-14,light)
 }
 root.UI17={ink,muted,green,red,light,round,edge,icon,type,unified,text,add,drawKey,panel,veil,cue,scaled}
})(globalThis)
