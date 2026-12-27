import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('./src/miso.js',import.meta.url),'utf8')
const start=source.indexOf('const yuzuCoatPalette'),end=source.indexOf('let drawGiant',start)
assert(start>=0&&end>start)
const api=new Function(source.slice(start,end)+'\nreturn {yuzuPoseMesh,yuzuPoseState,yuzuCoatGrid,yuzuFrontGrid,yuzuSkinStride,yuzuSkinAtlas64,yuzuMaterialUV}')()
assert.equal(api.yuzuCoatGrid.length,48)
assert(api.yuzuCoatGrid.every(r=>r.length===48))
assert(api.yuzuFrontGrid.every(r=>r.length===48))
let count=0
for(const mode of ['idle','rest','eat','jump','walk']){
 for(let step=0;step<(mode==='walk'?16:1);step++){
  const m=api.yuzuPoseMesh(mode,step),n=m.vertices.length/api.yuzuSkinStride
  assert(n>1000&&n<65536)
  assert(m.vertices.every(Number.isFinite))
  assert.equal(m.vertices.length%api.yuzuSkinStride,0)
  for(let i=0;i<m.vertices.length;i+=api.yuzuSkinStride){
   assert(m.vertices[i+9]>=0&&m.vertices[i+9]<=1)
   assert(m.vertices[i+10]>=0&&m.vertices[i+10]<=1)
   assert(m.vertices[i+11]>=0&&m.vertices[i+11]<=1)
  }
  assert(m.indices.length%3===0&&m.indices.every(i=>i<n))
  assert.strictEqual(m,api.yuzuPoseMesh(mode,step))
  count++
 }
}
assert.notDeepEqual(api.yuzuPoseMesh('walk',0).vertices,api.yuzuPoseMesh('walk',4).vertices)
assert.equal(api.yuzuPoseState({u:.5,f:.5,m:{}},0,300)[0],'walk')
assert.equal(api.yuzuPoseState({u:1,f:1,m:{}},0,300)[0],'jump')
assert.equal(api.yuzuPoseState({u:.5,f:.5,m:{meal:{at:200}}},0,300)[0],'eat')
const atlas=Buffer.from(api.yuzuSkinAtlas64,'base64')
assert.equal(atlas.toString('ascii',0,4),'RIFF')
assert.equal(atlas.toString('ascii',8,12),'WEBP')
assert.equal(atlas.readUInt32LE(4)+8,atlas.length)
assert.deepEqual(api.yuzuMaterialUV('body',0,0),[4/256,4/128,.76])
assert.deepEqual(api.yuzuMaterialUV('tail',1,1),[252/256,60/128,.76])
assert(source.includes('texture2D(skinAtlas,UV)'))
assert(source.includes('gl.drawElements(gl.TRIANGLES'))
assert(source.includes('heading:[cos(h),sin(h)]'))
assert(!source.includes('function guardianRelief'))
new Function(source)
console.log('Yuzu: '+count+' valid articulated poses, animation states, model cache, UV bounds, texture header and renderer syntax verified.')
