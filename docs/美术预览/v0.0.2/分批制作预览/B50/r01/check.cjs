'use strict'
// 根目录运行 node <本目录>/check.cjs <含 B45–B50 采样子目录的临时目录> [批次编号]
// 借用前批画布与断言。截断原来的出图入口，不写前批目录或运行工程。
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {createRequire}=require('module'),{loadImage,createCanvas}=require('@napi-rs/canvas')
const root=path.resolve(process.argv[2]),dst=path.join(root,'B50')
const batch=n=>path.resolve(__dirname,'../../B'+n+'/r01')
const infile=(n,file)=>fs.readFileSync(path.join(batch(n),file),'utf8')
function use(n,body){
 const dir=batch(n),file=path.join(dir,'build.cjs')
 const local={argv:['node',file,path.join(root,'B'+n)],env:{}}
 return new Function('require','__dirname','process',body)(createRequire(file),dir,local)
}
function painter(n,cut,api){
 let code=infile(n,'build.cjs').split(cut)[0].replace(/ *fs.mkdirSync\(path.join\(out,'parts'\).*\n/g,'\n')
 return use(n,code+'\nreturn {'+api+'}')
}
const save=(name,pic)=>fs.writeFileSync(path.join(dst,name+'.png'),pic.toBuffer('image/png'))
const report=(n,data)=>fs.writeFileSync(path.join(dst,'B'+n+'.json'),JSON.stringify(data))
async function level(){
 const track=use(42,infile(42,'build.cjs').split(' for(const key of [...modes')[0].replace(/ *fs.mkdirSync\(path.join\(out,'parts'\).*\n/g,'\n')+'}\n'+infile(42,'build.cjs').split('function rail(').slice(1).map(v=>'function rail('+v.split('function stage(')[0]).join('')+'\nreturn {rail,machine,init}')
 const overlay=painter(43,'function head(', 'paint,checks,init:async()=>{atlas=await loadImage(atlasPath("common"))}')
 const draw=painter(44,'async function pair(', 'compose,init')
 await Promise.all([track.init(),overlay.init(),draw.init()])
 const logs=[]
 for(const f of fs.readdirSync(dst).filter(x=>/^(zh|en)\d+-.*\.json$/.test(x))){
   const m=require(path.join(dst,f)),{key,w,h}=m
   const [base,old]=await Promise.all(['stage','before'].map(t=>loadImage(path.join(dst,key+'-'+t+'.png'))))
   assert([old,base].every(p=>p.width===2*w&&p.height===2*h))
   const stage=createCanvas(w*2,h*2),g=stage.getContext('2d')
   g.drawImage(base,0,0);g.scale(2,2)
   for(const y of m.centers)track.rail(g,w,y-m.rail/2,m.rail,m.mode)
   for(const q of m.devices)track.machine(g,q)
   if(m.staff.length)throw Error('clerkTag '+key)
   draw.compose(g,m)
   const result=overlay.paint({...m,base:stage,old})
   const stats=overlay.checks.at(-1)
   for(const b of stats.clocks)assert(b.x>=0&&b.x+b.w<=w)
   logs.push({...stats,items:m.pieces.length,devices:m.devices.length})
   save(key+'-after',result)
 }
 console.log('关卡',logs.length);report('play',logs)
}
async function screens(n){
 const src=infile(n,'build.cjs')
 const code=src.slice(0,src.indexOf('async function run()'))
 const emit='capture(size,lang,name,after,m)'
 let body=src.slice(src.indexOf('async function run()'),src.lastIndexOf('run().catch'))
 if(n===46){
   const render=code.replace(/ if\(size==='360x640'\|\|size==='390x845'\)pairs.*\n/,' capture(size,lang,key,after,m)\n')
   body=render+body.split(" board('events'")[0]+'}'
 }else if(n===47){
   body=code+body.slice(0,body.indexOf('  if((page===')).concat('  capture(size,lang,page,after,m);count++\n }\n console.log(count,small)\n}')
 }else{
   body=code+body.slice(0,body.indexOf('    if(show)compare'))+'    '+emit+';count++\n   }\n }\n console.log(count,small)\n}'
 }
 const logs=[]
 const run=use(n,body+'\nlet capture;return fn=>{capture=fn;return run()}')
 await run((size,lang,key,pic,m)=>{
   assert.equal(pic.width,2*m.w);assert.equal(pic.height,2*m.h)
   assert.equal(size,m.w+'x'+m.h)
   const name=size+'-'+lang+'-'+key
   logs.push({name,buttons:m.buttons?.length||0})
   if(['home','levels','book','first','tasks','daily','sign','upgrades','win','overflow','pause','rescue','finish','time','gate','dual_turbo','wave','easy','group','alarm','night_rush','urge','stall','poor','win-detail'].includes(key))
       save(n+'-'+name,pic)
 })
 assert.equal(new Set(logs.map(x=>x.name)).size,logs.length)
 report(n,logs)
}
async function effects(){
 const code=infile(45,'render.cjs').split('     const board=sheet(original,after')[0]
 const logs=[]
 await use(45,code+`
      capture(key,i,original,after,f.bare)
   }
  }
 }
}
let capture;return fn=>{capture=fn;return run()}`)((k,i,a,b,bare)=>{
   logs.push({k,i,bare});if(bare){const c=createCanvas(a.width,a.height);c.getContext('2d').drawImage(a,0,0);save(k+i+'-before',c);save(k+i+'-after',b)}
 })
 report(45,logs)
}
;(async()=>{for(const n of process.argv[3]?[+process.argv[3]]:[46,47,48,45,44]){
 if(n===44)await level()
 else if(n===45)await effects()
 else await screens(n)
}})().catch(e=>{console.error(e.stack);process.exitCode=1})

