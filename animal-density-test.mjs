import assert from 'node:assert/strict'
import fs from 'node:fs'
import {DB} from './local.mjs'
const worker=(await import('./worker/index.js')).default
const world=fs.readFileSync('src/world.js','utf8'),ecology=fs.readFileSync('src/ecology.js','utf8'),wildlife=fs.readFileSync('src/wildlife.js','utf8')
const sim=fs.readFileSync('src/sim.js','utf8'),guardian=fs.readFileSync('src/guardian.js','utf8')
const species=['worm','bee','flea','rabbit','deer','fish','heron','cat','cougar','bear']
const api=new Function(world+ecology+guardian+sim+`
 let S,P,terrainTiles={},beamAnimals=[],visibleAnimals=[];
 `+wildlife.slice(0,wildlife.indexOf('// Stable habitat-based social groups'))+`
 return {habitat,animalSpawnCount,disperseWildlife,trimAnimalTracks,visiting,
  population(w){S={w};P={k:0};terrainTiles=w.tiles;populate();return residents},awaken}
`)()
assert.equal(api.animalSpawnCount(0),0)
assert.equal(api.animalSpawnCount(1),1)
assert.equal(api.animalSpawnCount(6),1)
assert.equal(api.animalSpawnCount(20),4)
assert.equal(api.animalSpawnCount(5000),14)
const w=api.habitat()
api.awaken(w,1,0)
w.tiles={133:{kind:'grove',id:0},134:{kind:'bloom',id:0},135:{kind:'pool',id:0},151:{kind:'den',id:0}}
w.migration={};w.moves={}
for(const type of species){
 w.life[type]=72
 w.migration[type]=Object.fromEntries(Array.from({length:72},(_,j)=>[j,{x:8.5,z:7.5}]))
 for(let j=0;j<72;j++)w.moves[type+j]={x:8.5,z:7.5,at:0}
}
for(let i=0;i<6;i++)w.moves['wild'+i]={x:8.5,z:7.5,at:0}
assert(api.trimAnimalTracks(w))
assert(!api.trimAnimalTracks(w))
assert.equal(Object.keys(w.moves).filter(k=>!k.startsWith('wild')).length,140)
assert.equal(Object.keys(w.moves).filter(k=>k.startsWith('wild')).length,1)
const pop=api.population(w)
assert.equal(pop.filter(x=>!x.wild).length,140)
assert.equal(pop.filter(x=>x.wild).length,4)
assert.equal(w.life.deer,72)
api.disperseWildlife(w,0,2,5000)
assert.equal(Object.values(w.migration).reduce((n,a)=>n+Object.keys(a).length,0),140)
assert.equal(w.life.deer,72)
const apiPost=async body=>(await (await worker.fetch(new Request('http://localhost/play',{method:'POST',body:JSON.stringify(body)}),{DB})).json())
let joined=await apiPost({op:'join'})
assert(joined.p&&joined.w)
const old=await DB.prepare('SELECT * FROM saves WHERE code=?').bind(joined.code).first()
let saved=JSON.parse(old.state)
saved.worlds[0]=w
await DB.prepare('UPDATE saves SET state=?, rev=rev+1 WHERE code=? AND rev=?').bind(JSON.stringify(saved),joined.code,old.rev).run()
let loaded=await apiPost({op:'join',code:joined.code,key:joined.p.key})
assert.equal(loaded.w.life.deer,72)
assert.equal(Object.keys(loaded.w.migration.deer).length,14)
let move=await apiPost({op:'relocate',code:loaded.code,key:loaded.p.key,seq:loaded.p.seq,i:133,v:'deer',ordinal:25,x:7.5,z:7.5})
assert.match(move.error,/Animal unavailable/)
console.log('80% wildlife reduction: 720→140 tracked/rendered animals, 23→4 visitors, intact food-web indices, save cleanup and target validation passed.')
