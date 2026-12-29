import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const model=read('./src/yuzu-import.mjs'),guardian=read('./src/miso.js'),server=read('./src/server.js')
assert(model.includes('new GLTFLoader().loadAsync(MODEL_URL)'))
assert(model.includes('new THREE.AnimationMixer(model)'))
assert(model.includes("new THREE.TextureLoader().loadAsync('/yuzu-coat.webp?v=raja-photo24')"),'real photo atlas loads with both meshes')
assert(model.includes('rajaPhotoWeights(restPoint,normalize(restNormal))')&&model.includes('photoFinish'),'photo material is active in native valley')
assert(model.includes('rajaFurMaterial(material,source.photoTexture)')&&model.includes('rajaPhotoWeights(restPoint,normalize(restNormal))'),'same realistic fur in both renderers')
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
assert(guardian.includes("/miso?v=raja-photo24"),'photo-fit fallback is versioned')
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
 assert.equal(gltf.scene.userData.yuzuAnatomy,5,'new anatomical mesh must load without legacy sculpt')
 const catBody=gltf.scene.getObjectByName('Tabby')
 const {position:pos,normal,skinWeight,skinIndex,uv,color:pigment}=catBody.geometry.attributes
 assert(pos.count>25000&&pos.count<100000,'continuous body fits the mesh budget')
 assert.equal(catBody.skeleton.bones.length,36)
 const names=[];gltf.scene.traverse(o=>{if(o.isMesh)names.push(o.name)})
 assert.deepEqual(names.sort(),['Amber','Tabby','Whiskers'],'three drawables only')
 assert(pos.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
 assert.equal(pigment.count,pos.count)
 assert(uv.array.every(n=>n>=0&&n<=1))
 assert(catBody.geometry.attributes.uv1.array.every(n=>n>=0&&n<=1),'fitted frontal photo projection')
 for(let i=0;i<pos.count;i++){
  const w=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)
  assert(Math.abs(w-1)<1e-5,'weight sum must equal one')
  for(const get of ['getX','getY','getZ','getW'])assert(skinIndex[get](i)<36)
 }
 // Prove the sculpt is one closed solid, no split edges, floating paws
 // or disconnected ear pieces. Both authored resolutions use the same rig.
 const edges=new Map(),parents=Array.from({length:pos.count},(_,i)=>i)
 const root=i=>parents[i]===i?i:(parents[i]=root(parents[i]))
 const indices=catBody.geometry.index.array
 for(let i=0;i<indices.length;i+=3){
  const f=[indices[i],indices[i+1],indices[i+2]]
  assert(f.every(a=>a<pos.count)&&new Set(f).size===3)
  parents[root(f[1])]=root(f[0]);parents[root(f[2])]=root(f[0])
  for(let j=0;j<3;j++){
   const a=f[j],b=f[(j+1)%3],k=Math.min(a,b)*pos.count+Math.max(a,b)
   edges.set(k,(edges.get(k)||0)+1)
  }
 }
 assert([...edges.values()].every(n=>n===2),'body must be watertight')
 assert.equal(new Set(parents.map((_,i)=>root(i))).size,1,'body must be one connected sculpt')
 catBody.geometry.computeBoundingBox()
 const bounds=catBody.geometry.boundingBox
 assert(Math.abs(bounds.max.z+bounds.min.z)<.002,'bilaterally balanced anatomy')
 assert(bounds.min.x<-.85&&bounds.max.x>.56,'full adult body and extended tail')
 assert(bounds.max.y>.775&&bounds.max.y<.81&&bounds.min.y<.005,'tall ears, grounded pads')
 const eye=gltf.scene.getObjectByName('Amber')
 assert(eye.geometry.attributes.position.count>1600&&eye.geometry.attributes.color.count>1600)
 const eyes=eye.geometry.attributes
 const sockets=[new THREE.Box3(),new THREE.Box3()]
 for(let i=0;i<eyes.position.count;i++){
  const p=new THREE.Vector3().fromBufferAttribute(eyes.position,i)
  assert.equal(eyes.skinIndex.getX(i),p.z>0?35:34)
  sockets[+(p.z>0)].expandByPoint(p.setZ(Math.abs(p.z)))
 }
 for(const b of ['min','max'])assert(sockets[0][b].distanceTo(sockets[1][b])<.002)
 assert(sockets[0].max.y-sockets[0].min.y<.041,'reduced realistic eyes')
 const lod=simplify(catBody.geometry,.032)
 assert(lod.index.count<catBody.geometry.index.count*.19,'map triangle budget')
 assert(lod.index.array.every(i=>i<lod.attributes.position.count))
 assert.equal(lod.attributes.skinWeight,skinWeight)
 // Test neutral/idle, natural footfall directions, finite poses and
 // actual deformed skin contact, not just unposed model bounds.
 for(const mode of ['walk','trot','run']){
  const gait=actorFactory(THREE,clone,gltf),paw=gait.root.getObjectByName('FLPaw')
  let previous,sweep=0
  for(let i=0;i<=100;i++){
   gait.animate(mode,i*20,{heading:0,speed:mode==='run'?.64:.31,distance:1})
   const p=paw.getWorldPosition(new THREE.Vector3())
   if(previous&&p.y<.085&&previous.y<.085)sweep+=p.x-previous.x
   previous=p
  }
  assert(sweep<-.1,mode+' planted paw should sweep backwards, got '+sweep)
 }
 const leap=actorFactory(THREE,clone,gltf),leapPaw=leap.root.getObjectByName('FLPaw')
 leap.animate('idle',0,{distance:1,heading:0})
 const baseline=leapPaw.getWorldPosition(new THREE.Vector3())
 let peak=0
 for(let i=1;i<60;i++){
  leap.animate('jump',i*20,{distance:1,heading:0})
  const v=leapPaw.getWorldPosition(new THREE.Vector3())
  if(i<25)peak=Math.max(peak,v.y)
 }
 assert(peak>baseline.y+.12,'leap must visibly raise paws')
 assert(Math.abs(leapPaw.getWorldPosition(new THREE.Vector3()).y-baseline.y)<.035,'leap settles')
 const actor=actorFactory(THREE,clone,gltf)
 let t=0
 for(const mode of ['idle','walk','trot','run','watch','rest','sleep','groom','eat','jump','alert']){
  for(let i=0;i<35;i++)actor.animate(mode,t+=50,{heading:.5,speed:.7,distance:2})
  actor.root.updateMatrixWorld(true)
  const body=actor.root.getObjectByName('Tabby');body.skeleton.update()
  assert(body.skeleton.boneMatrices.every(Number.isFinite))
  if(mode==='idle'){
   const at=n=>actor.root.getObjectByName(n).getWorldPosition(new THREE.Vector3())
   assert(Math.abs(at('FLPaw').x-at('FLArm').x)<.10,'balanced front stance')
   assert(Math.abs(at('FLArm').y-at('BLArm').y)<.07,'balanced shoulder and hip height')
   assert(at('FLPaw').x-at('BLPaw').x>.55&&at('FLPaw').x-at('BLPaw').x<.72,'balanced stance length')
  }
  if(['idle','rest','sleep'].includes(mode)){
   const point=new THREE.Vector3();let minY=Infinity
   for(let j=0;j<pos.count;j++)minY=Math.min(minY,body.getVertexPosition(j,point).y)
   assert(Math.abs(minY)<.035,mode+' skin contact '+minY)
  }
  for(const n of ['FLPaw','FRPaw','BLPaw','BRPaw']){
   const p=actor.root.getObjectByName(n).getWorldPosition(new THREE.Vector3())
   assert(p.y>-.065&&p.y<.6,mode+n+' '+p.y)
  }
 }
}
console.log('Both newly sculpted anatomical assets are watertight, fit their skeletons, animate and project correctly.')

