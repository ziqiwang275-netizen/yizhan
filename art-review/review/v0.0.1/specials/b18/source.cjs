'use strict'
const base=require('../b17/source.cjs'),assert=require('node:assert/strict')
require('./samples.js')
assert.deepEqual(TrainingSamples,require('./sample.cjs')())
require('../b19/motion.js')
require('./session.js')
require('./paint.js')
module.exports={...base,assert}
