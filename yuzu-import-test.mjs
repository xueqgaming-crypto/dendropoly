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
import {refineYuzu,coatAt,eyeAt,felineShape,ATHLETIC_HEIGHT} from './src/yuzu-refine.mjs'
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
 // Exercise the exact shared, one-time production mesh refinement.
 const originalPositions=pos.array.slice(),originalIndices=catBody.geometry.index.array.slice()
 const originalWeights=catBody.geometry.attributes.skinWeight.array.slice()
 const originalWhiskerCount=gltf.scene.getObjectByName('Whiskers').geometry.attributes.position.count
 refineYuzu(THREE,gltf.scene)
 assert(catBody.geometry.userData.yuzuRefined)
 assert.deepEqual(catBody.geometry.index.array,originalIndices,'topology must not change')
 assert.deepEqual(catBody.geometry.attributes.skinWeight.array,originalWeights,'rig weights must not change')
 assert(pos.array.some((v,i)=>v!==originalPositions[i]),'physical silhouette refined')
 assert(pos.array.every(Number.isFinite)&&catBody.geometry.attributes.normal.array.every(Number.isFinite))
 for(let i=0;i<pos.count;i++)if(originalPositions[i*3+1]<.1)assert(Math.abs(pos.getY(i)-originalPositions[i*3+1]*ATHLETIC_HEIGHT)<1e-6,'only proportional height change at paw pads')
 const painted=catBody.geometry.attributes.color
 assert(painted.array.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
 const reflected=new Set(Array.from({length:pos.count},(_,i)=>pt(pos,i,1)))
 for(let i=0;i<pos.count;i++)assert(reflected.has(pt(pos,i,-1)),'refined silhouette must stay bilateral')
 const ep=gltf.scene.getObjectByName('Amber').geometry.attributes.color
 assert(ep.array.some(n=>n<.1)&&ep.array.some(n=>n>.8),'authored iris, pupil and catchlights')
 const whiskers=gltf.scene.getObjectByName('Whiskers').geometry
 assert(whiskers.attributes.position.count<originalWhiskerCount,'round whiskers cost fewer vertices')
 const edges=new Map()
 for(let i=0;i<whiskers.index.count;i+=3)for(let j=0;j<3;j++){
  const a=whiskers.index.array[i+j],b=whiskers.index.array[i+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b)
  edges.set(key,(edges.get(key)||0)+1)
 }
 assert([...edges.values()].every(n=>n===2),'every tapered whisker is closed')
 const done=pos.array.slice()
 refineYuzu(THREE,gltf.scene)
 assert.deepEqual(pos.array,done,'refinement applies once only')
 for(const mode of ['walk','trot','run']){
  const gait=actorFactory(THREE,clone,gltf)
  const paw=gait.root.getObjectByName('FLPaw')
  let previous,sweep=0
  for(let i=0;i<=100;i++){
   gait.animate(mode,i*20,{heading:0,speed:mode==='run'?.64:.46,distance:1})
   const p=paw.getWorldPosition(new THREE.Vector3())
   if(previous&&p.y<.07&&previous.y<.07)sweep+=p.x-previous.x
   previous=p
  }
  assert(sweep<-.1,mode+' planted paw should sweep backwards, got '+sweep)
 }
 // The actual bind rig (not merely vertices) is elongated and the
 // leap has a finite apex, paired paw extension, and settles again.
 const leap=actorFactory(THREE,clone,gltf)
 const leapPaw=leap.root.getObjectByName('FLPaw')
 leap.animate('idle',0,{distance:1,heading:0})
 const baseline=leapPaw.getWorldPosition(new THREE.Vector3())
 let peak=0
 for(let i=1;i<60;i++){
  leap.animate('jump',i*20,{distance:1,heading:0})
  const v=leapPaw.getWorldPosition(new THREE.Vector3())
  if(i<25)peak=Math.max(peak,v.y)
 }
 assert(peak>baseline.y+.12,'leap must visibly raise paws')
 assert(Math.abs(leapPaw.getWorldPosition(new THREE.Vector3()).y-baseline.y)<.025,'leap settles rather than floating')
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
assert.deepEqual(coatAt(.1,.48,.11),coatAt(.1,.48,-.11),'coat is continuous and bilateral')
assert(felineShape(.66,.65,0)[0]>.655,'natural adult feline muzzle')
assert(felineShape(.52,.65,.093)[2]<.093,'lean adult cheek profile')
assert(felineShape(.52,.89,.09)[1]>.89,'alert tall ear tips')
assert(felineShape(-.06,.44,.13)[2]<.105,'sculpted athletic waist')
assert(ATHLETIC_HEIGHT>1.08,'longer leg and skeleton proportions')
assert.equal(felineShape(.29,.03,.08)[1],.03,'paw height unchanged')
const a=felineShape(.43,.62,.10),b=felineShape(.43,.62,-.10)
assert.deepEqual(a,[b[0],b[1],-b[2]],'face sculpt remains bilateral')
assert.deepEqual(eyeAt(.59,.70,.061),eyeAt(.59,.70,-.061),'matching eyes')
console.log('Both guardian assets load, refine, animate and project in valley space.')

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
