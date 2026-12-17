'use strict'
// 自绘软角等宽数字。坐标以 60 × 80 为字框，外圈顺时针，孔逆时针。
const fs=require('node:fs'),assert=require('node:assert/strict')
const sorted=[...' +,-./0123456789:s']
const contours={
 ' ':[], '0':['2 0 58 0 58 78 2 78','18 15 18 63 42 63 42 15'],
 '1':['4 12 23 0 40 0 40 63 55 63 55 78 5 78 5 63 23 63 23 18 10 26'],
 '2':['2 0 58 0 58 46 19 46 19 63 58 63 58 78 2 78 2 31 41 31 41 15 2 15'],
 '3':['3 0 58 0 58 34 51 39 58 44 58 78 3 78 3 63 41 63 41 46 15 46 15 31 41 31 41 15 3 15'],
 '4':['15 0 32 0 18 44 36 44 36 21 52 21 52 44 60 44 60 59 52 59 52 78 36 78 36 59 0 59 0 45'],
 '5':['3 0 57 0 57 15 20 15 20 31 58 31 58 78 2 78 2 63 41 63 41 46 3 46'],
 '6':['2 0 54 0 54 15 18 15 18 29 58 29 58 78 2 78','18 44 18 63 42 63 42 44'],
 '7':['2 0 58 0 58 15 32 78 13 78 40 16 2 16'],
 '8':['2 0 58 0 58 33 51 39 58 45 58 78 2 78 2 45 9 39 2 33','18 14 18 32 42 32 42 14','18 46 18 64 42 64 42 46'],
 '9':['2 0 58 0 58 78 6 78 6 63 42 63 42 49 2 49','18 15 18 34 42 34 42 15'],
 '+':['3 33 20 33 20 16 34 16 34 33 51 33 51 47 34 47 34 64 20 64 20 47 3 47'],
 '-':['4 34 41 34 41 47 4 47'], '.':['4 61 21 61 21 78 4 78'], ',':['4 61 21 61 14 87 2 87'],
 ':':['5 21 21 21 21 37 5 37','5 54 21 54 21 70 5 70'],
 '/':['26 0 39 0 14 80 1 80'],
 s:['2 19 43 19 43 31 16 31 16 42 44 42 44 78 2 78 2 66 30 66 30 54 2 54']
}
const widths={' ':22,'+':54,'-':45,'.':25,',':25,':':26,'/':40,s:46}
function glyph(ch){
 const width=(widths[ch]||62)*10
 const paths=contours[ch].map((row,j)=>{
   const p=row.match(/\d+ \d+/g).map(pair=>pair.split(' ').map(Number))
   return p.flatMap(([x,y],i)=>{
     const bend=j?7:ch==='0'?23:ch==='1'||ch==='4'?5:15
     const point=([u,v])=>{
       const t=Math.min(.43,bend/Math.hypot(u-x,v-y))
       return [(x+(u-x)*t)*10,760-(y+(v-y)*t)*10,1]
     }
     return [point(p[(i+p.length-1)%p.length]),[10*x,760-10*y,0],point(p[(i+1)%p.length])]
   })
 })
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
const U=(...a)=>{const b=Buffer.alloc(a.length*2);a.forEach((n,i)=>b.writeUInt16BE(n&65535,2*i));return b}
const L=(...a)=>{const b=Buffer.alloc(a.length*4);a.forEach((n,i)=>b.writeUInt32BE(n>>>0,4*i));return b}
const cat=(...a)=>Buffer.concat(a),pad=a=>cat(a,Buffer.alloc((-a.length)&3)),raw=s=>Buffer.from(s),sum=b=>{let s=0;for(let i=0;i<b.length;i+=4)s=(s+b.readUInt32BE(i))>>>0;return s}
const header=(n,k)=>{const p=Math.floor(Math.log2(n));return U(n,k*2**p,p,k*(n-2**p))}
const copyright='Yizhan 2026',expanded=true
const glyphs=[{width:1000,left:0,blob:Buffer.alloc(0)},...sorted.map(glyph)],n=glyphs.length
const code=sorted.map(c=>c.charCodeAt(0)).concat(65535)
if(expanded){
 assert(sorted.every((c,i)=>c.trim()===''||glyphs[i+1].blob.length>0))
 assert(code.every((n,i)=>!i||n>code[i-1]))
}
for(const digit of '0123456789')assert.equal(glyphs[sorted.indexOf(digit)+1].width,620)
let pos=0
const offsets=glyphs.map(t=>{const p=pos;pos+=t.blob.length;return p})
const family='Yizhan Stamp',ps='YizhanStamp-Bold',names=[copyright,family,'Bold',ps+' 1.0',family+' Bold','Version 1.000',ps,'','','','','','']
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
fs.writeFileSync('assets/resources/clay/score.ttf',font)
