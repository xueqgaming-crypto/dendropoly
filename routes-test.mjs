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
for(let i=0;i<30;i++)play('excavate',{i:133})
assert.equal(w.compression.mass,60)
assert(!w.singularity)
for(let i=0;i<20;i++)play('excavate',{i:133})
assert.equal(w.singularity.source,'dematerializer')
assert.equal(residentCount(w,p),0)
const backup=structuredClone(s)
play('singularityTundra')
assert.throws(()=>play('completeTundra'),/progress/)
now+=8000
play('completeTundra')
assert(w.aftermath.fireUntil>s.day)
assert.equal(p.era,5)
play('build',{i:134,v:'home'})
assert(!w.tiles[134].ash)
assert.equal(residentCount(w,p),2)
s=backup;p=s.players[0];w=s.worlds[0]
play('singularityRebirth')
now+=16000
play('completeRebirth')
assert.equal(p.rebirths,1)
assert.equal(p.era,1)
assert(!s.worlds[0].singularity)
`)(assert,class Image {})
console.log('Optional frontier, compression, tundra rebuilding and rebirth passed')
