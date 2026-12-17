'use strict'
const {load,stamp}=require('./boards.cjs'),{createCanvas}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'actor-'))
const fps=30,rate=Seal.rate
// 按原速剪辑，首页只截取一轮呼吸，其余样本播至动作落稳。
const clips=Object.keys(Act.clips).map(k=>[k,k==='idle'?108:Math.ceil(Act.clips[k][1]*fps/1000)])
const audio=new Float32Array(clips.reduce((sum,[,n])=>sum+n,0)*rate/fps)
let start=0
for(const [key,n] of clips){
 for(const cue of key==='dual'?Seal.cues('rush'):key==='cut'?[{t:600},{t:1640,chain:2}]:Act.events[key]?[{t:600,chain:key==='chain'?3:1,alert:key==='alarm'}]:[]){
  const at=Math.round(start*rate/fps+cue.t*rate/1000)
  Seal.pcm(cue).forEach((v,i)=>audio[at+i]+=v)
 }
 start+=n
}
const buf=Buffer.alloc(44+audio.length*2)
buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8)
buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22)
buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34)
buf.write('data',36);buf.writeUInt32LE(audio.length*2,40)
audio.forEach((v,i)=>buf.writeInt16LE(Math.round(v*30000),44+2*i))
fs.writeFileSync(path.join(dir,'track.wav'),buf)
async function run(){
 const im=await load()
 const out=process.argv[3]||path.join(__dirname,'play.mp4')
 const p=spawn(process.argv[2],[out,dir],{stdio:['pipe','inherit','inherit']})
 const c=createCanvas(1080,960)
 p.on('exit',code=>process.exitCode=code||0)
 for(const [key,n] of clips){
  for(let i=0;i<n;i++){
   const ms=Math.round(i*1000/fps)
   const g=c.getContext('2d'),s=Act.sample(key,ms),{rect,text}=Paint
   g.setTransform(1,0,0,1,0,0)
   rect(g,0,0,1080,960,0,'#f7ebd3')
   rect(g,25,44,410,865,31,'#154c3d')
   g.save();g.translate(35,54);g.beginPath();g.roundRect(0,0,390,845,23);g.clip()
   Stage.phone(g,im,'390x845',s);g.restore()
   text(g,'驿站不慌    /    B35    ·    角色表演',748,85,24,'#976034',550)
   text(g,Act.clips[key][0],748,151,44,'#124e41',560)
   stamp(g,key,ms,467,209,564)
   const [at,label]=Act.clips[key][3].filter(([v])=>v<=ms).at(-1)||[0,'准备']
   rect(g,472,720,552,66,22,'#175844')
   text(g,label,748,753,30,'#ffedbb',510)
   rect(g,479,827,538,9,4,'#e0c796');rect(g,479,827,Math.max(1,538*i/n),9,4,'#d86641')
   text(g,(ms/1000).toFixed(2)+' s     /     原速     ·     '+String(clips.findIndex(v=>v[0]===key)+1).padStart(2,'0')+'   /   11',748,878,22,'#69402d',512)
   if(!p.stdin.write(Buffer.from(c.data())))await require('node:events').once(p.stdin,'drain')
  }
 }
 p.stdin.end()
}
run()
