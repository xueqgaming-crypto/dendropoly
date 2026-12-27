import assert from 'node:assert/strict'
import fs from 'node:fs'
const {residentCount}=new Function('class Image {}\n'+fs.readFileSync('src/settlement.js','utf8')+'\nreturn {residentCount}')()
let p={id:0,pop:0},w={tiles:{0:{id:0,kind:'plot'},1:{id:0,kind:'grove'}}}
assert.equal(residentCount(w,p),0)
p.pop=5;assert.equal(residentCount(w,p),0)
w.tiles[2]={id:1,kind:'home'};assert.equal(residentCount(w,p),0)
w.tiles[3]={id:0,kind:'home'};p.pop=0;assert.equal(residentCount(w,p),0)
p.pop=3;assert.equal(residentCount(w,p),3)
p.pop=30;assert.equal(residentCount(w,p),12)
w.tiles[4]={id:0,kind:'home'};assert.equal(residentCount(w,p),18)
w.tiles[3].stripped=1;delete w.tiles[4];assert.equal(residentCount(w,p),0)
console.log('Resident visibility tests passed')
