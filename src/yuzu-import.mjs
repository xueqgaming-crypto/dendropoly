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
// Approved reference sheet: sampled high-frequency fur and burgundy weave.
// Keep all original UVs, alpha, anatomy and normal maps intact.
const furRef=Uint8Array.from(atob('1JJNXOOkR3qzdCCz/+96WZVHpP+kUKS/ejib+55iTTuJ1/JcieCng1Z00YMpVkRTv6cUvOxid3RKhnQaTURlZVMAnuBEjJJHU4wjR1B0j30AgPJlj61WMnRBPlOhqmuVfd19gLBoMlliREqksIObqsWPd6SAUDtrREqkyH2nmKp3gJKbUFBTZUeDsKTOg32Pp3eMYkdrTU13kq3Cs3d6iXqAjzhigDhucZW/sHeYfX2Sp1xHp3FKa4aVrZuqgHeDlYM+pLNrR4+nhqShtmiYboxfa7+Da1PFa3qqs4yDmzWDWaePj2J3nkGPvJhloXEmboOwlYNZgGJQnq1xfYxTMg=='),c=>c.charCodeAt(0))
const weaveRef=Uint8Array.from(atob('YomMboBxyGh9X4aVZU1ujGh0mIZ9dMJxa4ySj4xZWXp6ZYx9mGjCpHqVkomYgFZihmV0dIZ9rZVlp4mVjJtfYoxxYoB0boyzboawj3d9dFNxdF93dICPpF9rZY+wm5JNknRfaINfj7x3aKGJeneGa5iMcWJxcVzaX3qSpImGpGuYhoBrVn10y5hlgH2wnnGAm4yAfVlxXLOzd1lxen2PfXeSnn1fX2WVzph9WapxcZuGjIODcVZlerCMiWhxqnR3g4OGg4ZiX3e8eoZ0X2uhp3SYiYl6cWJonpJ3koyDiXF3j4x9dHRiXKqqaG5ljKF9Yn2Sg4yDcVaGsGVrfWhroQ=='),c=>c.charCodeAt(0))
const coatCache=new WeakMap()
const limit=x=>Math.min(1,Math.max(0,x))
function yuzuRole(m,o){
 const n=(m.name+' '+o.name).toLowerCase()
 return /pupil|cornea|iris|eye|ocul/.test(n)?'eye':/nose|mouth|tongue|teeth|tooth|gum|claw|pawpad|whisker|innerear/.test(n)?'feature':'fur'
}
function yuzuPixel(r,g,b,detail,role){
 const l=.299*r+.587*g+.114*b,spread=Math.max(r,g,b)-Math.min(r,g,b)
 if(role==='eye'){
  const iris=limit((spread-12)/40)*limit((l-28)/50)*limit((235-l)/40)
  return [r+14*iris,g+8*iris,b-9*iris]
 }
 if(role!=='fur')return [r,g,b]
 const cream=limit((l-125)/95)*limit((70-spread)/50),d=(l-108)*.075+detail*.13
 return [r+d+5+cream*3,g+d+cream*2,b+d-3+cream*6]
}
function coatTexture(map,role){
 if(!map?.image||role==='feature')return map
 let cache=coatCache.get(map);if(cache?.[role])return cache[role]
 try{
  const im=map.image,w=im.width||im.naturalWidth,h=im.height||im.naturalHeight
  if(!w||!h||w*h>16777216)return map
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h),p=pixels.data,original=new Uint8ClampedArray(p)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=4*(y*w+x);if(original[i+3]<10)continue
   const a=4*(y*w+Math.max(0,x-1)),b=4*(y*w+Math.min(w-1,x+1))
   const c=4*(Math.max(0,y-1)*w+x),d=4*(Math.min(h-1,y+1)*w+x)
   const edge=original[a+3]>200&&original[b+3]>200&&original[c+3]>200&&original[d+3]>200
   const sharp=k=>original[i+k]+(edge?Math.max(-10,Math.min(10,(original[i+k]-(original[a+k]+original[b+k]+original[c+k]+original[d+k])*.25)*.46)):0)
   const grain=furRef[(Math.floor(y*.24)&15)*16+(Math.floor(x*.28)&15)]-128
   const rgb=yuzuPixel(sharp(0),sharp(1),sharp(2),grain,role)
   p[i]=rgb[0];p[i+1]=rgb[1];p[i+2]=rgb[2]
  }
  ctx.putImageData(pixels,0,0)
  // Separate Source: cloning a Three texture alone shares its image.
  const tex=map.clone();tex.source=new THREE.Source(canvas);tex.anisotropy=8;tex.needsUpdate=true
  if(!cache){cache={};coatCache.set(map,cache)}cache[role]=tex;return tex
 }catch(e){console.warn('Yuzu original texture retained:',e.message);return map}
}
function materialize(model){
 model.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false
  const change=m=>{
   m=m.clone();const role=yuzuRole(m,o);m.userData={...m.userData,yuzuRole:role}
   if(m.map)m.map=coatTexture(m.map,role)
   if(m.transparent&&m.map){m.alphaTest=Math.max(.20,m.alphaTest||0);m.transparent=false;m.depthWrite=true;m.side=THREE.DoubleSide}
   if(role==='fur'&&m.roughness!==undefined){m.roughness=.88;m.metalness=0}
   if(role==='eye'&&m.roughness!==undefined){m.roughness=.27;m.metalness=0}
   if(role==='fur'&&m.normalMap&&m.normalScale)m.normalScale.multiplyScalar(1.12)
   return m
  }
  o.material=Array.isArray(o.material)?o.material.map(change):change(o.material)
 })
}
const scarfMaps={}
function scarfTexture(embroider=false){
 if(scarfMaps[embroider])return scarfMaps[embroider]
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(256,512)
 for(let y=0;y<512;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4,q=(weaveRef[(y&15)*16+(x&15)]-128)*.22
  const fold=8*Math.sin(x*.095+Math.sin(y*.018)*.7)+4*Math.cos(y*.043+x*.016)
  im.data[i]=96+q+fold;im.data[i+1]=33+q*.55+fold*.5;im.data[i+2]=44+q*.65+fold*.6;im.data[i+3]=255
 }
 ctx.putImageData(im,0,0);ctx.strokeStyle='#bd9360';ctx.lineWidth=2
 for(const x of [15,241]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,512);ctx.stroke()}
 if(embroider){
  ctx.save();ctx.translate(128,330);ctx.lineCap='round';ctx.lineWidth=3;ctx.strokeStyle='#d5ae70';ctx.fillStyle='#d5ae70'
  ctx.beginPath();ctx.moveTo(0,66);ctx.quadraticCurveTo(-5,12,0,-62);ctx.stroke()
  for(let j=0;j<5;j++)for(const side of [-1,1]){
   const y=45-j*23,x=side*(31-j*3)
   ctx.beginPath();ctx.moveTo(0,y+8);ctx.quadraticCurveTo(x*.45,y-10,x,y-14);ctx.stroke()
   ctx.beginPath();ctx.moveTo(x,y-14);ctx.quadraticCurveTo(x+side*17,y-35,x+side*5,y-38);ctx.quadraticCurveTo(x-side*10,y-26,x,y-14);ctx.fill()
  }
  ctx.restore()
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8
 scarfMaps[embroider]=tex;return tex
}
// Determine the imported asset's forward axis from its authored skeleton.
// glTF does not prescribe a forward direction for a quadruped.
function nativeForward(model,box){
 const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o)})
 const name=b=>b.name.toLowerCase().replace(/[^a-z0-9]/g,'')
 const find=(regex)=>bones.find(b=>regex.test(name(b))&&!/end|tip|nub|helper/.test(name(b)))
 const head=find(/head|skull/)||find(/neck/)
 const rear=find(/hips|pelvis|hipcenter|tail0|tail1|tailbase|tailroot/)||find(/tail/)
 if(!head)return 0
 const p=head.getWorldPosition(new THREE.Vector3()),q=rear?rear.getWorldPosition(new THREE.Vector3()):box.getCenter(new THREE.Vector3())
 const dx=p.x-q.x,dz=p.z-q.z
 return Math.hypot(dx,dz)>1e-5?Math.atan2(dx,dz):0
}
function addScarf(model,box,forward){
 let neck
 model.traverse(o=>{if(o.isBone&&/^(neck1|neck_01|neck)$/i.test(o.name))neck=o})
 if(!neck)model.traverse(o=>{if(!neck&&o.isBone&&/neck/i.test(o.name))neck=o})
 if(!neck)return
 model.updateMatrixWorld(true)
 const width=Math.min(box.max.x-box.min.x,box.max.z-box.min.z),r=width*.32,center=neck.getWorldPosition(new THREE.Vector3())
 const group=new THREE.Group()
 group.position.copy(model.worldToLocal(center.clone()));group.position.y-=r*.14;group.rotation.y=forward
 const cloth=new THREE.MeshStandardMaterial({map:scarfTexture(),color:0xffffff,roughness:.96,side:THREE.DoubleSide})
 const embroidered=cloth.clone();embroidered.map=scarfTexture(true)
 const gold=new THREE.MeshStandardMaterial({color:0xdca43b,metalness:.75,roughness:.35})
 const ring=new THREE.Mesh(new THREE.TorusGeometry(r,r*.19,16,64),cloth)
 ring.scale.set(1,.92,1.13);group.add(ring)
 const fold=new THREE.Mesh(new THREE.TorusGeometry(r*.96,r*.085,10,48),cloth);fold.position.z=r*.13;fold.rotation.z=.16;group.add(fold)
 const knot=new THREE.Mesh(new THREE.SphereGeometry(r*.38,16,12),cloth)
 knot.scale.set(1,.78,.65);knot.position.set(0,-r*.73,r*.87);group.add(knot)
 for(const side of [-1,1]){
  const geo=new THREE.PlaneGeometry(r*.56,r*1.16,10,20),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)/(r*.56)+.5,v=.5-p.getY(i)/(r*1.16)
   p.setXYZ(i,side*r*.34*v+(u-.5)*r*(.44+.15*v),-v*r*1.16,r*(.06*Math.sin(u*6.28+v*2.2)+.17*v*v))
  }
  geo.computeVertexNormals()
  const tie=new THREE.Mesh(geo,side===1?embroidered:cloth)
  tie.position.set(side*r*.07,-r*.70,r*.92);group.add(tie)
 }
 const bell=new THREE.Mesh(new THREE.SphereGeometry(r*.25,16,12),gold)
 bell.position.set(0,-r*1.16,r*1.03);group.add(bell)
 model.add(group);model.updateMatrixWorld(true);neck.attach(group)
}
// Yuzu turnaround: real RGB samples from the cream ruff, tabby and tail
// panels. Each 8x16 sample is resampled into a tapered, alpha-cut fur ribbon.
const guardianSwatches=[
'sY96yamTpH5ls493tI93uJR9qYVuoXhe0LWjx6iSuZV7z7CbxqONn3lhpYFqtI52zK6bz7Kd38Sy3b+qwqCJn3phtI93vpuE17yr3sa28eDU0rKbv5qCr4x0yqqVx6WP3ca27dvO4Me23sSyza2YrIdw2Luo0bWh3MW13cKw38W089/Su5uGv5+L48u62Lyqz7Kg59PF9eba1bijq4dv3MKy59HC2b6t5c/C69bJ0LWjr4x2wqKN6NTG5M2/17uq3cW2vZyHnntmyKuX07el793S4cq62L6usJB7nHdhwKOR4sq53cW16dXJ2b+u07inoH5puZmG3cW24cq65tPG2sO00LSizbGhtpeD1r+x486/5dLE28S11LilzLGhwKWVxKiX3ci759TH5NDDzK+d1LmnuZyLqop40rqr18Cy6djN1byqvJ2Lyq6doYBsrIp1ya+f17+x38i6uJmFoYBuv6GOon9qvp+MyK6f0LSkuJiFmnZipYRxsY97sI14yq2a',
'i2VOuo9yqHxeXkEzUjwzSjUtQSwlVTkumXJasYZqako5TjcvSDQuTTYtYkIzkmhPiGVOd1dFRzErQy8rXUI2fFVBnnBUwZJxbE9ASzUuRTErVDkulGtRrXpavItqu49xXkQ6OiklTTUsjmVNuIlovo5stIdoiWVRRjIsQi4ogVtGvY5txph1r4RlfVtIRzMsQC0oa04/uYtsy5x6t4psfV1MRC8qPiwoSTMrlW9Zyp18vpFxjWhTSzUvQi8rOyola00+v5R4xpp7nnVcVz40QjArQC4pWj8zmXNezqOGsoluYkY6PColRTErZEQ3lGpSqYJrwpd8iGVTRDArOSgkaUk8n3BWvI1vto52rIRsVz41Py0pVDsynnJYvY5wu49ztY1zhWNRPSolQy4ojmdSvo9vuo5ynXdgnnljXEE1PiokZ0o8uo1wxZp7m3RcX0U6gWBOVDowXkE1mnNcy6CCtoxxZEg7OiomcFFCZEc5hWBNt4txxZp+kW1ZQi4pOyol',
'UkA7U0E7WEY/b1pRim9g3r2k1q+Sq39jVEE7U0E7WUZAXUlBtZyN6smvyJt7qHteVEE7WUdAV0Q9fWdb58+87c61yp18t4tuVEI9XElCfmle1L+v+uPO6cap166Q1rGXWkhCV0M9inRp6dnM++bU7s6z5sWtzKaNV0U/cFtT1si+//Tk9djA6cmv0KmOnnRbYEtDsJ6V/OrZ9NCx58Ciz6WIonZdkWlTd2Nb08C09N3I58GkvY1vnHFYimNPlW9bpI6C6NG/7MuxzJx8p3lehmBMgF5NclJDvKeb1byq6sCdypt8mnBafVtKd1ZHYEM3nIZ88OHR7MSlp3ddeVREgF5PbU9DX0Q6w7Cj/OTMz6CCj2ROg2BSe1xQZEk/Vj415dPD8c+0tYdslm1Zh2ZYak5EVj83Uzs07dTA27OXrX1jlnBebE5CUTkySDMsWEE63cCs2ayOr4RrclFEWT81RjErSTQuVj443r2m3K6Qk2tWX0I4TDQuQi4pUTs0TTgy'
].map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)))
let guardianFurMap
function furCardTexture(){
 if(guardianFurMap)return guardianFurMap
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128
 const g=canvas.getContext('2d'),im=g.createImageData(256,128)
 // Four 64-pixel tiles: cream, warm tabby, plume and dark tabby.
 for(let tile=0;tile<4;tile++)for(let y=0;y<128;y++)for(let x=0;x<64;x++){
  const u=(x+.5)/64,v=(y+.5)/128
  const src=guardianSwatches[tile===3?1:tile]
  const col=Math.min(7,Math.floor(u*8)),row=Math.min(15,Math.floor(v*16)),j=(row*8+col)*3
  const taper=.49*Math.pow(1-v,.65),edge=Math.max(0,1-Math.abs(u-.5)/Math.max(.003,taper))
  const strand=.70+.30*Math.sin(u*91+v*6+Math.sin(v*13)*.8)
  const alpha=limit(edge*4)*limit(v*18+.25)*limit((1-v)*20)*strand
  const i=(y*256+tile*64+x)*4,k=tile===3?.66:1
  for(let c=0;c<3;c++)im.data[i+c]=src[j+c]*k*(.91+.12*Math.sin(u*124+v*2))
  im.data[i+3]=255*alpha
 }
 g.putImageData(im,0,0)
 guardianFurMap=new THREE.CanvasTexture(canvas);guardianFurMap.colorSpace=THREE.SRGBColorSpace;guardianFurMap.anisotropy=8
 return guardianFurMap
}
const furSeed=n=>{let x=Math.sin(n*127.1+311.7)*43758.5453123;return x-Math.floor(x)}
function furRegion(name,y,front,facing,side){
 // Keep the eyes, nose and muzzle clear; cheek cards point away from face.
 if(/ear/.test(name)&&y>.72)return {tile:3,length:.083,width:.021,up:true}
 if(/tail/.test(name))return {tile:2,length:.105,width:.033}
 if(/head|skull|jaw/.test(name)||y>.73&&front>.23){
  if(facing>.38||side<.045)return null
  return {tile:y<.82?0:1,length:.073,width:.023}
 }
 if(/neck|chest|throat/.test(name)||front>.20&&y>.37&&y<.75){
  if(y<.30)return null
  return {tile:0,length:.115,width:.033}
 }
 if(y>.29&&y<.82&&!/leg|paw|toe|foot|ankle/.test(name))
  return {tile:1,length:.048,width:.022}
 return null
}
// Generate a limited, deterministic set of ribbons in the actual rig's bind
// pose. Every ribbon inherits the source vertex's four skin influences.
// No head/body replacement, billboard, new animation or new skeleton.
function addGuardianFur(model,box,forward){
 const H=box.max.y-box.min.y,center=box.getCenter(new THREE.Vector3()),frontAxis=new THREE.Vector3(Math.sin(forward),0,Math.cos(forward))
 if(!(H>0))return
 const bodyMeshes=[];model.traverse(o=>{
  if(o.isSkinnedMesh&&o.geometry.attributes.skinIndex&&o.geometry.attributes.skinWeight&&o.geometry.attributes.normal)bodyMeshes.push(o)
 })
 const material=new THREE.MeshStandardMaterial({map:furCardTexture(),color:0xffffff,roughness:.94,alphaTest:.32,side:THREE.DoubleSide,depthWrite:true})
 material.userData={yuzuRole:'fur',yuzuFurCards:true}
 let budget=1400
 for(const mesh of bodyMeshes){
  if(budget<=0)break
  const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material]
  if(mats.some(m=>m.userData?.yuzuRole!=='fur'))continue
  // Avoid decorating transparent hair card tips, but accept an opaque
  // body stored in an alpha-tested material. Sample original UVs once.
  const uv=mesh.geometry.attributes.uv,map=mats[0]?.map
  let sample=null
  if(map?.image&&uv&&mats.length===1){
   try{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(map.image,0,0,256,256)
    const data=ctx.getImageData(0,0,256,256).data
    if(map.matrixAutoUpdate)map.updateMatrix()
    const coord=new THREE.Vector2()
    sample=i=>{
     coord.set(uv.getX(i),uv.getY(i));map.transformUv(coord)
     const x=Math.max(0,Math.min(255,Math.floor(coord.x*256))),y=Math.max(0,Math.min(255,Math.floor(coord.y*256))),k=(y*256+x)*4
     return [data[k],data[k+1],data[k+2],data[k+3]]
    }
   }catch{}
  }
  const geo=mesh.geometry,p=geo.attributes.position,n=geo.attributes.normal,joints=geo.attributes.skinIndex,weights=geo.attributes.skinWeight
  const world=mesh.matrixWorld,inv=world.clone().invert(),normalMatrix=new THREE.Matrix3().getNormalMatrix(world)
  const positions=[],normals=[],uvs=[],skinIndices=[],skinWeights=[],indices=[],used=new Set(),candidates=[]
  const v=new THREE.Vector3(),normal=new THREE.Vector3(),rel=new THREE.Vector3()
  const component=(a,i,k)=>[a.getX,a.getY,a.getZ,a.getW][k].call(a,i)
  for(let i=0;i<p.count;i++){
   let dominant=0
   for(let k=1;k<4;k++)if(component(weights,i,k)>component(weights,i,dominant))dominant=k
   const bone=mesh.skeleton.bones[component(joints,i,dominant)],name=(bone?.name||'').toLowerCase()
   v.fromBufferAttribute(p,i).applyMatrix4(world);normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();rel.copy(v).sub(center)
   const y=(v.y-box.min.y)/H,front=rel.dot(frontAxis)/H,side=Math.abs(rel.x*frontAxis.z-rel.z*frontAxis.x)/H
   const region=furRegion(name,y,front,normal.dot(frontAxis),side)
   if(!region)continue
   const pixel=sample?.(i)
   if(pixel){
    if(pixel[3]<245)continue
    const l=.299*pixel[0]+.587*pixel[1]+.114*pixel[2]
    if(region.tile===1&&l<95)region.tile=3
    // Maintain the painted dark forehead and tail stripes rather than
    // placing bright ruff hair over their original pigment.
    if(region.tile===2&&l<80)region.tile=3
   }else if(mats[0].alphaTest>.05)continue
   // Spatial de-duplication avoids stacks at UV seams and dense topology.
   const cell=H*(region.tile===0||region.tile===2?.030:.039),key=[Math.round(v.x/cell),Math.round(v.y/cell),Math.round(v.z/cell)].join(',')
   if(used.has(key))continue;used.add(key)
   candidates.push({i,region,priority:(region.tile===0||region.tile===2?2:region.up?3:1)+furSeed(i)})
  }
  candidates.sort((a,b)=>b.priority-a.priority)
  for(const {i,region} of candidates.slice(0,budget)){
   v.fromBufferAttribute(p,i).applyMatrix4(world);normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize()
   const direction=new THREE.Vector3(0,region.up?1:-1,0).addScaledVector(frontAxis,region.tile===1?-.65:-.16)
   direction.addScaledVector(normal,-direction.dot(normal))
   if(direction.lengthSq()<.0001)direction.crossVectors(normal,frontAxis)
   if(direction.lengthSq()<.0001)continue
   direction.normalize()
   const sideVector=new THREE.Vector3().crossVectors(normal,direction).normalize()
   const length=H*region.length*(.78+.39*furSeed(i+14)),width=H*region.width*(.8+.35*furSeed(i+71)),base=positions.length/3
   for(let row=0;row<3;row++)for(const side of [-1,1]){
    const t=row/2,point=v.clone().addScaledVector(direction,t*length).addScaledVector(normal,H*.004+length*.50*t).addScaledVector(sideVector,side*width*.5*(1-.90*t))
    point.applyMatrix4(inv);positions.push(point.x,point.y,point.z)
    normals.push(n.getX(i),n.getY(i),n.getZ(i))
    uvs.push((region.tile*64+(side<0?1:63))/256,1-t)
    for(let k=0;k<4;k++){skinIndices.push(component(joints,i,k));skinWeights.push(component(weights,i,k))}
   }
   indices.push(base,base+2,base+1,base+1,base+2,base+3,base+2,base+4,base+3,base+3,base+4,base+5)
   budget--
  }
  if(!indices.length)continue
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeights,4));g.setIndex(indices);g.computeBoundingSphere()
  const fur=new THREE.SkinnedMesh(g,material);fur.name='Yuzu reference fur cards';fur.frustumCulled=false
  mesh.add(fur);fur.bind(mesh.skeleton,mesh.bindMatrix);fur.bindMode=mesh.bindMode;fur.normalizeSkinWeights()
 }
}

