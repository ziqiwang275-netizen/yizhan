'use strict'
const {root,out,parts}=require('./bake.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const path=require('node:path'),fx=require('./scene.js'),layouts=require('./layouts.json'),tracks=require('./tracks.json')
const im={}
async function load(){
 const files=parts()
 for(const o of Object.values(layouts).flat())files[o.key]=path.join(root,'plates',o.key+'.webp')
 for(const [key,file] of Object.entries(files))im[key]=await loadImage(file)
}
function frame(o,id,t,reduced=false,scale=1,c=createCanvas(o.W*scale,o.H*scale)){
 const g=c.getContext('2d')
 g.save();g.scale(scale,scale)
 const {s,stats}=fx.render(g,im,o,tracks[id],t,reduced)
 g.restore();return {c,s,stats}
}
const shots=[['rush',1560],['peak',1940],['wave',1890],['stop',6400],['flow',1400],['loss',1920],['revived',3390],['low',1560]]
function png(n,c){out(n+'.png',c.toBuffer('image/png'))}
async function main(){
 await load()
 for(const [key,t]of shots){
  const id=key==='low'?'rush':key==='revived'?'loss':key
  for(const o of layouts[tracks[id].scene]){
   const {c,stats}=frame(o,id,t,key==='low')
   if(o.W===390)console.log(key,stats.tickets,stats.ticketSum,stats.particles,stats.danger)
   png('screens/'+key+'/'+o.id,c)
  }
 }
}
module.exports={root,frame,im,fx,createCanvas,load,layouts,tracks,shots,png,out}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
