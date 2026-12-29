import fs from 'node:fs'
import assert from 'node:assert/strict'
const modules=['world','ecology','guardian','sim'].map(f=>fs.readFileSync('src/'+f+'.js','utf8'))
const {act,player,habitat,termiteDay,termiteWave,termitePosition,laserDelay}=new Function(
 modules.join('\n')+'\nreturn {act,player,habitat,termiteDay,termiteWave,termitePosition,laserDelay}'
)()
const w=habitat(),p=player(0,'host'),s={players:[p],worlds:{0:w},day:8}
let time=Date.now()
function tick(){
 p.seen=time;p.alerts=[]
 termiteDay(s,w,0,time)
}
const upgrade=level=>act(s,p,{op:'laserUpgrade',level},time)
w.tiles[133]={id:0,kind:'plot',excavation:1}
w.termiteNext={0:8}
tick()
assert.equal(w.termites[0],undefined)
assert.throws(()=>upgrade(1),/researchers/)
w.tiles[133].kind='home'
s.day+=2
tick()
let a=w.termites[0]
assert.deepEqual(a.hp,[4,2,2,2,4])
const fire=(i,owner=0)=>act(s,p,{op:'termiteLaser',i,owner,swarm:a.id,beam:'harvest'},time)
assert.throws(()=>fire(0,1),/gone/)
fire(0)
assert.equal(a.hp[0],3)
assert.throws(()=>fire(0),/recharging/)
const recoil=termitePosition(a,0,time+140,w)
assert.ok(recoil[1]>termitePosition({...a,hits:{}},0,time+140,w)[1])
w.termites=JSON.parse(JSON.stringify(w.termites))
a=w.termites[0]
assert.equal(a.hp[0],3)
const delay=laserDelay(p)
upgrade(1)
assert.ok(laserDelay(p)<delay)
assert.throws(()=>upgrade(2),/researchers/)
time+=laserDelay(p);fire(0)
assert.equal(a.hp[0],1)
for(let i=0;i<a.hp.length;i++)while(a.hp[i]){time+=laserDelay(p);fire(i)}
assert.equal(p.harvestPoints,5)
assert.equal(p.swarmWins,1)
assert.equal(w.termites[0],undefined)
assert.equal(w.termiteNext[0],s.day+10)
p.swarmWins=2
upgrade(2)
assert.throws(()=>upgrade(3),/researchers/)
p.swarmWins=5
upgrade(3)
assert.throws(()=>upgrade(4))
const last=termiteWave({...p,swarmWins:200},133,0,s.day,time)
assert.equal(last.hp.length,14)
assert.ok(last.hp[0]>a.maxHp[0])
w.termites[0]=last
time=last.due
termiteDay(s,w,0,time)
assert.equal(w.tiles[133].kind,'home','absent player')
tick()
assert.equal(w.tiles[133].kind,'plot')
assert.equal(w.tiles[133].id,0)
assert.equal(w.tiles[133].excavation,1)
assert.equal(w.lastBreach.site,133)
w.tiles[133].kind='home'
w.tiles[134]={id:0,kind:'barracks',fort:2}
w.termites[0]=termiteWave(p,133,0,s.day,time)
time=w.termites[0].due
tick()
assert.equal(w.tiles[133].kind,'home')
assert.equal(w.termites[0].hp.filter(x=>!x).length,3)
console.log('Termite health, recoil, save roundtrip, upgrades, cooldown, waves and defenses passed')

// Only successful cuts create matter. An existing save needs no schema upgrade.
const valley=habitat(),owner=player(0,'owner'),other=player(1,'second')
const state={worlds:{0:valley},day:12,players:[owner,other]}
valley.tiles[133]={kind:'home',id:0}
valley.tiles[134]={kind:'plot',id:0}
valley.tiles[135]={kind:'home',id:1}
const place=(i=133)=>act(state,owner,{op:'rematerialize',i},time)
const cut=()=>act(state,owner,{op:'excavate',i:134},time)
assert.throws(()=>place(),/empty/)
cut()
assert.throws(cut,/recharging/)
assert.equal(owner.matter,1)
assert.throws(()=>place(135),/own parcel/)
assert.equal(owner.matter,1)
for(let i=0;i<3;i++){time+=650;cut()}
assert.equal(owner.matter,4)
place()
assert.throws(()=>place(),/recharging/)
for(let i=0;i<2;i++){time+=650;place()}
assert.throws(()=>place(),/full strength/)
assert.equal(owner.matter,1)
const saved=JSON.parse(JSON.stringify(state))
assert.equal(saved.players[0].matter,1)
assert.equal(saved.worlds[0].tiles[133].wall,3)
valley.termites={0:termiteWave(owner,133,0,state.day,time)}
for(let i=2;i>=0;i--){
 time=valley.termites[0].due;owner.seen=time;owner.alerts=[];state.day+=5
 termiteDay(state,valley,0,time)
 assert.equal(valley.tiles[133].wall||0,i)
 assert.equal(valley.tiles[133].kind,'home')
 assert.equal(valley.wallHit.hp,i)
}
place()
assert.equal(valley.tiles[133].wall,1)
assert.equal(owner.matter,0)
valley.tiles[134].cuts[12]=8
assert.throws(cut,/fully excavated/)
assert.equal(owner.matter,0)
console.log('Matter accounting, ownership, wall layering, persistence, interception and repair passed')
const {wallFloor}=new Function(modules.join('\n')+'\nreturn {wallFloor}')()
assert.ok(wallFloor(valley,7.035,7.23)>.04)
assert.equal(wallFloor(valley,7.035,7.5),0)
