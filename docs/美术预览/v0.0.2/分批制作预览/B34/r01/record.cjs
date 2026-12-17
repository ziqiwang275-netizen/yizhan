'use strict'
const {frame,load}=require('./boards.cjs'),{createCanvas}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'seal-'))
const fps=60,rate=Seal.rate
// 每段预留 400 ms。按同一采样时钟输出原速原画幅和音轨。
const clips=[['plain',96],['vip',96],['alert',96],['rush',108],['peak',264]]
const audio=new Float32Array(clips.reduce((sum,[,n])=>sum+n,0)*rate/fps)
let start=0
for(const [key,n] of clips){
 for(const cue of Seal.cues(key)){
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
 await load()
 const out=process.argv[3]||path.join(__dirname,'play.mp4')
 const p=spawn(process.argv[2],[out,dir],{stdio:['pipe','inherit','inherit']})
 const c=createCanvas(780,1690)
 p.on('exit',code=>process.exitCode=code||0)
 for(const [key,n] of clips){
  for(let i=0;i<n;i++){
   const ms=Math.round(i*1000/fps)
   frame(key,ms,'390x845',false,false,c)
   const g=c.getContext('2d')
   let label=B34.cases[key].title
   if(key==='peak')label=ms<2570?'第 99 关 · 连续 16 件':'第 99 关 · 补齐第一列'
   Paint.rect(g,85,5,220,35,17,'#135341')
   Paint.text(g,label+'   /   1×',195,22,16,'#fff6de',209)
   if(!p.stdin.write(Buffer.from(c.data())))await require('node:events').once(p.stdin,'drain')
  }
 }
 p.stdin.end()
}
run()
