import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const survey=read('survey'),pad=read('pad')
const {sites,noiseWindow,rand}=new Function(read('world')+'\n'+read('orbit')+'\n'+
 survey.slice(survey.indexOf('function skyCatalogue'),survey.indexOf('function systemView'))+
 'return {sites:skySites,noiseWindow,rand}')()
assert.equal(sites.length,31)
for(const [i,a] of sites.entries()){
 assert(Math.hypot(a.x,a.y)>.2)
 for(const b of sites.slice(i+1))assert(Math.hypot(a.x-b.x,a.y-b.y)>.07)
}
for(let i=0;i<32;i++){
 const tab=noiseWindow(i)
 assert.equal(tab.buffer,noiseWindow(0).buffer)
 for(const j of [0,233,65535])assert.equal(tab[j],Math.fround(rand(j+37*i)-.5))
}
const run=new Function('assert',read('world')+'\n'+pad.slice(pad.indexOf('let rtPressedAt='),pad.indexOf('function introduceAtBeam'))+`
let busy=true,beamNext=0,cinema=false,choosing=false,travel=false,menu={},frontierDialog=null,
 wide=0,buildMode=false,P={id:0,k:0,mode:'map',ecoOpening:true},S={w:{tiles:{}}},
 selected=0,dirty=false,watching=null,sent=[]
const surfaceY=()=>.1,recommend=()=>({op:'soilStart'}),send=(op,opts)=>sent.push([op,opts.i])
queueRT(10,null,true)
assert.equal(sent.length,0)
busy=false
drainRT(130)
assert.deepEqual(sent,[['soilStart',spawn[0]]])
rtGuideBusy=false
queueRT(145,null,true)
drainRT(1000)
assert.equal(sent.length,1)
let advanced=0
const unity=()=>({op:'unityNode',opts:{i:55}})
globalThis.unityStep=unity
globalThis.advanceUnity=()=>++advanced
try{queueRT(1100,null,true);assert.equal(advanced,1)}
finally{delete globalThis.unityStep;delete globalThis.advanceUnity}
`)
run(assert)
console.log('Planet spacing, noise continuity, queued taps, expiry and Unity targeting passed')
