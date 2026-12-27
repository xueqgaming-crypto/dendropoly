import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('./src/miso.js',import.meta.url),'utf8')
const start=source.indexOf('const yuzuCoatPalette'),end=source.indexOf('let drawGiant',start)
assert(start>=0&&end>start)
const api=new Function(source.slice(start,end)+'\nreturn {yuzuPoseMesh,yuzuPoseState,yuzuCoatGrid,yuzuFrontGrid}')()
assert.equal(api.yuzuCoatGrid.length,48)
assert(api.yuzuCoatGrid.every(r=>r.length===48))
assert(api.yuzuFrontGrid.every(r=>r.length===48))
let count=0
for(const mode of ['idle','rest','eat','jump','walk']){
 for(let step=0;step<(mode==='walk'?16:1);step++){
  const m=api.yuzuPoseMesh(mode,step),n=m.vertices.length/10
  assert(n>1000&&n<65536)
  assert(m.vertices.every(Number.isFinite))
  assert(m.indices.length%3===0&&m.indices.every(i=>i<n))
  assert.strictEqual(m,api.yuzuPoseMesh(mode,step))
  count++
 }
}
assert.notDeepEqual(api.yuzuPoseMesh('walk',0).vertices,api.yuzuPoseMesh('walk',4).vertices)
assert.equal(api.yuzuPoseState({u:.5,f:.5,m:{}},0,300)[0],'walk')
assert.equal(api.yuzuPoseState({u:1,f:1,m:{}},0,300)[0],'jump')
assert.equal(api.yuzuPoseState({u:.5,f:.5,m:{meal:{at:200}}},0,300)[0],'eat')
assert(source.includes('gl.drawElements(gl.TRIANGLES'))
assert(source.includes('heading:[cos(h),sin(h)]'))
assert(!source.includes('function guardianRelief'))
new Function(source)
console.log('Yuzu: '+count+' valid articulated poses, animation states, model cache and renderer syntax verified.')
