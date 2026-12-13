'use strict'
// Independent expectations on frozen review cases. Read project sources as text
// to flag rules drift. This check never loads core or the production game.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {load,im,frame,layouts,fx,src,out,createCanvas}=require('./render.cjs')
const guide=require('./guide.js')
const report={sourceChecks:0,draws:0,guideFrames:0,chains:0,scenes:[]}
const read=file=>fs.readFileSync(src('../../../../assets/scripts/'+file+'.ts'),'utf8')
function checkSources(){
 const levels=read('core/levels'),game=read('core/game'),view=read('view/GameView'),tuning=read('core/tuning')
 for(const [source,fragments] of [[levels,['BASE_SCORE = 10','PACK_BASE = 100','FAST_PLACE_PROGRESS = 0.38',
   'FAST_PLACE_MULT = 1.25',"tutorial: 'drag', prefill: [{ zone: 0, kinds: ['normal', 'normal'] }]",
   "tutorial: 'pack', prefill: prefillOne(3)",'zones: 2, slotsPerZone: 3, spawnInterval: 1.55',
   'zones: 3, slotsPerZone: 3, spawnInterval: 1.3',"n === 51 ? 'dual_belt'",'n >= 51 ? 2 : 1',
   'n <= 35 ? 4 : n <= 55 ? 5 : 6','n <= 25 ? 4 : n <= 55 ? 5 : 6','prefill: prefillOne(slotsPerZone)',
   'n <= 60 ? lerp(0.83, 0.79, (n - 51) / 9)','lerp(95, 150, t)']],
   [game,['RELEASE_GRACE = 0.2','return 7 * this.spawnInterval','this.spawnedCount === 2',
    "tut === 'dual_belt'","forcedKind = 'normal'","this.rng.int(0, this.level.zones)",
    'this.nextBelt = 1 - this.nextBelt','pkg.progress <= FAST_PLACE_PROGRESS','zone.slots / 3']],
   [view,["tut === 'drag'","tut === 'pack'",'targetZone: pkg.zone',"p.belt === 1 && p.kind === 'normal' && p.progress >= 0.16",
    'targetZone: lowerPkg.zone','d <= ICON / 2 + 48','d <= ICON / 2 + 24','zi !== tutorialStep.targetZone']]]){
   for(const phrase of fragments){assert(source.includes(phrase),'Recheck game source: '+phrase);report.sourceChecks++}
 }
 for(const [lv,score]of [[2,8700],[51,88700]]){
   assert(tuning.replace(/\s/g,'').includes('"'+lv+'":{"targetScore":'+score+','));report.sourceChecks++
 }
}
function alpha(g,x,y,w,h,max,description){
 const l=Math.ceil(x*2),r=Math.floor((x+w)*2),a=Math.ceil(y*2),b=Math.floor((y+h)*2)
 const data=g.getImageData(l,a,r-l,b-a).data
 for(let i=3;i<data.length;i+=4)if(data[i]>max)assert.fail(description+' alpha '+data[i]+' at '+((i-3)/4%(r-l)+l)/2+','+(Math.floor(i/4/(r-l))+a)/2)
}
function overlays(o,id,st){
 const {box,zone,cell,full}=st
 const cv=createCanvas(o.W*2,o.H*2),g=cv.getContext('2d')
 g.scale(2,2)
 for(let t=0;t<1800;t+=60){
   g.clearRect(0,0,o.W,o.H)
   guide.draw(g,im,{o,box,zone,cell,t,held:false,low:false,retry:t>900,packed:full})
   const note=o.id+' '+id+' '+t
   // The tinted shade (alpha 102) may cover untargeted labels. Glove,
   // arrow, and underline must not cover any of these faces.
   for(const [x,y,w,h]of o.layout.heads)alpha(g,x+2,y+2,w-4,h-4,108,note+' header')
   alpha(g,box.x-box.w*.45,box.y-box.h*.44,box.w*.9,box.h*.88,0,note+' label')
   alpha(g,0,0,o.W,o.work,0,note+' HUD')
   alpha(g,0,o.tray+o.trayH,o.W,o.bottom,0,note+' bottom')
   report.guideFrames++
 }
}
function run(){
 checkSources()
 const expected={
  first:[1,2,3,200,1,0,13,false],full:[1,2,3,200,0,0,113,true],
  pack:[2,3,3,8700,0,0,113,true],south:[2,3,3,8700,2,0,13,false],
  lower:[51,5,5,88700,1,1,13,false],upper:[51,5,5,88700,3,0,23,false]}
 for(const [id,[level,cols,rows,goal,zone,lane,total,pack]] of Object.entries(expected)){
  for(const o of layouts[fx.family(id)]){
   const {land,start,duration}=fx.timing(id),twin=o.twin,upper=id==='upper'
   const {targets,cells}=o.layout
   assert.deepEqual([o.hud.level,o.rack.cols,o.rack.rows,o.hud.goal],[level,cols,rows,goal])
   assert.deepEqual(o.rack.counts,[rows-1,...Array(cols-1).fill(0)])
   assert.equal(o.lanes.length,twin?2:1)
   const c=createCanvas(o.W,o.H),g=c.getContext('2d')
   const draw=(t,low=false,live={})=>{report.draws++;return frame(o,id,t,low,1,c,live)}
   const st=draw(0)
   assert.deepEqual([st.zone,st.box.lane,st.full,st.guide],[zone,lane,pack,!upper])
   assert(st.box.progress>=.16&&st.box.progress<(upper?.42:.17))
   assert(st.box.y-st.box.h/2>=o.work)
   assert.equal(st.visible.filter(p=>p.lane===0).length,2)
   assert.equal(st.visible.filter(p=>p.lane===1).length,id==='lower'?1:0)
   for(const [j,column]of cells.entries()){
    for(const [x,y,w,h]of column)assert.equal(fx.at(o,{x:x+w/2,y:y+h/2}),j)
    const [x,y,w,h]=targets[j]
    assert.equal(fx.at(o,{x:x+w/2,y:y+h+.5}),-1)
    if(j<cols-1)assert.equal(fx.at(o,{x:(x+w+targets[j+1][0])/2,y:y+h/2}),-1)
   }
   assert.equal(st.pause[2],48);assert.equal(st.pause[3],48)
   for(const capsule of [o.wx,o.dy])assert(capsule[1]+capsule[3]<=st.pause[1])
   if(!upper){
    const label=guide.prompt(o,zone,false,pack)
    assert.equal(label.includes('发货'),pack);assert(label.includes(o.rack.labels[zone]))
    assert(!guide.prompt(o,zone,true,pack).includes('发货'))
    overlays(o,id,st)
   }
   const twinEnd=twin&&!upper
   for(const low of [false,true]){
    for(const t of [0,start-1,start,990,1170,1400,land-1,land,land+70,land+150,land+300,land+620,duration]){
     const s=draw(t,low)
     assert.equal(s.after,t>=land)
     assert.equal(s.guide,!upper&&t<land)
     assert.equal(!!s.held,t>=start&&t<land)
     assert.equal(s.packed,pack&&t>=land)
     assert.equal(s.score,t<land?(upper?13:0):total)
     assert.equal(s.combo,(upper?1:0)+(t>=land?1:0))
     if(s.held){
      assert(Math.abs(s.held.angle)<=Math.PI/45)
      if(low)assert.equal(Math.abs(s.held.angle),0)
     }
     assert(Math.abs(st.seconds-s.seconds-Math.max(0,t-land)*.001)<1e-8)
    }
    if(twinEnd){
     const v=frame(o,'upper',0,low).c
     const bytes=cv=>Buffer.from(cv.getContext('2d').getImageData(0,0,o.W,o.H).data)
     assert.equal(Buffer.compare(bytes(c),bytes(v)),0,'lower completion should equal upper practice opening')
     report.chains++
    }
    if(upper){
     const grace=draw(0,low,{interactive:true,grace:true})
     assert(grace.fast)
     assert(grace.visible[1].x-grace.box.x>grace.box.w)
     assert.equal(draw(land,low,{grace:true}).score,26)
     assert.equal(draw(land,low,{broken:true}).combo,1)
    }
   }
   report.scenes.push({id,screen:o.id,level,zone,lane,pack,total,openingSeconds:+st.seconds.toFixed(3)})
  }
 }
 out('checks/frames.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.scenes.length,'scenes,',report.draws,'frames,',report.guideFrames,'guides,',report.chains,'direct cuts')
}
load().then(run).catch(e=>{console.error(e);process.exitCode=1})
