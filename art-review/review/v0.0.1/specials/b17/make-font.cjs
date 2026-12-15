'use strict'
// Author a self-contained review subset from a local OFL master. No font installation.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict')
const {GlobalFonts,createCanvas,SvgExportFlag}=require('@napi-rs/canvas')
const dir=__dirname,read=p=>fs.readFileSync(path.join(dir,p),'utf8')
const expanded=process.argv.includes('--b22')
const save=(p,b)=>fs.writeFileSync(path.join(dir,expanded?'../b22':'',p),b)
const master=process.env.B17_MASTER||'C:/Windows/Fonts/Noto Sans SC Bold (TrueType).otf'
assert(GlobalFonts.registerFromPath(master,'StationMaster'))
const copyright='© 2014-2020 Adobe (http://www.adobe.com/).'
const license=fs.readFileSync(path.join(path.dirname(require.resolve('pdfjs-dist/package.json')),'standard_fonts/LICENSE_LIBERATION'),'utf8')
const ofl=license.slice(license.indexOf('SIL OPEN FONT LICENSE Version 1.1')).replace(/\r/g,'').trim()
assert(ofl.startsWith('SIL OPEN FONT LICENSE')&&ofl.includes('TERMINATION'))
save('OFL.txt',copyright+'\nBased on Noto Sans SC Bold. Rounded subset for the Yizhan UI preview, 2026.\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\n\n'+ofl+'\n')
const sources=['../b07/gallery.js','../b08/gallery.js','../b16/home.js','../b16/clay.js','../b16/studio.js','../opening/gallery.js','../opening/painters.js','../opening/opening.js','../b15/draw.js','../b15/motion.js','../b15/fixtures.js','../../../../B07/v0.0.1/levels/source/scene.js','../../../../B07/v0.0.1/results/source/sheet.js','../../../../B07/v0.0.1/results/source/rewards.js','../../../../B07/v0.0.1/dialogs/source/scene.js','../../../../B08/v0.0.1/station/source/desk.js','../../../../B08/v0.0.1/catalog/source/scene.js',...fs.readdirSync(dir).filter(p=>/\.(js|html)$/.test(p)&&p!=='typeface.js')]
sources.push('specimen.cjs','movie.cjs')
const extra='　…【】（）￥、，。！？「」／：；·《》“”‘’—–＋－× →←↑↓％～＝＞＜－∶°★☆'
const sorted=[...new Set(Array.from({length:95},(_,i)=>String.fromCharCode(32+i)).concat([...extra],sources.flatMap(p=>read(p).match(/[\u4e00-\u9fff]/g)||[])))].sort((a,b)=>a.charCodeAt(0)-b.charCodeAt(0))
if(expanded){
 const source=JSON.parse(read('../b22/characters.json'))
 sorted.splice(0,sorted.length,...source.chars)
}
const U=(...a)=>{const b=Buffer.alloc(a.length*2);a.forEach((n,i)=>b.writeUInt16BE(n&65535,2*i));return b}
const L=(...a)=>{const b=Buffer.alloc(a.length*4);a.forEach((n,i)=>b.writeUInt32BE(n>>>0,4*i));return b}
const cat=(...a)=>Buffer.concat(a),pad=a=>cat(a,Buffer.alloc((-a.length)&3)),raw=s=>Buffer.from(s),sum=b=>{let s=0;for(let i=0;i<b.length;i+=4)s=(s+b.readUInt32BE(i))>>>0;return s}
const header=(n,k)=>{const p=Math.floor(Math.log2(n));return U(n,k*2**p,p,k*(n-2**p))}
const mix=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const len=(a,b)=>Math.hypot(...mix(a,b,1).map((v,i)=>v-a[i]))
function outline(d,r){
 // Convert cubic segments to quadratics. Ease sharp joins without closing counters.
 const contours=[]
 for(const str of d.split(/[zZ]/)){
  const points=[]
  const add=(p,on=1)=>points.push([...p,on])
  function cubic(a,b,c,d){
   if(Math.hypot(...a.map((x,i)=>x-3*b[i]+3*c[i]-d[i]))>16){
    const e=mix(a,b),f=mix(b,c),h=mix(c,d),k=mix(e,f),l=mix(f,h),m=mix(k,l)
    cubic(a,e,k,m);cubic(m,l,h,d)
   }else {add(a.map((v,i)=>(3*b[i]+3*c[i]-v-d[i])/4),0);add(d)}
  }
  for(const [,cmd,args] of str.matchAll(/([A-Z])([^A-Z]*)/g)){
   const a=args.trim().split(/[ ,]+/).map(Number)
   const get=()=>[a.shift(),1000-a.shift()]
   while(a.length){
    if(cmd==='C')cubic(points.at(-1).slice(0,2),get(),get(),get())
    else if(cmd==='Q'){add(get(),0);add(get())}
    else {assert('ML'.includes(cmd),cmd);add(get())}
   }
  }
  if(points.length<3)continue
  if(len(points[0],points.at(-1))<.1)points.pop()
  const face=[]
  for(const [i,b] of points.entries()){
   const a=points.at(i-1),c=points[(i+1)%points.length],u=len(a,b),v=len(b,c),rad=Math.min(r,.45*u,.45*v)
   if(b[2]&&rad>=5&&((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))>-.72*u*v){
    face.push([...mix(b,a,rad/u),1],[b[0],b[1],0],[...mix(b,c,rad/v),1])
   }else face.push(b)
  }
  contours.push(face)
 }
 return contours
}
function glyph(ch){
 const c=createCanvas(1600,1400,SvgExportFlag.ConvertTextToPaths),g=c.getContext('2d')
 g.font='700 1000px "StationMaster"'
 const width=Math.round(g.measureText(ch).width)
 g.fillText(ch,0,1000)
 const markup=c.getContent().toString()
 const paths=[...markup.matchAll(/<path d="([^"]+)"/g)].flatMap(m=>outline(m[1],ch.charCodeAt(0)<128?54:32))
 const a=paths.flat().map(p=>p.map(Math.round)),n=a.length
 if(!n)return {width,left:0,blob:Buffer.alloc(0)}
 const cols=i=>a.map(p=>p[i]),min=i=>Math.min(...cols(i)),max=i=>Math.max(...cols(i))
 const x=[],y=[],flags=[]
 a.forEach(([u,v,on],i)=>{
  let flag=on
  for(const [d,dest,bit]of [[u-(a[i-1]?.[0]||0),x,2],[v-(a[i-1]?.[1]||0),y,4]]){
   if(!d)flag|=bit*8
   else if(Math.abs(d)<256){flag|=bit+(d>0?bit*8:0);dest.push(Math.abs(d))}
   else dest.push(d>>8,d&255)
  }
  flags.push(flag)
 })
 let last=-1
 const blob=cat(U(paths.length,min(0),min(1),max(0),max(1),...paths.map(p=>last+=p.length),0),Buffer.from(flags),Buffer.from(x),Buffer.from(y))
 return {width,left:min(0),blob:pad(blob)}
}
const glyphs=[{width:1000,left:0,blob:Buffer.alloc(0)},...sorted.map(glyph)],n=glyphs.length
const code=sorted.map(c=>c.charCodeAt(0)).concat(65535)
if(expanded){
 assert(sorted.every((c,i)=>c.trim()===''||glyphs[i+1].blob.length>0))
 assert(code.every((n,i)=>!i||n>code[i-1]))
}
for(const digit of '0123456789')assert.equal(glyphs[sorted.indexOf(digit)+1].width,589)
let pos=0
const offsets=glyphs.map(t=>{const p=pos;pos+=t.blob.length;return p})
const family='Yizhan Round',ps='YizhanRound-Bold',names=[copyright,family,'Bold',ps+' 1.0',family+' Bold','Version 1.000',ps,'','','','','','','SIL Open Font License, version 1.1','https://openfontlicense.org']
let off=0
const desc=[],strings=[]
names.forEach((s,i)=>{if(!s)return;const b=Buffer.from(s,'utf16le').swap16();desc.push(U(3,1,1033,i,b.length,off));off+=b.length;strings.push(b)})
const cmap=cat(U(4,16+n*8,0,n*2),header(n,2).subarray(2),U(...code,0,...code,...code.map((c,i)=>c===65535?1:i+1-c)),Buffer.alloc(n*2))
const t={
 'OS/2':cat(U(4,850,700,5,0,650,699,0,140,650,699,0,479,49,300,0),Buffer.alloc(10),L(1,0x08000000,0,0),raw('YZ17'),U(32,32,code.at(-2),880,-120,0,1160,288),L(0x40001,0),U(540,750,0,32,1)),
 cmap:cat(U(0,1,3,1),L(12),cmap),glyf:cat(...glyphs.map(t=>t.blob)),
 head:cat(L(65536,65536,0,0x5f0f3cf5),U(3,1000),L(0,3800000000,0,3800000000),U(-300,-400,1500,1200,1,8,2,1,0)),
 hhea:cat(L(65536),U(1000,-230,0,1500,-300,-300,1500,1,0,0,0,0,0,0,0,n)),
 hmtx:cat(...glyphs.map(t=>U(t.width,t.left))),loca:L(...offsets,pos),
 maxp:cat(L(65536),U(n,4096,256,0,0,1,0,0,0,0,0,0,0,0)),
 name:cat(U(0,desc.length,6+12*desc.length),...desc,...strings),post:cat(L(0x30000,0),U(-90,48),Buffer.alloc(20))
}
const keys=Object.keys(t).sort(),records=[],tables=[]
let offset=12+16*keys.length,head
for(const k of keys){
 const p=pad(t[k]);records.push(raw(k),L(sum(p),offset,t[k].length));tables.push(p)
 if(k==='head')head=offset
 offset+=p.length
}
const font=cat(L(65536),header(keys.length,16),...records,...tables)
font.writeUInt32BE((0xb1b0afba-sum(font))>>>0,head+8)
save('yizhan-round.ttf',font)
if(!expanded)save('typeface.js','// Yizhan Round (OFL 1.1, see OFL.txt). Deflate copy for local file preview.\nglobalThis.B17Face='+JSON.stringify({chars:sorted.join(''),bytes:z.deflateSync(font,{level:9}).toString('base64')})+';\n')
console.log(family,n-1,font.length)


