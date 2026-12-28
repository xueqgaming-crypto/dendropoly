import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const source=fs.readFileSync('src/pad.js','utf8')
const start=source.indexOf('function harvestSurfaceRay(){')
const end=source.indexOf('function beamHint(',start)
const ctx={pos:[.5,.5,.5],bob:0,lift:0,yaw:0,pitch:0,sin:Math.sin,cos:Math.cos,MIN:0,MAX:55,
 P:{k:0},S:{w:{houses:{}}},terrainTiles:{},performance:{now:()=>0},
 inBounds:(x,z)=>x>=0&&x<55&&z>=0&&z<55,indexAt:(x,z)=>Math.floor(x)+55*Math.floor(z),
 tx:i=>i%55,tz:i=>Math.floor(i/55),surfaceY:()=>0,rand:()=>.5,
 groundCover:()=>1,succession:()=>0,strain:()=>0,treeSlots:()=>[],canopyProfile:()=>({factor:1}),
 lodge:()=>[[[[-.2,0,-.2],[.2,0,-.2],[.2,.8,.2],[-.2,.8,.2]]]],keptFace:()=>true,
 blockAt:(h,x,y,z)=>z>=h.start&&z<=h.start+.05&&y>=.45&&y<=.55}
vm.createContext(ctx)
vm.runInContext(source.slice(start,end),ctx)
ctx.S.w.houses[0]={start:.515,cells:{0:1}}
let near=ctx.harvestSurfaceRay()
assert.equal(near.i,0);assert(near.depth<.065)
ctx.S.w.houses={};ctx.terrainTiles[55*42]={kind:'home'}
let far=ctx.harvestSurfaceRay()
assert.equal(far.i,55*42);assert(far.depth>40)
ctx.terrainTiles={};ctx.pitch=-Math.PI/2
assert.equal(ctx.harvestSurfaceRay().i,0)
ctx.pitch=0
assert.equal(ctx.harvestSurfaceRay(),null)
console.log('Harvest ray: close workshop, distant building, direct ground and empty sky passed')
