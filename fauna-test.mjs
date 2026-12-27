import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=['world','fauna','wildlife'].map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n')
const {fieldPose,wildlifeFrames,wildlifeStates,spriteMetrics,routeProgress,trailClock}=new Function(
 'class Image{};const {sin,cos}=Math,tau=2*Math.PI;'+source+
 ';return {fieldPose,wildlifeFrames,wildlifeStates,spriteMetrics,routeProgress,trailClock}')()
let count=0
for(const [type,states] of Object.entries(wildlifeStates)){
 const rows=wildlifeFrames[type],seen=new Set()
 assert.equal(rows.length,5)
 for(const frames of rows)for(const [x,y,w,h] of frames){
 assert(x>=0&&y>=0&&x+w<=1024&&y+h<=1024)
 count++
 }
 for(let seed=1;seed<7;seed++){
 const a={type,seed}
 let old
 for(let t=0;t<50000;t+=40){
 const speed=[0,.04,.15,.38,0][Math.floor(t/2000)%5]
 const action=['Fishing','Stalking','Evading','Roaming'][Math.floor(t/3100)%4]
 old=fieldPose(a,t,speed,action,t*.008,old,Math.sin(t*.004),12)
 assert(old.frame&&old.lift>=0&&Math.abs(old.facing)===1)
 assert(spriteMetrics(type,old.frame,12,old.row).every(v=>v>0&&Number.isFinite(v)))
 seen.add(old.state)
 }
 a.migration={at:10000}
 assert.equal(routeProgress(a,10000),0)
 assert.equal(routeProgress(a,15000),1)
 assert.notEqual(trailClock(a,1000).u,trailClock({...a,seed:seed+1},1000).u)
 }
 assert.deepEqual([...seen].sort(),[...states].sort(),type)
}
console.log(count,'atlas frames, all six state machines, independent clocks and migration endpoints passed')
