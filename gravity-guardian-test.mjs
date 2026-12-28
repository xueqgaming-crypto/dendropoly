import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('./src/'+p,import.meta.url),'utf8')
const sim=read('sim.js'),render=read('render.js'),wildlife=read('wildlife.js'),model=read('yuzu-import.mjs')
const extract=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const web=Object.fromEntries(Object.entries({worm:'grove',bee:'bloom',flea:'pool',rabbit:'bloom',deer:'grove',fish:'pool',heron:'pool',cat:'den',cougar:'den',bear:'grove'}).map(([k,v])=>[k,[0,v]]))
const api=new Function('tx','tz','inBounds','indexAt','web','visiting','visitorType','rand','animalSpawnCount',extract(sim,'function gravityEnvelope','function clearHarvestParcel')+'\nreturn {gravityEnvelope,stepSingularity}')(
 i=>i%18,i=>Math.floor(i/18),(x,z)=>x>=0&&z>=0&&x<18&&z<18,(x,z)=>Math.floor(x)+18*Math.floor(z),web,()=>true,()=> 'deer',()=>.5,n=>n?Math.max(1,Math.floor(Math.min(72,n)*.2)):0)
const w={singularity:{duration:72,start:0,x:8.5,z:8.5,center:152,radius:.35,mass:100,consumed:0,choice:'observe'},tiles:{152:{id:0,kind:'home'},153:{id:0,kind:'grove'},1:{id:0,kind:'grove'}},life:{deer:15,rabbit:10,oak:20,clover:12,cat:0,bee:0},migration:{deer:{0:{x:8.5,z:8.5},1:{x:2,z:2},2:{x:16,z:16}},rabbit:{0:{x:8.6,z:8.5},1:{x:15,z:15}}},soil:80,clean:80,houses:{152:{}},wildGrowth:{170:{kind:'grove'}},moves:{}}
const state={day:4,players:[{id:0,k:1,pop:10,bag:{wood:0,seed:0,food:0}}]}
api.stepSingularity(state,w,1)
assert.equal(w.life.deer,14);assert.equal(w.life.rabbit,9);assert.equal(w.migration.deer[0].x,16)
assert.equal(w.singularity.animalsConsumed,2);assert.equal(w.singularity.animalInfall.length,2)
assert(w.tiles[152].ash);assert(!w.tiles[1].ash);assert.equal(state.players[0].pop,7);assert.equal(w.erased[152],1)
state.day=6;api.stepSingularity(state,w,1)
assert.equal(state.players[0].pop,7);assert.equal(w.life.deer,14);assert.equal(w.erased[153],1)
assert(w.singularity.radius>1);assert(!w.singularity.done)
import {gunzipSync} from 'node:zlib'
const glb=gunzipSync(readFileSync(new URL('./src/models/yuzu.glb.gz',import.meta.url)))
const rig=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString())
for(const feature of ['Eye','Ear']){
 const [a,b]=['L','R'].map(side=>rig.nodes.find(n=>n.name===feature+side).translation)
 assert(a.every(Number.isFinite))
 assert.deepEqual(a,[b[0],b[1],-b[2]])
}
const gravity=new Function('S','clamp','easeTravel','gravityEnvelope','cos','sin',extract(wildlife,'function wildlifeGravity','function fauna')+'\nreturn wildlifeGravity')({day:5,tick:0,w:{singularity:{duration:72,start:0,x:8.5,z:8.5,radius:.6,consumed:0}}},(x,a,b)=>Math.max(a,Math.min(b,x)),x=>x*x*(3-2*x),api.gravityEnvelope,Math.cos,Math.sin)
assert.equal(gravity(18,18,0,1),null)
const pulled=gravity(9.5,8.5,0,2);assert(pulled&&pulled.scale<1);assert(Math.hypot(pulled.x-8.5,pulled.z-8.5)<1)
assert(!render.includes('if(gravity<.85)fauna'));assert(render.includes('horizonStrength+=(target-horizonStrength)'))
console.log('Local wildlife capture, parcel erasure, repeated home protection, suction, reversible distortion and symmetric face rig checks passed.')
