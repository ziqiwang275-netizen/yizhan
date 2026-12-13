'use strict'
const {check}=require('../../../goods/source/check.cjs')
const target=require('./build.cjs')
check({...target,out:(file,bytes)=>target.out(file==='proof.png'?'layers.png':file,bytes)},'B06e','节奏标',{
 easy:['ENV-07','悠闲',4,[2,4],'一片斜叶','悠闲'],
 mild:['ENV-07','舒缓',4,[2,4],'两片舒展','舒缓'],
 brisk:['ENV-07','轻快',4,[3,5],'三片上扬','轻快']
}).then(()=>require('./cards.cjs').build()).catch(e=>{console.error(e);process.exitCode=1})
