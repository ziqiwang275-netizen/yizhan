'use strict'
const {workspace}=require('../../../../../B06/v0.0.1/goods/source/build.cjs')
const path=require('node:path')
module.exports=workspace(path.join(__dirname,'..'),require('./design.cjs'))
if(require.main===module)module.exports.build().catch(e=>{console.error(e);process.exitCode=1})
