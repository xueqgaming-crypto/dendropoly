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
function makeActor(renderer){
 const scene=new THREE.Scene(),root=new THREE.Group(),model=clone(source.scene)
 materialize(model)
 model.updateMatrixWorld(true)
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3())
 if(!Number.isFinite(size.y)||size.y<=0)throw Error('Invalid guardian model bounds')
 const forward=nativeForward(model,box)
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
 uniform float cutoff,hasNormal,storm,roughness;uniform vec2 normalScale;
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
  vec3 rgb=c.rgb*(.78+.32*lambert+.07*max(0.,n.y))+vec3(1.,.92,.78)*(.075*rim+.18*(1.-roughness)*spec);
  rgb*=1.-storm*.15;
  float haze=.91*(1.-exp(-(.013+storm*.013)*depth*depth));
  gl_FragColor=vec4(mix(rgb,vec3(.62,.70,.65),haze),1.);
 }`)
 const attrs=['point','normal','coord','joints','weights'];attrs.forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 const loc={};for(const n of ['world','bind','unbind','bones','boneCount','skinned','view','aspect','coat','normalMap','uvMatrix','normalUV','tint','cutoff','hasNormal','normalScale','storm','roughness'])loc[n]=gl.getUniformLocation(pr,n)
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
     gl.uniform2f(loc.normalScale,m.normalScale?.x??1,m.normalScale?.y??1);gl.uniform1f(loc.roughness,m.roughness??.85)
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
