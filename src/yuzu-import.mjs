// Imported, skeletal guardian. Three r160 is used here because the valley
// shares an existing WebGL 1 context. No second perspective overlay.
import * as THREE from 'three-yuzu'
import {GLTFLoader} from 'three-yuzu/addons/loaders/GLTFLoader.js'
import {clone} from 'three-yuzu/addons/utils/SkeletonUtils.js'

const MODEL_URL='/yuzu.glb'
let source,loading,retryAt=0
function requestModel(){
 if(source)return
 if(loading||performance.now()<retryAt)return
 loading=new GLTFLoader().loadAsync(MODEL_URL).then(gltf=>{
  if(!gltf.animations.length)throw Error('Yuzu model has no skeletal animation clips')
  let skinned=false;gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skinned=true})
  if(!skinned)throw Error('Yuzu model is not skinned')
  source=gltf
 }).catch(e=>{retryAt=performance.now()+30000;console.warn('Yuzu imported asset:',e.message)}).finally(()=>{loading=null})
}
function materialize(model){
 model.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false
  const change=m=>{
   m=m.clone()
   if(m.transparent&&m.map){m.alphaTest=Math.max(.30,m.alphaTest||0);m.transparent=false;m.depthWrite=true;m.side=THREE.DoubleSide}
   if(/fur|coat/i.test(m.name)&&m.roughness!==undefined){m.roughness=.92;m.metalness=0}
   return m
  }
  o.material=Array.isArray(o.material)?o.material.map(change):change(o.material)
 })
}
function addScarf(model,box){
 let neck
 model.traverse(o=>{if(o.isBone&&/^(neck1|neck_01|neck)$/i.test(o.name))neck=o})
 if(!neck)model.traverse(o=>{if(!neck&&o.isBone&&/neck/i.test(o.name))neck=o})
 if(!neck)return
 model.updateMatrixWorld(true)
 const width=box.max.x-box.min.x,r=width*.25,center=neck.getWorldPosition(new THREE.Vector3())
 const group=new THREE.Group()
 group.position.copy(center);group.position.y-=r*.14
 const cloth=new THREE.MeshStandardMaterial({color:0x742a35,roughness:.96,side:THREE.DoubleSide})
 const gold=new THREE.MeshStandardMaterial({color:0xdca43b,metalness:.75,roughness:.35})
 const ring=new THREE.Mesh(new THREE.TorusGeometry(r,r*.23,10,32),cloth)
 group.add(ring)
 const knot=new THREE.Mesh(new THREE.SphereGeometry(r*.38,16,12),cloth)
 knot.scale.set(1,.78,.65);knot.position.set(0,-r*.73,r*.87);group.add(knot)
 for(const side of [-1,1]){
  const shape=new THREE.Shape()
  shape.moveTo(0,0);shape.lineTo(side*r*.53,-r*.2);shape.lineTo(side*r*.82,-r*1.3);shape.lineTo(side*r*.17,-r*1.05);shape.closePath()
  const tie=new THREE.Mesh(new THREE.ShapeGeometry(shape),cloth)
  tie.position.set(0,-r*.73,r*.93);group.add(tie)
 }
 const bell=new THREE.Mesh(new THREE.SphereGeometry(r*.25,16,12),gold)
 bell.position.set(0,-r*1.16,r*1.03);group.add(bell)
 model.add(group);model.updateMatrixWorld(true);neck.attach(group)
}
function makeActor(renderer,asset=source){
 const scene=new THREE.Scene(),root=new THREE.Group(),model=clone(asset.scene)
 materialize(model)
 model.updateMatrixWorld(true)
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3())
 if(!Number.isFinite(size.y)||size.y<=0)throw Error('Invalid guardian model bounds')
 addScarf(model,box)
 const factor=.96/size.y,center=box.getCenter(new THREE.Vector3())
 model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z))
 const normalized=new THREE.Group();normalized.scale.setScalar(factor);normalized.add(model);root.add(normalized);scene.add(root)
 scene.add(new THREE.HemisphereLight(0xfff1df,0x748391,2.05))
 const key=new THREE.DirectionalLight(0xfff1db,2.1);key.position.set(-3,5,4);scene.add(key)
 const rim=new THREE.DirectionalLight(0xcddfff,.9);rim.position.set(3,2,-4);scene.add(rim)
 const mixer=new THREE.AnimationMixer(model),actions=new Map()
 for(const clip of asset.animations)actions.set(clip.name.toLowerCase(),mixer.clipAction(clip))
 let action,last=0
 function animate(mode,time){
  const wanted=({walk:'walk',rest:'sit',eat:'meow',jump:'jump',idle:'idle'})[mode]||'idle'
  const next=actions.get(wanted)||[...actions].find(([n])=>n.includes(wanted))?.[1]||actions.get('idle')||actions.values().next().value
  if(!next)return
  if(next!==action){next.reset().play();if(action)action.crossFadeTo(next,.18,false);action=next}
  const now=performance.now(),dt=last?Math.min(.08,Math.max(0,(now-last)/1000)):0;last=now
  mixer.update(dt)
 }
 return {renderer,scene,root,animate}
}
const surfaces=new WeakMap()
export function surface(gl,o){
 requestModel()
 if(!source)return false
 let actor=surfaces.get(gl)
 try{
  if(!actor){
   const renderer=new THREE.WebGLRenderer({canvas:gl.canvas,context:gl,alpha:false,antialias:false})
   renderer.autoClear=false;renderer.outputColorSpace=THREE.SRGBColorSpace
   actor=makeActor(renderer);actor.camera=new THREE.PerspectiveCamera();surfaces.set(gl,actor)
  }
  const {renderer,scene,root,camera}=actor
  const cy=Math.cos(o.yaw),sy=Math.sin(o.yaw),cp=Math.cos(o.pitch),sp=Math.sin(o.pitch)
  const view=new THREE.Matrix4().set(cy,0,sy,0,-sp*sy,cp,sp*cy,0,-cp*sy,-sp,cp*cy,0,0,0,0,1)
  camera.matrixAutoUpdate=false;camera.matrix.copy(view).invert();camera.matrixWorldNeedsUpdate=true
  camera.near=.012/2.001;camera.far=12;camera.aspect=o.aspect
  camera.fov=2*Math.atan(1/(1.32*o.aspect))*180/Math.PI;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
  root.position.set(o.dx,o.dy,-o.dz);root.rotation.y=Math.PI/2+o.heading;root.scale.setScalar(o.size)
  actor.animate(o.mode,o.time)
  renderer.resetState();renderer.setViewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);renderer.setScissorTest(false)
  renderer.render(scene,camera);renderer.resetState()
  return true
 }catch(e){actor?.renderer?.resetState();console.warn('Yuzu surface model:',e.message);return false}
}
let previewActor,previewAt=0,previewKey=''
export function preview(mode,heading,tilt,roll,time){
 requestModel()
 if(!source)return null
 try{
  if(!previewActor){
   const canvas=document.createElement('canvas')
   const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
   renderer.setSize(512,512,false);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace
   previewActor=makeActor(renderer)
   previewActor.camera=new THREE.OrthographicCamera(-1/1.37,1/1.37,1/1.37,-1/1.37,.01,10)
  }
  const {renderer,scene,root,camera}=previewActor
  const now=performance.now(),key=[mode,Math.round(heading*16),Math.round(tilt*16),Math.round(roll*16)].join(':')
  if(key===previewKey&&now-previewAt<66)return renderer.domElement
  root.position.set(0,-.45,0);root.rotation.y=Math.PI/2+heading
  camera.rotation.set(tilt,0,roll,'XYZ');camera.position.set(0,0,3).applyQuaternion(camera.quaternion);camera.updateMatrixWorld(true)
  previewActor.animate(mode,time);renderer.render(scene,camera);previewKey=key;previewAt=now
  return renderer.domElement
 }catch(e){console.warn('Yuzu preview model:',e.message);return null}
}
export function preload(){requestModel()}

 // The CC0 Siberian is a static sitting scan. Display the actual mesh for
 // visual approval, but never pass it to the walking guardian until rigged.
 let siberianAsset,siberianActor,siberianLoading,siberianError,siberianRetry=0
 export function siberianStatus(){return siberianError|| (siberianAsset?'Static source · rigging required':'Loading Siberian source…')}
 export function siberianPreview(heading,tilt){
  if(!siberianAsset){
   if(!siberianLoading&&performance.now()>=siberianRetry){
    siberianLoading=new GLTFLoader().loadAsync('/yuzu-siberian.glb').then(gltf=>{
     let meshes=0;gltf.scene.traverse(o=>{if(o.isMesh)meshes++})
     if(!meshes)throw Error('No mesh in source')
     siberianAsset=gltf;siberianError=''
    }).catch(e=>{siberianError='Siberian asset unavailable · '+e.message;siberianRetry=performance.now()+30000}).finally(()=>{siberianLoading=null})
   }
   return null
  }
  try{
   if(!siberianActor){
    const canvas=document.createElement('canvas')
    const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(768,768,false);renderer.setClearColor(0,0)
    renderer.outputColorSpace=THREE.SRGBColorSpace
    siberianActor=makeActor(renderer,siberianAsset)
    siberianActor.camera=new THREE.OrthographicCamera(-.83,.83,.83,-.83,.01,10)
   }
   const {renderer,scene,root,camera}=siberianActor
   root.position.set(0,-.48,0);root.rotation.y=heading
   camera.rotation.set(tilt,0,0,'XYZ')
   camera.position.set(0,0,3).applyQuaternion(camera.quaternion)
   camera.updateMatrixWorld(true)
   renderer.render(scene,camera)
   return renderer.domElement
  }catch(e){siberianError='Siberian preview unavailable · '+e.message;return null}
 }
