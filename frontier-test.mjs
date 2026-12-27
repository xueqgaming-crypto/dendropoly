import fs from 'node:fs'
import assert from 'node:assert/strict'
let code=['world','guardian','ecology','sim','roam','building'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
const api=new Function('assert','canvas','document','window','addEventListener',code+`
 const sin=Math.sin,cos=Math.cos,tau=Math.PI*2
 const P=player(0,'x'),q=player(1,'y'),w=habitat(),s={worlds:{0:w},players:[P,q],day:1},S={w}
 let padActive=false,pos=[],keys={},yaw=0,pitch=0,reduce=true,vy=0,stepPhase=0,cameraY=0,terrainTiles=w.tiles
 const surfaceY=(x,z,k)=>elevation(x,z,k,w.tiles)
 awaken(w,1,0)
 const play=(op,args={},p=P)=>act(s,p,{op,...args},Date.now())
 const ids=new Set()
 for(let x=MIN;x<MAX;x++)for(let z=MIN;z<MAX;z++){
 let i=indexAt(x,z);assert(validPlot(i));assert.equal(tx(i),x);assert.equal(tz(i),z);ids.add(i)
 }
 assert.equal(ids.size,2916)
 play('buy',{i:133,r:'wood'});play('homestead',{i:133})
 pos=P.pos.slice();cameraY=pos[1];pitch=-.37
 let h=w.houses[133],aimed=aimCell(h)
 assert(aimed.add>=0)
 play('block',{i:133,v:1,cell:aimed.add});assert.equal(aimCell(h).remove,aimed.add)
 assert.throws(()=>play('block',{i:133,v:2,cell:aimed.add},q))
 play('block',{i:133,v:0,cell:aimed.add});play('cabin',{i:133})
 assert.equal(Object.keys(JSON.parse(JSON.stringify(s)).worlds[0].houses[133].cells).length,356)
 keys.KeyW=1
 for(let j=0;j<100;j++)move(1/60)
 assert(pos[2]>7.45&&pos[2]<7.7,'Player should enter through the door')
 for(let j=0;j<120;j++)move(1/60)
 assert(pos[2]<7.71,'Back wall must stop movement')
 for(let j=0;j<1440;j++)turnView(Math.PI/180,0)
 assert(Math.abs(yaw-8*Math.PI)<1e-10)
 turnView(0,10);assert.equal(pitch,LIMIT);turnView(0,-20);assert.equal(pitch,-LIMIT)
 let i=indexAt(18,9)
 P.pos=[17.95,.5,9.5]
 let before=P.bag.wood
 play('claim',{i,r:'wood'});assert.equal(P.bag.wood,before-frontierCost(i,0));assert.equal(P.harvest,undefined)
 assert.equal(w.tiles[i].id,P.id)
 assert.throws(()=>play('claim',{i:indexAt(23,9),r:'wood'}))
 play('move',{v:[18.1,.5,9.5]});assert.equal(P.pos[0],18.1)
 console.log('Passed: 2916 parcel IDs, placement, removal, ownership, cottage save, doorway and wall collisions, 4 full turns, pitch limits and frontier claim')
 `)
api(assert,{}, {addEventListener(){}},{addEventListener(){}},()=>{})
