import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('./src/'+p,import.meta.url),'utf8')
const source=read('guardian.js'),model=read('yuzu-import.mjs'),view=read('miso.js')
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const mind=new Function(cut(source,'function guardianNeeds','function updateGuardianMind')+'\nreturn {guardianNeeds,guardianIntent}')()
let needs=mind.guardianNeeds({}, {moving:true,threat:.9,prey:.8},3)
assert.equal(mind.guardianIntent(needs,{threat:.9}),'alert')
assert(needs.fatigue>.18)
assert(mind.guardianNeeds(needs,{moving:false},3).fatigue<needs.fatigue)
assert(mind.guardianNeeds(needs,{fed:true},1).hunger<needs.hunger)
for(let i=0;i<100;i++){
 needs=mind.guardianNeeds(needs,{moving:i%2===0,threat:i%7===0?1:0,wet:i%3===0?1:0},1)
 assert(Object.values(needs).every(v=>Number.isFinite(v)&&v>=0&&v<=1))
}
const travel=new Function(cut(source,'function guardianTravel','function stepGuardian')+'\nreturn guardianTravel')()
assert.equal(travel(0),0);assert.equal(travel(1),1)
let last=0
for(let i=1;i<=100;i++){const v=travel(i/100);assert(v>=last&&v<=1);last=v}
assert(Math.abs(travel(.001))<.00001)
assert(Math.abs(1-travel(.999))<.00001)
const burstRoute=new Function('lot',source.slice(source.indexOf('function guardianDashProgress'),source.indexOf('function chaseAt'))+'\nreturn guardianAt')((i)=>({x:i,z:0}))
const route={from:0,to:3,start:20,arrive:24}
let lastU=0,hasPause=false,hasDash=false
for(let i=0;i<=1000;i++){
 const pose=burstRoute(route,0,20+4*i/1000)
 assert(pose.u>=lastU-1e-8&&pose.u<=1);lastU=pose.u
 assert(Number.isFinite(pose.x)&&Number.isFinite(pose.speed))
 hasPause||=pose.u>0&&pose.u<1&&!pose.moving&&pose.speed===0
 hasDash||=pose.moving&&pose.speed>.24
}
assert.equal(burstRoute(route,0,20).x,0);assert.equal(burstRoute(route,0,24).x,3)
assert(hasPause&&hasDash,'walk paths must include real pauses and quick travel bursts')

const api=new Function(cut(model,'function guardianAnimationHz','const guardianTelemetry')+'\nreturn {guardianAnimationHz,guardianBlink}')()
assert.equal(api.guardianAnimationHz(1),60)
assert.equal(api.guardianAnimationHz(4),30)
assert.equal(api.guardianAnimationHz(10),15)
assert.equal(api.guardianBlink(6.7),1)
assert(view.includes('guardianAt(m,P.k,day)'))
assert(model.includes('gl.texSubImage2D'))
console.log('Guardian utility, shared travel curve, secondary blink envelope and animation LOD passed.')
