'use strict'
// Regression probes run against the actual painters and the baked review pages.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {folder}=require('../alignment/measure.cjs')
const b=folder('B04'),first=require(path.join(b,'source/render.cjs'))
const pressure=require(path.join(b,'pressure/source/render.cjs')),seal=require(path.join(b,'seal/proof.cjs'))
const actor=require(path.join(b,'actor/shift.js')),ticket=require(path.join(b,'reward/ticket.js'))
const pack=require(path.join(b,'seal/pack.js'))
function probe(o,im){
 const g=first.createCanvas(o.W,o.H).getContext('2d'),words=[],draws=[]
 const fill=g.fillText.bind(g),draw=g.drawImage.bind(g)
 g.fillText=(w,...rest)=>{words.push({word:String(w),size:+g.font.match(/([\d.]+)px/)[1]});fill(w,...rest)}
 g.drawImage=(image,...rest)=>{if(image===im.seal_handle)draws.push('handle');if(image===im.ticketImprint)draws.push('mark');draw(image,...rest)}
 return {g,draws,words}
}
function scoreFrame(o,t,low){
 const {g,words,draws}=probe(o,first.im),m=first.fx.snapshot(o,'many',t,low)
 const stats=first.fx.render(g,first.im,m,t,low)
 assert.equal(stats.points,2465)
 assert.deepEqual(words.filter(v=>v.word.startsWith('+')).map(v=>v.word),['+905'])
 const size=words.find(v=>v.word==='2465').size
 return {size,handles:draws.filter(x=>x==='handle').length,particles:stats.particles}
}
function grades(i){
 const s=seal.sample(i,2),frame=opt=>seal.frame(s,368,opt).toBuffer('image/png')
 const [one,two,three,four,five]=[1,2,3,4,5].map(chain=>frame({chain}))
 assert(!one.equals(two)&&two.equals(three)&&!three.equals(four)&&four.equals(five))
 assert(four.equals(frame({strong:true})))
 const counts=[{chain:1},{chain:2},{chain:4},{strong:true,budget:6},{lead:false},{reduced:true,ms:32}].map(opt=>
   pack.draw(first.createCanvas(440,940).getContext('2d'),seal.assets,{...s.opt,ms:368,...opt}))
 assert.deepEqual(counts,[8,8,14,6,0,0])
 return counts
}
function contact(reduced){
 const impact=reduced?32:300
 for(const ms of [impact-1,impact]){
  const {g,draws}=probe({W:104,H:65},first.im)
  ticket.draw(g,first.im,{x:0,y:0,w:104,h:65,packed:true,points:160,ms,reduced})
  assert.equal(draws.includes('mark'),ms===impact)
 }
 const sample=(ms,again=false)=>actor.sample({ms,again,reduced}).tap
 assert(sample(impact)>sample(impact-1))
 assert.equal(sample(impact,true),0)
 return impact
}
function checkSize(o,i){
 const hit=scoreFrame(o,1140,false),late=scoreFrame(o,1340,false),low=scoreFrame(o,1140,true)
 assert(hit.size>late.size&&hit.size>scoreFrame(o,1120,false).size&&hit.size>scoreFrame(o,1170,false).size)
 assert.equal(hit.handles,1);assert.equal(low.handles,0);assert.equal(low.particles,0)
 assert.equal(low.size,scoreFrame(o,1340,true).size)
 const six=pressure.layouts.six[i],q=pressure.tracks.peak
 // Add one more placement to the same column 100 ms later, while the first +15 is still active.
 const overwrite={...q,motions:[],events:[q.events[0],{...q.events[0],t:980,row:3,points:42},...q.events.slice(1)],
   frames:q.frames.map(f=>({...f,counts:f.counts.map((n,z)=>z===2&&f.t>=980?n+1:n)}))}
 const {g,words}=probe(six,pressure.im)
 pressure.fx.render(g,pressure.im,six,overwrite,1080)
 const visible=words.map(v=>v.word).filter(v=>v.startsWith('+'))
 assert.deepEqual(visible,['+42'])
 const {main,tickets,particles,ticketSum}=pressure.frame(six,'rush',1510).stats
 assert.deepEqual([main,tickets,particles,ticketSum],[1,1,6,8160])
 return {id:o.id,hit,late,low,visible,rush:{main,tickets,particles,ticketSum},counts:grades(i)}
}
function pages(){
 const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r','').trim()
 const modules=['reward/ticket.js','seal/pack.js','actor/shift.js'].map(f=>read(path.join(b,f)))
 const results={}
 for(const [batch,dirs] of Object.entries({B04:['','pressure'],B05:['','special','stations','lessons','dispatch'],B06:['','fresh/market','night','mega','modes']})){
  for(const dir of dirs){
   const file=path.join(folder(batch),dir,'index.html'),html=read(file)
   const required=dir==='stations'?1:batch==='B06'&&dir?2:3
   for(const code of modules.slice(0,required))assert(html.includes(code),file)
   results[[batch,dir].filter(Boolean).join('/')]=required
  }
 }
 return results
}
async function main(){
 await first.load();await pressure.load();await seal.setup()
 const result={contactMs:[contact(false),contact(true)],windows:first.layouts.map(checkSize),embeddedScripts:pages()}
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(result,null,2)+'\n')
 console.log('contact',result.contactMs,'windows',result.windows.length,'pages',Object.keys(result.embeddedScripts).length)
}
main().catch(e=>{console.error(e);process.exitCode=1})
