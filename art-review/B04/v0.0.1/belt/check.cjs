'use strict'
const {setup,section,images,write}=require('./proof.cjs')
const {createCanvas}=require('@napi-rs/canvas')
const assert=require('node:assert/strict')
const fx=require('./belt.js')
const scale=3
function check(s){
 const {o,y,height}=s,w=o.W*scale,h=height*scale
 const surface=createCanvas(w,h),g=surface.getContext('2d')
 const slice=(travel,state={})=>{
   g.clearRect(0,0,w,h)
   g.save();g.scale(scale,scale);g.translate(0,-y)
   fx.draw(g,images,{o,t:0,travel,...state})
   g.restore()
   return Buffer.from(surface.data())
 }
 function differs(a,b,x,y0,x2,y2){
   const left=Math.floor(x*scale),right=Math.ceil(x2*scale)
   let delta=0
   for(let j=Math.floor((y0-y)*scale);j<Math.ceil((y2-y)*scale);j++){
     for(let k=left;k<right;k++){
       const q=(j*w+k)*4
       if(Math.abs(a[q]-b[q])+Math.abs(a[q+3]-b[q+3])>2)delta++
     }
   }
   return delta
 }
 const initial=slice(0),p=fx.lanePose(o,o.lanes[0],0)
 const advanced=slice(3),loop=slice(p.pitch),paused=slice(3,{stopped:true,t:340})
 const pauseLater=slice(3,{stopped:true,t:4340,boost:true,boostAge:4300})
 assert.ok(paused.equals(pauseLater),'stopped image moved')
 assert.ok(!paused.equals(initial)&&!paused.equals(advanced),'missing stop indicator')
 assert.ok(advanced.equals(slice(3,{t:4350})),'clock affected belt phase')
 const boost=slice(3,{boost:true,boostAge:400})
 const warning=slice(3,{alarm:true,warningAge:200})
 const riskBoost=slice(3,{alarm:true,warningAge:200,boost:true,boostAge:400})
 const leak=slice(3,{leakAge:77,leakLane:o.lanes.length-1})
 assert.ok(slice(3,{clearAge:0}).equals(warning))
 assert.ok(slice(3,{clearAge:180}).equals(advanced))
 assert.ok(slice(3,{warningAge:0,alarm:true}).equals(advanced))
 assert.ok(slice(3,{warningAge:160,alarm:true}).equals(warning))
 assert.ok(slice(3,{leakAge:360}).equals(advanced))
 assert.ok(slice(3,{reduced:true,boost:true,boostAge:1,alarm:true,warningAge:1}).equals(slice(3,{reduced:true,boost:true,boostAge:900,alarm:true,warningAge:900})))
 assert.ok(slice(3,{reduced:true,clearAge:0}).equals(advanced))
 const lanes=[]
 for(const [i,l] of o.lanes.entries()){
   const {h:bh,y:a,left,right,cy,angle}=fx.lanePose(o,l,3)
   const b=a+bh
   const strip=(u,v)=>differs(u,v,60,a+bh*.19,o.W-60,a+bh*.42)
   assert.ok(angle<0&&angle>-Math.PI,'rotation should drive the tread to the left')
   for(const cx of [left,right]){
     const turn=(a,b)=>differs(a,b,cx-bh*.195,cy-bh*.195,cx+bh*.195,cy+bh*.195)
     assert.ok(turn(initial,advanced)>2)
     assert.equal(turn(advanced,paused),0)
   }
   assert.ok(strip(initial,advanced)>80)
   assert.equal(strip(initial,loop),0,'texture jump at period')
   assert.equal(strip(advanced,paused),0)
   // Physical movement test. Correct shift must be a better match than either
   // unshifted pixels or equal travel in the opposite direction.
   const compare=dx=>{
     let sum=0
     for(let j=Math.round((a-y+bh*.23)*scale);j<Math.round((a-y+bh*.395)*scale);j++){
       for(let k=90*scale;k<(o.W-90)*scale;k++){
         const q=(j*w+k)*4
         assert.ok(advanced[q+3]>=252,'gap in opaque tread')
         sum+=Math.abs(advanced[q]-initial[q+dx*4])
       }
     }
     return sum
   }
   const same=compare(0),forward=compare(3*scale),wrong=compare(-3*scale)
   assert.ok(forward<same*.08&&forward<wrong*.08,'travelling in the wrong direction')
   const entry=(u,v)=>differs(u,v,o.W-2*bh,a,o.W,b)
   const exit=(u,v)=>differs(u,v,0,a,2*bh,b)
   assert.ok(exit(advanced,warning)>20&&entry(advanced,boost)>20)
   assert.equal(entry(riskBoost,boost),0);assert.equal(exit(riskBoost,warning),0)
   assert.equal(exit(advanced,leak)>0,i===o.lanes.length-1)
   lanes.push({shiftResidual:forward,unshifted:same,oppositeShift:wrong})
 }
 return {layout:o.id,level:o.level,lanes}
}
async function main(){
 await setup()
 const tests=[]
 for(let i=0;i<4;i++)for(const twin of [false,true])tests.push(check(section(i,twin)))
 write('checks.json',JSON.stringify({density:scale,tests},null,2)+'\n')
 console.log('Band motion, pause, alarm and resume OK',tests.length,'sizes/levels',tests.flatMap(t=>t.lanes).length,'lanes')
}
main().catch(e=>{console.error(e);process.exitCode=1})
