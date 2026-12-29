import assert from 'node:assert/strict'
import fs from 'node:fs'
const {residentCount,arrival,fieldCrew,crewRig}=new Function('class Image {}\n'+['world','settlement'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')+'\nreturn {residentCount,arrival,fieldCrew,crewRig}')()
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

// Exercise the same route planner and movement integrator as both cameras.
const simulate=new Function('assert', 'class Image {}\n'+['world','settlement'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')+`
streetLots.set(133,{x:7,z:7,kind:'home'})
team=[0,3].map((j,n)=>({j,x:n?7.74:7.26,z:7.878,distance:0,trip:0,path:[],pause:0}))
let conversations=0
for(let i=0;i<900;i++){
 advanceCrew(1/60)
 let [a,b]=team
 assert(b.x-a.x>.2)
 if(a.chat){assert(b.chat&&a.partner===3&&b.partner===0);conversations++}
}
assert(conversations>0&&team.every(a=>a.distance>.3))
streetLots.set(134,{x:8,z:7,kind:'pool'})
streetLots.set(135,{x:9,z:7,kind:'lab'})
let mina={j:4,x:7.6,z:7.878,path:[],trip:0}
visit(mina)
assert.equal(Math.floor(mina.path.at(-1)[0]),8)
for(let trip=0;trip<10;trip++){
 visit(mina)
 assert(mina.path.every(([x])=>x<9),'Do not walk through a wetland to reach a lab')
}
`)
simulate(assert)
console.log('Station patrol, two-way conversations and wetland routes passed')
