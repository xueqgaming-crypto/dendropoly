import fs from 'node:fs'
import {DB} from './local.mjs'
import assert from 'node:assert/strict'
const worker=(await import('./worker/index.js')).default
let now=Date.now();Date.now=()=>now
const play=async data=>(await worker.fetch(new Request('http://localhost/play',{method:'POST',body:JSON.stringify(data)}),{DB})).json()
let a=await play({op:'join'}),owner=(op,opts={})=>play({op,code:a.code,key:a.p.key,...opts})
assert((await owner('pause')).paused)
now+=555000
assert.equal((await owner('sync')).day,1)
assert.equal((await owner('resume')).day,1)
now+=6000
assert.equal((await owner('sync')).day,2)
assert((await owner('erase',{key:'invalid'})).error)
assert((await owner('erase')).erased)
assert((await owner('sync')).error)
a=await play({op:'join'})
await play({op:'join',code:a.code})
assert((await owner('erase')).shared)
assert.equal((await owner('pause')).paused,false)
let source=['world','ecology','guardian','sim','animals'].map(x=>fs.readFileSync('src/'+x+'.js','utf8')).join('\n').split('function wildlifeRenderer')[0]
new Function('assert',source+`
const sin=Math.sin,cos=Math.cos
let p=player(0,''),w=habitat(),s={players:[p],day:1,worlds:{0:w}}
awaken(w,1,0)
for(let [op,v] of [['buy'],['build','grove'],['stock','fungus'],['stock','worm'],['stock','oak'],['stock','bear']])act(s,p,{op,v,i:133,r:'wood'},0)
advance(s,20);assert(w.life.bear>=1)
for(let type of [...Object.keys(animalSize),'miso']){
 anatomy(type,1,.85,'Foraging',true,(...a)=>assert(a.every(Number.isFinite)),0,(rows)=>assert(rows.flat().every(Number.isFinite)))
 let n=0
 for(let j=0;j<30;j++)anatomy(type,j*.25,.85,'Foraging',true,(...a)=>{assert(a.every(Number.isFinite));n++})
 assert(n>180)
}
`)(assert)
console.log('Pause, resume, solo erase, multiplayer protection, bears and 13 wildlife rigs and Miso passed')
