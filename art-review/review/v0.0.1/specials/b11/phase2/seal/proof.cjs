'use strict'
const {script,source,original}=require('./bundle.cjs')
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs')
const {createCanvas}=require('@napi-rs/canvas')
const {label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {setup,sample,assets}=require(path.join(original,'proof.cjs'))
const engine=src=>{const ctx={};vm.runInNewContext(src,ctx);return ctx.PackFX}
const old=engine(source),fx=engine(script)
function detail(g,s,api,time,x,y,width,height,zoom,opts){
 const {cells}=s.opt,[l,t,w,h]=cells[0]
 const x0=l+w/2-width/zoom/2,y0=t+h+5-height/zoom
 g.save();g.beginPath();g.rect(x,y,width,height);g.clip();g.translate(x,y);g.scale(zoom,zoom);g.translate(-x0,-y0)
 g.drawImage(s.plate,0,0,s.cfg.W,s.cfg.H)
 api.draw(g,assets,{...s.opt,ms:time,...opts})
 g.restore()
}
function make(w,h){const c=createCanvas(w,h),g=c.getContext('2d');g.fillStyle='#113930';g.fillRect(0,0,w,h);return {c,g}}
const word=(g,s,x,y,n=16,color='#fafbed',anchor='left')=>label(g,s,x,y,n,'heading',color,anchor)
const mint='#a7e1c9',amber='#ffda79'
function save(name,c){fs.writeFileSync(path.join(__dirname,name+'.png'),c.toBuffer('image/png'))}
function comparison(){
 const s=sample(1),{c,g}=make(1200,814)
 word(g,'发货   /   拉带到露印',20,28,23)
 word(g,'第 2 关   ·   同一时刻对照',1180,28,17,mint,'right')
 for(const [j,api]of [old,fx].entries()){
  const y=68+j*361
  word(g,j?'本轮    /    B11':'原校样    /    B04',20,y,17,mint)
  for(const [i,[t,txt]]of [[218,'拉带'],[250,'卷边'],[274,'蓄势'],[292,'下压'],[300,'落章'],[357,'提起'],[409,'露印']].entries()){
   const x=19+167*i
   detail(g,s,api,t,x,y+19,159,277,1.6,{chain:3})
   const color=t===300?amber:'#fff9e8'
   word(g,txt,x,y+319,17,color);word(g,t+' ms',x+157,y+319,15,mint,'right')
  }
 }
 save('contact',c)
}
function sizes(){
 const {c,g}=make(1080,831)
 word(g,'落章与释放   /   手机原大局部',20,27,22)
 word(g,'B11    ·    360 / 390 / 430 / 360',1060,27,15,mint,'right')
 for(let k=0;k<4;k++){
  const s=sample(k),tight=sample(k,56,2),y=90+185*k
  word(g,s.cfg.W+' × '+s.cfg.H,20,y+51,17)
  for(const [i,[t,txt,opt]]of [[222,'拉带'],[300,'主章'],[374,'二连',{chain:2}],[388,'四连',{chain:4}],[300,'同组次列',{lead:false}],[32,'低动效',{reduced:true}],[300,'双带',{chain:3,budget:6}]].entries()){
   const x=149+130*i
   if(!k)word(g,txt,x+61,65,15,mint,'center')
   detail(g,i===6?tight:s,fx,t,x,y,122,165,1,opt)
  }
 }
 save('sizes',c)
}
if(require.main===module)setup().then(()=>{comparison();sizes()}).catch(e=>{console.error(e);process.exitCode=1})
module.exports={old,fx,setup,sample,assets}
