import fs from 'node:fs'
import assert from 'node:assert/strict'
const code=['world','ecology','guardian','sim','council','avenues'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
const api=new Function(code+'\nreturn {player,habitat,act,advance,awaken,recommend,canEnergize,validPlot,indexAt,tx,tz,lot,milestones,groundCover,disperseWildlife,roadGrade,developedDistrict}')()
const {player,habitat,act,advance,awaken,recommend,canEnergize,validPlot,indexAt,tx,tz,lot,milestones,groundCover,disperseWildlife,roadGrade,developedDistrict}=api
const p=player(0,'key'),w=habitat(),s={day:1,players:[p],worlds:{0:w},time:Date.now()}
awaken(w,1,0)
p.mode='surface'
let site=indexAt(1,11)
assert(canEnergize(w,site,0,p.id))
let state={p:{...p,mode:'map'},w,colonies:[0],day:1,selected:site,directed:true}
let a=recommend(state)
assert.equal(a.op,'buy');assert.equal(a.opts.i,site)
act(s,p,{op:'buy',i:site,r:a.opts.r,beam:'grow',quickGuide:true},Date.now())
assert.deepEqual(Object.keys(w.tiles),[String(site)])
a=recommend(state)
assert.equal(a.op,'build');assert.equal(a.opts.i,site)
act(s,p,{op:'build',i:site,v:a.opts.v,guided:true,beam:'grow',quickGuide:true},Date.now())
assert.equal(w.tiles[site].kind,'grove')
assert.deepEqual(Object.keys(w.tiles),[String(site)])
// The next council construction cannot be applied to an already constructed target.
w.life.fungus=6;w.life.worm=6;w.life.oak=6
a=recommend(state);assert(a.op==='wait'||a.op==='stock'||a.op==='nursery')
assert.deepEqual(Object.keys(w.tiles),[String(site)])
// A later era changes neither an earlier parcel's road level nor unseeded bare terrain.
assert.equal(roadGrade(w.tiles[site]),0)
p.era=5
assert.equal(roadGrade(w.tiles[site]),0)
assert.equal(groundCover(indexAt(2,11),0,w.tiles,0),0)
assert.equal(groundCover(site,0,w.tiles,0),1)
assert.equal(groundCover(indexAt(2,11),0,{...w.tiles,[indexAt(2,11)]:{kind:'plot',seedCover:2}},0),.23)
assert.equal(groundCover(indexAt(2,11),0,w.tiles,1),1,'Legacy green worlds retain natural terrain')
// No wildlife creates neutral developments outside energized land.
w.life.deer=72;w.life.rabbit=72;w.life.bee=72
for(let j=1;j<=50;j++)disperseWildlife(w,0,j,j*5000)
assert.deepEqual(Object.keys(w.wildGrowth),[])
assert.deepEqual(Object.keys(w.tiles),[String(site)])
// Regional progress depends on developed parcel count, not forced geographic span.
let grid=habitat();p.era=2
for(let z=7;z<10;z++)for(let x=7;x<10;x++)grid.tiles[indexAt(x,z)]={id:0,kind:'grove',developmentEra:2}
assert.equal(developedDistrict(grid,p).span,3)
assert.equal(milestones(p,grid,1).find(a=>a[0]==='districts')[1],true)
let compact=habitat(),p2=player(0,'compact'),s2={day:10,players:[p2],worlds:{0:compact}}
p2.era=2
let chosen=indexAt(7,7),unchosen=indexAt(8,7)
compact.tiles[chosen]={kind:'grove',id:0,developmentEra:1};compact.tiles[unchosen]={kind:'bloom',id:0,developmentEra:1}
act(s2,p2,{op:'improve',i:chosen,beam:'grow',quickGuide:true},1000)
assert.equal(compact.tiles[chosen].localLevel,1);assert.equal(compact.tiles[unchosen].localLevel,undefined)
assert.equal(roadGrade(compact.tiles[chosen]),1);assert.equal(roadGrade(compact.tiles[unchosen]),0)
assert.equal(developedDistrict(compact,p2).work,3)
for(let j=0;j<5;j++)act(s2,p2,{op:'improve',i:chosen,beam:'grow',quickGuide:true},1000)
assert.equal(developedDistrict(compact,p2).work,8);assert.equal(developedDistrict(compact,p2).count,2)
assert.equal(milestones(p2,compact,1).find(a=>a[0]==='districts')[1],true)
assert.throws(()=>act(s2,p2,{op:'improve',i:chosen,beam:'grow',quickGuide:true},1000),/intact developed parcel/)
assert.throws(()=>act(s2,p2,{op:'improve',i:indexAt(9,7),beam:'grow',quickGuide:true},1000),/intact developed parcel/)
assert.equal(Object.keys(compact.tiles).length,2)

console.log('Directed first claim/build stays on exact aimed parcel; compact milestone, local roads and seeding, and no autonomous wildlife development passed')
