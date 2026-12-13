'use strict'
const path=require('node:path')
const {workspace}=require('../../../../../B06/v0.0.1/goods/source/build.cjs')
module.exports=workspace(path.resolve(__dirname,'..'),require('./design.cjs'))
if(require.main===module)module.exports.build().catch(e=>{console.error(e);process.exitCode=1})
