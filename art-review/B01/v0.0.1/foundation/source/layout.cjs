// Shared proof layout. Viewport coordinates are logical pixels; all render targets are 3x.
const {base,root,fs,path,assert,r,canvas,save,scaled,disk,json,files,im,ink,cocoa,palette,definitions,load,pieces,rect,ellipse,fade,put,center,label,shade,block,panel,nine,type}=require('./kit.cjs')
const Zip=require('jszip')
const K=3
const windows=[[360,640,28,20],[390,845,48,34],[430,932,54,34],[360,840,37,28]]
const names=['短屏','基准屏','宽屏','长屏']
const titles={task:'每日任务与进度',play:'局内读数与提示',pause:'暂停弹窗与操作'}
const art={task:[],play:[],pause:[]},report=[]
const image=(g,key,x,y,w,h)=>center(g,im[key],x,y,w,h)
function plate(g,key,x,y,w,h,s,depth=0){
 if(!depth)return nine(g,key,x,y,w,h,s/3)
 // Cast one shadow from the assembled panel, never from the nine separate slices.
 const surface=canvas(w*K,h*K,(p,c)=>{
 p.scale(K,K)
 nine(p,key,0,0,c.width/K,c.height/K,s/3)
 })
 shade(g,depth*1.8,depth,()=>put(g,surface,x,y,w,h))
}
function circle(g,x,y,w,key,colour='cream'){
 shade(g,3,2,()=>block(g,x-w/2,y-w/2,w,w,w/2,colour,w*.08))
 image(g,key,x,y-1,w*.606)
}
function studs(g,x,y,w,h){
 for(const px of [x+h*.39,x+w-h*.39])shade(g,1.3,1,()=>image(g,'rivet',px,y+h*.459,h*.255),'#72340b80')
}
function pin(g,x,y,w,h,message,size,material='plaque'){
 const rx=x-w/2,ry=y-h/2
 plate(g,material,rx,ry,w,h,h/50,3)
 studs(g,rx,ry,w,h)
 label(g,message,x,y-h*.06,size,'title',ink,'center',w-h*1.21)
}
function primary(g,x,y,w,h,t,size,arrow=true){
 const pic=im.cta
 const width=w/.969,height=h/.765
 // only the center should stretch — protect the approved cap radius
 const tx=x-width/2,ty=y-height*.505
 const cap=r(pic.width*365/2172),cw=cap*height/pic.height
 const xs=[0,cap,pic.width-cap,pic.width],dx=[0,cw,width-cw,width]
 const c=canvas(width*3,height*3,(p,c)=>{
 const b=dx.map(v=>r(v*c.width/width))
 for(let i=0;i<3;i++)p.drawImage(pic,xs[i],0,xs[i+1]-xs[i],pic.height,b[i],0,b[i+1]-b[i],c.height)
 })
 shade(g,5,3,()=>put(g,c,tx,ty,width,height))
 const cx=x-(arrow?size*.62:0)
 const len=label(g,t,cx,y-h*.045,size,'title',ink,'center',w-size*2.1)
 if(arrow)shade(g,1,1,()=>image(g,'play',cx+len/2+size*.73,y-h*.05,size*.97),'#6e2c0c92')
}
function second(g,x,y,w,h,t,key,state='up',size=17){
 plate(g,'secondary_'+state,x-w/2,y-h/2,w,h,h/64,2.2)
 const y0=y+(state==='down'?-.012:state==='disabled'?.016:-.05)*h
 const len=label(g,t,x+(key?size*.78:0),y0,size,'action',ink,'center',w-(key?size*1.55:0)-9)
 if(key)image(g,key,x-len/2-size*.14,y0,size*1.32)
}
function progress(g,x,y,w,h,fraction){
 plate(g,'progress_track',x,y,w,h,h/15)
 if(fraction<=0)return
 const used=(w-3)*Math.min(1,fraction)
 g.save();g.beginPath();g.rect(x+1.5,y,used,h);g.clip()
 plate(g,'progress_fill',x+1.5,y+1,Math.max(used,h),h-3,h/15)
 g.restore()
}
function createConfig(spec){
 const [width,height,inset,bottom]=spec
 return {id:width+'x'+height,width,height,inset,bottom,wx:[width-99,inset+6,90,32],dy:[width-112,inset+5,102,34],views:{task:[],play:[],pause:[]}}
}
function overlap(a,b){
 return Math.min(a[0]+a[2],b[0]+b[2])>Math.max(a[0],b[0])+.001&&Math.min(a[1]+a[3],b[1]+b[3])>Math.max(a[1],b[1])+.001
}
function sheet(cfg,view,template=false,separate=false){
 const controls=new Map()
 // Static ORA and PNG keep their original draw order. The offline viewer gets
 // independent button layers, including reminders, shadows and lettering.
 function control(g,id,draw){
   if(!separate){draw(g);return}
   if(!controls.has(id))controls.set(id,canvas(cfg.width*K,cfg.height*K))
   const ctx=controls.get(id).getContext('2d')
   ctx.save();ctx.scale(K,K);draw(ctx);ctx.restore()
 }
 const W=cfg.width,H=cfg.height,s=W/360,short=H/W<1.95
 const pic=canvas(W*K,H*K),p=pic.getContext('2d'),layers=[]
 function layer(name,paint,hidden=false){
 if(!template&&!hidden){
 p.save();p.scale(K,K);paint(p);p.restore();return
 }
 if(!template)return
 const c=canvas(W*K,H*K,g=>{g.scale(K,K);paint(g)})
 if(!hidden)p.drawImage(c,0,0)
 layers.push({name,png:c.toBuffer('image/png'),hidden})
 }
 function hit(name,x,y,w,h,column=false){
 const a=[x-w/2,y-h/2,w,h].map(v=>r(v*1000)/1000)
 assert(a[0]>=0&&a[1]>=cfg.inset&&a[0]+w<=W+.01&&a[1]+h<=H-cfg.bottom+.01,'unsafe '+name+JSON.stringify(a))
 assert(!overlap(a,cfg.wx)&&!overlap(a,cfg.dy),'reserved host area '+name)
 assert(w>=44&&h>=44,'small target '+name)
 for(const b of cfg.views[view]){
 assert(!overlap(a,b.rect),name+' overlaps '+b.name)
 if(!column&&!b.column)assert(!overlap([a[0]-7.96,a[1]-7.96,w+15.92,h+15.92],b.rect),'no gutter '+name+'/'+b.name)
 }
 cfg.views[view].push({name,rect:a,column})
 }
 function guides(){
 layer('参考 · 窗口 1080 × 2340',g=>{g.strokeStyle='#ffffff';g.lineWidth=3;g.strokeRect(1.5,1.5,W-3,H-3)},true)
 layer('参考 · 安全区',g=>{rect(g,0,0,W,cfg.inset,0,'#ce1b354e');rect(g,0,H-cfg.bottom,W,cfg.bottom,0,'#ce1b354e')},true)
 for(const k of ['wx','dy'])layer((k==='wx'?'微信':'抖音')+' · 胶囊占位',g=>rect(g,...cfg[k],18,'#2b221dbb'),true)
 layer('参考 · 热区',g=>{for(const a of cfg.views[view]){rect(g,...a.rect,4,'#44ffa845');g.strokeStyle='#008069';g.lineWidth=1;g.strokeRect(...a.rect)}},true)
 }
 return {cfg,W,H,s,short,pic,layers,layer,hit,guides,view,control,controls}
}
// A raised shop counter and neutral cream cabinet. Only scenery may be cropped.
function taskPage(q){
 const {cfg,W,H,s,short,layer,hit}=q
 const mid=W/2,ctaH=short?54:61*s,ctaW=W*.716,ctaY=H-cfg.bottom-(short?5:9*s)-ctaH/2
 const end=ctaY-ctaH/2-(short?11:16*s)
 const rh=short?64:79*s,top=end-rh*3-(short?48:57*s)
 const header=short?39:47*s,x=W*.041,bw=W-2*x
 const skyY=cfg.dy[1]+cfg.dy[3]+4-W*.11
 const upper=r(skyY+W*.41),lower=r(top-W*.103)
 const dogW=Math.min(W*.72,(top-0.04*W-(skyY+W*.335))/.846)
 const dogY=top-.04*W-dogW*.86
 layer('01 · 延展天空与店铺',g=>{
 rect(g,0,0,W,H,0,fade(g,top-24,H-top+24,'#ffdfb8','#ffe7c8','#ffedcc'))
 const start=r(skyY+W*.05)
 g.drawImage(im.bg,0,0,1254,64,0,0,W,start)
 g.drawImage(im.bg,0,64,1254,451,0,start,W,upper-start)
 g.drawImage(im.bg,0,515,1254,592,0,upper,W,lower-upper+1)
 g.drawImage(im.bg,0,1106,1254,148,0,lower,W,r(top+4)-lower)
 g.globalAlpha=.42;put(g,im.vignette,0,0,W,H)
 })
 layer('02 · 抱箱阿柴与柜台',g=>{
 put(g,im.hold,mid-dogW/2,dogY,dogW)
 rect(g,0,top+3,W,13,0,fade(g,top+3,13,'#a056224f','#8e491500'))
 })
 const backY=cfg.inset+25
 layer('03 · 导航',g=>q.control(g,'返回',p=>circle(p,33,backY,41,'back')))
 hit('返回',33,backY,48,48)
 layer('04 · 独立投影与夹板',g=>{
 g.save();g.globalAlpha=.45;plate(g,'card_shadow',x-10,top-7,bw+20,end-top+20,s);g.restore()
 plate(g,'frame',x,top,bw,end-top,s*.94)
 plate(g,'paper',x+6*s,top+6*s,bw-12*s,end-top-15*s,s*.94)
 })
 const hy=top+header*.27
 layer('05 · 木牌与铆钉',g=>pin(g,mid,hy,170*s,header,'每日任务',short?21:22*s))
 const y0=top+(short?32:38*s)
 const data=[['勤劳分拣员','完成 3 局分拣',3,3],['手速起飞','单局达成 15 连击',8,15],['零失误值班','单局零溢出通关',1,1]]
 const tx=x+21*s,bx=W-x-65*s,prx=tx+132*s
 layer('06 · 分隔与进度底板',g=>{
 for(let i=0;i<3;i++){
 const cy=y0+rh*(i+.5),[,,n,m]=data[i]
 if(i>0)plate(g,'divider',x+19*s,cy-rh/2-1,bw-38*s,2.5,s*.5)
 progress(g,tx,cy+rh*.213,121*s,11*s,n/m)
 if(i===0){
 q.control(g,'领取',p=>{
   plate(p,'secondary_up',bx-47*s,cy-23*s,94*s,46*s,s*.72,2)
   image(p,'dot',bx+40*s,cy-19*s,13*s)
 })
 }
 }
 })
 layer('07 · 状态图标与动态文字',g=>{
 data.forEach(([title,desc,n,m],i)=>{
 const cy=y0+rh*(i+.5)
 label(g,title,tx,cy-rh*.267,(short?16:17)*s,'heading',ink,'left')
 label(g,desc,tx,cy+.5,14*s,'body',cocoa,'left')
 label(g,n+'/'+m,prx,cy+rh*.27,14*s,'number',ink,'left')
 if(i===0){
 q.control(g,'领取',p=>{
   image(p,'claim',bx-20*s,cy-2,27*s)
   label(p,'领取',bx+12*s,cy-2,17*s,'action')
 })
 }else if(i===1){
 label(g,'进行中',bx,cy,16*s,'badge',cocoa)
 }else{
 image(g,'claimed',bx-25*s,cy,24*s);label(g,'已领取',bx+12*s,cy,15*s,'badge','#12624f')
 }
 })
 })
 hit('领取',bx,y0+rh*.5,96*s,Math.max(48,46*s))
 layer('08 · 签到主操作',g=>q.control(g,'前往签到',p=>primary(p,mid,ctaY,ctaW,ctaH,'前往签到',short?22:24*s)))
 hit('前往签到',mid,ctaY,ctaW,ctaH)
}

