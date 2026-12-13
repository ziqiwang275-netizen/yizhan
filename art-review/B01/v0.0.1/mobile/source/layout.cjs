// Offline B01 proof, no Cocos or network dependency. All input art stays read-only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas'), Zip=require('jszip')
const base=path.resolve(__dirname,'..'), root=path.resolve(base,'..'), src=path.join(root,'png')
const sizes=[[360,640,28,20],[390,845,48,34],[430,932,54,34],[360,840,37,28]]
const K=3,r=Math.round
const letters='东西南北中郊'
const colors=[['#ffd4c5','#ffa48b','#e37550'],['#cbe7fb','#91ccef','#589bc9'],['#fbe5a8','#ffd565','#dd9226'],['#e4d6f5','#cdb3ee','#9773be'],['#cdeedc','#a1e1c1','#56b18e'],['#f6d6b2','#ffbb84','#d87f4b']]

const out=(name,buf)=>{const p=path.join(base,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,buf)}
const ink='#35251F'
const dims={}, assets={}
function draw(w,h,fn){let c=createCanvas(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';if(fn)fn(g,c);return c}
function scaled(img,w,h=Math.round(w*img.height/img.width)){return draw(w,h,g=>g.drawImage(img,0,0,w,h))}
function put(g,img,x,y,w,h=Math.round(w*img.height/img.width)){g.drawImage(img,x,y,w,h)}
const viewerOnly=process.argv.includes('--viewer')
function save(name,c){if(viewerOnly)return;dims[name]=[c.width,c.height];out(name,c.toBuffer('image/png'))}
function rect(g,x,y,w,h,r,fill){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()}
function grad(g,y,h,...col){let v=g.createLinearGradient(0,y,0,y+h);col.forEach((c,i)=>v.addColorStop(i/(col.length-1),c));return v}
function shadow(g,amount,x,y,color,fn){g.save();g.shadowBlur=amount;g.shadowOffsetX=x;g.shadowOffsetY=y;g.shadowColor=color;fn();g.restore()}
function txt(g,msg,x,y,size,color=ink,weight=800,align='center',stroke=0){g.save();g.fillStyle=color;g.font=weight+' '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif';g.textAlign=align;g.textBaseline='alphabetic';let m=g.measureText(msg);y+= (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;if(stroke){g.strokeStyle=color;g.lineJoin='round';g.lineWidth=stroke;g.strokeText(msg,x,y)}g.fillText(msg,x,y);g.restore()}
function ellipse(g,x,y,rx,ry,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}

function word(g,str,x,y,s){
 const sp=str.length<5?1.105:1.08
 ;[...str].forEach((v,i)=>txt(g,v,x+(i-(str.length-1)/2)*s*sp,y,s,ink,400,'center',s*(str.length>4?.042:.056)))
}

const a=assets, meta=[]
const px=(g,im,x,y,w,h=w*im.height/im.width)=>g.drawImage(im,r(x),r(y),r(w),r(h))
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
async function load(){
 for (const [key,file] of Object.entries({dog:'achai',box:'box',labelled:'box_barcode',shelf:'shelf',btn:'button',arrow:'parts/play',foot:'parts/box_shadow'})) a[key]=await loadImage(path.join(src,file+'.png'))
 a.bg=await loadImage(path.join(base,'source/stage_only.png'))
 const z=await Zip.loadAsync(fs.readFileSync(path.join(root,'source/base_09_achai.ora')),{checkCRC32:true}), xml=await z.file('stack.xml').async('string')
 a.paws=[]
 for(const [,file,x,y] of xml.matchAll(/<layer name="[^"]*爪和前臂" src="([^"]+)" x="(\d+)" y="(\d+)"/g))a.paws.push([await loadImage(await z.file(file).async('nodebuffer')),+x,+y])
 assert.equal(a.paws.length,2)
 a.tags=[0,1,2,3,4,5].map(i=>carton(i,true))
 a.big=[0,1,2].map(i=>carton(i))
}
// The original cabinet is sliced at divider centerlines. The first and last cells
// absorb the edge trim without moving either of the touch boundaries.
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
function boxes(g,grid,n,w,counts) {
 const dims=[]
 const uniformSize=r(Math.min(Math.min(...grid.cells.map(v=>v.floor-v.top))*1.14,w*.218))
 for(const cell of grid.cells){
 const {col:i,row,cx,floor,top}=cell
 if(n-row>counts[i])continue
 const size=r(n===6?w*107/1040:uniformSize)
 const y=r(floor-size*.89),x=r(cx-size/2)
 assert(y+size*.105>top-1,'box top clipped')
 assert(x+size*.055>=grid.X[i]&&x+size*.945<grid.X[i+1],'box outside')
 px(g,a.foot,x-size*.045,floor-size*.073,size*1.09,size*.108)
 px(g,n===6?a.tags[i]:a.big[i],x,y,size)
 dims.push(size/K)
 }
 return [Math.min(...dims),Math.max(...dims)]
}


// Fixed caps keep the button's silhouette intact. Use a fixed hit rect for all states.
function button(W,H,state='up',label='开始分拣'){
 const s=H/724,cap=r(365*s),d=state==='down'?r(5*W/850):state==='off'?r(H*.067):0
 return draw(W,H,g=>{
 if(state==='off'){g.save();g.filter='grayscale(88%)'}
 const xs=[0,365,1807,2172],xt=[0,cap,W-cap,W]
 for(let i=0;i<3;i++){
 const sw=xs[i+1]-xs[i],dw=xt[i+1]-xt[i]
 if(!d)g.drawImage(a.btn,xs[i],0,sw,724,xt[i],0,dw,H)
 else {
 // Preserve the cap and face. Only the lower rim compresses on contact.
 const edge=r(535*s)
 g.drawImage(a.btn,xs[i],0,sw,535,xt[i],d,dw,edge)
 g.drawImage(a.btn,xs[i],535,sw,189,xt[i],edge+d,dw,H-edge-d)
 }
 }
 if(state==='off')g.restore()
 if(state==='blank')return
 const main=state==='up'||state==='down',cx=W/2,cy=H*.478+d,sz=Math.min(H*(main?.31:.253),W*.70/(label.length*1.1))
 const ft=main?H*.363:state==='off'?0:H*.294
 const tx=cx-ft*.54
 word(g,label,tx,cy,sz)
 const arcX=tx+sz*label.length*.547+ft*.60
 if(main){
 const triangle=draw(r(ft),r(ft),t=>{px(t,a.arrow,0,0,ft,ft);t.globalCompositeOperation='source-in';rect(t,0,0,ft,ft,0,'#6d3524')})
 for(let i=0;i<12;i++)px(g,triangle,arcX-ft*.55+Math.cos(i*Math.PI/6)*ft*.037,cy-ft*.5+Math.sin(i*Math.PI/6)*ft*.037,ft)
 px(g,a.arrow,arcX-ft*.55,cy-ft*.5,ft)
 }
 if(state==='pending'||state==='chosen'){
 g.strokeStyle=ink;g.lineCap='round';g.lineJoin='round';g.lineWidth=ft*.104;g.beginPath()
 if(state==='pending')g.arc(arcX,cy,ft*.30,-1,4.3)
 else {ellipse(g,arcX,cy,ft*.44,ft*.44,'#12624f');g.strokeStyle='#fffff7';g.beginPath();g.moveTo(arcX-ft*.22,cy);g.lineTo(arcX-ft*.055,cy+ft*.15);g.lineTo(arcX+ft*.205,cy-ft*.16)}
 g.stroke()
 }
 })
}
function pose(g,w,d,x,y,baseline){
 g.save();g.beginPath();g.rect(0,0,w,baseline);g.clip()
 px(g,a.dog,x,y,d)
 g.restore()
 const size=r(d*.458),bx=r(w/2-.50*size),by=r(baseline-.827*size)
 px(g,a.foot,bx-.067*size,by+size*.823,size*1.134,size*.12)
 px(g,a.labelled,bx,by,size)
 for(const [layer,left,up] of a.paws)px(g,layer,x+left*d/1254,y+up*d/1254,layer.width*d/1254,layer.height*d/1254)
 return size
}
function hero(g,w,off,end,small){
 const bg=a.bg,sky=off+r(.05*w)
 g.drawImage(bg,0,0,1254,64,0,0,w,sky)
 const top=off+r(.41*w)
 g.drawImage(bg,0,64,1254,451,0,sky,w,top-sky)
 const c=r(w*.112),ty=end-c
 if(small){
 const a=top+r((ty-top)*.191),b=top+r((ty-top)*.68)
 g.drawImage(bg,0,515,1254,165,0,top,w,a-top)
 g.drawImage(bg,0,680,1254,223,0,a,w,b-a)
 g.drawImage(bg,0,903,1254,203,0,b,w,ty-b)
 }else g.drawImage(bg,0,515,1254,591,0,top,w,ty-top)
 g.drawImage(bg,0,1106,1254,148,0,ty,w,c)
 const maxH=end-r(.05*w)-(off+w*(small?.332:.318))
 const d=r(Math.min(w*.78,maxH/.815)),x=r(w/2-.515*d),y=r(end-.05*w-.838*d)
 const baseline=ty+c*.44
 const size=pose(g,w,d,x,y,baseline)
 return {headWidth:r(d*.55/K),artWidth:d/K,baseline:r(baseline/K),top:(y+.026*d)/K,box:size/K}
}
function design(spec){
 const [width,height,inset,bottom]=spec
 const w=width*K,h=height*K,short=height/width<1.95,extra=height/width>2.23

 const wx=[width-99,inset+6,90,32],dy=[width-112,inset+5,102,34]
 const ymax=dy[1]+dy[3]
 const off=r(K*Math.max(inset+6-width*.052,ymax+5-width*.108)+(extra?K*12:0))
 const bw=r(w*(short?.74:.795)),bh=r(bw/3),bx=r((w-bw)/2),by=h-r(bottom*K+w*(short?.008:.019))-bh
 const sw=r(w*1040/1080),sx=r((w-sw)/2)
 const syMax=by-r(w*(short?.00:.022)),sh=r(Math.max(w*(short?.622:.665),Math.min(w*.77,syMax-off-w*.99)))
 const sy=syMax-sh,header=r(w*(short?.095:.108))
 const cutY=sy-r(w*(short?.012:.020))
 const btn=button(bw,bh),stage=grid(3,sw,sh-header,header)
 const boxSizes=boxes(stage.pic.getContext('2d'),stage,3,sw,[2,1,2])
 let dog
 const img=draw(w,h,g=>{
 rect(g,0,0,w,h,0,grad(g,cutY,h-cutY,'#eebd86','#ffe2ad','#ffedc6','#ffdfad'))
 dog=hero(g,w,off,cutY,short)
 rect(g,0,cutY,w,12*K,0,grad(g,cutY,K*12,'#8b511c4a','#b06e2600'))
 shadow(g,10*K,0,4*K,'#70330a52',()=>px(g,stage.pic,sx,sy,sw))
 })
 const bed=draw(w,h,g=>shadow(g,7*K,0,4*K,'#70280049',()=>px(g,btn,bx,by,bw)))
 const pad=14,top=Math.floor(by/K)-pad
 const baseHeight=Math.min(height-top,Math.ceil(bh/K)+pad*2)
 const single=draw(width*2,baseHeight*2,g=>g.drawImage(bed,0,top*K,w,baseHeight*K,0,0,width*2,baseHeight*2))
 payload.home.push(web(scaled(img,width*2,height*2)))
 payload.buttons.push({src:web(single),art:[0,top,width,baseHeight]})
 img.getContext('2d').drawImage(bed,0,0)
 const hit=[r((bx+bw*.021)/K),r((by+bh*.125)/K),r(bw*.958/K),r(bh*.758/K)]
 assert(hit[3]>=48&&hit[1]+hit[3]<=height-bottom)
 assert(off/K+width*.108>=ymax+4.5)
 assert(dog.top>inset&&dog.headWidth>=85)
 const id=width+'x'+height
 const cfg={id,width,height,inset,bottom,wx,dy,btn:hit,buttonFrame:[bx,by,bw,bh].map(v=>v/K),buttonFont:r(bh*.31/K),dog,boxSizes,board:[sx/K,sy/K,sw/K,sh/K],titleY:off/K+.11*width}
 save('hd/'+id+'.png',img)
 const shot=scaled(img,width,height)
 save('screens/'+id+'.png',shot)
 return {shot,cfg}
}
async function main(){
 await load()
 for(const spec of sizes){
 const {cfg,shot}=design(spec)
 stress(cfg,shot)
 meta.push(cfg)
 }
 if(viewerOnly){
   a.tags.forEach(t=>payload.tags.push(web(scaled(t,112))))
   return viewer()
 }
 save('overview.png',board(largeImages))
 save('dense.png',board(smallImages,true))
 detail()
}



// Additional proof of scale only. Tracks stand in for unproduced art.
const names=['短屏','基准屏','宽屏','长屏']
const smallImages=[],largeImages=[],payload={home:[],stress:[],tags:[],buttons:[]}
const web=c=>'data:image/webp;base64,'+c.toBuffer('image/webp',95).toString('base64')
function stress(cfg,shot){
 const {width:W,height:H,id,inset,buttonFrame:frame}=cfg
 const w=W*K,h=H*K,unit=w/1080,short=H/W<1.95
 const sw=r(1040*unit),sx=r((w-sw)/2),sh=r(870*unit),hh=r(96*unit)
 const sy=r(frame[1]*K-w*(short?.003:.022))-sh-hh
 const rack=grid(6,sw,sh,hh)
 const sizes=boxes(rack.pic.getContext('2d'),rack,6,sw,[5,2,3,1,4,3])
 assert.equal(sizes[0],sizes[1])
 const size=r(unit*120),laneH=r(unit*(short?152:166)),gap=r(unit*(short?171:220))
 const end=sy-r(w*(short?.024:.039)),ys=[end-r(laneH/2)-gap,end-r(laneH/2)],start=ys[0]-r(laneH/2)
 assert(start/K>=cfg.dy[1]+cfg.dy[3])
 const cols=Array.from({length:6},(_,i)=>[(20+i*(980/6+12))*unit/K,sy/K,980/6*unit/K,(sh+hh)/K])
 for(let i=0;i<6;i++){
 const center=(sx+rack.cells[6*i].cx)/K
 assert(Math.abs(center-cols[i][0]-cols[i][2]/2)<.25)
 assert(cols[i][2]>=48)
 assert(i===0||cols[i-1][0]+cols[i-1][2]<cols[i][0])
 }
 const edge=cfg.dy[1]+cfg.dy[3]
 const canShow=start/K-edge>65
 const pic=draw(w,h,g=>{
 rect(g,0,0,w,h,0,grad(g,start,h-start,'#ffce94','#ffe3b6','#fff1d1','#ffe0ad'))
 // A window crop and the existing mascot used at counter size.
 g.save();g.beginPath();g.rect(0,0,w,start);g.clip()
 const sliceH=r(1254*start/w),windowH=Math.min(sliceH,780)
 const from=short?639:1198-windowH
 g.drawImage(a.bg,0,from,1254,windowH,0,0,w,start)
 if(canShow){
 const d=Math.min(r((start-K*(edge+3))/.551),r(w*.6))
 const x=r(w/2-.49*d),y=start-r(d*.535)
 px(g,a.dog,x,y,d)
 cfg.smallDog={headWidth:r(d*.55/K),top:(y+.026*d)/K}
 assert(cfg.smallDog.top>=edge)
 }
 g.restore()
 for(const y of ys){
 const top=y-r(laneH/2),lh=laneH
 shadow(g,5*K,0,3*K,'#76380b44',()=>rect(g,-10,top,w+20,lh,0,grad(g,top,lh,'#cbffe5','#68c1a4','#559b88')))
 rect(g,-10,top+.045*lh,w+20,.867*lh,0,grad(g,top,lh,'#283c4d','#688397','#5a768b','#294052'))
 for(let j=0;j<16;j++){
 const dx=r(w*(j+.5)/16)
 rect(g,dx,top+.075*lh,K,lh*.812,1,'#17263632')
 rect(g,dx+K,top+.075*lh,K,lh*.812,1,'#a6c9d534')
 }
 }
 shadow(g,9*K,0,4*K,'#70330a52',()=>px(g,rack.pic,sx,sy,sw))
 })
 cfg.dense={ys:ys.map(y=>y/K),beltBox:size/K,gridBox:sizes[0],cols,stepMs:1000*.808/1.4}
 payload.stress.push(web(scaled(pic,W*2,H*2)))
 const [x0,b,w0,h0]=frame.map(v=>r(v*K))
 const brush=pic.getContext('2d')
 shadow(brush,7*K,0,4*K,'#70280049',()=>px(brush,button(w0,h0),x0,b,w0))
 const positions=[2,0,4,3,1,5,2]
 for(let j=0;j<7;j++){
 const x=r((1010-940*(.5+j)/7)*unit)
 px(pic.getContext('2d'),a.tags[positions[j]],x-size/2,ys[j%2]-size/2,size)
 }
 const full=scaled(pic,W,H)
 save('dense/'+id+'.png',full)
 smallImages.push(full)
 largeImages.push(shot)
}
function board(shots,dense=false){
 const pad=32,top=117,w=shots.reduce((n,c)=>n+c.width+pad,pad),h=top+932+36
 return draw(w,h,g=>{
 rect(g,0,0,w,h,0,grad(g,0,h,'#fffbf3','#f0e6d6'))
 txt(g,'驿站不慌',pad,35,29,'#432c22',800,'left')
 txt(g,dense?'B01    /    六列货架与双带试读':'B01    /    手机竖屏适配',pad+148,38,21,'#865338',500,'left')
 txt(g,'v0.0.1     ·     1 ×',w-pad,37,18,'#785943',500,'right')
 rect(g,pad,65,w-pad*2,1,0,'#d9cabc')
 let x=pad
 shots.forEach((c,i)=>{
 txt(g,names[i],x,93,20,'#245a4c',800,'left')
 txt(g,c.width+' × '+c.height,x+c.width,93,18,'#675550',500,'right')
 shadow(g,14,0,5,'#59361538',()=>put(g,c,x,top,c.width))
 x+=c.width+pad
 })
 })
}


function detail(){
 // Originals and reusable pieces are independent of every proof background.
 a.tags.forEach(t=>payload.tags.push(web(scaled(t,112))))
 const holding=draw(1000,900,g=>pose(g,1000,1000,-15,0,820))
 const half=draw(640,566,g=>px(g,a.dog,-202,0,1050))
 const proto=grid(6,1242,1039,115,false)
 const plates=button(1080,360,'blank')
 const split=carton(0,true,true)
 const parts={achai_hold:holding,achai_counter:half,box_micro:split,shelf_6:proto.pic,button:plates}
 const stats={}
 for(const [key,img] of Object.entries(parts)){
 const file='parts/'+key+'.png'
 save(file,img)
 const {width:w,height:h}=img
 const p=img.getContext('2d').getImageData(0,0,w,h).data
 let lx=w,ty=h,rx=0,by=0
 for(let n=0;n<w*h;n++)if(p[4*n+3]>=8){const x=n%w,y=Math.floor(n/w);lx=Math.min(lx,x);ty=Math.min(ty,y);rx=Math.max(rx,x);by=Math.max(by,y)}
 stats[key]={width:w,height:h,padding:[lx,ty,w-rx-1,h-by-1],bytes:fs.statSync(path.join(base,file)).size,rgbaBytes:4*w*h}
 assert(w<=2048&&h<=2048)
 }
 const states=[['up','开始分拣','抬起'],['down','开始分拣','按下'],['chosen','挑战模式','选中'],['off','次数已用尽','禁用'],['pending','处理中','处理中']]
 const check=draw(1080,820,g=>{
 rect(g,0,0,1080,820,0,'#fffbf3')
 txt(g,'驿站不慌',32,36,26,'#432c22',800,'left')
 txt(g,'B01    /    小屏试读与按钮状态',172,38,19,'#865338',500,'left')
 txt(g,'360 宽     ·     1 ×',1044,38,17,'#785943',500,'right')
 rect(g,32,70,1016,1,0,'#d9cabc')
 txt(g,'面单与轮廓',35,103,20,ink,800,'left')
 txt(g,'固定热区    255 × 67',602,103,20,ink,800,'left')
 const rows=[['原色','#fff0cf'],['深底','#303654'],['灰度','#efeeea'],['剪影','#f1e4d4']]
 for(let i=0;i<4;i++){
 const y=167+i*88,fg=i===1?'#fffaf2':ink
 rect(g,32,y-37,511,76,15,rows[i][1])
 txt(g,rows[i][0],70,y,15,fg)
 const imList=[a.tags[0],a.tags[2],a.tags[5],a.tags[1],a.tags[3],a.tags[4],half]
 imList.forEach((im,j)=>{
 const s=[140/3,120/3,107/3,107/3,107/3,107/3,67][j],x=[126,188,246,301,353,406,487][j]
 let pximg=im
 if(i===3)pximg=draw(im.width,im.height,t=>{put(t,im,0,0,im.width);t.globalCompositeOperation='source-in';rect(t,0,0,im.width,im.height,0,ink)})
 g.save()
 if(i===2)g.filter='grayscale(100%)'
 px(g,pximg,x-s*.5,y-s*.5*im.height/im.width,s)
 g.restore()
 })
 }
 txt(g,'单带 47    /    双带 40    /    入柜 36    /    柜台头像 67',37,500,15,'#654733',500,'left')
 rect(g,32,538,511,227,15,'#fff0cf')
 const test=grid(6,1040,870,96);boxes(test.pic.getContext('2d'),test,6,1040,[2,2,1,2,1,2])
 const small=scaled(test.pic,347,322)
 g.drawImage(small,0,193,347,129,115,601,347,129)
 txt(g,'六列底部两层   ·   轻触目标按整列检查',287,566,16,'#3d5f4b',600)

 for(let i=0;i<states.length;i++){
 const [st,label,title]=states[i],im=button(799,266,st,label)
 const y=176+112*i

 txt(g,title,632,y,16,ink,600)
 px(g,im,698,y-44,266,89)
 g.save()
 g.setLineDash([4,4]);g.strokeStyle='#12624f';g.strokeRect(704.5,y-33.5,255,67)
 g.restore()
 }
 txt(g,'按下图形下沉，虚线范围保持不动。',601,709,16,'#245a4c',600,'left')
 txt(g,'文字、勾选与等待符号均为校样。',601,742,15,'#785943',400,'left')
 })
 save('detail.png',check)
 viewer()
 console.log(JSON.stringify(stats))
 out('source/measurements.json',JSON.stringify({windows:meta,downloads:stats,proofSizes:dims},(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,2)+'\n')
}

function viewer(){
 const template=fs.readFileSync(path.join(base,'source/preview.template.html'),'utf8')
 const script=fs.readFileSync(path.join(root,'source/contact.js'),'utf8')
 assert(template.includes('__OFFLINE_B01__')&&template.includes('__CONTACT__'))
 out('index.html',template.replace('__CONTACT__',()=>script).replace('__OFFLINE_B01__',()=>JSON.stringify({...payload,meta,names})))
}
main().catch(e=>{console.error(e);process.exitCode=1})
