import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const source=readFileSync('src/render.js','utf8')
let stored='invalid',resizes=0
const context=vm.createContext({quality:1,resize(){resizes++},localStorage:{
 getItem(){return stored},setItem(key,value){assert.equal(key,'dendropoly-graphics');stored=value}
}})
vm.runInContext(source.slice(source.indexOf('const graphicsModes'),source.indexOf('function resize()')),context)
assert.equal(vm.runInContext('graphicsMode',context),'Auto')
for(const [mode,scale] of Object.entries({Low:.62,Medium:.8,High:1,Ultra:1.15,Auto:1})){
 vm.runInContext('canvasResolution=.58;cycleGraphics()',context)
 assert.equal(stored,mode)
 assert.equal(context.quality,scale)
 assert.equal(vm.runInContext('canvasResolution',context),1)
 assert.equal(vm.runInContext('fxCount(100)',context),Math.floor(50*Math.min(1,scale)))
}
assert.equal(resizes,5)
console.log('Graphics settings, effect budgets and adaptive reset passed')
