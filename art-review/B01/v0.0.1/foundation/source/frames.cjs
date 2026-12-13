// Mobile content boxes for approved composition 01 and 02. These never enter the game.
const {disk,canvas,base,save,rect,put,json,assert}=require('./kit.cjs')
const sharp=require('sharp')
const {loadImage}=require('@napi-rs/canvas')
const host={
 wx:[261,50,90,32],dy:[248,49,102,34],inset:44,bottom:31
}
const scenes={}
function documentFor(page){
 const home=page==='home'
 const blocks=[],hits=[],layers=[]
 function group(name,content,hidden=false){
 layers.push('<g id="layer'+layers.length+'" inkscape:groupmode="layer" inkscape:label="'+name+'"'+(hidden?' style="display:none"':'')+'>'+content+'</g>')
 }
 function box(x,y,w,h,color,title,sz=14,r=12,text='#35251f'){
 return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>'+
 '<text text-anchor="middle" x="'+(x+w/2)+'" y="'+(y+h/2+sz*.34)+'" fill="'+text+'" font-size="'+sz+'" font-weight="bold">'+title+'</text>'
 }
 function slot(title,x,y,w,h,color,tap=false,size=14){
 blocks.push([title,x,y,w,h]);if(tap)hits.push([title,x,y,w,h])
 group(title,box(x,y,w,h,color,title,size))
 }
 group('底色','<rect width="360" height="780" fill="#fff3dd"/>')
 group('可延展远景',box(0,0,360,home?451:251,'#badeef','',0,0))
 if(home){
 ;['钞票','好评','星章'].forEach((t,i)=>slot(t,15+113*i,92,104,33,'#fffcf4',false,13))
 slot('店招与飞翼包裹',48,137,264,64,'#f68b6f',false,17)
 slot('阿柴与包裹',73,211,214,173,'#ffdb9c',false,18)
 slot('陈设',7,296,58,88,'#e4d6f5',false,13)
 slot('陈设',295,296,58,88,'#e4d6f5',false,13)
 slot('独立柜台前景',0,390,360,42,'#e6ac77')
 ;['挑战模式','每日无尽','解压模式'].forEach((t,i)=>slot(t,13+i*114,447,106,89,['#f7d56b','#a9d9f2','#abdcbc'][i],true,16))
 slot('开始分拣',46,554,268,66,'#f47758',true,22)
 ;['驿站升级','包裹图鉴','每日任务','每日签到'].forEach((t,i)=>slot(t,8+i*88,640,80,91,'#f6d6b2',true,14))
 }else{
 slot('关卡挂牌',12,49,90,32,'#79cdb3')
 slot('分数 · 连击 · 溢出 · 计时',8,94,285,54,'#fffcf4')
 slot('暂停',302,94,50,54,'#79cdb3',true,16)
 slot('来件与传送带',8,164,344,96,'#b6d4dc',false,17)
 const w=(1040-24)/9
 ;['东区','西区','南区'].forEach((t,i)=>slot(t,20/3+i*(w+4),270,w,296,['#ffd4c5','#cbe7fb','#fbe5a8'][i],true,18))
 slot('角色或秤盘',12,579,164,61,'#f6d6b2')
 slot('陈设或异常箱',184,579,164,61,'#f6d6b2')
 ;['喘息','清仓','帮手'].forEach((t,i)=>slot(t,13+i*114,651,106,82,['#cbe7fb','#ffd4c5','#cdeedc'][i],true,16))
 }
 for(const [,x,y,w,h] of hits)assert(y>=83&&y+h<=749&&w>=48&&h>=48&&x>=0&&x+w<=360)
 group('触摸热区 · 仅示意',hits.map(([,x,y,w,h])=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12" fill="#12624f" fill-opacity=".1" stroke="#12624f" stroke-width="1.5" stroke-dasharray="5 3"/>').join(''),true)
 group('弹层遮挡','<rect width="360" height="780" fill="#201826" opacity=".57"/>',true)
 group('窗口与安全线',box(0,0,360,44,'#e7b5a6','顶部安全区',12,0)+box(0,749,360,31,'#e7b5a6','手势区',12,0))
 group('微信胶囊参考',box(...host.wx,'#334955','微信占位',12,16,'#fff3dd'),true)
 group('抖音胶囊参考',box(...host.dy,'#334955','抖音占位',12,16,'#fff3dd'))
 scenes[page]={blocks,hits}
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="1080" height="2340" viewBox="0 0 360 780" font-family="Noto Sans SC, Microsoft YaHei, sans-serif">\n'+layers.join('\n')+'\n</svg>'
}
async function main(){
 const pic=canvas(756,804),g=pic.getContext('2d')
 rect(g,0,0,756,804,0,'#fffaf1')
 let x=12
 for(const page of ['home','sorting']){
 const svg=documentFor(page)
 disk('templates/'+page+'.svg',svg)
 const image=await loadImage(await sharp(Buffer.from(svg)).resize(1080,2340).png().toBuffer())
 put(g,image,x,12,360,780);x+=372
 }
 save('templates/frames.png',pic)
 json('templates/slots.json',{resolution:[1080,2340],units:'360 × 780 逻辑像素，设计像素乘 3',host,scenes})
}
main().catch(e=>{console.error(e);process.exitCode=1})
