'use strict'
const path=require('node:path'),fs=require('node:fs'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const file=f=>path.resolve(__dirname,f),save=(f,b)=>fs.writeFileSync(file(f),b)
const json=(name,d)=>save(name+'.json',JSON.stringify(d,null,2)+'\n')
const modules=['../opening/gallery.js','../opening/painters.js','../opening/opening.js','../b12/rhythm.js','../b12/return.js','../b15/fixtures.js','../b15/motion.js','../b15/draw.js','../b16/home.js','../b16/parts.js','../b16/clay.js','../b16/studio.js',
 ...['B06/v0.0.1/source/sign','B07/v0.0.1/levels/source/scene','B07/v0.0.1/dialogs/source/scene','B07/v0.0.1/results/actor/pose','B07/v0.0.1/results/source/motion','B07/v0.0.1/results/source/rewards','B07/v0.0.1/results/source/sheet','B08/v0.0.1/station/source/chrome','B08/v0.0.1/station/source/desk','B08/v0.0.1/catalog/source/scene'].map(p=>'../../../../'+p+'.js'),
 '../b07/draw.js','../b07/candidate.js','../b07/gallery.js','../b08/draw.js','../b08/gallery.js','typeface.js','pages.js','ui.js','counter.js','sheets.js','paint.js','actions.js']
if(!GlobalFonts.registerFromPath(file('yizhan-round.ttf'),'Yizhan Round'))throw Error('Missing Yizhan Round')
for(const p of modules){
 const u=require(file(p))
 if(p.includes('dialogs/source/scene'))globalThis.DialogFX=u
 if(p.includes('catalog/source/scene'))globalThis.CatalogFX=u
 if(p==='../b07/draw.js')globalThis.B07Draw=u
 if(p==='../b07/candidate.js')globalThis.B07Candidate=u
 if(p==='../b08/draw.js')globalThis.StationLayers=u
}
const load=(id,i=0,u)=>Routes17.load(id,i,p=>loadImage(file(p)),createCanvas,u)
function render(v,old=false,scale=2){
 const c=createCanvas(v.o.W*scale,v.o.H*scale),g=c.getContext('2d')
 g.scale(scale,scale);UI17.paint(g,v,old);return c
}
module.exports={file,save,json,modules,createCanvas,load,render}
