'use strict'
const fs=require('fs'),path=require('path'),assert=require('assert/strict')
const ts=require(process.env.B22_TS||'C:/ProgramData/cocos/editors/Creator/3.8.8/resources/app.asar.unpacked/node_modules/typescript')
const source='art-review/review/v0.0.1/specials/b22/'
const chars=JSON.parse(fs.readFileSync(source+'characters.json')).chars
const old=new Set(chars),all=new Set(chars),icons=new Map(),rows=[],labels={}
function ordered(set){return Array.from(set).sort().join('')}
function scan(file,s){
 const tree=ts.createSourceFile(file,s,ts.ScriptTarget.Latest)
 assert(!tree.parseDiagnostics.length)
 const set=new Set(),sym=new Set()
 function visit(n){
  if(ts.isStringLiteralLike(n)||ts.isTemplateHead(n)||ts.isTemplateMiddle(n)||ts.isTemplateTail(n)){
   const body=n.text.normalize('NFC')
   for(const c of body){
    if(/[\u3400-\u9fff\u3000-\u303f\uff01-\uff60\u2010-\u203b]/u.test(c)||old.has(c)){
      set.add(c);all.add(c)
    }
   }
   for(const {segment:c} of new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(body)){
    if(!set.has(c)&&!/\s/.test(c)){
     if(!icons.has(c))icons.set(c,new Set())
     icons.get(c).add(file)
     sym.add(c)
    }
   }
  }
  ts.forEachChild(n,visit)
 }
 visit(tree)
 if(![...set].some(c=>/[\u3400-\u9fff]/.test(c))&&!sym.size)return
 rows.push([file,set.size,ordered([...set].filter(c=>!old.has(c))),ordered(set),[...sym].join(' ')])
}
for(let key of fs.readdirSync('assets/scripts',{recursive:true}).sort()){
 if(key.endsWith('.ts')){const f='assets/scripts/'+key.replaceAll('\\','/');scan(f,fs.readFileSync(f,'utf8'))}
}
const local='闯关挑战 今日爆单 解压分拣 资源加载失败，请点击重试 分类不符 其他区域 开局 继续第 99 关 第 10 章 驿站之巅 满列自动打包 按商品归类 还差 6 件 自动上架 5 件 退货 已处理 指定列打包 还差 1 件 危急 ×2 目标 85300 连击 3 连包 0.8s 125s 免 奶茶 生鲜 饮品 医药 鲜花 烘焙 热食 打包教学 时间已暂停 关卡 第 1 章 开业第一天 驿站升级 包裹图鉴 每日任务 每日签到 已收集 0 种包裹 0/297 松手入架 点非空列清仓，点其他区域取消 再漏 1 件就爆仓 开始第 拖到「东」区，满列就打包！'
for(const c of local+'≤')all.add(c)
icons.delete('≤')
// --runtime 仅补正式包字体。固定使用已确认的 B27 字集和母版，不回写历史校样。
const runtime=process.argv.includes('--runtime')
const baseline=runtime?require('./typeface.json'):null
const sorted=runtime?[...new Set(baseline.chars+'少段较钱≥乐')].sort():[...all].sort()
const dir=__dirname,save=(p,b)=>{if(!runtime)fs.writeFileSync(path.join(dir,p),b)}
const saveCsv=(name,rs)=>save(name,'\ufeff'+rs.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
saveCsv('coverage.csv',[['来源','文本字符数','相对 B22 新增','字符表','符号与组合'],...rows])
const rules={'👑':'B05 / crown','📺':'B01 / video','⏸':'B01 / pause_cream','✓':'B01 / check','⚖️':'B05 / 磅秤','📦':'B01 / 普通箱','⭐':'B02 / star','🔥':'B02 / flame','⏳':'B03 / breath','❤️':'B02 / heart','📅':'B02 / calendar','💵':'B02 / cash'}
saveCsv('symbols.csv',[['完整字符簇','Unicode','建议方式','使用位置'],...[...icons].map(([k,v])=>[k,[...k].map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase()).join(' '),rules[k]||([...v].some(f=>f.endsWith('categories.ts'))?'按主题和商品 ID 取图，保留名称':'优先对应分件或文字标签，逐项复核'),[...v].join('、')])])
// 复用 B17 轮廓算法和项目 B22 的母版许可。仅写入本批次独立目录。
const {GlobalFonts,createCanvas,SvgExportFlag}=require('@napi-rs/canvas')
const master=process.env.B17_MASTER||'C:/Windows/Fonts/Noto Sans SC Bold (TrueType).otf'
const sha=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex')
if(runtime)assert.equal(sha(master),baseline.masterSHA256,'B27 master mismatch')
assert(GlobalFonts.registerFromPath(master,'StationMaster'))
const expanded=true,copyright='© 2014-2020 Adobe (http://www.adobe.com/).'
save('OFL.txt',fs.readFileSync(source+'OFL.txt','utf8').replace(/^[ \t]+$/gm,''))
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
const family='Yizhan Round Review',ps='YizhanRoundReview-Bold',names=[copyright,family,'Bold',ps+' 1.0',family+' Bold','Version 1.000',ps,'','','','','','','SIL Open Font License, version 1.1','https://openfontlicense.org']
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
save('yizhan-round-b27.ttf',font)

if(runtime){
 const destination='assets/resources/clay/round.ttf'
 fs.writeFileSync(destination,font)
 console.log(destination,sorted.length,font.length,sha(destination))
 return
}
const stats={original:old.size,review:sorted.length,added:ordered(sorted.filter(c=>!old.has(c))),master:'Noto Sans SC Bold',masterSHA256:sha(master),previousSHA256:sha('assets/resources/clay/round.ttf'),sha256:sha(path.join(dir,'yizhan-round-b27.ttf')),bytes:font.length,files:rows.length,symbols:icons.size,chars:sorted.join('')}
save('typeface.json',JSON.stringify(stats,null,2)+'\n')
console.log({...stats,chars:undefined})
