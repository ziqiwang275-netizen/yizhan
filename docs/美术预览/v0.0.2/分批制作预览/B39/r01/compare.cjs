'use strict'
// 在同一条事件记录上复用 B38 的顶部绘制步骤。仅比较提示层，不替换 B38 文件。
const fs=require('node:fs'),Module=require('node:module'),path=require('node:path')
const {load,im,canvas,text,rect,save}=require('./boards.cjs')
const file=require.resolve('../../B38/r01/build.cjs'),m=new Module(file,module)
m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file))
const src=fs.readFileSync(file,'utf8').split('function mock(')[0]
m._compile(src.replace('tmp._compile(src,file)',`
src+="\\nmodule.exports.head=(a,win)=>{setup(win);current=a;page='B38';const c=begin(win.W,win.H,2);after(a);return c}"
tmp._compile(src,file)`)+'\nmodule.exports={stage,badges}',file)
const {stage,badges}=m.exports
async function run(){
 await load();await stage.prepare()
 const id='390x845',win=stage.windows.find(w=>w.id===id),jade='#114e40',paper='#fbf0d8'
 const g=canvas(1230,1002)
 rect(g,0,0,1230,1002,paper);rect(g,0,0,1230,90,jade)
 text(g,'驿站不慌   /   催件与抛锚',615,30,28,paper)
 text(g,'B39   ·   同一关卡、时点和包裹位置，比较提示层',615,65,18,'#ffdc85')
 for(const [j,k] of ['urge','stall'].entries()){
  const a=B39.samples[k],s=Time39.read(k,a.focus)
  badges[a.theme]=im['badge'+a.theme]
  const prior=stage.head({...a,limit:3,score:s.score,clock:s.clock,stop:s.stop,flow:s.flow,combo:0,chain:0,over:s.over,urgent:s.van?[1]:[],room:a.theme},win)
  for(let i=0;i<2;i++){
   const x=15+302*(2*j+i),q=canvas(390,845)
   Day39.render(q,im,id,s,false,null,i?null:prior)
   text(g,['B38  ·  双列锁定','B39  ·  西区催件','B38  ·  停带','B39  ·  小车抛锚'][2*j+i],x+146,119,19,jade)
   g.drawImage(q.canvas,x,145,292,633)
   g.drawImage(q.canvas,14,102,530,212,x,795,292,117)
   text(g,['两列都可手动加固','铃铛标出提速列','停带与急件冻结','小车交代停带原因'][2*j+i],x+146,952,18,jade)
  }
 }
 save('compare',g)
}
run()
