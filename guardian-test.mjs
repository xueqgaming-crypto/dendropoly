import assert from 'node:assert/strict'
import fs from 'node:fs'
const {act,advance,habitat,player,awaken,elevation,waterLevel,surfaceClass}=new Function(['world','ecology','guardian','sim'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')+';return {act,advance,habitat,player,awaken,elevation,waterLevel,surfaceClass}')()
let w=habitat(),p=player(0,'a'),q=player(1,'b'),s={worlds:{0:w},day:1,players:[p,q]}
awaken(w,1,0)
let play=(op,opts={},a=p)=>act(s,a,{op,...opts},Date.now())
play('buy',{i:133,r:'wood'})
play('wish',{i:133,v:'rise'})
assert.equal(JSON.parse(JSON.stringify(w)).miso.request.effect,'rise')
play('feed',{v:'rabbit',wildId:534})
assert.throws(()=>play('feed',{v:'rabbit',wildId:534},q))
assert.throws(()=>play('feed',{v:'deer',wildId:535}))
play('stock',{v:'fungus'})
play('feed',{v:'fungus'})
assert.equal(w.life.fungus,5)
advance(s,3)
assert(w.marks[135].pond)
assert.equal(w.miso.history[0].strength,3)
assert.equal(w.miso.action,'rise')
assert.equal(w.miso.fed,0)
let i=w.miso.to
play('buy',{i,r:'seed'})
advance(s,4)
assert(!w.marks[i]&&w.tiles[i].id===0)
advance(s,6)
assert(!w.miso.away[534])
let {pose}=new Function('const {sin,cos}=Math;class Image{};'+['world','fauna','wildlife'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')+';return {pose}')()
let tile={kind:'pool',pond:true}
for(let pond of [true,false]){
 tile.pond=pond
 for(let t=0;t<100000;t+=50){
 let [x,z]=pose({type:'fish',x:7.5,z:7.5,seed:12},t)
 assert.equal(surfaceClass(x,z,0,{133:tile}),'water')
 assert.equal(elevation(x,z,0,{133:tile}),waterLevel(133,0,tile))
 assert.equal(surfaceClass(x,z,0,{133:{kind:'grove'}}),'land')
 }
}
console.log('Guardian, feeding, ownership and 4000 fish location checks passed')
