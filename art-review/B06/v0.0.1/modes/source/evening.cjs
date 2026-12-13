'use strict'
// Daily festival lighting applied to the matching B06a or B06b window.
// The caller paints the belt, parcels, devices and instrument panel afterwards.
const afternoon=require('../../afternoon/scene.cjs')
const {bench}=require('./base.cjs')

function windowWash(g,x,top,w,bottom,stops){
 const tint=g.createLinearGradient(0,top,0,bottom)
 for(const [at,color] of stops)tint.addColorStop(at,color)
 g.fillStyle=tint;g.fillRect(x,top,w,bottom-top)
}
function lamp(g,x,y,r,light,falloff){
 const glow=g.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,light);glow.addColorStop(.28,falloff);glow.addColorStop(1,'#ffc88100')
 g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r)
}
// Paint behind the mullions. The stock, leaves and canopy receive shop light,
// even where their silhouettes overlap the glass on a short phone.
const festival={
 transom(g,{W,s},a,b){
  windowWash(g,0,a,W,b,[[0,'#1b2356'],[.58,'#403d79fa'],[1,'#b8767ed6']])
  const x=.808*W,y=.66*b,r=Math.min(10*s,b*.158)
  lamp(g,x,y,r*2.4,'#ffdc8e66','#ffcd7936')
  g.save();g.translate(x,y);g.scale(r,r)
  g.fillStyle='#ffe7a8';g.beginPath();g.arc(0,0,1,.2,4.37)
  g.bezierCurveTo(-.61,-.17,.33,.72,1,.17);g.fill();g.restore()
  g.fillStyle='#fff0cb'
  for(const [u,v,d]of [[.15,.35,1],[.25,.32,2.1],[.273,.64,1.1],[.47,.19,1],[.61,.29,1.3],[.75,.57,1.3],[.907,.62,2.1],[.93,.8,1]]){
   g.beginPath()
   for(let i=0;i<8;i++){
    const angle=i*Math.PI/4,rad=d*s*(i%2?.33:1)
    g.lineTo(u*W+rad*Math.cos(angle),v*b+rad*Math.sin(angle))
   }
   g.closePath();g.fill()
  }
 },
 street(g,{W,s},a,b){
  windowWash(g,0,a,W,b,[[0,'#222958dc'],[.55,'#433767b0'],[1,'#824a5f7a']])
  // Distant shop lights stay low contrast and above the belt.
  for(const x of [.135,.31,.51,.565,.88])lamp(g,x*W,a+.33*(b-a),8*s,'#ffde998c','#ffc37e38')
 }
}
const blueHour={
 transom(g,{W,s},a,b){
  windowWash(g,0,a,W,b,[[0,'#0b2054fa'],[.72,'#1a3769be'],[1,'#26446785']])
  for(const [u,v]of [[.26,.61],[.393,.44],[.645,.59],[.815,.53],[.904,.65]]){
   lamp(g,W*u,b*v,8*s,'#fff4b4','#ffd28d70')
  }
 },
 street(g,{W},a,b){
  windowWash(g,0,a,W,b,[[0,'#1b326ddf'],[.62,'#2b5269a5'],[1,'#35365a86']])
 }
}
function draw(g,o){
 const {wood,courtyard,awning,stock}=afternoon.layers
 g.save()
 wood(g,o,festival);courtyard(g,o,festival)
 awning(g,o);stock(g,o)
 g.restore()
}
function market(g,o){
 const frames=require('../../fresh/market/source/window.cjs').layers
 g.save()
 frames.木柜(g,o);frames.社区街道(g,o,blueHour)
 frames.配送窗(g,o,blueHour)
 frames.薄荷篷(g,o);frames.花束与保温箱(g,o)
 g.restore()
}
module.exports={draw,market}
