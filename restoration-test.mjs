import assert from 'node:assert/strict'
import fs from 'node:fs'
let source=['world','ecology','guardian','sim'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')
new Function('assert',source+`
let old=habitat(),w={...habitat(),bareStart:true}
assert.equal(succession(old),1)
assert.equal(succession(w),0)
assert(!visiting(w,9001))
let oldTrees=0,trees=0
for(let seed=1;seed<=50;seed++){
 valleySeed=seed*139
 for(let i=0;i<324;i++){
 let r=rand(i*100+3)
 oldTrees+=canopyCount(i,0,null,1,r)
 trees+=canopyCount(i,0,null,0,r)
 }
}
assert(trees>0&&trees<oldTrees*.03)
let p=player(0,'owner'),s={day:1,players:[p],worlds:{0:w}}
awaken(w,1,0)
for(let [op,v] of [['buy'],['build','grove'],['stock','fungus'],['stock','worm'],['stock','oak']])act(s,p,{op,i:133,v,r:'wood'},0)
assert.equal(groundCover(133,0,w.tiles,succession(w)),1)
assert.equal(groundCover(134,0,w.tiles,0),0,"Unenergized adjacent ground stays bare")
advance(s,22)
assert(succession(w)>.25&&visiting(w,9001))
console.log('50 seeds · opening trees',trees,'vs',oldTrees,'· old saves, regrowth and returning visitors passed')
`)(assert)
