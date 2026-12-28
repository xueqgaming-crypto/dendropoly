import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const s=read('./src/miso.js'),guide=read('./src/guide.js')
const api=new Function(s.slice(s.indexOf('function yuzuSpriteFrame'),s.indexOf('const gifts='))+'\n'+s.slice(s.indexOf('function yuzuPoseState'),s.indexOf('let drawGiant'))+'\nreturn {yuzuSpriteFrame,yuzuPoseState}')()
for(const mode of ['idle','walk','trot','run','sprint','stalk','rest','groom','sleep','eat','jump','alert'])for(let t=-1000;t<5000;t+=125){
 const f=api.yuzuSpriteFrame(mode,t);assert(Number.isInteger(f)&&f>=0&&f<16)
}
assert.equal(api.yuzuSpriteFrame('eat',0),11)
assert.equal(api.yuzuSpriteFrame('sleep',0),13)
assert.equal(api.yuzuSpriteFrame('jump',0),14)
assert.equal(api.yuzuPoseState({u:.5,f:.5,m:{},speed:.4},0,300)[0],'walk')
assert.equal(api.yuzuPoseState({u:.5,f:.5,m:{},speed:1},0,300)[0],'run')
assert.equal(api.yuzuPoseState({u:0,f:.05,m:{mind:{intent:'sleep'}}},0,300)[0],'sleep')
assert.equal(api.yuzuPoseState({u:.5,f:.5,m:{meal:{at:200}}},0,300)[0],'eat')
assert(!/importedYuzu|yuzuModelTile|yuzuPoseMesh/.test(s+guide))
assert(s.includes('guardianAt(m,P.k,day)'))
assert(s.includes('gl.depthFunc(gl.LEQUAL)'))
assert(s.includes('gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,catImage)'))
assert(guide.includes('m?.mind?.needs'))
new Function(s);new Function(guide)
console.log('Original anime sprites, pose mapping, shared movement, depth rendering and guardian journal checks passed.')
