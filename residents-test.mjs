import assert from 'node:assert/strict'
import fs from 'node:fs'
const {residentCount,arrival,fieldCrew,crewRig}=new Function('class Image {}\n'+fs.readFileSync('src/settlement.js','utf8')+'\nreturn {residentCount,arrival,fieldCrew,crewRig}')()
let p={id:0,pop:0},w={tiles:{0:{id:0,kind:'plot'},1:{id:0,kind:'grove'},2:{id:1,kind:'home'}}}
assert.equal(residentCount(w,p),0)
for(let [i,kind] of ['home','lab','sun','barracks','mill'].entries()){
 w.tiles[i+3]={id:0,kind}
 assert.equal(residentCount(w,p),Math.min(8,2*(1+i)))
}
assert.deepEqual(arrival.slice(0,2).map(i=>fieldCrew[i][0]),['Hikaru Aoi','Ren Kuroda'])
assert.equal(new Set(arrival).size,8)
assert.equal(crewRig.length,8)
p.pop=30
w.tiles[3].stripped=true
w.tiles[4].ash=true
assert.equal(residentCount(w,p),6)
for(let t of Object.values(w.tiles))t.stripped=true
assert.equal(residentCount(w,p),0)
console.log('NEREA staffing tests passed')