// Approved B01 mobile cabinet cuts, keep the first and last columns on their centers.
const letters='东西南北中郊'
const colors=[['#ffd4c5','#ffa48b','#e37550'],['#cbe7fb','#91ccef','#589bc9'],['#fbe5a8','#ffd565','#dd9226'],['#e4d6f5','#cdb3ee','#9773be'],['#cdeedc','#a1e1c1','#56b18e'],['#f6d6b2','#ffbb84','#d87f4b']]

const a=im,draw=canvas,grad=fade,shadow=(g,blur,dx,dy,col,fn)=>shade(g,blur,dy,fn,col,dx),px=put
function txt(g,t,x,y,size){label(g,t,x,y,size,'zone')}
function tag(g,x,y,w,h,c,label,fs){
 const d=h*.09,rad=h*.235
 shadow(g,h*.07,0,h*.065,'#5c2b0b63',()=>rect(g,x,y,w,h,rad,c[2]))
 rect(g,x,y,w,h-d,rad,grad(g,y,h,c[0],c[1],c[1]))
 rect(g,x+rad*.7,y+1,w-rad*1.4,h*.015,h*.007,'#ffffff88')
 txt(g,label,x+w/2,y+(h-d)*.51,fs,ink,500,'center',fs*.045)
}
function carton(idx,small=false,blank=false){
 return draw(396,396,g=>{
 px(g,a.box,0,0,396)
 const c=colors[idx],w=small?244:225,h=small?203:174,x=(396-w)/2,y=small?135:145
 shadow(g,6,0,5,'#73310d68',()=>rect(g,x,y,w,h,27,grad(g,y,h,c[0],c[1],c[2])))
 rect(g,x+1,y+2,w-2,h-7,26,grad(g,y,h,c[0],c[1],c[1]))
 const m=small?10:17
 rect(g,x+m,y+m,w-m*2,h-m*2-3,17,grad(g,y,h,'#fffcf4','#fff0db'))
 if(!blank)txt(g,letters[idx],198,y+h/2-2,small?179:141,ink,500,'center',small?5:6)
 })
}
function grid(n,w,h,header,labels=true) {
 const gap=w*(12/1040),col=(w-gap*(n-1))/n,step=col+gap
 const X=Array.from({length:n+1},(_,i)=>i===0?0:i===n?w:r(i*step-gap/2))
 const Y=Array.from({length:n+1},(_,i)=>header+r(n===3?[0,.358,.65,1][i]*h:i*h/n))

 const ix=i=>i===0?0:i===n-1?2:1
 const cells=[]
 const pic=draw(w,h+header,g=>{
 function blit(sx,sy,sw,sh,dx,dy,dw,dh){if(dw>0&&dh>0)g.drawImage(a.shelf,sx,sy,sw,sh,dx,dy,dw,dh)}
 for(let i=0;i<n;i++){
 const x=X[i],ww=X[i+1]-x,j=ix(i)
 const cx=step*i+col/2
 const sx=j===0?[0,98,507]:j===2?[895,1304,1402]:[507,895]
 const trim=r((n===3?.127:.092)*ww)
 const dx=j===0?[x,x+trim,x+ww]:j===2?[x,x+ww-trim,x+ww]:[x,x+ww]
 for(let row=0;row<n;row++){
 const k=ix(row),y=Y[row],hh=Y[row+1]-y
 const sy=k===0?[0,109,412]:k===2?[704,1005,1122]:[412,704]
 const vpad=r(hh*(n===3?.19:.12))
 const dy=k===0?[y,y+vpad,y+hh]:k===2?[y,y+hh-vpad,y+hh]:[y,y+hh]
 for(let l=0;l<sx.length-1;l++){
 const strip=(from,len,to,size)=>blit(sx[l],from,sx[l+1]-sx[l],len,dx[l],to,dx[l+1]-dx[l],size)
 if(k===0&&header){strip(0,100,0,vpad);strip(93,10,vpad,header)}
 for(let q=0;q<sy.length-1;q++){
 if(k===0&&header&&q===0)continue
 strip(sy[q],sy[q+1]-sy[q],dy[q],dy[q+1]-dy[q])
 }
 }
 const floor=k===2?dy[1]-r(.022*hh):y+hh-r(hh*.055)
 cells.push({col:i,row,cx,top:dy[k===0?1:0],floor})
 }
 if(header&&labels){
 const margin=r(ww*(n===3?.048:.05)),left=x+margin+(i===0?trim*.57:0),right=x+ww-margin-(i===n-1?trim*.57:0)
 const tagH=header*.92,ty=r((n===3?.22:.139)*h/n)
 tag(g,left,ty,right-left,tagH,colors[i],letters[i]+(n===3?'区':''),n===3?Math.min(tagH*.63,w*.063):Math.min(tagH*.62,w*.049))
 }
 }
 })
 return {pic,cells,X,Y,step,col}
}


