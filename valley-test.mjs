import assert from 'node:assert/strict'
import fs from 'node:fs'
import {DB} from './local.mjs'
const worker=(await import('./worker/index.js')).default
const play=async data=>(await worker.fetch(new Request('http://localhost/play',{method:'POST',body:JSON.stringify(data)}),{DB})).json()
const a=await play({op:'join',seed:457123}), b=await play({op:'join',seed:882})
assert.equal(a.seed,457123);assert.equal(b.seed,882)
let r=a
for(let args of [{op:'buy',i:133,r:'wood'},{op:'walk',i:134,wheel:true},{op:'return'}]){
 r=await play({...args,code:a.code,key:a.p.key,seq:r.p.seq})
 assert(!r.error,r.error);assert.equal(r.seed,457123)
}
assert.equal(r.p.focus,134)
assert.equal((await play({op:'join',code:a.code})).seed,a.seed)
let js=['world','ecology','guardian','sim','council','pilot'].map(x=>fs.readFileSync('src/'+x+'.js','utf8')).join('\n')
new Function('assert',js+`
for(let i=1;i<1000;i++){
 valleySeed=i*983
 for(let j of spawn)assert(lot(j,0).h>0)
 if(i%75===0){
 let turn=newPilot(),frame
 for(let j=0;j<130;j++){frame=turn();if(frame.a.op==='done')break}
 assert(frame.won,'Seed '+valleySeed)
 }
}`)(assert)
console.log('Seed persistence, four spawns, 13 campaigns and wheel return passed')
