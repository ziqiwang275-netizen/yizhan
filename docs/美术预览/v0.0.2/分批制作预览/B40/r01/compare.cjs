'use strict'
// 三对均从校样绘制器取同一份输入。仅读入 B38 的场景定义，不运行原有文件导出。
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict')
const {load,phone,canvas,text,rect}=require('../../B38/r01/boards.cjs')
const home=require('../../B31/r02/render.cjs'),original=require('../../B31/r01/render.cjs')
const f=require.resolve('../../B38/r01/build.cjs'),part=new Module(f,module)
part.filename=f;part.paths=Module._nodeModulePaths(path.dirname(f))
const input=fs.readFileSync(f,'utf8')
assert(input.includes('async function build()'))
part._compile(input.split('async function build()')[0]+'\nmodule.exports={mock,stage,actor}',f)
const {mock,stage,actor}=part.exports
async function run(){
 await home.prepare();await original.prepare();await load();await stage.prepare()
 const {loadImage}=require('@napi-rs/canvas')
 for(const name of 'tail shirt ear_l ear_r face muzzle paw_l paw_r eye'.split(' ')){
  actor[name]=await loadImage(path.resolve(path.dirname(f),B35.files[name]))
 }
 const id='390x845',win=stage.windows.find(w=>w.id===id),base=home.windows.find(w=>w.id===id)
 const pairs=[[original.render(base,home.byKey.mid),home.render(base,home.byKey.mid)]]
 for(const level of [2,56]){
  const a=mock(level),key='lv'+level,info=B38.cases[key]
  assert.deepEqual(a.cols.map(c=>c.used),info.stock)
  assert.equal(a.n,info.cols);assert.equal(a.double,info.belts===2)
  pairs.push([stage.scene({...a,room:null},win,true,2).c,phone(key,id,0,'still')])
 }
 const width=1716,g=canvas(width,854,1.5),jade='#114e40',paper='#fbf0d8',gold='#ffdc85'
 rect(g,0,0,width,854,paper);rect(g,0,0,width,90,jade)
 text(g,'驿站不慌   /   B40    ·    三屏同条件复核',width/2,31,28,paper)
 text(g,'390 × 845    /    每组左为前稿，右为确认稿    /    离线重绘',width/2,66,17,gold)
 const tabs=['首页   ·   续玩第 56 关','第 2 关   ·   片区分拣','第 56 关   ·   鲜活双带']
 const foot=['核对主键边缘、字重和右侧图标','核对窗景、列牌和柜内亮度','核对六列商品、台面和双设备']
 for(let j=0;j<3;j++){
  const x=18+j*568
  if(j)rect(g,x-12,109,1,719,'#d9c7a6')
  text(g,tabs[j],x+272,127,22,jade)
  for(let i=0;i<2;i++){
   const a=pairs[j][i],left=x+278*i
   assert.equal(a.width,780);assert.equal(a.height,1690)
   text(g,j?i?'B38':'B32':i?'B31 R02':'B31 R01',left+133,161,17,i?jade:'#815736')
   g.drawImage(a,left,184,266,266*845/390)
  }
  text(g,foot[j],x+272,805,19,jade)
 }
 fs.writeFileSync(path.join(__dirname,'compare.png'),g.canvas.toBuffer('image/png'))
}
run().catch(e=>{console.error(e);process.exitCode=1})