function makeActor(renderer){
 const scene=new THREE.Scene(),root=new THREE.Group(),model=clone(source.scene)
 materialize(model)
 model.updateMatrixWorld(true)
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3())
 if(!Number.isFinite(size.y)||size.y<=0)throw Error('Invalid guardian model bounds')
 const forward=nativeForward(model,box)
 try{addGuardianFur(model,box,forward)}catch(e){console.warn('Yuzu fur cards unavailable:',e.message)}
 addScarf(model,box,forward)
 const factor=.96/size.y,center=box.getCenter(new THREE.Vector3())
 model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z))
 const normalized=new THREE.Group();normalized.scale.setScalar(factor);normalized.add(model);root.add(normalized);scene.add(root)
 scene.add(new THREE.HemisphereLight(0xfff1df,0x748391,2.05))
 const key=new THREE.DirectionalLight(0xfff1db,2.1);key.position.set(-3,5,4);scene.add(key)
 const rim=new THREE.DirectionalLight(0xcddfff,.9);rim.position.set(3,2,-4);scene.add(rim)
 const mixer=new THREE.AnimationMixer(model),actions=new Map()
 for(const clip of source.animations)actions.set(clip.name.toLowerCase(),mixer.clipAction(clip))
 let action,last=0
 function animate(mode,time){
  const wanted=({walk:'walk',rest:'sit',eat:'meow',jump:'jump',idle:'idle'})[mode]||'idle'
  const next=actions.get(wanted)||[...actions].find(([n])=>n.includes(wanted))?.[1]||actions.get('idle')||actions.values().next().value
  if(next!==action){next.reset().play();if(action)action.crossFadeTo(next,.18,false);action=next}
  const now=performance.now(),dt=last?Math.min(.08,Math.max(0,(now-last)/1000)):0;last=now
  mixer.update(dt)
 }
 return {renderer,scene,root,animate,forward}
}
// Direct valley pass: the existing WebGL 1 terrain renderer owns the context.
// Three only loads/poses the rig; it never mutates the valley's GL state.
export function valleyProject(x,y,z,yaw,pitch,aspect){
 const sx=Math.sin(yaw),cx=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
 const f=x*sx+z*cx,d=f*cp+y*sp
 return [(x*cx-z*sx)*1.32,(y*cp-f*sp)*aspect*1.32,d*1.001-.012,d]
}
const surfaces=new WeakMap(),surfaceErrors=new WeakMap()
function nativeSurface(gl){
 if(!gl.getExtension('OES_texture_float')||!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS))throw Error('GPU skinning unavailable')
 const uint=gl.getExtension('OES_element_index_uint'),derivatives=gl.getExtension('OES_standard_derivatives')
 const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
 const instancing=gl.getExtension('ANGLE_instanced_arrays'),vao=gl.getExtension('OES_vertex_array_object'),maxAttrs=gl.getParameter(gl.MAX_VERTEX_ATTRIBS)
 const pr=gl.createProgram()
 function compile(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(pr,shader);gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`precision highp float;
 attribute vec3 point,normal;attribute vec2 coord;attribute vec4 joints,weights;
 uniform mat4 world,bind,unbind;uniform sampler2D bones;
 uniform float boneCount,skinned;uniform vec4 view;uniform float aspect;
 varying mediump vec3 N,V;varying mediump vec2 uv;varying mediump float depth;
 mat4 bone(float j){float y=(j+.5)/boneCount;return mat4(texture2D(bones,vec2(.125,y)),texture2D(bones,vec2(.375,y)),texture2D(bones,vec2(.625,y)),texture2D(bones,vec2(.875,y)));}
 void main(){
  vec4 p=vec4(point,1.),n=vec4(normal,0.);
  if(skinned>.5){mat4 s=unbind*(bone(joints.x)*weights.x+bone(joints.y)*weights.y+bone(joints.z)*weights.z+bone(joints.w)*weights.w)*bind;p=s*p;n=s*n;}
  vec3 v=(world*p).xyz;v.z=-v.z;N=(world*n).xyz;N.z=-N.z;V=v;uv=coord;
  v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
  v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
  depth=v.z;gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);
 }`)
 compile(gl.FRAGMENT_SHADER,(derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision mediump float;
 uniform sampler2D coat,normalMap;uniform mat3 uvMatrix,normalUV;uniform vec4 tint;
 uniform float cutoff,hasNormal,storm,roughness,eyeDetail;uniform vec2 normalScale;
 varying mediump vec3 N,V;varying mediump vec2 uv;varying mediump float depth;
 void main(){
  vec2 t=(uvMatrix*vec3(uv,1.)).xy;vec4 c=texture2D(coat,t)*tint;if(c.a<cutoff)discard;
  vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
  ${derivatives?`if(hasNormal>.5){
   vec2 nt=(normalUV*vec3(uv,1.)).xy;
   vec3 dp=dFdx(V),dq=dFdy(V);vec2 a=dFdx(nt),b=dFdy(nt);
   vec3 r=cross(dq,n),s=cross(n,dp),T=r*a.x+s*b.x,B=r*a.y+s*b.y;
   vec3 d=texture2D(normalMap,nt).xyz*2.-1.;d.xy*=normalScale;
   n=normalize(n+(T*d.x+B*d.y)*inversesqrt(max(1.e-8,max(dot(T,T),dot(B,B))))*.58);
  }`:''}
  vec3 light=normalize(vec3(-.45,.74,-.48)),eye=-normalize(V);
  float lambert=max(0.,dot(n,light)),rim=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),3.);
  float spec=pow(max(0.,dot(n,normalize(light+eye))),mix(42.,7.,roughness));
  vec3 rgb=c.rgb*(.83+.35*lambert+.075*max(0.,n.y))+vec3(1.,.92,.78)*(.10*rim+.21*(1.-roughness)*spec);
  rgb+=vec3(.95,.92,.84)*eyeDetail*.13*pow(max(0.,dot(n,normalize(light+eye))),32.);
  rgb*=1.-storm*.15;
  float haze=.91*(1.-exp(-(.013+storm*.013)*depth*depth));
  gl_FragColor=vec4(mix(rgb,vec3(.62,.70,.65),haze),1.);
 }`)
 const attrs=['point','normal','coord','joints','weights'];attrs.forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 const loc={};for(const n of ['world','bind','unbind','bones','boneCount','skinned','view','aspect','coat','normalMap','uvMatrix','normalUV','tint','cutoff','hasNormal','normalScale','storm','roughness','eyeDetail'])loc[n]=gl.getUniformLocation(pr,n)
 const identity=new THREE.Matrix4(),identityUV=new THREE.Matrix3(),meshes=new WeakMap(),textures=new WeakMap(),skeletons=new WeakMap()
 function imageTexture(tex){
  const key=tex||null;if(key&&textures.has(key))return textures.get(key)
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  const image=tex?.image
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!tex?.flipY)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]))
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  const w=image?.width||1,h=image?.height||1,pot=x=>x>0&&(x&(x-1))===0
  if(pot(w)&&pot(h)){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
  else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  if(key)textures.set(key,t);return t
 }
 gl.activeTexture(gl.TEXTURE6);const white=imageTexture(null)
 function buffer(attr,size,count,defaults){
  const data=new Float32Array(count*size)
  for(let i=0;i<count;i++)for(let j=0;j<size;j++)data[i*size+j]=attr?attr.getComponent?attr.getComponent(i,j):[attr.getX,attr.getY,attr.getZ,attr.getW][j].call(attr,i):defaults[j]
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b
 }
 function geometry(mesh){
  if(meshes.has(mesh.geometry))return meshes.get(mesh.geometry)
  const g=mesh.geometry,n=g.attributes.position.count
  if(!g.attributes.normal)g.computeVertexNormals()
  const list=[buffer(g.attributes.position,3,n,[0,0,0]),buffer(g.attributes.normal,3,n,[0,1,0]),buffer(g.attributes.uv,2,n,[0,0]),buffer(g.attributes.skinIndex,4,n,[0,0,0,0]),buffer(g.attributes.skinWeight,4,n,[1,0,0,0])]
  let index=null,type=gl.UNSIGNED_SHORT,stride=2,count=n
  if(g.index){
   const wide=g.index.array instanceof Uint32Array
   if(wide&&!uint)throw Error('32-bit model indices unavailable')
   const values=wide?new Uint32Array(g.index.array):new Uint16Array(g.index.array)
   index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,values,gl.STATIC_DRAW)
   type=wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;stride=wide?4:2;count=values.length
  }
  const data={list,index,type,stride,count};meshes.set(g,data);return data
 }
 const actor=makeActor(null),drawables=[];actor.root.traverse(o=>{if(o.isMesh)drawables.push(o)})
 return o=>{
  actor.root.position.set(o.dx,o.dy,-o.dz);actor.root.rotation.y=Math.PI/2+o.heading-actor.forward;actor.root.scale.setScalar(o.size)
  actor.animate(o.mode,o.time);actor.root.updateMatrixWorld(true)
  // Do not inherit attribute divisors or alpha/depth state from wildlife.
  vao?.bindVertexArrayOES(null)
  for(let i=0;i<maxAttrs;i++){gl.disableVertexAttribArray(i);instancing?.vertexAttribDivisorANGLE(i,0)}
  gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.colorMask(true,true,true,true)
  gl.uniform4f(loc.view,Math.sin(o.yaw),Math.cos(o.yaw),Math.sin(o.pitch),Math.cos(o.pitch));gl.uniform1f(loc.aspect,o.aspect)
  gl.uniform1f(loc.storm,o.storm?1:0);gl.uniform1i(loc.bones,5);gl.uniform1i(loc.coat,6);gl.uniform1i(loc.normalMap,7)
  let draws=0
  try{
   for(const mesh of drawables){
    if(!mesh.visible)continue
    if(mesh.material?.userData?.yuzuFurCards&&Math.hypot(o.dx,o.dz)>5.8)continue
    const g=geometry(mesh)
    gl.uniformMatrix4fv(loc.world,false,mesh.matrixWorld.elements)
    gl.activeTexture(gl.TEXTURE5)
    if(mesh.isSkinnedMesh){
     const skeleton=mesh.skeleton;let boneTex=skeletons.get(skeleton)
     if(!boneTex){boneTex=gl.createTexture();skeletons.set(skeleton,boneTex)}
     gl.bindTexture(gl.TEXTURE_2D,boneTex);skeleton.update()
     const count=skeleton.bones.length
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,4,count,0,gl.RGBA,gl.FLOAT,skeleton.boneMatrices)
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
     gl.uniform1f(loc.skinned,1);gl.uniform1f(loc.boneCount,count)
     gl.uniformMatrix4fv(loc.bind,false,mesh.bindMatrix.elements);gl.uniformMatrix4fv(loc.unbind,false,mesh.bindMatrixInverse.elements)
    }else{
     // Complete sampler even for rigid accessories.
     gl.bindTexture(gl.TEXTURE_2D,white);gl.uniform1f(loc.skinned,0);gl.uniform1f(loc.boneCount,1)
     gl.uniformMatrix4fv(loc.bind,false,identity.elements);gl.uniformMatrix4fv(loc.unbind,false,identity.elements)
    }
    for(let i=0;i<5;i++){gl.bindBuffer(gl.ARRAY_BUFFER,g.list[i]);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,[3,3,2,4,4][i],gl.FLOAT,false,0,0)}
    if(g.index)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.index)
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material],groups=mesh.geometry.groups.length?mesh.geometry.groups:[{start:0,count:g.count,materialIndex:0}]
    for(const group of groups){
     const m=materials[group.materialIndex]||materials[0];if(!m||m.visible===false)continue
     gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,m.map?imageTexture(m.map):white)
     gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,m.normalMap?imageTexture(m.normalMap):white)
     if(m.map?.matrixAutoUpdate)m.map.updateMatrix();if(m.normalMap?.matrixAutoUpdate)m.normalMap.updateMatrix()
     gl.uniformMatrix3fv(loc.uvMatrix,false,(m.map?.matrix||identityUV).elements);gl.uniformMatrix3fv(loc.normalUV,false,(m.normalMap?.matrix||identityUV).elements)
     const c=m.color||{r:1,g:1,b:1};gl.uniform4f(loc.tint,Math.pow(Math.max(0,c.r),1/2.2),Math.pow(Math.max(0,c.g),1/2.2),Math.pow(Math.max(0,c.b),1/2.2),m.opacity??1)
     gl.uniform1f(loc.cutoff,m.alphaTest|| (m.transparent?.25:.005));gl.uniform1f(loc.hasNormal,m.normalMap?1:0)
     gl.uniform2f(loc.normalScale,m.normalScale?.x??1,m.normalScale?.y??1);gl.uniform1f(loc.roughness,m.roughness??.85);gl.uniform1f(loc.eyeDetail,m.userData?.yuzuRole==='eye'?1:0)
     if(g.index)gl.drawElements(gl.TRIANGLES,group.count,g.type,group.start*g.stride)
     else gl.drawArrays(gl.TRIANGLES,group.start,group.count)
     draws++
    }
   }
  }finally{
   for(let i=1;i<maxAttrs;i++)gl.disableVertexAttribArray(i)
   gl.activeTexture(gl.TEXTURE0);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true)
  }
  return draws>0
 }
}
export function surface(gl,o){
 requestModel();if(!source)return false
 if((surfaceErrors.get(gl)||0)>performance.now())return false
 try{
  let draw=surfaces.get(gl)
  if(!draw){draw=nativeSurface(gl);surfaces.set(gl,draw)}
  return draw(o)
 }catch(e){surfaceErrors.set(gl,performance.now()+30000);console.warn('Yuzu native valley renderer:',e.message);return false}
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
  root.position.set(0,-.45,0);root.rotation.y=Math.PI/2-heading-previewActor.forward
  camera.rotation.set(-tilt,0,roll,'XYZ');camera.position.set(0,0,3).applyQuaternion(camera.quaternion);camera.updateMatrixWorld(true)
  previewActor.animate(mode,time);renderer.render(scene,camera);previewKey=key;previewAt=now
  return renderer.domElement
 }catch(e){console.warn('Yuzu preview model:',e.message);return null}
}
export function preload(){requestModel()}
