import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const model=read('./src/yuzu-import.mjs'),guardian=read('./src/miso.js'),server=read('./src/server.js')
assert(model.includes('new GLTFLoader().loadAsync(MODEL_URL)'))
assert(model.includes('new THREE.AnimationMixer(model)'))
assert(model.includes('function nativeSurface(gl)'))
assert(model.includes('skeleton.update()'))
assert(model.includes('gl.depthFunc(gl.LEQUAL)'))
assert(model.includes('mesh.bindMatrixInverse.elements'))
assert(model.includes('gl.drawElements(gl.TRIANGLES'))
assert(!model.includes('context:gl'))
assert(model.includes('Math.PI/2+o.heading-actor.forward'))
const bridge=read('./src/companion.js')
assert(guardian.includes('surfaceCompanion(gl,m,size,time)')&&bridge.includes('companionRig.surface(gl,'))
assert(guardian.includes('overheadCompanion(g,state')&&bridge.includes('companionRig.preview('))
assert(bridge.includes("import('/yuzu-engine.js?"))
assert(read('./src/guide.js').includes('companionRig?.preview('))
assert(!server.includes('maine-coon.glb'))
assert(read('./bundle.mjs').includes("alias:{three:'three-yuzu'}"))
assert.equal(JSON.parse(read('./package.json')).dependencies['three-yuzu'],'npm:three@0.160.1')
const start=model.indexOf('export function valleyProject('),end=model.indexOf('const surfaces=',start)
const project=new Function(model.slice(start,end).replace('export function','function')+'\nreturn valleyProject')()
for(const yaw of [-2,-.5,0,.5,2])for(const pitch of [-.8,0,.8])for(const h of [-2,0,2]){
 const x=Math.cos(h)*3,y=.4,z=Math.sin(h)*3
 const aspect=16/9,f=x*Math.sin(yaw)+z*Math.cos(yaw),d=f*Math.cos(pitch)+y*Math.sin(pitch)
 const expected=[1.32*(x*Math.cos(yaw)-z*Math.sin(yaw)),1.32*aspect*(y*Math.cos(pitch)-f*Math.sin(pitch)),d*1.001-.012,d]
 const actual=project(x,y,z,yaw,pitch,aspect)
 actual.forEach((v,i)=>assert(Math.abs(v-expected[i])<1e-9))
;}
import {gunzipSync} from 'node:zlib'
import {GLTFLoader} from 'three-yuzu/addons/loaders/GLTFLoader.js'
import * as THREE from 'three-yuzu'
import {clone} from 'three-yuzu/addons/utils/SkeletonUtils.js'
const actorCode=model.slice(model.indexOf('function guardianAnimationHz'),model.indexOf('// Direct valley pass'))
const actorFactory=new Function('THREE','clone','source',actorCode.replace('export ','')+'\nreturn makeActor(null)')
const mapCode=model.slice(model.indexOf('function mapGeometry('),model.indexOf('function prepareMapActor('))
const simplify=new Function('THREE',mapCode+'\nreturn mapGeometry')(THREE)
for(const parts of [['yuzu.glb.gz'],['yuzu-ultra.gz.aa','yuzu-ultra.gz.ab']]){
 const data=gunzipSync(Buffer.concat(parts.map(p=>readFileSync('src/models/'+p))))
 const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 const catBody=gltf.scene.getObjectByName('Tabby')
 assert(catBody.geometry.attributes.position.count<100000,'illustrated body exceeds mesh budget')
 const counts=[];gltf.scene.traverse(o=>{if(o.isMesh)counts.push(o.name)})
 assert(counts.length<=10,'illustrated props should share drawables')
 assert(!counts.some(n=>n.startsWith('Silk')),'obsolete photoreal fur cards')
 const pigment=catBody.geometry.attributes.color
 assert(pigment&&pigment.count===catBody.geometry.attributes.position.count)
 let red=0,blue=0;for(let i=0;i<pigment.count;i++){red+=pigment.getX(i);blue+=pigment.getZ(i)}
 assert(red>blue*2,'warm original anime palette')
 assert(gltf.scene.getObjectByName('Amber'),'authored eyes are missing')
 // Both resolutions must preserve the bilateral silhouette, including ear tips.
 const lod=simplify(catBody.geometry,.032)
 assert(lod.index.count<catBody.geometry.index.count*.16,'map triangle budget')
 assert.equal(lod.attributes.skinWeight,catBody.geometry.attributes.skinWeight)
 assert(lod.index.array.every(i=>i<lod.attributes.position.count))
 const {uv}=catBody.geometry.attributes
 assert(uv.array.every(n=>n>=0&&n<=1),'invalid coat coordinates')
 const pos=catBody.geometry.attributes.position
 const pt=(v,i,sign)=>[v.getX(i),v.getY(i),sign*v.getZ(i)].map(x=>Math.round(x*1e5)).join(',')
 const surface=new Set(Array.from({length:pos.count},(_,i)=>pt(pos,i,1)))
 for(let i=0;i<pos.count;i++)assert(surface.has(pt(pos,i,-1)),'asymmetric vertex '+i)
 const eyes=gltf.scene.getObjectByName('Amber').geometry.attributes
 const sockets=[new THREE.Box3(),new THREE.Box3()]
 for(let i=0;i<eyes.position.count;i++){
  const p=new THREE.Vector3().fromBufferAttribute(eyes.position,i)
  assert.equal(eyes.skinIndex.getX(i),p.z>0?35:34)
  sockets[+(p.z>0)].expandByPoint(p.setZ(Math.abs(p.z)))
 }
 for(const bound of ['min','max'])assert(sockets[0][bound].distanceTo(sockets[1][bound])<.001)
 const actor=actorFactory(THREE,clone,gltf)
 let t=0
 for(const mode of ['idle','walk','trot','run','watch','rest','sleep','groom','eat','jump','alert']){
  for(let i=0;i<25;i++)actor.animate(mode,t+=50,{heading:.5,speed:.7,distance:2})
  actor.root.updateMatrixWorld(true)
  const body=actor.root.getObjectByName('Tabby')
  assert(body.isSkinnedMesh)
  body.skeleton.update()
  assert.equal(body.skeleton.bones.length,36)
  assert(body.skeleton.boneMatrices.every(Number.isFinite))
  if(mode==='idle'){
   const joint=name=>actor.root.getObjectByName(name).getWorldPosition(new THREE.Vector3())
   const shoulder=joint('FLArm'),hip=joint('BLArm'),front=joint('FLPaw'),rear=joint('BLPaw')
   assert(Math.abs(front.x-shoulder.x)<.09,'front paw exceeds shoulder reach at rest')
   assert(Math.abs(shoulder.y-hip.y)<.06,'uneven topline at rest')
   assert(front.x-rear.x>.57&&front.x-rear.x<.71,'stance length')
  }
  // Check the deformed skin, since a plausible joint can still have a heel
  // attached to the wrong chain and stretch through the ground.
  if(['idle','rest','sleep'].includes(mode)){
   const point=new THREE.Vector3()
   let minY=Infinity
   for(let j=0;j<pos.count;j++)minY=Math.min(minY,body.getVertexPosition(j,point).y)
   assert(Math.abs(minY)<.025,mode+' skin contact '+minY)
  }
  for(const name of ['FLPaw','FRPaw','BLPaw','BRPaw']){
   const paw=actor.root.getObjectByName(name).getWorldPosition(new THREE.Vector3())
   assert(paw.y>-.06 && paw.y<.6,mode+name+' '+paw.y)
  }
 }
}
console.log('Both guardian assets load, animate and project in valley space.')