function playPage(q){
 const {cfg,W,H,s,short,layer,hit}=q
 const mid=W/2,headerY=cfg.inset+46,hudH=58*s,sw=r(W*1040/1080*3),sx=(W-sw/3)/2
 const end=H-cfg.bottom-(short?93:134*s)
 const boardH=r((short?.754:.839)*W*3),sy=end-boardH/3,th=r(W*.116*3)
 const shelf=grid(3,sw,boardH-th,th)
 const crates=[0,1,2].map(i=>carton(i,false))
 const size=Math.min(...shelf.cells.map(v=>(v.floor-v.top)*1.093))/3
 const by=sy-9*s,bh=43*s,beltTop=by-bh
 const touchY=beltTop+bh*.27
 layer('01 · 延展远景与操作区底色',g=>{
 rect(g,0,0,W,H,0,fade(g,sy,H-sy,'#ffcd94','#ffedcb','#f5c787'))
 const e=r(headerY+hudH*.70)
 const windowH=Math.min(660,r(1254*(by-e)/W))
 const trim=r(headerY-W*.125)
 g.drawImage(im.bg,0,415,1254,20,0,0,W,trim)
 g.drawImage(im.bg,0,435,1254,172,0,trim,W,e-trim)
 g.drawImage(im.bg,0,1169-windowH,1254,windowH,0,e,W,by-e)
 g.globalAlpha=.38;put(g,im.vignette,0,0,W,H)
 })
 layer('02 · 仪表底板与挂牌',g=>{
 pin(g,60*s,cfg.inset+23,98*s,32*s,'第 2 关',16*s,'tag')
 plate(g,'paper',6*s,headerY,W-12*s,hudH,s*.8,3)
 for(const x of [84,156,227,294]){
 rect(g,x*s,headerY+11*s,1.2*s,32*s,.6,'#cf9a6f97')
 rect(g,(x+1)*s,headerY+11*s,1*s,32*s,.5,'#ffffff90')
 }
 const cy=headerY+hudH*.48
 plate(g,'badge',91*s,cy-14*s,58*s,28*s,s*.88,1)
 q.control(g,'暂停',p=>circle(p,323*s,cy,41*s,'pause','mint'))
 })
 hit('暂停',323*s,headerY+hudH*.48,48*s,48*s)
 layer('03 · 数字与状态',g=>{
 const cy=headerY+hudH*.479
 label(g,'1560',45*s,cy-8*s,22*s,'score')
 label(g,'目标 8700',45*s,cy+12*s,12*s,'meta',cocoa)
 label(g,'8 连击',120*s,cy-1*s,15*s,'badge')
 label(g,'溢出',192*s,cy-9*s,13*s,'badge',cocoa)
 for(let j=0;j<3;j++){
 ellipse(g,(177+15*j)*s,cy+9*s,5.8*s,5.8*s,'#875531')
 ellipse(g,(177+15*j)*s,cy+9*s,4.1*s,4.1*s,'#fffafa')
 }
 label(g,'28s',260*s,cy-1,20*s,'timer')
 })
 const boxW=140*W/1080
 assert(touchY-boxW>headerY+hudH-6*s,'belt overlaps HUD')
 layer('04 · 来件试读底带',g=>{
 shade(g,4,3,()=>block(g,6*s,beltTop,W-12*s,bh,18*s,'jade',5*s))
 const bx=11*s,bw=W-bx*2
 rect(g,bx,beltTop+2*s,bw,bh*.57,10*s,fade(g,beltTop,bh*.57,'#243544','#698da9','#455e72'))
 for(let i=1;i<22;i++){
 const cx=bx+bw*i/22
 g.fillStyle='#d5eef128';g.beginPath();g.moveTo(cx,beltTop+2*s);g.lineTo(cx+4*s,beltTop+2*s);g.lineTo(cx+10*s,beltTop+bh*.596);g.lineTo(cx+6*s,beltTop+bh*.596);g.fill()
 }
 for(const xx of [24*s,W-24*s])image(g,'rivet',xx,by-14*s,14*s)
 for(let i=0;i<2;i++)image(g,'prev',mid+s*(i?6:-6),by-12*s,14*s)
 })
 layer('05 · 传送带纸箱与短接触影',g=>{
 ;[1,2,0].forEach((n,i)=>{
 const x=W*(.214+.286*i)
 image(g,'contact',x,touchY+1,boxW)
 center(g,crates[n],x,touchY-boxW*.39,boxW)
 })
 })
 layer('06 · 柜体与片区挂牌',g=>shade(g,4,3,()=>put(g,shelf.pic,sx,sy,sw/3,boardH/3)))
 for(let i=0;i<3;i++)hit(letters[i]+'区',sx+(i*shelf.step+shelf.col/2)/3,sy+boardH/6,shelf.col/3,boardH/3,true)
 layer('07 · 入柜纸箱与接触影',g=>{
 for(const cell of shelf.cells){
 const {col:i,row,cx,floor}=cell
 if(row===0||(i===1&&row===1))continue
 const x=sx+cx/3,y=sy+floor/3
 image(g,'contact',x,y,size*.97)
 center(g,crates[i],x,y-size*.394,size)
 }
 })
 layer('08 · 拿起时的落点与悬浮影',g=>{
 const first=shelf.cells[0],x=sx+first.cx/3+4*s,y=sy+first.floor/3
 const box=size*.85
 image(g,'hover',x,y-6*s,box*1.1)
 g.save();g.strokeStyle='#fff293';g.lineWidth=2.2*s;g.setLineDash([6*s,5*s]);g.lineCap='round'
 const h=(first.floor-first.top)/3
 g.beginPath();g.roundRect(x-39*s,y-h+4*s,78*s,h-7*s,10*s)
 shade(g,4,0,()=>g.stroke(),'#ffae29')
 g.restore()
 g.save();g.translate(x,y-box*.52-5*s);g.rotate(-.105)
 center(g,crates[0],0,0,box)
 g.restore()
 })
 const tableY=H-cfg.bottom-30*s
 const dogWidth=short?62*s:102*s
 layer('09 · 柜台与阿柴',g=>{
 g.save();g.globalAlpha=.14;g.drawImage(im.counter_top,0,0,820,100,0,end-3,W,tableY-end+3);g.restore()
 rect(g,0,end,W,15*s,0,fade(g,end,15*s,'#8f552228','#8f552200'))
 image(g,'small',74*s,tableY-dogWidth*.43,dogWidth)
 put(g,im.counter,0,tableY,W,W/6)
 })
 const left=short?125*s:145*s,cy=tableY-(short?29:44)*s
 const tw=W-left-20*s,ht=short?44:54*s
 layer('10 · 气泡与状态符号',g=>{
 shade(g,4,2.5,()=>image(g,'tail',left-3*s,cy+5*s,24*s))
 plate(g,'bubble',left,cy-ht/2,tw,ht,ht/67,2)
 label(g,'东区还差一件！',left+tw/2,cy-1.5*s,17*s,'heading',ink,'center',tw-15)
 })
}
function pausePage(q,playPic){
 const {W,H,s,layer,hit,cfg}=q
 const mid=W/2,cy=(cfg.dy[1]+cfg.dy[3]+H-cfg.bottom)/2+8*s
 const x=30*s,y=cy-165*s,w=W-2*x,h=344*s
 layer('01 · 局内画面，仅作弹窗衬底',g=>put(g,playPic,0,0,W,H))
 layer('02 · 遮罩',g=>put(g,im.scrim,0,0,W,H))
 layer('03 · 边框、纸卡与投影',g=>{
 g.save();g.globalAlpha=.42;plate(g,'card_shadow',x-11*s,y-9*s,w+22*s,h+18*s,s);g.restore()
 plate(g,'frame',x,y,w,h,s)
 plate(g,'paper',x+7*s,y+7*s,w-14*s,h-17*s,s)
 })
 layer('04 · 飞翼徽记与木牌',g=>{
 pin(g,mid,y+23*s,173*s,51*s,'已暂停',24*s)
 shade(g,4,2,()=>image(g,'parcel_wings',mid,y-19*s,104*s))
 })
 layer('05 · 当前关卡与计时',g=>{
 plate(g,'pill',mid-94*s,y+60*s,188*s,39*s,.88*s,1)
 label(g,'第 2 关',mid-39*s,y+78*s,16*s,'heading',cocoa)
 rect(g,mid,y+68*s,1.35*s,19*s,.5,'#d6a56d')
 label(g,'28s',mid+40*s,y+78*s,18*s,'timer')
 })
 layer('06 · 主按钮',g=>q.control(g,'继续分拣',p=>primary(p,mid,y+142*s,234*s,58*s,'继续分拣',23*s)))
 hit('继续分拣',mid,y+142*s,234*s,58*s)
 layer('07 · 次按钮与导航',g=>{
 q.control(g,'重开本关',p=>second(p,mid,y+211*s,228*s,54*s,'重开本关','retry','up',18*s))
 q.control(g,'返回关卡列表',p=>second(p,mid,y+276*s,228*s,54*s,'返回关卡列表','back','up',17*s))
 })
 hit('重开本关',mid,y+211*s,228*s,54*s)
 hit('返回关卡列表',mid,y+276*s,228*s,54*s)
}


