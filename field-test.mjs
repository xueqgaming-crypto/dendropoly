import fs from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'

const run=new Function('surfaceY',`
const {cos,sin}=Math,tau=Math.PI*2,P={k:0},clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
${fs.readFileSync('src/field.js','utf8')}
return {fieldPosePalette,fieldScale}`)((x,z)=>.1*x+.03*z)
const seen=new Set()
for(const [id,scale] of Object.entries(run.fieldScale)){
 const file=gunzipSync(fs.readFileSync('src/field/'+id+'.glb.gz'))
 assert.equal(file.toString('ascii',0,4),'glTF')
 assert.equal(file.readUInt32LE(8),file.length)
 const end=20+file.readUInt32LE(12)
 const j=JSON.parse(file.subarray(20,end))
 assert.equal(j.skins[0].joints.length,15)
 assert.equal(j.images.length,3)
 const views=j.bufferViews.map(({byteOffset,byteLength})=>{
  const bytes=file.subarray(end+8+byteOffset,end+8+byteOffset+byteLength)
  assert.equal(bytes.length,byteLength)
  return bytes
 })
 const n=j.accessors[0].count
 for(let i=0;i<views[3].length;i+=2)assert(views[3].readUInt16LE(i)<n)
 for(let i=0;i<n;i++){
  let total=0
  for(let k=0;k<4;k++){
   assert(views[7][4*i+k]<15)
   total+=views[8][4*i+k]
  }
  assert.equal(total,255)
 }
 const actor={x:0,y:0,z:0,moving:1,slope:.1,heading:0,seed:2,a:{},sprite:{row:1}}
 const out=new Float32Array(240)
 let first,changed=false
 for(let i=0;i<80;i++){
  actor.x+=.001;actor.y=actor.x*.1;actor.gait=i*.1
  run.fieldPosePalette(out,actor,id,j.extras.landmarks,scale*.05,10000+i*17,1,0)
  assert(out.every(Number.isFinite),id)
  if(!first)first=out.slice()
  else if(out.some((x,k)=>x!==first[k]))changed=true
 }
 assert(changed,id)
 seen.add(id)
}
assert.equal(seen.size,15)
console.log('15 skinned wildlife models passed geometry, normalized weights and motion checks')
