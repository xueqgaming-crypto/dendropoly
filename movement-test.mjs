import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const move=read('roam'),ui=read('ui')
new Function('assert',read('world')+'\n'+move.slice(move.indexOf('function treeTrunkCollision'),move.indexOf('function collides'))+`
const P={k:0},S={w:{}},terrainTiles={},surfaceY=()=>.1
let queries=0,felled=false
treeSlots=()=>{queries++;return felled?[]:[0]}
const x=7+.08+rand(13310)*.84,z=7+.08+rand(13345)*.84,cache={}
for(let i=0;i<20;i++)assert(treeTrunkCollision(x,.18,z,x+.2,z,cache))
assert.equal(queries,1)
assert(!treeTrunkCollision(x+.01,.18,z,x,z,cache))
assert(!treeTrunkCollision(x,.6,z,x+.2,z,cache))
felled=true
assert(!treeTrunkCollision(x,.18,z,x+.2,z,{}))
`)(assert)
new Function('assert',read('world')+'\n'+ui.slice(ui.indexOf('const stepSounds'),ui.indexOf('function harvestThunk'))+`
const menu={},document={},sin=Math.sin,tau=2*Math.PI
let soundEnabled=false,starts=0
const rewardAudio={state:'running',sampleRate:44100,
 createBuffer(_,n){const data=new Float32Array(n);return {getChannelData:()=>data}},
 createBufferSource(){return {playbackRate:{},connect(){},disconnect(){},start(){starts++;this.onended()}}}}
playFootfall('land',0)
assert.equal(starts,0)
soundEnabled=true
for(const surface of ['land','water','building','land'])playFootfall(surface,starts)
assert.equal(stepSounds.size,3)
assert.equal(starts,4)
for(const b of stepSounds.values()){
 const peak=Math.max(...b.getChannelData(0).map(Math.abs))
 assert(peak>.005&&peak<.1)
}
`)(assert)
console.log('Trunk entry, escape, felling, stride audio cache, mute and peak checks passed')