// Project the model's forward axis through the overhead camera and compare
// it with the direction of travel on the terrain, including camera roll.
const drawMap=new Function('companionRig','angle','mapTilt','mapRoll',`
 const {sin,cos}=Math,graphicsMode='High',treeHits=[],scale=()=>80;
 ${bridge.slice(bridge.indexOf('function rigMotion'))}
 return overheadCompanion
`)
for(const mode of ['walk','dash'])for(const angle of [0,.68,-2.1])for(const tilt of [.22,.68,Math.PI/2])for(const roll of [0,.45]){
 for(let i=0;i<8;i++){
  const direction=i*Math.PI/4
  const state={dx:Math.cos(direction),dz:Math.sin(direction)}
  const rig={preview(action,yaw,pitch,bank){
   assert.equal(action,mode==='dash'?'run':'walk')
   const camera=new THREE.Euler(-pitch,0,bank,'XYZ')
   const axis=new THREE.Vector3(1,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),yaw)
    .applyQuaternion(new THREE.Quaternion().setFromEuler(camera).invert())
   const expected=new THREE.Vector2(Math.cos(direction+angle),Math.sin(direction+angle)*Math.sin(tilt))
    .rotateAround(new THREE.Vector2(),roll)
   assert(expected.distanceTo(new THREE.Vector2(axis.x,-axis.y))<1e-6,'reversed map heading')
   return {}
  }}
  assert(drawMap(rig,angle,tilt,roll)({drawImage(){}},state,80,100,mode,0,0))
 }
}
