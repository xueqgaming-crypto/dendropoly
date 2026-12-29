import assert from 'node:assert/strict'
import fs from 'node:fs'
const src=fs.readFileSync('src/sim.js','utf8')
const start=src.indexOf('const DEMATERIALIZER_OVERHEAT=')
assert(start>=0)
new Function('assert',src.slice(start)+"\nconst tx=i=>i%18,tz=i=>Math.floor(i/18),inBounds=()=>true,indexAt=(x,z)=>x+18*z\nconst localTrees=()=>0,clearHarvestParcel=()=>{}\nconst p={id:0},s={day:1,players:[p]}\nlet w={tiles:{}}\nconst fire=(at,x=.5)=>compressDematerializedMass(s,w,p,0,x,.5,at)\nfor(let n=0;n<4;n++)fire(n*650)\nassert.equal(w.compression.mass,40)\nassert.equal(w.compression.overheatAt,undefined)\nassert.equal(w.singularity,undefined)\nfire(2600)\nassert.equal(w.compression.overheatAt,2600)\nassert.equal(w.singularity,undefined)\nfor(let n=5;n<9;n++)fire(n*650)\nassert.equal(w.singularity,undefined)\nfire(5850)\nassert.equal(w.singularity.source,'dematerializer')\nassert.equal(w.singularity.duration,72)\nassert.equal(w.compression,undefined)\nw={tiles:{}}\nfor(let n=0;n<10;n++)fire(n*450)\nassert.equal(w.compression.mass,100)\nassert.equal(w.singularity,undefined)\nfire(4500);fire(4950);fire(5400)\nassert.equal(w.singularity.automatic,true)\nw={tiles:{}}\nfor(let n=0;n<5;n++)fire(n*650)\nfire(5701)\nassert.equal(w.compression.mass,10)\nassert.equal(w.compression.overheatAt,undefined)\nassert.equal(w.singularity,undefined)\nfor(let n=1;n<5;n++)fire(5701+n*650)\nfire(9000,1.5)\nassert.equal(w.compression.mass,10)\nassert.equal(w.compression.overheatAt,undefined)\nassert.equal(w.singularity,undefined)\n")(assert)
const pad=fs.readFileSync('src/pad.js','utf8'),render=fs.readFileSync('src/render.js','utf8')
assert(!pad.includes("g.fillText('DEMATERIALIZE · "))
assert(!pad.includes("g.fillText(({grow:'DEVELOP'"))
assert(render.includes('c.mass>=DEMATERIALIZER_OVERHEAT&&c.overheatAt!=null'))
console.log('Dematerializer warning, sustained overheating, cooldown, target change and label removal passed')
