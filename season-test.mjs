import fs from 'node:fs'
import assert from 'node:assert/strict'
const js=['world','guardian','ecology','sim','survey','heritage','foundry'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
new Function('assert',js+`
const sin=Math.sin,cos=Math.cos,tau=Math.PI*2
let w=habitat(),p=player(0,'a'),s={day:1,players:[p],worlds:{0:w}}
awaken(w,1,0)
const play=(op,i=133,args={})=>act(s,p,{op,i,...args},100)
play('harvest');assert(p.bag.wood>40)
play('harvest');assert.equal(strain(w,133),2)
let old=p.bag.wood;play('buy',133,{r:'seed'});assert.equal(old,p.bag.wood)
play('walk',134,{x:8.13,z:7.27});assert.deepEqual(p.pos,[8.13,0,7.27])
play('return');let i=indexAt(20,20);play('walk',i,{x:20.6,z:20.43});assert.equal(p.pos[0],20.6)
play('return');play('homestead');p.bag.ore=0;old=p.bag.wood
assert.throws(()=>play('cabin'),/ore/);assert.equal(old,p.bag.wood)
p.bag.wood=1
for(let j=0;j<24;j++)play('block',133,{cell:j+48,v:1})
assert.throws(()=>play('block',133,{cell:72,v:1}),/wood/)
play('return');w.life.fish=3
assert.throws(()=>play('relocate',134,{v:'fish',ordinal:1,x:8.5,z:7.5}),/habitat/)
w.tiles[134]={kind:'pool',id:0}
play('relocate',134,{v:'fish',ordinal:1,x:8.5,z:7.5});assert.equal(w.moves.fish1.x,8.5)
w.tiles[135]={kind:'grove',id:0};w.life.deer=3;w.life.oak=12
play('harvest',135);assert.equal(w.life.deer,2);assert.equal(w.picked[135].loss,3)
w.tiles[136]={kind:'grove',id:0}
let storm={start:14,x:10.5,z:7.5,u:1,v:0,mx:1,mz:1,speed:1,lost:0}
w.twister={...storm};galeStep(w,0,16,16);assert(w.windfall[136].loss>0)
w.twister={...storm,mx:10.5,mz:7.5};galeStep(w,0,16,16);assert(w.twister.saved)
for(let j=0;j<5;j++)play('harvest',135)
assert.equal(strain(w,135),4);assert.equal(localTrees(w,135,0),0)
assert.deepEqual(harvestPlan(w,135,0).goods,{ore:1})
advance(s,5);assert.equal(strain(w,135),3)
advance(s,15);assert(!w.picked[135]);assert.equal(w.tiles[135].kind,"plot");assert.equal(localTrees(w,135,0),0);play("build",135,{v:"grove"});assert(localTrees(w,135,0)>0)
w.tiles[136]={id:0,kind:'home'}
let previousWood=p.bag.wood
assert.throws(()=>play('harvest',136))
play('harvest',136,{salvage:'home'})
assert.equal(p.bag.wood,previousWood+4)
assert.throws(()=>play('harvest',136,{salvage:'home'}))
assert(!w.tiles[136].rebuildKind)
advance(s,21)
assert.equal(w.tiles[136].kind,'plot')
for(let type of stations)for(let [pts,c] of lodge(type,true)){assert(pts.flat().every(Number.isFinite));assert(c.every(Number.isFinite))}
const W=1440,H=900,cx=8,cz=8,P=p,scale=()=>135,terrainTiles={},surfaceY=(x,z,k)=>height(x,z,k)
let mapRoll=0,mapTilt=Math.asin(.55),angle;for(let angle0 of [.1,1,2.9,4.2]){
 angle=angle0
 let x=7.18,z=7.28,y=height(x,z,0)
 let hit=surveyPoint((W-245)/2+((x-cx)*cos(angle)-(z-cz)*sin(angle))*scale(),H/2+(((x-cx)*sin(angle)+(z-cz)*cos(angle))*.55-y*.835)*scale())
 assert(Math.hypot(hit.x-x,hit.z-z)<.001)
}
`)(assert)
console.log('Harvest, dismantling, regrowth, exact walk, construction costs, relocation, storm interception and detailed meshes passed')
new Function('assert',js+`
let wet={kind:'pool',pond:true},tiles={133:wet}
for(let seed of [0,1,882,488848]){
 valleySeed=seed
 for(let j=0;j<360;j++){
 let a=j*Math.PI/180,r=basinRadius(133,a)
 assert(r>.375&&r<.48)
 for(let shift of [-.001,.001]){
 let x=7.5+Math.cos(a)*(r+shift),z=7.5+Math.sin(a)*(r+shift)
 assert.equal(surfaceClass(x,z,0,tiles),shift<0?'water':'land')
 assert.equal(acceptsAnimal('fish',x,z,0,tiles),shift<0)
 }}
 assert.equal(surfaceClass(7.05,7.05,0,tiles),'land')
}
`)(assert)
console.log('Shore boundaries and fish habitat verified across 4 seeds and 360 bearings')