async function layered(q){
 q.guides()
 const zip=new Zip()
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 let entries=''
 for(const [i,l] of [...q.layers].reverse().entries()){
 const src='data/layer_'+i+'.png'
 entries+='<layer name="'+l.name+'" src="'+src+'" x="0" y="0" opacity="1.0" visibility="'+(l.hidden?'hidden':'visible')+'" composite-op="svg:src-over"/>\n'
 zip.file(src,l.png)
 }
 const merged=q.pic.toBuffer('image/png')
 zip.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.3" name="B01 '+q.view+'" w="1080" h="2340"><stack>\n'+entries+'</stack></image>')
 zip.file('mergedimage.png',merged)
 zip.file('Thumbnails/thumbnail.png',scaled(q.pic,118).toBuffer('image/png'))
 disk('templates/'+q.view+'.ora',await zip.generateAsync({type:'nodebuffer',compression:'STORE'}))
}
function collection(view){
 const shots=art[view],pad=28,y=109,h=932+y+26,w=shots.reduce((n,c)=>n+c.width+pad,pad)
 const board=canvas(w,h,g=>{
 rect(g,0,0,w,h,0,fade(g,0,h,'#fffbf2','#f2e7d7'))
 label(g,'驿站不慌',pad,32,26,'title',ink,'left')
 label(g,'B01    /    '+titles[view],pad+134,34,20,'body','#765139','left')
 label(g,'手机校样    ·    v0.0.1',w-pad,34,16,'body',cocoa,'right')
 rect(g,pad,60,w-2*pad,1,0,'#e3cebc')
 let x=pad
 shots.forEach((c,i)=>{
 label(g,names[i],x,84,18,'heading','#12624f','left')
 label(g,c.width+' × '+c.height,x+c.width,84,17,'body',cocoa,'right')
 shade(g,11,5,()=>put(g,c,x,y,c.width),'#51300d35')
 x+=c.width+pad
 })
 })
 save(view+'.png',board)
}
async function interactive(win,view){
 const cfg=createConfig([win.width,win.height,win.inset,win.bottom])
 const q=sheet(cfg,view,false,true)
 if(view==='task')taskPage(q)
 else if(view==='play')playPage(q)
 else pausePage(q,await require('@napi-rs/canvas').loadImage(path.join(base,'hd/play',win.id+'.png')))
 assert.deepEqual(cfg.views[view],win.views[view])
 return q
}
async function main(){
 await load()
 if(process.argv.includes('--viewer')){
   Object.assign(definitions,require('./components.json'))
   for(const key of Object.keys(definitions))im[key]=await require('@napi-rs/canvas').loadImage(path.join(base,'png',key+'.png'))
   return require('./viewer.cjs')(base,require('./windows.json'),interactive)
 }
 pieces()
 for(const spec of [...windows,[360,780,44,31]]){
 const template=spec[1]===780,cfg=createConfig(spec)
 let playPic
 for(const v of Object.keys(titles)){
 const q=sheet(cfg,v,template)
 if(v==='task')taskPage(q)
 else if(v==='play'){playPage(q);playPic=q.pic}
 else pausePage(q,playPic)
 if(template)await layered(q)
 else {
 const shot=scaled(q.pic,q.W,q.H)
 save('screens/'+v+'/'+cfg.id+'.png',shot)
 save('hd/'+v+'/'+cfg.id+'.png',q.pic)
 art[v].push(shot)
 }
 }
 if(template)json('templates/coordinates.json',cfg)
 else report.push(cfg)
 console.log('rendered',cfg.id)
 }
 for(const v of Object.keys(titles))collection(v)
 json('source/windows.json',report)
 await require('./viewer.cjs')(base,report,interactive)
}
module.exports={primary,second,progress,plate,image,pin,createConfig}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})

