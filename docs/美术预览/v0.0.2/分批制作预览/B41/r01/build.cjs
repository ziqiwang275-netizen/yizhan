'use strict'
// 从仓库根执行 node <本目录>/build.cjs <sample.cjs 输出的临时目录>。
// 只用独立画布。旧版取图集已出图层，新版复用 B05、B06 的软陶源件。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const root=path.resolve('art-review'), batch=n=>path.join(root,'B0'+n,'v0.0.1')
const {model,box,oval,line}=require(path.join(batch(6),'goods/source/clay.cjs'))
const {letter}=require(path.join(root,'shared/v0.0.1/clay.cjs'))
const frames=require(path.resolve('assets/resources/clay/frames.json'))
const {atlasPath}=require(path.resolve('tools/clay-paths.cjs'))
const src=process.argv[2],out=__dirname
const file=(name,c)=>fs.writeFileSync(path.join(out,name+'.png'),c.toBuffer('image/png'))
const part=(n,f)=>loadImage(path.join(batch(n),f+'.png'))
const paper='ffffff fff3d7 d08c55',rim='fff6ce ffb749 984829',jade='4ab399 0c604e 052d2a'
function sheet(w,h,draw){
 const c=createCanvas(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high'
 if(draw)draw(g)
 return c
}
function rect(g,x,y,w,h,r,c){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
function font(g,text,x,y,size,color,align='center',limit=1e4){
 g.save();g.font=/[遗漏箭份绑版索另]/.test(text)?'bold '+size+'px "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif':size+'px GameRound, "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif';g.textAlign=align;g.textBaseline='middle'
 g.fillStyle=color;g.fillText(text,x,y,limit);g.restore()
}
function fit(g,p,x,y,w,h=w){
 const s=Math.min(w/p.width,h/p.height),u=p.width*s,v=p.height*s
 g.drawImage(p,x-u/2,y-v/2,u,v)
}
function shade(g,dy,f){
 g.save();g.shadowColor='#51220950';g.shadowOffsetY=dy;g.shadowBlur=dy*1.45;f();g.restore()
}
const art={},catalog={},tex={}
function sprite(theme,key){
 const [x,y,w,h]=frames[theme][key]
 return sheet(w,h,g=>g.drawImage(tex[theme],x,y,w,h,0,0,w,h))
}
async function init(){
 assert(GlobalFonts.registerFromPath(path.resolve('assets/resources/clay/round.ttf'),'GameRound'))
 for(const key of ['common','region','promo','fresh','night','mega'])tex[key]=await loadImage(atlasPath(key))
 for(const [theme,dir] of Object.entries({fresh:'fresh/market',night:'night',mega:'mega'})){
   const folder=path.join(batch(6),dir),count=[0,0,0,0,0,0]
   for(const it of require(path.join(folder,'source/parts.json')).items){
     const key=theme+'/box_'+it.zone+'_'+count[it.zone]++
     catalog[key]={name:it.name,image:await loadImage(path.join(folder,it.dir,'png',it.key+'.png'))}
   }
 }
 for(const [i,key]of ['beauty','food','digital','clothing','gift'].entries()){
   catalog['promo/box_'+i+'_0']={name:['美妆','食品','数码','服饰','礼盒'][i],image:await part(6,'goods/png/'+key)}
 }
 for(const [i,name]of [...'东西南北'].entries())catalog['region/box_'+i+'_0']={name,dir:i}
 const mapping=fs.readFileSync(path.join(out,'../../B32/r01/mapping.csv'),'utf8').trim().split(/\r?\n/).slice(1)
 assert.equal(mapping.length,81)
 for(const row of mapping){
   const [,,,name,atlas,key]=row.split(','),theme=path.basename(atlas,'.png')
   assert(frames[theme][key]);assert.equal(catalog[theme+'/'+key].name+(theme==='region'?'区':''),name)
 }
 art.body=await part(5,'returns/parts/body')
 art.flap=await part(5,'returns/parts/flap')
 art.avatar=await part(3,'actor/avatar')
 art.tag=sprite('common','pkg_tag')
 art.shell=sprite('common','rack_shell')
 art.mail=sprite('common','rtnMail')
 art.newMail=mail()
 art.pass=badge()
 art.card=card()
 art.zh=staff(false);art.en=staff(true)
 fs.mkdirSync(path.join(out,'parts'),{recursive:true})
 for(const [k,v]of Object.entries({return_pouch:art.newMail,clerk:art.pass,large_label:art.card}))file('parts/'+k,v)
}
// 袋口与褶皱沿用紫袋，把原先分成两处的文字、箭头收成一个图形。
function mail(){
 const m=model()
 m.layer('包边',box(24,47,208,164,41),13,'fff0ff a077b3 593467')
 m.layer('搪瓷面单',box(25,44,206,161,39),13,paper,3)
 m.layer('回转',line('M82 80 H154 C211 80 211 148 154 148 H67 M101 119 L67 148 L101 176',25),8,'ab82c6 512e71 251331',3)
 m.layer('左铆钉',[oval(38,123,6,7),oval(218,123,6,7)],5,rim,1)
 return sheet(360,321,g=>{
   g.drawImage(art.body,0,0);g.drawImage(art.flap,0,0)
   shade(g,5,()=>g.drawImage(m.merged,0,-18,360,360))
 })
}
// 工牌上的身份名由预览文字层绘制，不烘入图标。
function badge(){
 const m=model()
 m.layer('金边',box(5,18,246,235,53),12,rim)
 m.layer('松绿证套',box(12,24,232,221,46),12,jade,1)
 m.layer('肖像底',box(30,36,196,125,32),10,'fffae1 ffd990 c57d45',3)
 m.layer('夹扣',box(96,3,64,36,14),9,rim,3)
 m.layer('夹孔',box(111,14,34,10,5),4,'cc9447 8b4a21 673019',1)
 return sheet(512,512,g=>{
   g.drawImage(m.merged,0,0)
   shade(g,5,()=>fit(g,art.avatar,256,188,360,265))
 })
}
function staff(en,old=false){
 return sheet(420,430,g=>{
   if(old){
     rect(g,0,0,420,430,100,'#145743')
     fit(g,art.tag,210,120,280)
     font(g,en?'Staff':'店员',210,330,130,'#ffffff','center',378)
   }else{
     g.drawImage(art.pass,0,0,420,430)
     font(g,en?'Staff':'店员',210,331,124,'#fff9e8','center',350)
   }
 })
}
function card(){
 const m=model()
 m.layer('厚边',box(6,15,244,228,35),13,'ffe1a2 f2ba71 9b4e25')
 m.layer('票面',box(7,11,242,223,34),12,paper,1)
 return m.merged
}
function face(key,en){
 const {image,name,dir}=catalog[key]
 return sheet(300,300,g=>{
   g.drawImage(art.card,0,0,300,300)
   if(image)fit(g,image,150,142,213,211)
   else if(en)font(g,'EWSN'[dir],150,139,221,'#40251a')
   else letter(g,name,150,143,209)
 })
}
function big(key,old=false){
 const [theme,id]=key.split('/'),z=Number(id[4])
 return sheet(240,480,g=>{
   const img=art.shell,r=Math.round(img.height*.38),s=r*240/img.width
   for(const [y,h,dy,dh]of [[0,r,0,s],[r,img.height-2*r,s,480-2*s],[img.height-r,r,480-s,s]])
     g.drawImage(img,0,y,img.width,h,0,dy,240,dh)
   if(old){
     if(theme==='region'&&z<3)fit(g,sprite('common','rack_face'+z),120,266,164,134)
     else fit(g,sprite(theme,id),120,246,187,167)
   }else shade(g,4,()=>fit(g,face(key,false),120,246,220))
 })
}
const pine='#124f42',ink='#3e2b22',cream='#fff7e7'
function board(w,h,fn){
 return sheet(w,h,g=>{
   rect(g,0,0,w,h,0,'#f7ecd8')
   fn(g)
 })
}
function heading(g,w,title,note){
 rect(g,0,0,w,98,0,pine)
 rect(g,32,24,99,50,14,'#ffcc71')
 font(g,'B41',81,47,31,ink)
 font(g,title,151,46,35,cream,'left')
 font(g,note,w-33,48,22,'#e0f2d8','right')
}
function headers(g,a,b,w){
 for(const [x,txt,c] of [[a,'改版前','#785541'],[b,'改版后',pine]]){
   font(g,txt,x,136,29,c)
 }
}
function overview(){
 const c=board(1112,957,g=>{
  heading(g,1112,'遗漏资源补齐','R01   /   离线设计稿')
  headers(g,413,872)
  const rows=[
   [169,237,'退货袋','共用回转箭头'],
   [418,212,'店员工牌','头像与身份名'],
   [642,286,'大件面单','保留双绑带']
  ]
  rows.forEach(([y,h,title,note],i)=>{
   const cy=y+h/2
   rect(g,20,y,1072,h,24,'#fffaf0')
   rect(g,655,y+4,433,h-8,21,'#e0efe0')
   rect(g,44,cy-64,55,35,12,['#e6d8f9','#bbe6d6','#ffda94'][i])
   font(g,'0'+(i+1),71,cy-47,22,ink)
   font(g,title,43,cy+3,30,ink,'left')
   font(g,note,44,cy+47,20,'#725442','left')
   rect(g,635,cy-22,44,44,22,pine)
   g.strokeStyle='#fff6dd';g.lineWidth=4;g.lineJoin=g.lineCap='round'
   g.beginPath();g.moveTo(646,cy);g.lineTo(666,cy);g.lineTo(657,cy-9);g.moveTo(666,cy);g.lineTo(657,cy+9);g.stroke()
   for(const old of [true,false]){
     const cx=old?413:872
     shade(g,5,()=>{
       if(i===0)fit(g,old?art.mail:art.newMail,cx,cy,216)
       if(i===1)for(const en of [false,true])fit(g,old?staff(en,true):en?art.en:art.zh,cx+(en?93:-93),cy,156)
       if(i===2)for(const [j,k]of ['region/box_3_0','fresh/box_1_0','mega/box_1_0'].entries())fit(g,big(k,old),cx+(j-1)*132,cy,114,228)
     })
   }
  })
 })
 file('overview',c)
}
async function scene(id){
 const prefix=path.join(src,id)
 const {w,h,en,theme,slots}=JSON.parse(fs.readFileSync(prefix+'.json'))
 const [before,base]=await Promise.all(['before','stage'].map(v=>loadImage(prefix+'-'+v+'.png')))
 assert.equal(base.width,w*2);assert.equal(base.height,h*2)
 assert.equal(slots.length,theme==='region'?5:8)
 const after=sheet(w*2,h*2,g=>{
    g.drawImage(base,0,0);g.scale(2,2)
    for(const {label,z,x,y,size:[u,v],key}of slots){
      assert(x-u/2>0&&y-v/2>0&&x+u/2<w&&y+v/2<h)
      if(label==='clerkTag')fit(g,en?art.en:art.zh,x,y,42,43)
      else if(label==='rtnMail'){
        fit(g,art.newMail,x,y,u,v)
        g.beginPath();g.roundRect(x-u*.48,y-u*.43,u*.96,u*.86,u*.15)
        g.strokeStyle='#582e69';g.lineWidth=u*.024;g.stroke()
      }else{
        const entry=theme+'/'+(theme==='region'?'box_'+z+'_0':key)
        const tile=face(entry,en)
        shade(g,1.3,()=>fit(g,tile,x,y+u*.026,u*.92))
      }
    }
 })
 const width=w*4+104
 const c=board(width,h*2+191,g=>{
   heading(g,width,'第 '+id.slice(2)+' 关   /   '+(en?'英文':'中文'),w+' × '+h+'   ·   2×    /    同场景离线对照')
   headers(g,w+36,3*w+68)
   for(const [i,p]of [before,after].entries()){
     const x=i*(2*w+32)+36
     g.drawImage(p,x,165)
   }
 })
 file('compare-'+id,c)
}
// 每个正式箱面在下表只出现一次，片区额外显示英文方向。
function contact(){
 const atlas=sheet(8*160,11*160),tiles=atlas.getContext('2d'),rects={}
 let row=0
 const c=board(1250,1720,g=>{
   heading(g,1250,'大件面单索引','81 个箱面   /   另含英文方向')
   const names={region:'片区',promo:'大促',fresh:'鲜活',night:'夜市',mega:'云仓'}
   for(const [j,theme]of Object.keys(names).entries()){
     const entries=Object.keys(catalog).filter(k=>k.startsWith(theme+'/'))
     if(j===0)entries.push(...entries)
     const y=[135,285,435,857,1279][j]
     font(g,names[theme],39,y+52,27,pine,'left')
     entries.forEach((key,i)=>{
       const x=193+(i%8)*128,b=y+Math.floor(i/8)*138
       const en=j===0&&i>3
       rect(g,x-59,b,118,129,18,'#fffcf6')
       const pic=face(key,en),left=(i%8)*160+4,top=(row+Math.floor(i/8))*160+4
       tiles.drawImage(pic,left,top,152,152)
       rects[key+(en?'_en':'')]=[left,top,152,152]
       shade(g,3,()=>fit(g,pic,x,b+48,90))
       font(g,en?'EWSN'[i-4]:catalog[key].name,x,b+107,22,ink)
     })
     row+=Math.ceil(entries.length/8)
   }
 })
 assert.equal(Object.keys(rects).length,85)
 file('parts/faces',atlas)
 fs.writeFileSync(path.join(out,'parts/faces.json'),JSON.stringify(rects,null,1)+'\n')
 file('labels',c)
}
;(async()=>{
 await init()
 overview();contact()
 for(const id of ['en56','zh99','zh8'])await scene(id)
 console.log('B41 · 81 faces, 3 scenes')
})().catch(e=>{console.error(e);process.exitCode=1})

