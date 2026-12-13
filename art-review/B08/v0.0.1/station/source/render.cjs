'use strict'
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const {out,src}=require('./build.cjs')
const A=require('./desk.js'),C=require('./chrome.js'),D=require('./data.json'),layouts=require('./layouts.json')
const im={},raw={},sharp=require('sharp')
async function load(){
 const badge='../../../../B06/v0.0.1/modes/badges/mobile/'+D.sortTheme+'.png'
 for(const [k,file]of Object.entries({...A.files,badge})){
  const bytes=fs.readFileSync(path.resolve(__dirname,file))
  raw[k]='data:image/'+(file.endsWith('.webp')?'webp':'png')+';base64,'+bytes.toString('base64')
  im[k]=await loadImage(bytes)
 }
 // B07 shares this transom, not the board underneath it. Embed just the 2x
 // strip through the sill so the daily date cannot change the space for rows.
 for(const o of layouts){
  const k='dailyWindow'+o.id
  const plate=path.resolve(__dirname,'../../../../B07/v0.0.1/levels/plates/'+D.sortTheme+'_'+o.id+'.webp')
  const bytes=await sharp(plate).extract({left:0,top:0,width:o.W*2,height:(o.inset+43)*2}).webp({lossless:true}).toBuffer()
  raw[k]='data:image/webp;base64,'+bytes.toString('base64')
  im[k]=await loadImage(bytes)
 }
}
function frame(o,id,state,view={}){
 const c=createCanvas(o.W,o.H),g=c.getContext('2d')
 A.draw(g,im,o,D,state||A.init(D,id),view)
 return c
}
const boards=['upgrades','tasks','checkin','dailyBoard']
function sheet(name,pairs,title,labels){
 const gap=20,canvases=pairs.map(([id,n])=>frame(layouts[n],id))
 const W=canvases.reduce((n,c)=>n+c.width+gap,gap),H=Math.max(...canvases.map(c=>c.height))+120
 const c=createCanvas(W,H),g=c.getContext('2d')
 g.fillStyle='#113d39';g.fillRect(0,0,W,H)
 C.text(g,title,20,32,25,W-55,'#fff2cb','left',800)
 let x=gap
 canvases.forEach((p,i)=>{
  const [id,n]=pairs[i]
  C.text(g,labels?.[i]||A.scenes[id]+'   '+p.width+' × '+p.height,x,75,17,p.width,'#b4e9d7','left')
  g.drawImage(p,x,98);x+=p.width+gap
 })
 out('proofs/'+name+'.png',c.toBuffer('image/png'))
}
function proofs(){
 sheet('overview',boards.map(id=>[id,1]),'驿站不慌   /   经营手册     B08',boards.map(id=>A.labels[id]))
 for(const id of boards)sheet(id,layouts.map((_,i)=>[id,i]),'驿站不慌   /   '+A.labels[id]+'     B08')
 sheet('board-states',['unplayed','outside','dailyBoard','first'].map(id=>[id,0]),'每日爆单榜   /   同一种子，四种今日记录')
 sheet('cases',['start','poor','full','seventh'].map(id=>[id,0]),'经营手册   /   初始、余额不足、满级和第七日')
}
function html(){
 const text=name=>fs.readFileSync(path.resolve(__dirname,name),'utf8')
 const b04='../../../../B04/v0.0.1/buttons/source/'
 const code=[b04+'motion.js',b04+'playback.js','chrome.js','desk.js','viewer.js'].map(text).join('\n;\n')
 const index=text('page.html').replace('__SOURCE__',()=>JSON.stringify({D,layouts,raw})).replace('__VIEWER__',()=>code)
 out('index.html',index)
}
module.exports={A,C,D,layouts,im,load,frame,proofs,html}
if(require.main===module)load().then(()=>{
 if(process.argv[2]!=='html')proofs()
 if(process.argv[2]!=='proofs')html()
}).catch(e=>{console.error(e);process.exitCode=1})

