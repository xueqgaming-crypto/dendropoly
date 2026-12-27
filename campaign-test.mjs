import fs from 'node:fs'
import assert from 'node:assert/strict'
let {player,advance,habitat,awaken,act,pilotAction,counts}=new Function(['world','ecology','guardian','sim','council','pilot'].map(x=>fs.readFileSync('src/'+x+'.js','utf8')).join('\n')+';return {player,advance,habitat,awaken,act,pilotAction,counts}')()
for(let gap of [1,0,5,20]){
let p=player(0,''),s={day:1,players:[p],worlds:{0:habitat()}}
awaken(s.worlds[0],1,0)
if(gap===5)Object.assign(s.worlds[0],{soil:1,clean:3,health:12})
for(let j=0;j<350;j++){
 let a=pilotAction({p,w:s.worlds[p.k],day:s.day,colonies:Object.keys(s.worlds).map(Number)})
 if(gap===1||j>344)console.log(s.day,p.era,a.label)
 if(a.op==='done')break
 if(a.op!=='wait')act(s,p,{op:a.op,...a.opts},s.day*5000)
 if(s.worlds[p.k])awaken(s.worlds[p.k],s.day,p.k)
 advance(s,gap||Number(a.op==='wait'))
}
assert.equal(p.era,10);assert.equal(Object.keys(s.worlds).length,4);assert(counts(s.worlds[p.k],0).nexus)
console.log('Completed at day',s.day,'gap',gap)
}
const pilot=new Function(['world','ecology','guardian','sim','council','pilot'].map(x=>fs.readFileSync('src/'+x+'.js','utf8')).join('\n')+';return newPilot()')()
let victory=0
for(let j=0;j<550;j++){
 let frame=pilot()
 if(frame.a.op==='done'){
 console.log('Watch mode ·',frame.day,frame.colonies.length,frame.sites)
 if(++victory===2){assert.equal(frame.colonies.length,32);break}
 }
}
assert.equal(victory,2)
let p=player(0,''),w=habitat(),s={day:1,players:[p],worlds:{0:w}}
awaken(w,1,0)
for(let [i,kind] of ['home','lab','mill','bloom'].entries())w.tiles[i]={id:0,kind}
p.pop=12;w.life.clover=6
act(s,p,{op:'policy',v:'scholars'},0)
advance(s,1)
assert.equal(p.flow.data,10+Number(w.health>=45))
assert(p.alerts.some(x=>x.includes('Forge')))
assert.throws(()=>act(s,p,{op:'policy',v:'invalid'},0))
console.log('Worker assignment, production and shortage verified')
