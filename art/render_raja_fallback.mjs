// Export the exact current rig poses for the transparent compatibility atlas.
// Run from the repository root: node art/render_raja_fallback.mjs /tmp/raja-atlas
import * as THREE from 'three-yuzu'
import {GLTFLoader} from 'three-yuzu/addons/loaders/GLTFLoader.js'
import {clone} from 'three-yuzu/addons/utils/SkeletonUtils.js'
import {gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const out=process.argv[2]||'/tmp/raja-atlas';mkdirSync(out,{recursive:true})
const b=gunzipSync(readFileSync('src/models/yuzu.glb.gz'))
const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
const s=readFileSync('src/yuzu-import.mjs','utf8'),actorCode=s.slice(s.indexOf('function guardianAnimationHz'),s.indexOf('// Direct valley pass'))
const factory=new Function('THREE','clone','source',actorCode.replace('export ','')+'\nreturn {actor:makeActor(null),pixels:rajaFurPixels()}')
const schedule=[...Array.from({length:8},(_,i)=>['walk',600+i*125,.31]),['rest',1200,0],['rest',6700,0],['alert',1000,0],['eat',1200,0],['stretch',1300,0],['run',360,.64],['jump',420,0],['sleep',1750,0]]
for(let frame=0;frame<schedule.length;frame++){
 const [mode,last,speed]=schedule[frame]
 const {actor,pixels}=factory(THREE,clone,gltf),verts=[],inds=[];let offset=0
 for(let t=0;t<=last;t+=25)actor.animate(mode,t,{heading:0,speed,distance:1})
 actor.animate(mode,last,{heading:0,speed,distance:1})
 actor.root.updateMatrixWorld(true)
 actor.root.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.visible)return
  const g=mesh.geometry,attr=g.attributes,p=attr.position
  mesh.skeleton?.update()
  const a=new Float32Array(p.count*3),point=new THREE.Vector3()
  for(let i=0;i<p.count;i++){mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld);a.set(point.toArray(),i*3)}
  const tmp=new THREE.BufferGeometry();tmp.setAttribute('position',new THREE.BufferAttribute(a,3));tmp.setIndex(g.index);tmp.computeVertexNormals()
  const norm=tmp.attributes.normal
  for(let i=0;i<p.count;i++)verts.push(a[3*i],a[3*i+1],a[3*i+2],norm.getX(i),norm.getY(i),norm.getZ(i),attr.color.getX(i),attr.color.getY(i),attr.color.getZ(i),mesh.name==='Amber'?1:mesh.name==='Whiskers'?2:0,p.getX(i),p.getY(i),p.getZ(i),attr.normal.getX(i),attr.normal.getY(i),attr.normal.getZ(i),attr.uv.getX(i),attr.uv.getY(i),attr.uv1.getX(i),attr.uv1.getY(i))
  for(const idx of g.index.array)inds.push(idx+offset)
  offset+=p.count
 })
 writeFileSync(out+'/fibres.bin',Buffer.from(pixels))
 writeFileSync(out+'/'+frame+'.verts',Buffer.from(new Float32Array(verts).buffer))
 writeFileSync(out+'/'+frame+'.inds',Buffer.from(new Uint32Array(inds).buffer))
}
