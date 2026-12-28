import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const src=readFileSync('src/yuzu-poses.js','utf8')
const poses=new Function(src+';return yuzuPoseData')()
assert.equal(poses.length,16)
for(let f=0;f<16;f++){
 const data=gunzipSync(Buffer.from(poses[f],'base64')),n=data.readUInt32LE(),len=data.readUInt32LE(4)
 assert.equal(data.length,8+n*16+len*2)
 assert(n>1000&&n<10000&&len%3===0)
 let min=1,max=-1,yMin=1,yMax=-1
 for(let i=0;i<n;i++){
  const o=8+i*16;const z=data.readInt16LE(o+4)/16384,y=data.readInt16LE(o+2)/16384
  min=Math.min(min,z);max=Math.max(max,z);yMin=Math.min(yMin,y);yMax=Math.max(yMax,y)
  assert(data.readInt16LE(o+10)>=0&&data.readInt16LE(o+12)>=0)
  assert(data.readUInt16LE(o+14)>0,'all vertices have opaque coat paint')
 }
 assert(max-min>.19&&yMax-yMin>.34,'all animated poses have substantial volume')
 const edges=new Map(),parents=Array.from({length:n},(_,i)=>i)
 const root=i=>parents[i]===i?i:(parents[i]=root(parents[i]))
 for(let i=0;i<len;i+=3){
  const face=[0,1,2].map(j=>data.readUInt16LE(8+n*16+2*(i+j)))
  assert(face.every(v=>v<n)&&new Set(face).size===3)
  parents[root(face[1])]=root(face[0]);parents[root(face[2])]=root(face[0])
  for(let j=0;j<3;j++){let a=face[j],b=face[(j+1)%3],k=Math.min(a,b)*n+Math.max(a,b);edges.set(k,1+(edges.get(k)||0))}
 }
 assert([...edges.values()].every(v=>v===2),'pose is a closed watertight triangle surface')
 assert(new Set(parents.map((_,i)=>root(i))).size===1,'pose is one connected solid')
}
const render=readFileSync('src/yuzu-volume.js','utf8')
assert(render.includes('gl.drawElements(gl.TRIANGLES')&&render.includes('gl.STATIC_DRAW'))
assert(render.includes('curvedPaint')&&render.includes('frontalFace')&&render.includes('gl_FragColor=vec4(coat*light,1.)'))
assert(!render.includes('discard'),'solid surfaces do not punch alpha holes')
new Function(render)
console.log('All 16 painted poses have substantial thickness and closed, indexed surfaces.')
