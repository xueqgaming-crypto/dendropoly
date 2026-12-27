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
for(let i=0;i<4;i++)play('excavate',{i:133})
assert.equal(w.singularity.source,'dematerializer')
assert.equal(residentCount(w,p),0)
const backup=structuredClone(s)
assert.equal(w.singularity.choice,'tundra')
assert(w.singularity.automatic)
assert.throws(()=>play('singularityTundra'),/already/)
assert.throws(()=>play('completeTundra'),/progress/)
now+=8000
play('completeTundra')
assert(w.aftermath.fireUntil>s.day)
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

// An unattended transition must finish even when the owner closes the game.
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
 assert.equal(current.w.singularity.tundraAt,clock+5000)
 assert(!current.w.aftermath)
 clock+=5100
 await play('join')
 assert(current.w.singularity.done&&current.w.aftermath)
 assert.equal(current.w.tiles[133].id,0)
 await play('sync')
 assert(current.w.aftermath)
}finally{Date.now=realNow}
console.log('Beam cooldown, ten-hit collapse and automatic aftermath on reconnect passed')
