'use strict'
const {im,load,canvas,text,rect}=require('./boards.cjs'),{spawn}=require('node:child_process'),{once}=require('node:events'),path=require('node:path')
const scenes=[
 ['urge',108,'西区催件','铃铛只标西区','南区按原节奏解锁'],
 ['stall',138,'车辆抛锚','双带与急件一起停','恢复后再显示加速'],
 ['group',60,'团购发货','有货才落章','两侧都只加 200 分'],
 ['locked',54,'锁列跳过','原列保留两件','解锁后也不补发'],
 ['wave',93,'停带换波','进入第二波仍停带','加倍单独倒计时'],
 ['brisk',87,'轻快分拣','保留包裹实际速度','收起倒计时和道具'],
]
async function run(){
 await load()
 const encoder=spawn(process.argv[2],[process.argv[3]||path.join(__dirname,'play.mp4')],{stdio:['pipe','inherit','inherit']})
 const end=once(encoder,'exit')
 const g=canvas(1120,960,1),paper='#fbf0d8',jade='#114e40',gold='#ffdc85',coral='#ac3b23',cx=960
 for(const [index,[k,frames,label,hint,hint2]] of scenes.entries()){
  for(let i=0;i<frames;i++){
   const s=Time39.read(k,i*1000/30)
   rect(g,0,0,1120,960,paper);rect(g,0,0,1120,73,jade)
   for(const low of [false,true]){
    const x=low?412:14
    text(g,low?'低动效':'普通',x+195,37,25,paper)
    g.save();g.translate(x,92);Day39.render(g,im,'390x845',s,low);g.restore()
   }
   text(g,'驿站不慌   /   B39',cx,37,20,gold)
   text(g,'0'+(index+1)+'    /    06',cx,159,19,coral)
   text(g,label,cx,220,38,jade)
   text(g,B39.samples[k].name,cx,275,19,jade)
   rect(g,831,333,258,213,'#fff9eb',18)
   text(g,s.status+(s.stop?'  '+s.stop+'s':''),cx,387,32,coral)
   text(g,k==='wave'?'第 '+s.wave+' 波   ·   加倍 '+s.flow+'s':k==='urge'?['西区','南区'].map((v,j)=>v+(s.step.locks[j+1]?'锁定':'解锁')).join('  '):k==='stall'?'急件剩余  '+s.items[0].ttl+'s':k==='brisk'?'不计时  ·  不会失败':'美妆列  '+s.step.counts[0]+' 件',cx,449,19,jade,246)
   text(g,'得分   '+s.score,cx,496,22,jade)
   text(g,hint,cx,635,23,jade);text(g,hint2,cx,679,23,jade)
   text(g,'原速   ·   同步回放',cx,835,18,jade)
   rect(g,838,887,244,7,'#e2c9a5',3);rect(g,838,887,244*(i+1)/frames,7,coral,3)
   if(!encoder.stdin.write(Buffer.from(g.canvas.data())))await once(encoder.stdin,'drain')
  }
 }
 encoder.stdin.end()
 if((await end)[0]!==0)throw Error('编码失败')
}
run().catch(e=>{console.error(e);process.exit(1)})
