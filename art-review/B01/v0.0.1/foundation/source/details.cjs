const {canvas,scaled,save,ink,cocoa,im,load,rect,fade,shade,center,put,label,nine,palette,assert,files,base,path,json}=require('./kit.cjs')
const {image,second,progress,plate,pin}=require('./layout.cjs')
const {loadImage}=require('@napi-rs/canvas')
async function main(){
 await load()
 const k=require('./kit.cjs')
 for(const [key,def] of Object.entries(require('./components.json'))){
 k.definitions[key]=def;im[key]=await loadImage(path.join(base,'png',key+'.png'))
 }
 const W=360,H=780,d=3
 const cards=[]
 function proof(name,caption,code,fn){
 const im=canvas(W*d,H*d,g=>{
 g.scale(d,d)
 rect(g,0,0,W,H,0,fade(g,0,H,'#fff9ed','#ffe7bf'))
 label(g,'驿站不慌    /    B01',18,26,14,'heading','#12624f','left')
 label(g,code,W-18,26,13,'badge',cocoa,'right')
 label(g,caption,18,62,25,'title',ink,'left')
 fn(g)
 })
 save('details/'+name+'.png',im)
 cards.push(scaled(im,W))
 }
 function section(g,t,y){label(g,t,18,y,16,'heading',cocoa,'left')}
 proof('typography','文字与读数','BASE-04',g=>{
 plate(g,'paper',14,97,332,260,.83,3)
 label(g,'今日分拣',32,127,24,'title',ink,'left')
 label(g,'东区还差一件！',32,165,18,'heading',ink,'left')
 label(g,'把面单相同的包裹放进同一列。',32,199,14,'body',ink,'left')
 label(g,'每日 0 点刷新',32,229,12,'meta',cocoa,'left')
 for(const [i,t] of ['24','18','14','12'].entries())label(g,t,323,[127,165,199,229][i],14,'number',cocoa,'right')
 plate(g,'divider',32,248,290,3,.3)
 ;[...('东西南北中郊')].forEach((t,i)=>{
 rect(g,32+49*i,267,43,42,11,palette.columns[i]);label(g,t,53+49*i,287,20,'zone')
 })
 label(g,'同一字号，按列配色',179,329,13,'body',cocoa)
 section(g,'等宽数字',390)
 const a=['111111','888888','156092'],times=['11s','88s','28s']
 for(let i=0;i<3;i++){
 const y=443+i*66
 plate(g,'paper',14,y-27,332,53,.58,2)
 const w=label(g,a[i],84,y-2,22,'score')
 assert(Math.abs(w-6*.617*22)<.001)
 label(g,times[i],191,y-2,19,'timer')
 label(g,'×'+(i+1),286,y-2,16,'multiplier')
 }
 for(const [i,t] of ['得分','剩余时间','倍率'].entries())label(g,t,[84,191,286][i],627,14,'body',cocoa)
 rect(g,16,659,328,90,18,'#12624f')
 label(g,'0123456789',180,684,23,'score','#fffdf6')
 label(g,'逐位定位，换数时保持基线和宽度。',180,721,14,'body','#fffdf6')
 })
 proof('widgets','控件与提示','BASE-05 / 06 / 07',g=>{
 section(g,'次按钮五态',113)
 const states=[['抬起','重开本关','retry','up'],['按下','重开本关','retry','down'],['选中','挑战模式','check','selected'],['禁用','次数已用尽',null,'disabled'],['等待','处理中','waiting','pending']]
 states.forEach(([t,l,icon,state],i)=>{
 const y=161+63*i
 label(g,t,44,y,14,'body',cocoa)
 second(g,216,y,238,54,l,icon,state,17)
 })
 section(g,'消息与角标',463)
 plate(g,'toast',18,488,214,48,1,2)
 image(g,'claimed',46,511,25)
 label(g,'奖励已领取',142,510,17,'heading')
 plate(g,'badge',252,494,73,36,1,2)
 label(g,'×2',288,511,16,'multiplier')
 image(g,'dot',324,496,14)
 plate(g,'tag',18,552,135,46,.95,2)
 label(g,'手速起飞',85,573,17,'heading')
 image(g,'count',148,557,28);label(g,'2',148,556,14,'badge')
 pin(g,255,575,154,45,'第 2 关',18)
 section(g,'进度层',631)
 ;[0,.53,1].forEach((p,i)=>{
 progress(g,20,658+i*32,240,15,p)
 label(g,['0/15','8/15','15/15'][i],337,665+i*32,16,'number',ink,'right')
 })
 })
 proof('brand','飞翼包裹与爪印','BASE-10',g=>{
 rect(g,16,99,328,226,24,'#674436')
 shade(g,7,5,()=>image(g,'parcel_wings',180,181,248),'#240f0966')
 label(g,'店招徽记',180,265,19,'title','#fff7dd')
 label(g,'按翼尖整体缩放，保留翼根接触影',180,295,14,'body','#fff7dd')
 rect(g,16,351,155,170,23,'#49977e')
 shade(g,3,2,()=>image(g,'paw_relief',94,419,78),'#183f2b75')
 label(g,'帽徽浮雕',94,489,17,'heading','#231b11')
 plate(g,'paper',186,351,158,170,.96,3)
 image(g,'paw_stamp',265,419,88)
 label(g,'用印轮廓',265,487,17,'heading')
 section(g,'小尺寸对照',558)
 rect(g,16,585,328,70,15,'#fffcf4')
 rect(g,16,666,328,70,15,'#334955')
 for(const y of [620,701]){
 image(g,'parcel_wings',60,y,44)
 image(g,'parcel_wings',136,y,66)
 for(const [i,x] of [207,246].entries()){
 if(y===620)rect(g,x-16,y-16,32,32,12,'#428e71')
 image(g,'paw_relief',x,y,i?24:16)
 }
 if(y===701)rect(g,274,y-20,40,40,12,'#fff3dd')
 image(g,'paw_stamp',294,y,34)
 }
 })
 const w=1152
 save('components.png',canvas(w,824,g=>{
 rect(g,0,0,w,824,0,'#e8d5b8')
 cards.forEach((c,i)=>shade(g,6,2,()=>put(g,c,18+i*378,22,360),'#673f1644'))
 }))
}
main().catch(e=>{console.error(e);process.exitCode=1})
