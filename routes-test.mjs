import assert from 'node:assert/strict'
import fs from 'node:fs'
const code=['world','guardian','ecology','sim','settlement'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
new Function('assert','Image',code+`
let p=player(0,'host'),w=habitat(),s={day:1,players:[p],worlds:{0:w}},now=1000
awaken(w,1,0)
p.era=5
const play=(op,opts={})=>act(s,p,{op,...opts},now+=500)
play('spaceChoice',{v:'later'})
assert(terrestrialPath(p))
play('spaceChoice',{v:'accepted'})
assert(!terrestrialPath(p))
assert(!w.singularity)
w.tiles[133]={id:0,kind:'plot'}
w.tiles[134]={id:0,kind:'home'}
assert.equal(residentCount(w,p),2)
for(let i=0;i<6;i++)play('excavate',{i:133})
assert.equal(w.compression.mass,60)
assert(!w.singularity)
for(let i=0;i<5;i++)play('excavate',{i:133})
assert.equal(w.singularity.source,'dematerializer')
assert.equal(residentCount(w,p),0)
const backup=structuredClone(s)
assert.equal(w.singularity.choice,'observe')
assert(w.singularity.automatic)
assert.throws(()=>play('completeTundra'),/progress/)
// The automatic black hole is slow by default but the initiator may explicitly accelerate.
const accelerated=structuredClone(s),aw=accelerated.worlds[0],ap=accelerated.players[0]
const other=player(1,'guest');accelerated.players.push(other)
assert.throws(()=>act(accelerated,other,{op:'singularityTundra'},now),/No active/)
act(accelerated,ap,{op:'singularityTundra'},now)
assert.equal(aw.singularity.choice,'tundra');assert(aw.singularity.accelerated)
const deadline=aw.singularity.tundraAt
act(accelerated,ap,{op:'singularityTundra'},now+500)
assert.equal(aw.singularity.tundraAt,deadline,'repeat selection cannot extend transition')
assert.throws(()=>act(accelerated,ap,{op:'completeTundra'},deadline-1),/progress/)
act(accelerated,ap,{op:'completeTundra'},deadline)
assert(aw.singularity.done&&aw.aftermath)
assert.equal(ap.era,5);assert(ap.bag.wood>=12&&ap.bag.seed>=8)
act(accelerated,ap,{op:'completeTundra'},deadline+10)
assert(aw.aftermath,'completion is idempotent')
w.tiles[135]={kind:'tower',id:0}
w.tiles[141]={kind:'tower',id:0}
function days(n){for(let i=0;i<n;i++){s.day++;stepSingularity(s,w,0)}}
assert.equal(w.singularity.duration,72)
const legacy=structuredClone(s)
const old=legacy.worlds[0]
delete old.singularity.duration
for(let i=0;i<36;i++){legacy.day++;stepSingularity(legacy,old,0)}
assert(old.aftermath)
days(1)
assert(!w.aftermath && !w.tiles[135].ash)
days(13)
assert(w.tiles[135].ash && !w.tiles[141].ash)
days(57)
assert(w.tiles[141].ash && !w.aftermath)
days(1)
assert(w.aftermath.fireUntil>s.day)
assert.equal(w.singularity.mass,old.singularity.mass)
assert.equal(w.singularity.radius,old.singularity.radius)
assert.deepEqual(w.tiles,old.tiles)
assert.equal(p.era,5)
play('build',{i:134,v:'home'})
assert(!w.tiles[134].ash)
assert.equal(residentCount(w,p),2)
s=backup;p=s.players[0];w=s.worlds[0]
// Legacy uncommitted singularities still offer manual choices.
delete w.singularity.choice;delete w.singularity.automatic;delete w.singularity.tundraAt
play('singularityRebirth')
now+=16000
play('completeRebirth')
assert.equal(p.rebirths,1)
assert.equal(p.era,1)
assert(!s.worlds[0].singularity)
`)(assert,class Image {})
console.log('Optional frontier, compression, tundra rebuilding and rebirth passed')

// Rejoining must preserve the slow valley collapse, including the final day.
const {DB}=await import('./local.mjs')
const worker=(await import('./worker/index.js')).default
let clock=Date.now(),realNow=Date.now
Date.now=()=>clock
try{
 let current
 async function play(op,args={}){
  let request={op,code:current?.code,key:current?.p.key,seq:current?.p.seq,...args}
  current=await (await worker.fetch(new Request('http://localhost/play',{method:'POST',body:JSON.stringify(request)}),{DB})).json()
  assert(!current.error,current.error)
 }
 await play('join',{seed:42})
 await play('soilStart')
 async function beam(){clock+=650;await play('excavate',{i:133,x:7.5,z:7.5})}
 for(let i=0;i<5;i++)await beam()
 assert.equal(current.w.compression.mass,50)
 clock+=3100
 await beam()
 assert.equal(current.w.compression.mass,10)
 for(let i=0;i<8;i++)await beam()
 assert(!current.w.singularity)
 await beam()
 assert.equal(current.w.singularity.tundraAt,undefined)
 assert.equal(current.w.singularity.choice,'observe')
 assert(!current.w.aftermath)
 clock+=5100
 await play('join')
 assert(!current.w.singularity.done&&!current.w.aftermath)
 for(let i=1;i<71;i++){
  clock+=5000
  await play('sync')
  assert(!current.w.aftermath)
 }
 clock+=5000
 await play('sync')
 assert(current.w.singularity.done&&current.w.aftermath)
 assert.equal(current.w.tiles[133].id,0)
 await play('sync')
 assert(current.w.aftermath)
 // Independent second save: explicitly accelerate and verify the server
 // commits the selected ending after reconnect without a client-only timer.
 current=undefined
 await play('join',{seed:43});await play('soilStart')
 for(let i=0;i<12&&!current.w.singularity;i++)await beam()
 assert(current.w.singularity?.automatic&&!current.w.aftermath)
 await play('singularityTundra')
 const end=current.w.singularity.tundraAt
 assert(current.w.singularity.accelerated&&current.w.singularity.choice==='tundra')
 clock+=4000;await play('join')
 assert.equal(current.w.singularity.tundraAt,end)
 assert(!current.w.aftermath)
 clock=end;await play('sync')
 assert(current.w.aftermath&&current.w.singularity.done)
 await play('completeTundra')
 assert(current.w.aftermath)
}finally{Date.now=realNow}
console.log('Beam cooldown, ten-hit collapse and 72-day observation and automatic aftermath passed')
