'use strict'
;((root)=>{
 const {min,max,round}=Math
 const {label,box}=StageArt
 const moulds=B16Parts
 const dock=['sky','apricot','mint']
 const names={breath:'喘息',clear:'清仓',helper:'帮手'}
 function press(g,x,y,w,h,r,color,weight=1){
  g.beginPath();g.roundRect(x,y,w,h,r);g.strokeStyle=color;g.lineWidth=weight;g.stroke()
 }
 function tile(g,m,key,x,y,w,h){
  const im=m[key],{width:a,height:b,slice:s}=moulds[key]
  if(!s)return g.drawImage(im,x,y,w,h)
  const cap=min(h*s/b,w*s/a,s/2)
  // Overlap adjacent slices by less than a logical pixel to avoid pale joins.
  const dx=[x,x+cap,x+w-cap,x+w],dy=[y,y+cap,y+h-cap,y+h]
  const sx=[0,s,a-s,a],sy=[0,s,b-s,b]
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const L=dx[i],T=dy[j],R=dx[i+1],B=dy[j+1]
   g.drawImage(im,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],L,T,R-L+(i<2?.36:0),B-T+(j<2?.36:0))
  }
 }
 function shadow(g,x,y,w,h,r,dx,dy,alpha=.22){
  for(const [b,k]of [[3,.08],[2,.13],[1,.19],[0,.53]]){
   const spread=b*dy*.44
   box(g,x+dx-spread,y+dy-spread,w+2*spread,h+2*spread,r+spread,['rgba(85,40,13,'+alpha*k+')'])
  }
 }
 function icon(g,img,cx,cy,maxW,maxH){
  const q=min(maxW/img.width,maxH/img.height),w=q*img.width,h=q*img.height
  g.drawImage(img,cx-w/2,cy-h/2,w,h)
 }
 function canvas(make,w,h,fn){
  const c=make(Math.ceil(w*2),Math.ceil(h*2)),g=c.getContext('2d')
  g.scale(c.width/w,c.height/h);g.imageSmoothingQuality='high';fn(g);return c
 }
 function start(make,parts,w,h){
  return canvas(make,w/2,h/2,g=>{
   const W=w/2,H=h/2
   shadow(g,2,1,W-4,H-6,H/2,.7,3,.34)
   tile(g,parts,'biscuit',1,0,W-2,H-3)
   tile(g,parts,'coral',5,3,W-10,H-11)
   press(g,7,4,W-14,H-16,(H-16)/2,'#ffe5a368',.95)
  })
 }
 function carton(make,m,pic){
  // The original waybill remains a separate, unscaled layer in its native coordinates.
  const w=pic.width,h=pic.height,c=make(w,h),g=c.getContext('2d')
  g.drawImage(m.carton,0,0,w,h)
  g.save();g.scale(w/360,h/321)
  g.beginPath();g.roundRect(62,104,236,188,24);g.clip()
  g.drawImage(pic,0,0,360,321);g.restore()
  return c
 }
 function shelf(make,m,o,p,src){
  const [x,y,w,h]=p.dst
  return canvas(make,w,h,g=>{
   g.drawImage(src,...p.src,0,0,w,h)
   g.translate(-x,-y)
   for(const col of o.layout.cells)for(const [l,t,a,b]of col){
    const d=Math.min(1,b/59)
    g.save();g.globalAlpha=.68+.25*d
    tile(g,m,'well',l,t,a,b)
    g.restore()
    const left=l+1,right=l+a-1,base=t+b
    // Eased shelf nose: upper edge catches light, underside stays in the wood.
    g.beginPath();g.moveTo(left,base);g.quadraticCurveTo((left+right)/2,base+.55,right,base)
    g.lineWidth=1.1*d;g.strokeStyle='#ffdf9b9e';g.stroke()
    g.beginPath();g.moveTo(left,base+1.7*d);g.lineTo(right,base+1.7*d)
    g.lineWidth=.9*d;g.strokeStyle='#8a431a80';g.stroke()
   }
  })
 }
 function ground(make,m,v){
  const {o,dock:buttons}=v.e
  const parts=[],files={...v.files}
  for(const p of v.e.parts){
   if(/^dock\d/.test(p.role))continue
   if(p.role!=='shelves'){parts.push(p);continue}
   const img=shelf(make,m,o,p,files[p.file])
   files.well=img;parts.push({...p,file:'well',src:[0,0,img.width,img.height]})
  }
  const [x,y,w,h]=buttons[0].rect
  const trayHeight=h+10
  files.base=canvas(make,o.W,trayHeight,g=>{
   shadow(g,x-5,1,o.W-2*x+10,h+5,16,0,2,.3)
   tile(g,m,'cream',x-6,0,o.W-2*x+12,h+9)
   for(const d of buttons){
    const [a,,b]=d.rect
    box(g,a-.8,3,b+1.6,h+1,min(h*.26,15),['#a4754d','#dcb276','#fff1c3'])
   }
  })
  parts.push({file:'base',role:'base',src:[0,0,files.base.width,files.base.height],dst:[0,y-4,o.W,trayHeight]})
  for(const [i,d]of buttons.entries()){
   const [a,b,c,dH]=d.rect,id='dock'+i
   const u=canvas(make,c,dH,g=>{
    tile(g,m,dock[i],0,0,c,dH)
    const top=dH*.294,iconH=dH*.51,center=c/2
    g.save();g.shadowColor='#58220845';g.shadowOffsetY=2;g.shadowBlur=2
    icon(g,m[d.id],center,top,c*.42,iconH)
    g.restore()
   })
   files[id]=u;parts.push({role:id,file:id,src:[0,0,u.width,u.height],dst:[a,b,c,dH]})
  }
  const labels=v.e.labels.map(a=>{
   const d=buttons.find(d=>d.id===a.key)
   if(!d||a.amount)return a
   const [x,y,w,h]=d.rect,px=Math.max(16,Math.min(21,round(h*.27)))
   const g=files.base.getContext('2d')
   g.font='800 '+px+'px "Microsoft YaHei","Noto Sans SC",sans-serif'
   const t=g.measureText(d.name)
   return {...a,color:'#281b16',font:g.font,x:x+(w-t.width)/2,y:y+h*.735+(t.actualBoundingBoxAscent-t.actualBoundingBoxDescent)/2}
  })
  return {files,e:{...v.e,parts,labels}}
 }
 function adapt(make,m,v){
  const im={...v.im,contact:m.contact}
  for(const [key,pic]of Object.entries(im))if(/^(region\d+|[a-z]+_parcel\d+)$/.test(key))im[key]=carton(make,m,pic)
  return {...v,...ground(make,m,v),im}
 }
 function button(g,m,rect,style,title,depth,low){
  const [x,y,w,h]=rect,dy=low?0:1.7*depth
  shadow(g,x+1,y+1,w-2,h-2,13,.5,2.6,.29)
  tile(g,m,style,x,y+dy,w,h-dy*.3)
  const dark=style==='oat'
  if(depth)press(g,x+2,y+dy+2,w-4,h-8,10,dark?'#733e18':'#fff1b7',1.7)
  label(g,title,x+w/2,y+h/2+dy-2,16,dark?'#482c1b':'#fffbed',w-8)
 }
 function modal(g,m,v,state,low){
  const {W,H}=v.e.o,x=W/2-144,y=H/2-80,id=state.modal
  g.save()
  box(g,0,0,W,H,0,['#102b2c91'])
  // Rounded slip mounted on the same clay plinth as the start button.
  shadow(g,x-9,y-22,306,188,23,2,7,.5)
  tile(g,m,'cream',x-10,y-21,308,190)
  tile(g,m,'paper',x-3,y-14,294,171)
  press(g,x-2,y-12,292,165,13,'#a36a374d',1)
  for(const s of [-1,1]){
   tile(g,m,'pin',W/2+s*127-5,y-4,10,10)
   for(let i=0;i<7;i++)box(g,W/2+s*(64+i*9)-2.5,y+22,5,1.4,.7,['#cb9260'])
  }
  const cx=W/2
  shadow(g,cx-28,y-42,56,53,24,1,3)
  tile(g,m,'biscuit',cx-29,y-46,58,57)
  tile(g,m,dock[Object.keys(names).indexOf(id)],cx-25,y-43,50,49)
  icon(g,m[id],cx,y-20,37,39)
  label(g,names[id]+' · 获取方式',cx,y+24,20,'#492614',236)
  label(g,id==='clear'?'选中有货的列后才扣额度':id==='helper'?'一次增加 5 件自动处理额度':'停带 10 秒 · 双倍得分 6 秒',cx,y+51,15,'#50331f',270)
  label(g,'仅作演示 · 模拟广告剩余 '+state.ads+' 次',cx,y+73,13,'#765037',268)
  for(let i=0;i<30;i++)box(g,x+10+i*9,y+87,5,1,1,['#b78559a6'])
  for(const [k,rect]of PropArt.controls(v,state)){
   button(g,m,rect,k==='cancel'?'oat':k==='ad'?'teal':'ticket',k==='cancel'?'取消':k==='ad'?'模拟广告':'50 好评',state.depths?.get(k)||0,low)
  }
  g.restore()
 }
 function banner(g,m,v,p){
  const {r,im}=v,{x,y,w,h,alpha}=p,cx=w/2,rush=r.type==='rush',final=r.level===99
  const sub=rush?'每 6 连击 · 金色万能件':final?'双列开场 · 三波爆单':'第 '+r.chapter+' 章 · 三波爆单'
  const style=rush?'jade':final?'vermilion':'wine'
  g.save();g.globalAlpha*=alpha;g.translate(x,y)
  shadow(g,1,2,w-2,h-3,19,1.2,5,.47)
  tile(g,m,'brass',0,0,w,h)
  tile(g,m,style,4,3,w-8,h-10)
  press(g,8,7,w-16,h-20,12,'#ffe49779',1.1)
  // Two short leather keepers sit inside the vacant columns.
  const d=h*.5
  for(const sign of [-1,1]){
   const a=cx+sign*w*.33
   shadow(g,a-5,-8,10,24,4,.8,1.7,.38)
   box(g,a-5,-9,10,24,4,['#e4a35a','#b6642b','#974019'])
   tile(g,m,'pin',a-3.6,5,7.2,7.2)
   for(const j of [0,1]){
    const dx=cx+sign*(d*.67+13*j),dy=h*(j?.163:.11),s=(j?2.4:4.5)*h/94
    g.save();g.translate(dx,dy);g.rotate(Math.PI/4)
    box(g,-s,-s,2*s,2*s,s*.34,['#fff6c7','#ffc862']);g.restore()
   }
  }
  shadow(g,cx-d*.5,-d*.57,d,d,13,1,2.5,.32)
  tile(g,m,'brass',cx-d*.53,-d*.6,d*1.06,d*1.02)
  icon(g,rush?im.rushBolt:im.crVIP,cx,-d*.12,d*.91,d*.86)
  const title=r.intro.headline,sz=min(29,h*.29),cap=w-27
  label(g,title,cx,h*.423+2.25,sz,'#552521',cap,'#552521')
  label(g,title,cx,h*.423,sz,rush?'#fffbdd':'#ffe490',cap)
  label(g,sub,cx,h*.708,min(17,h*.18),'#fff9e5',w-26)
  g.restore()
 }
 root.Clay={start,adapt,modal,banner,carton,tile,canvas,dock}
})(globalThis)
