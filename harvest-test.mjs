import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=['world','guardian','ecology','sim','heritage','foundry'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
new Function('assert',source+`
const {sin,cos}=Math,tau=2*Math.PI
const p=player(0,'owner'),s={players:[p],worlds:{0:habitat()},day:1}
let w=s.worlds[0]
awaken(w,1,0)
let play=(i,opts)=>act(s,p,{op:'harvest',i,...opts},0)
w.tiles[133]={id:0,kind:'grove'}
w.life.oak=15
let slots=()=>treeSlots(w,133,0,w.tiles)
assert.deepEqual(slots(),[0,1,2,3])
play(133,{treeSlot:1})
assert.deepEqual(slots(),[0,2,3])
assert.throws(()=>play(133,{treeSlot:1}))
assert.throws(()=>play(133,{treeSlot:7}))
w=s.worlds[0]=JSON.parse(JSON.stringify(w))
advance(s,26)
assert(!slots().includes(1))
act(s,p,{op:'renew',i:133,beam:'grow'},0)
assert(slots().includes(1))
play(133,{treeSlot:1,beam:"harvest"})
assert.deepEqual(slots(),[])
assert.equal(w.tiles[133].kind,"plot")
advance(s,26);assert.deepEqual(slots(),[])
act(s,p,{op:"build",i:133,v:"grove"},0);assert(slots().length>0)
w.tiles[134]={id:0,kind:'home',stripped:1}
let wood=p.bag.wood
play(134,{salvage:'home'})
assert.equal(p.bag.wood-wood,3)
assert.equal(w.tiles[134].kind,'plot')
assert.throws(()=>play(134,{salvage:'home'}))
w.tiles[135]={id:0,kind:'plot',yard:true}
w.houses={135:{i:135,owner:0,cells:{0:1,144:2,288:3}}}
play(135,{salvage:'workshop'})
assert.equal(w.houses[135],undefined);assert.equal(w.tiles[135].kind,"plot")
advance(s,26)
assert.equal(w.tiles[134].kind,'plot')
assert.equal(w.houses[135],undefined);assert.equal(w.tiles[135].kind,"plot")
for(let pts of lodge('home',true).map(f=>f[0])){
 let result=sliceStructure(pts,.13)
 assert(result.every(([x,y,z])=>y<=.13&&Number.isFinite(x+z)))
}
`)(assert)
console.log('Persistent trees, explicit restoration, legacy salvage, workshop clearance and clipping passed')
