// B02 review-only compositor. No engine imports. Inputs are the original art, B01 and HOME cutouts.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {loadImage}=require('@napi-rs/canvas')
const Zip=require('jszip')
const base=path.resolve(__dirname,'..')
const k=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const {canvas,shade,scaled,label,rect,put,center,ellipse,block,ink,cocoa,fade,im,nine}=k
const {tile,letter}=require('../../../shared/v0.0.1/clay.cjs')
const rig=require('../actor/idle.js')
const dog={},r=Math.round,K=3
const out=(file,buf)=>{
 const p=path.join(base,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,buf)
}
const save=(name,c)=>out(name+'.png',c.toBuffer('image/png'))
const json=(name,v)=>out(name+'.json',JSON.stringify(v,null,2)+'\n')
const items=['cash','heart','star','clock','flame','cup','upgrade','book','task','calendar','flowers','tape']
async function load(){
 await k.load()
 const def=require('../../../B01/v0.0.1/foundation/source/components.json')
 Object.assign(k.definitions,def)
 for(const name of ['parcel_wings','pill','dot','frame','paper'])im[name]=await loadImage(path.join(k.base,'png',name+'.png'))
 for(const key of items)im[key]=await loadImage(path.join(base,'tokens/png',key+'.png'))
 for(const name of ['canopy','sign','stockroom','van','van_far','vine','leaves','succulent'])im[name]=await loadImage(path.join(base,'scene',name+'.png'))
 im.street=await loadImage(path.join(__dirname,'art/street.png'))
 for(const [key,file] of Object.entries(rig.files))dog[key]=await loadImage(path.join(base,'actor',file))
 im.hero=await loadImage(path.join(base,'actor/hold.png'))
}
function icon(g,key,cx,cy,boxW,boxH=boxW,depth=0){
 const a=im[key],s=Math.min(boxW/a.width,boxH/a.height)
 const fn=()=>center(g,a,cx,cy,a.width*s,a.height*s)
 if(depth)shade(g,depth*1.65,depth,fn,'#72300861',depth*.26)
 else fn()
}
function press(g,x,y,d){
 shade(g,2,2,()=>ellipse(g,x,y+1,d/2,d/2,'#287749'))
 const c=g.createRadialGradient(x-.15*d,y-.24*d,0,x,y,d*.54)
 c.addColorStop(0,'#a0e276');c.addColorStop(.75,'#59b752');c.addColorStop(1,'#338843')
 ellipse(g,x,y,d/2,d/2,c)
 shade(g,1,.8,()=>icon(g,'check_cream',x,y,d*.77))
}
function gap(a,b){
 const [x,y,w,h]=a,[l,t,u,v]=b
 return Math.max(l-x-w,x-l-u,t-y-h,y-t-v)
}
function config([W,H,inset,bottom]){
 const id=W+'x'+H,s=W/360,short=H/W<1.95,wx=[W-99,inset+6,90,32],dy=[W-112,inset+5,102,34]
 const targets=[]
 function button(id,name,x,y,w,h){
 const rect=[x,y,w,h].map(z=>r(z*100)/100)
 assert(w>=48&&h>=48&&x>=0&&x+w<=W+.01&&y>=inset&&y+h<=H-bottom,'touch bounds: '+id)
 for(const other of [wx,dy])assert(gap(rect,other)>=0,'platform overlap: '+id)
 for(const prev of targets)assert(gap(rect,prev.rect)>=7.98,'controls: '+prev.id+' / '+id)
 targets.push({id,name,rect})
 }
 // Distribute tall-phone surplus across the sky, fascia and controls.
 const surplus=Math.max(0,H-W*2.18)
 const footer=H-bottom-(short?8:10)*s,navH=short?62:76*s+surplus*.12,navY=footer-14*s-navH
 const ctaH=short?57:68*s+surplus*.10,ctaY=navY-(short?11:14*s+surplus*.12)-ctaH
 const descY=ctaY-15*s-surplus*.075, cardH=short?77:89*s+surplus*.25,cardY=descY-16*s-cardH-surplus*.075
 const margin=12*s,gutter=9*s,cardW=(W-2*margin-2*gutter)/3
 const desk=cardY-18*s,table=desk-13*s
 // The two simulated menus keep their own geometry. One layout clears both.
 // Borrow space from the fascia gap, keeping the sign, actor and touch targets fixed.
 const skyTop=inset+(short?43:45)+surplus*.145
 const menuBottom=Math.max(wx[1]+wx[3],dy[1]+dy[3])
 const top=Math.max(skyTop,menuBottom+8)
 const regularH=short?27:32*s
 const currencyH=short?Math.max(25,regularH-(top-skyTop)):regularH
 const signW=(short?.665:.737)*W,signH=im.sign.height*signW/im.sign.width
 const signY=skyTop+regularH+(short?17:23)*s+surplus*.255
 assert(signY-top-currencyH>=15*s,'wallet must clear winged sign')
 const roofY=signY+signH-16*s,roofW=W*.945
 const roofH=roofW*im.canopy.height/im.canopy.width
 const dogBase=table+12*s,available=dogBase-(signY+signH+7*s)
 const actorWidth=Math.min(available/.838,W*.79)
 const actor=[W*.492-actorWidth*.485,dogBase-.84*actorWidth,actorWidth]
 assert(actor[1]+actorWidth*.01>=signY+signH+4*s,'ears overlap title')
 const shopH=table-roofY-8*s,roomW=W*.747
 const panel={footer,navH,navY,ctaY,ctaH,descY,cardH,cardW,cardY,margin,gutter,desk,table,top,currencyH,signY,signW,signH,roofY,roofW,roofH,shopH,roomW}
 for(const [i,key] of ['challenge','daily','relax'].entries())button(key,['挑战模式','每日无尽','解压模式'][i],margin+i*(cardW+gutter),cardY,cardW,cardH)
 button('start','开始分拣',W*.124,ctaY,W*.752,ctaH)
 const span=(W-8*s)/4
 for(const [i,key] of ['upgrade','book','task','checkin'].entries())button(key,['驿站升级','包裹图鉴','每日任务','每日签到'][i],8.5*s+i*span,navY,span-9*s,navH)
 return {id,width:W,height:H,inset,bottom,wx,dy,short,actor,targets,panel,layers:{}}
}
const windows=[[360,640,28,20],[390,845,48,34],[430,932,54,34],[360,840,37,28]]
const first=['back','leaf','actor','front','normal','challenge','alerts','start']
const labels={sky:'社区街景',van:'配送三轮车',stock:'店内陈列与柱子',roof:'薄荷雨篷',sign:'珊瑚招牌',emblem:'飞翼徽记与短线',plant:'爬藤与花',table:'柜台与奶油面板',leaf:'可动叶影',actor:'抱箱阿柴',props:'雏菊与胶带座',wallet:'资源胶囊与图标',mode:'模式三卡',dock:'底部四入口',normal:'资源与收藏计数',large:'极值试读',zero:'零值试读',challenge:'挑战模式',dailyRank:'每日 · 有名次',dailySeed:'每日 · 无名次',relax:'解压模式',alerts:'可领红点',quiet:'提醒已清空',start:'开始分拣'}
function create(win,master=false){
 const {width:W,height:H,id,short,panel:P,targets,actor}=win,s=W/360,R={},ora=[]
 const full=[0,0,W,H]
 const transparent=(bounds,fn)=>{
 const [x,y,w,h]=bounds
 return canvas(w*K,h*K,g=>{g.scale(K,K);g.translate(-x,-y);fn(g)})
 }
 function saveLayer(key,c,bounds){
 R[key]=c
 if(!master){
 const src='layers/'+id+'/'+key+'.png'
 save(src.slice(0,-4),c);win.layers[key]={rect:bounds,src}
 }else win.layers[key]={rect:bounds}
 }
 function layer(key,bounds,fn,hidden=!first.includes(key)){
 const c=transparent(bounds,fn)
 if(master)ora.push({name:labels[key]||key,c,x:bounds[0],y:bounds[1],hidden})
 saveLayer(key,c,bounds)
 }
 const flatten=(key,bounds,children)=>{
 const dest=canvas(bounds[2]*K,bounds[3]*K),g=dest.getContext('2d')
 for(const [name,fn] of children){
 const c=transparent(bounds,fn)
 g.drawImage(c,0,0)
 if(master)ora.push({name:labels[name]||name,c,x:bounds[0],y:bounds[1],hidden:false})
 }
 saveLayer(key,dest,bounds)
 }
 const {top,currencyH,table,desk,signY,signW,signH,roofY,roofW,roofH,roomW,shopH,cardY,cardH,navY,navH,footer,descY}=P
 const centerX=W*.469
 const titleX=centerX-signW/2
 const roomX=8*s
 const street=scaled(im.street,r(W*1.16))

 const stockTop=roofY+8*s
 const streetH=table+22*s
 flatten('back',full,[
 ['sky',g=>{
 rect(g,0,0,W,H,0,'#fff3dd')
 // Keep the sky, buildings and paving on a single projection, anchored on the right.
 const span=Math.max(streetH,W)
 put(g,street,W-span,streetH-span,span)
 rect(g,0,0,W,streetH,0,fade(g,0,streetH,'#fff6df18','#fff7da0c','#fff6e221'))
 }],
 ['van',g=>{
 const v=s*(short?60:68),vx=W-v*.5-3*s,vy=table-40*s-v*.43
 center(g,im.contact,vx,vy+v*.441,v*.96)
 icon(g,'van_far',vx,vy,v)
 }],
 ['stock',g=>{
 // One three-tier cabinet, with no repeated row. A timber lintel fills the space under the awning.
 const h=roomW*im.stockroom.height/im.stockroom.width
 const roomBottom=table+3*s
 const edge=roomX+roomW,topShelf=roomBottom-h
 g.save();g.beginPath();g.rect(roomX-3*s,stockTop,roomW+6*s,roomBottom-stockTop);g.clip()
 rect(g,roomX+4*s,stockTop,roomW-8*s,roomBottom-stockTop,0,'#985023')
 if(topShelf>stockTop){
 for(const px of [roomX+5*s,edge-21*s])block(g,px,stockTop,16*s,topShelf-stockTop+6*s,2*s,'wood',2*s,true)
 }
 put(g,im.stockroom,roomX,topShelf,roomW)
 rect(g,roomX+5*s,stockTop,roomW-10*s,roomBottom-stockTop,0,fade(g,stockTop,roomBottom-stockTop,'#50220777','#6b341932','#78340a26'))
 g.restore()
 }],
 ['roof',g=>shade(g,7*s,7*s,()=>put(g,im.canopy,-5*s,roofY,roofW,roofH),'#44200c75')],
 ['sign',g=>{
 g.save();g.translate(centerX,signY+signH/2);g.rotate(.028)
 shade(g,5*s,5*s,()=>center(g,im.sign,0,0,signW,signH),'#8a39188d')
 g.restore()
 }],
 ['emblem',g=>{
 const w=W*(short?.165:.193),x=centerX+10*s,y=signY+2*s
 icon(g,'parcel_wings',x,y,w,w,2.5*s)
 for(const [i,angle] of [-.84,-.25].entries()){
 g.save();g.translate(x+w*.56,y+(i===0?-3:4)*s);g.rotate(angle)
 rect(g,0,0,13*s,4*s,2*s,fade(g,0,4*s,'#fff6c4','#ffcb47'))
 g.restore()
 }
 }],
 ['plant',g=>{
 const x=titleX-12*s,y=signY-8*s
 shade(g,4*s,3*s,()=>put(g,im.vine,x,y,67*s))
 }],
 ['table',g=>{
 block(g,-3*s,desk-4*s,W+6*s,H-desk+40*s,29*s,'mint',8*s)
 block(g,9*s,desk+5*s,W-18*s,H-desk+40*s,21*s,'cream',8*s)
 g.drawImage(im.counter,0,28,im.counter.width,116,0,table-5*s,W,24*s)
 rect(g,0,table+19*s,W,7*s,0,fade(g,table+19*s,7*s,'#6b361050','#77360f00'))
 const topY=navY+navH*.53
 g.drawImage(im.counter,0,0,864,100,0,topY,W,H-topY)
 rect(g,0,topY,W,H-topY,0,fade(g,topY,H-topY,'#fff7e000','#fff0cb77','#c4763532'))
 }]
 ])
 const lw=r(124*s)
 layer('leaf',[0,0,lw,lw],g=>shade(g,6*s,3*s,()=>put(g,im.leaves,-11*s,-7*s,112*s),'#45310e40'))
 if(master){
 const c=transparent(full,g=>put(g,im.hero,actor[0],actor[1],actor[2]))
 ora.push({name:labels.actor,c,x:0,y:0,hidden:false})
 }
 const bars=[{cx:72,w:112},{cx:190,w:94},{cx:292,w:94}]
 const topCY=top+currencyH/2
 const nav=targets.slice(4)
 const frontCanvas=[0,0,W,H]
 flatten('front',frontCanvas,[
 ['props',g=>{
 for(const [key,x,w,h] of [['flowers',42,60,72],['tape',292,60,50]]){
 const y=table+(key==='flowers'?8:4)*s
 const ww=w*s,hh=Math.min(ww*im[key].height/im[key].width,h*s)
 center(g,im.contact,x*s,y,ww*1.03)
 icon(g,key,x*s,y-hh/2,ww,hh,1.1*s)
 }
 }],
 ['wallet',g=>{
 bars.forEach(({cx,w},i)=>{
 const x=s*(cx-w/2)
 shade(g,3*s,2*s,()=>block(g,x,top,w*s,currencyH,currencyH*.5,'cream',3*s))
 icon(g,items[i],x+19*s,topCY-s,29*s,currencyH*.93,s)
 })
 }],
 ['mode',g=>{
 for(const [i,key] of ['clock','flame','cup'].entries()){
 const {name,rect:[x,y,w,h]}=targets[i]
 const bg=['gold','sky','mint'][i]
 const card=tile(bg,w,h,18*s)
 shade(g,4*s,3.2*s,()=>put(g,card,x,y,w,h))
 const hh=h*.615
 icon(g,key,x+w*.5,y+hh*.538,hh*1.2,hh,1.9*s)
 label(g,name,x+w*.5,y+h*.781,17.3*s,'title',ink,'center',w-8)
 }
 }],
 ['dock',g=>{
 nav.forEach(({name,rect:[x,y,w,h]},i)=>{
 const key=items[6+i],cy=y+h*.399
 center(g,im.contact,x+w/2,cy+Math.min(h*.337,w*.365*im[key].height/im[key].width),w*.72,h*.085)
 icon(g,key,x+w/2,cy,w*.73,h*.692,1.5*s)
 label(g,name,x+w*.5,y+h*.88,14.6*s,'heading',ink,'center',w-3)
 })
 }]
 ])
 for(const [key,texts,n] of [
 ['normal',['1280','86','12'],6],['large',['999999','99999','297'],30],['zero',['0','0','0'],0]
 ]){
 layer(key,full,g=>{
 bars.forEach(({cx,w},i)=>{
 const size=texts[i].length>4?16:18.6
 label(g,texts[i],(cx+13)*s,topCY-1.4*s,size*s,'score',ink,'center',(w-40)*s)
 })
 label(g,'累计星章 '+texts[2]+'/297     ·     图鉴 '+n+'/30',W/2,footer,12.4*s,'body','#55301f')
 })
 }
 const caption=[
 ['challenge',0,'10 章 99 关  ·  片区与品类分拣  ·  7 大装置'],
 ['dailyRank',1,'每日无尽爆单  ·  超级云仓年货潮  ·  今日第 11 名'],
 ['dailySeed',1,'每日无尽爆单  ·  超级云仓年货潮  ·  种子 #449F'],
 ['relax',2,'无关卡  ·  不计时  ·  不会失败  ·  3 档节奏']
 ]
 const areaY=Math.floor(cardY-5*s)
 for(const [key,i,t] of caption){
 const [x,y,w,h]=targets[i].rect
 layer(key,[0,areaY,W,Math.ceil(descY+11*s)-areaY],g=>{
 const cx=x+w*.785,cy=y+h*.463
 press(g,cx,cy,24*s)
 label(g,t,W/2,descY,12.8*s,'body',cocoa,'center',W-20*s)
 })
 }
 for(const key of ['alerts','quiet']){
 const y=Math.floor(navY-6*s)
 layer(key,[0,y,W,Math.ceil(35*s)],g=>{
 if(key==='quiet')return
 for(const {rect:[x,y,w,h]} of nav.slice(2))icon(g,'dot',x+w*.752,y+h*.129,14*s)
 })
 }
 const [ax,ay,aw,ah]=targets[3].rect
 const yStart=Math.floor(ay-.18*ah)
 layer('start',[0,yStart,W,Math.ceil(ah*1.36)+2],g=>{
 const w=aw/.968,h=ah/.764,cx=W/2,cy=ay+ah*.5
 const b=canvas(w*3,h*3,(p,c)=>{
 const cap=r(182*c.height/360)
 const dx=[0,cap,c.width-cap,c.width],sx=[0,182,898,1080]
 for(let i=0;i<3;i++)p.drawImage(im.cta,sx[i],0,sx[i+1]-sx[i],360,dx[i],0,dx[i+1]-dx[i],c.height)
 })
 shade(g,5*s,3*s,()=>center(g,b,cx,cy,w,h),'#70330858')
 const font=short?28:31*s
 const tx=cx-font*.62
 const len=letter(g,'开始分拣',tx,cy-2.1*s,font*1.01,ink)
 icon(g,'play',tx+len/2+font*.74,cy-2.1*s,font*1.01,font*1.01,1.7*s)
 })
 const draw=(keys=first,t=0)=>canvas(W*3,H*3,g=>{
 for(const key of keys){
 if(key==='actor'){
 g.save();g.scale(3,3);rig.draw(g,dog,...actor,t);g.restore()
 }else{
 const [x,y]=win.layers[key].rect
 g.drawImage(R[key],x*3,y*3)
 }
 }
 })
 return {draw,ora,R}
}
const views=['challenge','dailyRank','dailySeed','relax']
const names=['短屏','基准屏','宽屏','长屏']
const states=['挑战模式','每日 · 有成绩','每日 · 无成绩','解压模式']
function sheet(shots,titles,sub){
 const margin=26,w=shots.reduce((n,c)=>n+c.width+margin,margin),h=Math.max(...shots.map(a=>a.height))+133
 return canvas(w,h,g=>{
 rect(g,0,0,w,h,0,'#fffaf1')
 label(g,'驿站不慌',margin,34,26,'title',ink,'left')
 label(g,'B02   /   '+sub,margin+137,35,19,'body',cocoa,'left')
 label(g,'首页    ·    v0.0.1',w-margin,33,16,'body',cocoa,'right')
 rect(g,margin,61,w-2*margin,1,0,'#e7d7c1')
 let x=margin
 shots.forEach((c,i)=>{
 label(g,titles[i],x,84,17,'heading','#12624f','left')
 label(g,c.width+' × '+c.height,x+c.width,84,16,'body',cocoa,'right')
 shade(g,10,4,()=>put(g,c,x,106,c.width),'#67431955')
 x+=c.width+margin
 })
 })
}
async function layered(q,win){
 const zip=new Zip(),{width:W,height:H}=win
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 const parts=q.ora
 function guide(name,fn){
 const c=canvas(W*3,H*3,g=>{g.scale(3,3);fn(g)})
 parts.push({name,c,x:0,y:0,hidden:true})
 }
 guide('安全区',g=>{rect(g,0,0,W,win.inset,0,'#bf202063');rect(g,0,H-win.bottom,W,win.bottom,0,'#bf202063')})
 for(const id of ['wx','dy'])guide(id==='wx'?'微信占位':'抖音占位',g=>rect(g,...win[id],18,'#201008bb'))
 guide('热区',g=>{for(const a of win.targets){rect(g,...a.rect,6,'#22cc6680');g.strokeStyle='#145745';g.strokeRect(...a.rect)}})
 const visible=canvas(1080,2340),g=visible.getContext('2d')
 // ORA places native-size layers at integer coordinates, without resampling them.
 g.imageSmoothingEnabled=false
 const nodes=[]
 for(const [i,l] of parts.entries()){
 const src='data/part_'+i+'.png'
 const bytes=l.c.toBuffer('image/png')
 zip.file(src,bytes)
 if(!l.hidden)g.drawImage(await loadImage(bytes),l.x*3,l.y*3)
 nodes.unshift('<layer name="'+l.name+'" src="'+src+'" x="'+l.x*3+'" y="'+l.y*3+'" opacity="1.0" visibility="'+(l.hidden?'hidden':'visible')+'" composite-op="svg:src-over"/>')
 }
 zip.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.3" name="B02 首页" w="1080" h="2340"><stack>\n'+nodes.join('\n')+'\n</stack></image>')
 zip.file('mergedimage.png',visible.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',scaled(visible,118).toBuffer('image/png'))
 out('source/home.ora',await zip.generateAsync({type:'nodebuffer',compression:'STORE'}))
}
async function main(){
 await load()
 const wins=[],samples=[],modes=[]
 for(const spec of windows){
 const win=config(spec)
 const {draw}=create(win)
 for(const v of views){
 const keys=first.map(n=>n==='challenge'?v:n)
 const c=draw(keys),one=scaled(c,win.width,win.height)
 if(v==='challenge'){
 save('screens/'+win.id,one);save('hd/'+win.id,c)
 samples.push(one)
 }else save('states/'+v+'/'+win.id,one)
 if(win.width===390)modes.push(one)
 }
 if(win.width===360&&win.height===640){
 for(const key of ['large','zero']){
 const variant=draw(first.map(n=>n==='normal'?key:n==='alerts'?'quiet':n))
 save('states/'+key,scaled(variant,win.width,win.height))
 }
 }
 wins.push(win)
 console.log(win.id,win.actor.map(r))
 }
 save('overview',sheet(samples,names,'四屏对照'))
 save('modes',sheet(modes,states,'三种模式与每日榜'))
 json('source/windows',wins)
 const win=config([360,780,44,31])
 await layered(create(win,true),win)
 json('source/master',win)
 await require('./viewer.cjs')(base,wins)
}
module.exports={base,rig,dog,create,config,load,first,windows,views,save,out,json,layered,sheet}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
