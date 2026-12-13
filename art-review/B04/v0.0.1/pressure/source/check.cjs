'use strict'
// Render complete 1x frames. Listen to native draw commands *and* inspect final
// pixels so correct game state alone cannot pass the visual checks.
const assert=require('node:assert/strict')
const {load,frame,layouts,tracks,im,createCanvas,out}=require('./render.cjs')
const extra={
  rush:[849,850,1209,1210,1310,1410,1470,1485,1510,1560,1650,1720,1830,1900,2030,2169,2170],
  stop:[899,900,3100,6400,6899,6900,10899,10900,11500],
  loss:[729,730,1579,1580,1920,2999,3000,3390,8999,9000],
  peak:[1399,1400,1940],wave:[1499,1500,1620,1890],
  flow:[999,1000,1400,6540,6840,7160,7999,8000]
}
const report={density:1,frames:0,composites:0,peakParticles:0,peakTickets:0,peakStamps:0,results:[]}
function canvasFor(o){
  const c=createCanvas(o.W,o.H),ctx=c.getContext('2d')
  const commands={strings:[],handles:0,arrows:0}
  const proxy=new Proxy(ctx,{
    get(raw,k){
      if(k==='fillText')return (...args)=>{commands.strings.push(String(args[0]));return raw.fillText(...args)}
      if(k==='drawImage')return (...args)=>{
        if(args[0]===im.seal_handle)commands.handles++
        for(const key of ['rushLeft','rushRight','rushBolt'])if(args[0]===im[key])commands.lid[key]++
        if(args[0]===im.beltArrow&&raw.globalAlpha>.05)commands.arrows++
        return raw.drawImage(...args)
      }
      const value=raw[k]
      return typeof value==='function'?value.bind(raw):value
    },
    set(raw,k,v){raw[k]=v;return true}
  })
  function render(id,t,low){
    commands.strings=[];commands.handles=0;commands.arrows=0;commands.lid={rushLeft:0,rushRight:0,rushBolt:0}
    ctx.clearRect(0,0,o.W,o.H)
    const {s,stats}=frame(o,id,t,low,1,{getContext:()=>proxy})
    return {s,stats,...commands,text:commands.strings.join('').replaceAll(' ','')}
  }
  const pixels=(x,y,w,h)=>ctx.getImageData(Math.round(x),Math.round(y),Math.round(w),Math.round(h)).data
  return {render,pixels}
}
function colors(data,kind){
  let hits=0
  for(let p=0;p<data.length;p+=4){
    const r=data[p],g=data[p+1],b=data[p+2]
    if(kind==='green'&&g-r>38&&g-b>4&&r<65&&g<145)hits++
    if(kind==='red'&&r>=140&&r<178&&g<56&&b<50&&Math.abs(g-b)<16)hits++
    if(kind==='clear'&&data[p+3]<255)hits++
  }
  return hits
}
function run(o,id,low){
  const track=tracks[id],{render,pixels}=canvasFor(o)
  const row={id,screen:o.id,reduced:low,frames:0,particles:0,tickets:0,main:0}
  if(id==='rush')row.contact=[]
  const times=[...new Set([0,...track.marks.map(r=>r[0]),...extra[id],track.duration])].sort((a,b)=>a-b)
  let frozen,fold,paused
  for(const t of times){
    const tag=[id,o.id,low?'low':'normal',t].join(' / ')
    const {s,stats,text,strings,handles,arrows,lid}=render(id,t,low)
    const ok=x=>assert(x,tag)
    const eq=(a,b)=>assert.deepEqual(a,b,tag)
    eq(stats.danger,s.alarm);eq(stats.flow,s.flow)
    eq(stats.held?.id,s.motion?.id)
    if(stats.held)ok(stats.held.x>=0&&stats.held.x<=o.W&&stats.held.y>=o.work&&stats.held.y<o.shelfEnd)
    ok(Number.isInteger(stats.particles)&&stats.particles>=0&&stats.particles<=36)
    ok(stats.tickets>=0&&stats.tickets<=2)
    ok(stats.main<=1&&handles<=1)
    if(low)eq([stats.main,handles,stats.particles],[0,0,0])
    ok(text.includes(String(s.score)))
    if(s.alarm)ok(text.includes(s.failed?'已爆仓':'再漏1件就爆仓'))
    if(s.flow)ok(text.includes('×2'+Math.ceil(s.flowLeft)+'s'))
    const urgent=s.boxes.find(b=>b.urgent!=null)
    const active=s.boxes.filter(b=>b.urgent!=null).length
    eq(Object.values(lid),[active,active,active])
    row.lidSamples=(row.lidSamples||0)+active
    // The package's own number is a single label, unlike the timer's per-digit text.
    if(urgent)ok(strings.includes(Math.ceil(urgent.urgent)+'s'))
    if(t===track.marks[1][0]){
      eq(colors(pixels(0,0,o.W,o.H),'clear'),0)
      report.composites++
    }
    const button=pixels(o.W-46,o.hud.y+Math.max(48,Math.round(o.hud.h*.61))*.47-11,26,22)
    if(!paused)paused=button
    else eq(button,paused)
    if(id==='rush'){
      if(t<1410)ok(!text.includes('+8160'))
      if(t===1510||t===1560||t===1830){
        const live=t<1830
        eq([s.score,s.chain,s.combo,stats.tickets,stats.ticketSum],[56790,3,14,+live,live?8160:0])
        eq(strings.filter(str=>str==='+8160').length,+live)
        eq(stats.main,+(t===1510&&!low))
        eq(handles,+(live&&!low))
        eq(stats.held.id,105)
        ok(text.includes('10s')&&text.includes('3连包')&&text.includes('×27s'))
        const [x,y]=o.layout.cells[0].at(-1),[rx,,rw]=o.layout.cells[1].at(-1)
        const ticket=pixels(x,y,rx+rw-x,80)
        const green=colors(ticket,'green'),red=colors(ticket,'red')
        if(live)ok(green>30&&red>190)
        else ok(green<12&&red<12)
        row.contact.push({t,score:s.score,activeSign:stats.ticketSum,stamp:stats.main,particles:stats.particles,green,red})
      }
      if(t>=1830)eq(stats.ticketSum,0)
      if(t===2170)eq([s.score,s.counts[5],stats.held],[56850,3,undefined])
    }else if(id==='stop'){
      const lanePixels=pixels(4,o.work,o.W-8,o.sy-o.work)
      if(t===900)frozen=lanePixels
      if(t>900&&t<10900)eq(lanePixels,frozen)
      if(t===11500)assert.notDeepEqual(lanePixels,frozen,tag)
      if(s.stopped)ok(text.includes('停带'+Math.ceil(s.pauseLeft)+'s')&&arrows===0)
      eq(strings.includes('1次'),s.stopped)
      if(t===6400){
        // Two dark pause bars on the blue clay face. Inventory and time are separate labels.
        const [x,y,w,h]=o.dock[0].rect
        const [red,green,blue]=pixels(x+.14*w,y+.5*h,1,1)
        ok(blue-green>12&&green-red>35)
        const line=pixels(x+.5*w,y+.33*h,.22*w,1)
        let bars=0,inside=false
        for(let p=0;p<line.length;p+=4){
          const dark=line[p+1]-line[p]>35&&line[p]<70&&line[p+1]<142
          if(dark&&!inside)bars++
          inside=dark
        }
        eq(bars,2)
        row.breath={bars,face:[red,green,blue],stock:s.inventory,seconds:Math.ceil(s.pauseLeft)}
      }
      if(t>=10900)ok(strings.includes('喘息')&&!text.includes('停带'))
      if(t===6400)ok(text.includes('10s')&&text.includes('狂热×21s')&&text.includes('停带5s'))
      if(t>=6900)ok(!text.includes('狂热'))
    }else if(id==='loss'){
      eq(text.includes('急件超时−50'),t>=1580&&t<3000)
      eq(text.includes('复活后停带'),t>=3000&&t<9000)
      if(t===1579)eq(stats.held.id,102)
      if(t>=1580)ok(!stats.held&&!strings.includes('1s')&&!s.boxes.some(b=>b.id===102))
      if(t===1920||t===3390){
        const red=colors(pixels(o.W/2-68,o.sy+o.rack.h*.36-14,136,28),'red')
        if(t===1920)ok(red>1600)
        else ok(red<100)
      }
      if(t>=3000)ok(!text.includes('爆仓'))
    }else if(id==='peak'){
      if(t===1399)eq(arrows,0)
      if(t===1940)eq(arrows,o.lanes.length)
    }else if(id==='wave'){
      if(t===1499)ok(text.includes('第4波'))
      if(t===1620||t===1890){
        ok(text.includes('02:00')&&arrows===o.lanes.length)
        const tile=pixels(o.W*.37,o.hud.y+Math.round(o.hud.h*.61)+3,o.W*.26,o.hud.h*.34)
        if(t===1620)fold=tile
        else{
          ok(text.includes('第5波'))
          if(low)eq(tile,fold)
          else assert.notDeepEqual(tile,fold,tag)
        }
      }
    }else if(id==='flow'){
      if(t===6840)eq([stats.ticketSum,stats.main],[440,+!low])
      if(t===7999)ok(text.includes('狂热×21s'))
      if(t===8000)ok(!text.includes('狂热'))
    }
    row.frames++
    for(const k of ['particles','tickets','main'])row[k]=Math.max(row[k],stats[k])
  }
  report.frames+=row.frames
  report.peakParticles=Math.max(report.peakParticles,row.particles)
  report.peakTickets=Math.max(report.peakTickets,row.tickets)
  report.peakStamps=Math.max(report.peakStamps,row.main)
  report.results.push(row)
}
async function main(){
  await load()
  for(const id of Object.keys(extra))for(const o of layouts[tracks[id].scene])for(const low of [false,true])run(o,id,low)
  assert.equal(report.results.length,48);assert.equal(report.peakStamps,1)
  out('source/frame-checks.json',JSON.stringify(report,null,2)+'\n')
  console.log({frames:report.frames,sets:report.results.length,composites:report.composites,peakParticles:report.peakParticles,peakStamps:report.peakStamps,peakTickets:report.peakTickets})
}
main().catch(e=>{console.error(e.message,e.stack?.split('\n').find(line=>line.includes('at run')));process.exitCode=1})

