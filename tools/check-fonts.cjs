'use strict'
// node tools/check-fonts.cjs  从正式字体读取映射和轮廓，不能由系统回退字体代替。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const clay=path.join(root,'assets/resources/clay')
const b27=path.join(root,'docs/美术预览/v0.0.2/分批制作预览/B27/r01')

// 两份项目生成器均输出单个 BMP format 4 子表、长 loca、逐字 hmtx。
function readFont(file){
 const b=fs.readFileSync(file),u=i=>b.readUInt16BE(i),long=i=>b.readUInt32BE(i)
 const t={}
 for(let i=12;i<12+16*u(4);i+=16)t[b.toString('ascii',i,i+4)]=long(i+8)
 const c=t.cmap+long(t.cmap+8),n=u(c+6)/2,count=u(t.maxp+4)
 assert.equal(u(c),4);assert.equal(u(t.head+50),1);assert.equal(u(t.hhea+34),count)
 const glyphs=new Map()
 for(let i=0;i<n;i++){
  const end=u(c+14+2*i),start=u(c+16+2*n+2*i),delta=u(c+16+4*n+2*i)
  assert.equal(u(c+16+6*n+2*i),0,'仅支持项目生成器的直接映射')
  for(let cp=start;cp<=end&&cp<65535;cp++){
   const id=(cp+delta)&65535
   if(!id||id>=count)continue
   const a=t.glyf+long(t.loca+4*id),z=t.glyf+long(t.loca+4*id+4)
   if(cp!==32&&cp!==0x3000&&(z-a<10||!u(a)))continue
   const advance=u(t.hmtx+4*id)
   if(advance)glyphs.set(String.fromCodePoint(cp),{advance,bearing:b.readInt16BE(t.hmtx+4*id+2),outline:b.subarray(a,z)})
  }
 }
 return glyphs
}

function scan(){
 const creator=(process.platform==='darwin'?'/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents':'C:/ProgramData/cocos/editors/Creator/3.8.8')+'/resources/app.asar.unpacked/node_modules/typescript'
 const ts=require(process.env.B22_TS||(fs.existsSync(creator)?creator:'typescript'))
 const scripts=path.join(root,'assets/scripts'),uses=new Map()
 for(const key of fs.readdirSync(scripts,{recursive:true}).sort()){
  if(!key.endsWith('.ts'))continue
  const file=key.replaceAll('\\','/'),s=fs.readFileSync(path.join(scripts,key),'utf8')
  const tree=ts.createSourceFile(file,s,ts.ScriptTarget.Latest,true)
  assert.equal(tree.parseDiagnostics.length,0,file)
  function collect(node){
   if(ts.isStringLiteralLike(node)||ts.isTemplateHead(node)||ts.isTemplateMiddle(node)||ts.isTemplateTail(node)){
    // 只扫字符串和模板片段，忽略注释及正则里的 Unicode 范围端点。
    for(const ch of node.text.normalize('NFC')){
     if(/[\n\r\t]/u.test(ch))continue
     // 数据图标、勋章映射键、旧连击副标题和广告标记均不直接送入 Label。
     if(file.startsWith('core/')&&/[\p{Extended_Pictographic}\u200d\ufe0f]/u.test(ch))continue
     if(file==='view/ResultView.ts'&&ts.isPropertyAssignment(node.parent)&&node.parent.name===node&&'👑💎🥇🥈🥉'.includes(ch))continue
     if(file==='view/coord.ts'&&'👑💥⚡🔥🌟📺'.includes(ch))continue
     if(!uses.has(ch))uses.set(ch,new Set())
     uses.get(ch).add(file)
    }
   }
   ts.forEachChild(node,collect)
  }
  collect(tree)
 }
 return uses
}

function check(){
 const round=readFont(path.join(clay,'round.ttf')),score=readFont(path.join(clay,'score.ttf')),uses=scan()
 const missing=[...uses].filter(([ch])=>!round.has(ch)).map(([ch,files])=>ch+' '+[...files].join(', '))
 assert(!missing.length,'正文缺字\n'+missing.join('\n'))
 const original=readFont(path.join(b27,'yizhan-round-b27.ttf'))
 assert.equal(original.size,1075)
 for(const [ch,g] of original)assert.deepEqual(round.get(ch),g,'B27 原字形或字宽变化 '+ch)
 for(const ch of '少段较钱≥乐')assert(round.has(ch),ch)
 for(const ch of ' +,-./0123456789:s')assert(score.has(ch),'数字字体缺少 '+ch)
 for(const ch of '0123456789')assert.equal(score.get(ch).advance,620)
 console.log('round',round.size,'source characters',uses.size,'B27 unchanged',original.size,'score',score.size)
}
module.exports=check
module.exports.readFont=readFont
if(require.main===module)check()
