import assert from 'node:assert/strict'
import fs from 'node:fs'
import {DB} from './local.mjs'
const worker=(await import('./worker/index.js')).default
const {bearing,beast}=new Function(fs.readFileSync('src/world.js','utf8')+';return {bearing,beast}')()
let now=Date.now(),bytes=0,n=0,peak=0,started=performance.now()
Date.now=()=>now
async function api(a){
 let res=await worker.fetch(new Request('http://localhost/play',{method:'POST',body:JSON.stringify(a)}),{DB})
 let raw=await res.text();n++;bytes+=raw.length;peak=Math.max(peak,process.memoryUsage().heapUsed)
 return JSON.parse(raw)
}
let host=await api({op:'join'}),code=host.code
let group=[host,...await Promise.all([1,2,3].map(()=>api({op:'join',code})))]
assert.equal(new Set(group.map(x=>x.p.id)).size,4)
assert((await api({op:'join',code})).error)
async function play(j,op,args={},bad=false){
 let {key,seq}=group[j].p
 let r=await api({op,code,key,seq,...args})
 if(bad)assert(r.error)
 else if(r.error)throw Error(op+JSON.stringify(args)+' '+r.error)
 group[j]=r;return r
}
for(let j=0;j<4;j++){
 let i=[133,136,187,190][j]
 await play(j,'soilStart');await play(j,'build',{i,v:'grove'})
}
await play(0,'build',{i:136,v:'pool'},true)
await play(1,'earth',{i:133,v:'raise'},true)
await play(0,'earth',{i:133,v:'raise'})
assert.equal((await play(1,'sync')).w.tiles[133].grade,1)
await play(0,'earth',{i:133,v:'lower'})
await play(0,'earth',{i:133,v:'level'})
assert(Number.isFinite((await api({op:'join',code,key:host.p.key})).w.tiles[133].flat))
await play(0,'earth',{i:133,v:'restore'})
for(let i=0;i<14;i++){now+=20000;await play(0,'sync')}
for(let j of [1,2]){let r=await play(j,'sync'),i=[133,136,187][j];if(r.w.tiles[i].kind==='plot')await play(j,'build',{i,v:'grove'})}
await play(1,'rival');await play(2,'rival')
await play(1,'raid',{to:2,v:'lions'})
let r=await play(2,'defend',{v:'bow'})
for(let i=0;i<4;i++)for(let j=0;j<2;j++){
 now+=400
 let [yaw,pitch]=bearing(r.p.pos,beast(r.w.raids[2],i,now))
 r=await play(2,'hit',{i,yaw,pitch})
}
assert(!r.w.raids[2])
await play(2,'return');await play(1,'sync');await play(2,'raid',{to:1,v:'insects'})
now+=46000
assert.equal((await play(1,'sync')).w.tiles[136].kind,'plot')
assert.equal((await api({op:'join',key:host.p.key,code})).p.id,0)
console.log('4 players, permissions, reconnect, both raids, defense and destruction passed')
let go=(op,args)=>play(0,op,args)
let wait=async days=>{now+=days*5000;await go('sync')}
await go('walk');await go('move',{v:[9.4,.5,9]});await go('scan');await go('return')
await go('swap',{r:'wood',v:'ore'})
async function add(i,v,r='seed'){await go('buy',{i,r});if(group[0].w.tiles[i].kind!==v)await go('build',{i,v})}
let stock=async (...types)=>{for(let v of types)await go('stock',{v})}
await play(0,'stock',{v:'cougar'},true)
await add(134,'pool');await go('earth',{i:134,v:'restore'});await go('earth',{i:134,v:'pond'});assert(group[0].w.tiles[134].pond)
const guide=new Function(['world','ecology','guardian','sim','council','pilot'].map(x=>fs.readFileSync('src/'+x+'.js','utf8')).join('\n')+';return pilotAction')()
let modules=0,tracks=false,burrows=false
for(let step=0;group[0].p.era<7&&step<650;step++){
 const state=group[0],swarm=state.w.termites?.[0]
 if(swarm)for(let [i,hp] of swarm.hp.entries())if(hp){
  now+=400
  await go('termiteLaser',{beam:'harvest',i,owner:0,swarm:swarm.id})
 }
 const a=guide(group[0])
 if(a.op==='part'){
  if(modules===0||modules===6)await play(0,'fly',{},true)
  modules++
 }
 if(a.op==='wait')await wait(1)
 else await go(a.op,a.opts)
 if(step%4===3)await wait(1)
 tracks||=Object.values(group[0].w.tiles).some(t=>t.track>0)
 burrows||=Object.values(group[0].w.tiles).some(t=>t.burrow>0)
}
assert.equal(group[0].p.era,7)
assert.equal(modules,48)
assert(tracks&&burrows)
await go('share')
for(let [j,i,v] of [[1,134,'relay'],[4,135,'ark'],[8,135,'cloud']]){
 await go('fly')
 if(j===1)await play(3,'ride',{to:0})
 await go('aim',{i:j});now+=1100;await go('move',{v:[1,2,4]});await go('auto');await go('land')
 if(j===1){assert.equal((await play(3,'sync')).p.k,1);assert.equal((await play(2,'sync')).p.k,0)}
 await go('scan');await go('settle');await add(i,v,'food');await add(151,'pool','food');await stock('fungus','worm','oak','algae');await wait(9);await go('next')
}
assert.equal(group[0].p.era,10)
console.log('Full progression passed',n,'requests',Math.round(bytes/n),'mean response chars',Math.round(peak/1024),'KiB peak sampled heap',Math.round(performance.now()-started),'ms')
DB.prepare('DELETE FROM saves WHERE code=?').bind(code).run()
let a=await api({op:'join'}),guest=await api({op:'join',code:a.code})
let owner=async(op,args={})=>a=await api({op,...args,code:a.code,key:a.p.key,seq:a.p.seq})
let friend=()=>api({op:'sync',code:a.code,key:guest.p.key})
await owner('buy',{i:133,r:'wood'})
await owner('wish',{i:133,v:'bloom'})
assert.equal((await friend()).w.miso.request.effect,'bloom')
assert.equal((await api({op:'join',code:a.code,key:a.p.key})).w.miso.request.effect,'bloom')
await owner('feed',{wildId:532,v:'deer'})
assert.equal((await friend()).w.miso.fed,1)
now+=15000
let remote=await friend()
assert(remote.w.marks[135].pond)
await owner('sync')
assert.deepEqual(a.w.marks,remote.w.marks)
assert.equal(a.w.miso.history[0].strength,2)
console.log('Shared guardian, offering, feeding and terrain verified')
let fp=await api({op:'join'})
async function field(op,args={}){
 fp=await api({op,...args,code:fp.code,key:fp.p.key,seq:fp.p.seq})
 assert(!fp.error,fp.error)
}
await field('soilStart')
await field('walk',{i:133})
await field('build',{i:133,v:'grove'})
for(let v of ['fungus','worm','oak','deer'])await field('stock',{i:133,v})
assert.equal(fp.w.releases.deer,133)
assert.equal(fp.p.mode,'surface')
await field('claim',{i:134,r:'wood'})
await field('build',{i:134,v:'pool'})
await field('swap',{r:'wood',v:'ore'})
assert.equal(fp.p.mode,'surface')
console.log('First-person land, construction, species release and barter passed')
