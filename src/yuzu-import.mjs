// Imported, skeletal guardian. Three r160 is used here because the valley
// shares an existing WebGL 1 context. No second perspective overlay.
import * as THREE from 'three-yuzu'
import {GLTFLoader} from 'three-yuzu/addons/loaders/GLTFLoader.js'
import {clone} from 'three-yuzu/addons/utils/SkeletonUtils.js'

const MODEL_URL=localStorage.getItem('dendropoly-graphics')==='Ultra'?'/yuzu-ultra.glb?v=stride16':'/yuzu.glb?v=stride16'
let source,loading,retryAt=0
// Linear-light dielectric fur and corneal shading. Directional scattering
// follows the authored UV direction; no camera-facing fur overlays.
const guardianLightingGLSL=`
vec3 toLinear(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
vec3 toDisplay(vec3 c){return pow(max(c,vec3(0.)),vec3(1./2.2));}
vec3 guardianLighting(vec3 color,vec3 n,vec3 v,vec3 hair,float rough,float ao,float fur,float eye,float card,float storm){
 if(eye>.5)return color;
 vec3 light=normalize(vec3(-.45,.74,-.48));
 float d=dot(n,light);
 // Soft sky fill, diffuse sun and a grazing highlight on the coat.
 float shade=.335+.31*(n.y*.5+.5)+.85*max(0.,d);
 float glint=pow(max(0.,dot(n,normalize(v+light))),18.)*.06;
 vec3 hue=mix(vec3(1.09,.985,.95),vec3(.80,.88,1.),storm*.55);
 float rim=.31*pow(1.-max(0.,dot(n,v)),3.)*smoothstep(.05,.8,d);
 // Grazing light follows the fibres, with a softer lobe than the skin.
 float grazing=pow(clamp(1.-abs(dot(n,v)),0.,1.),2.);
 float sheen=fur*grazing*(.1+.24*max(0.,d))*(1.-.48*abs(dot(v,hair)));
 return color*shade*hue+color*rim+sqrt(color)*sheen+vec3(glint);
}
`;

// Both pipelines address the same facial landmarks in undeformed model space.
// Fur continues under the articulated corneas so a blink exposes the lids.
const faceGLSL=`
varying mediump vec3 restPoint;
// Suppress stretched fibres along the centre of the chest, throat and belly.
vec3 chestCoat(sampler2D flank,vec3 current){
 vec3 p=restPoint; p.x-=.109;
 float blend=(1.-smoothstep(.024,.113,abs(p.z)))*smoothstep(.14,.30,p.y);
 if(blend<.001||p.x<-.28||p.y>.769)return current;
 vec2 patchUV=vec2(.773+.109*p.z+.065*p.x,.51-.255*(p.y-.28)-.086*p.x);
 vec3 hairs=texture2D(flank,patchUV).rgb;
 return mix(current,hairs*vec3(1.04,1.08,1.10),blend*.76);
}
vec4 portraitSample(sampler2D portrait,float cornea){
 vec3 p=restPoint; p.x-=.109;
 float z=abs(p.z);
 float ear=smoothstep(.755,.86,p.y);
 float u=.504+z*(2.54+ear*.075);
 float v=.518+(.698-p.y)*2.67+max(0.,p.y-.801)*.58;
 vec2 delta=vec2(z-.061,p.y-.698-.194*(z-.061))/vec2(.031,.0235);
 float r=length(delta);
 if(cornea<.5&&r<1.){
  float edge=sqrt(max(0.,1.-delta.x*delta.x));
  v=.518-.518*(z-.061)-.06275*sign(delta.y)*(edge*.88+abs(delta.y)*.12);
 }
 float front=smoothstep(.32-.047*ear,.405-.065*ear,p.x);
 float mask=front*smoothstep(.521,.572,p.y)*(1.-smoothstep(.137,.165,z));
 vec3 rgb=texture2D(portrait,vec2(u,v)).rgb;
 if(cornea<.5&&r<1.)rgb*=.55+.45*smoothstep(0.,.09,abs(delta.y));
 return vec4(rgb,max(cornea,mask));
}
`
let faceTexture,flankTexture
async function loadFur(){
 const loader=new THREE.TextureLoader()
 const [face,flank]=await Promise.all(['coat','flank'].map(id=>loader.loadAsync('/yuzu-'+id+'.webp?v=10')))
 face.flipY=flank.flipY=false
 flank.colorSpace=THREE.SRGBColorSpace
 faceTexture=face;flankTexture=flank
}
function fitFur(material,eye){
 material.vertexColors=false
 if(!eye)material.map=flankTexture
 material.onBeforeCompile=shader=>{
  shader.uniforms.tabbyPortrait={value:faceTexture}
  shader.vertexShader='varying mediump vec3 restPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position;')
  shader.fragmentShader='uniform sampler2D tabbyPortrait;\n'+faceGLSL+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec4 face=portraitSample(tabbyPortrait,${eye?'1.':'0.'});
   ${eye?'':'diffuseColor.rgb=chestCoat(map,diffuseColor.rgb);'}
   diffuseColor.rgb=mix(diffuseColor.rgb,pow(face.rgb,vec3(2.2)),face.a);
  `)
 }
}

function requestModel(){
 if(source)return
 if(loading||performance.now()<retryAt)return
 loading=Promise.all([new GLTFLoader().loadAsync(MODEL_URL),loadFur()]).then(([gltf])=>{
  if(!gltf.animations.length)throw Error('Yuzu model has no skeletal animation clips')
  let skinned=false;gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skinned=true})
  if(!skinned)throw Error('Yuzu model is not skinned')
  gltf.scene.traverse(o=>{if(o.isMesh)o.geometry.userData.furReady=true})
  source=gltf
 }).catch(e=>{retryAt=performance.now()+30000;console.warn('Yuzu imported asset:',e.message)}).finally(()=>{loading=null})
}
function guardianAnimationHz(distance,inspection=false){return inspection||distance<3.2?60:distance<7?30:15}
function guardianBlink(seconds){
 const phase=((seconds%7.13)+7.13)%7.13
 return Math.max(0,1-Math.abs(phase-6.7)/.12)
}
const guardianTelemetry={asset:null,pose:null,surfaceMs:0,previewMs:0,surfaceDraws:0}
export function diagnostics(){
 return {...guardianTelemetry,asset:guardianTelemetry.asset?{...guardianTelemetry.asset}:null}
}
function auditGuardianAsset(model,clips,secondary){
 let vertices=0,triangles=0,meshes=0,skinned=0;const bones=new Set(),textures=new Set()
 model.traverse(o=>{
  if(o.isBone)bones.add(o.name)
  if(!o.isMesh)return
  meshes++;if(o.isSkinnedMesh)skinned++
  vertices+=o.geometry.attributes.position?.count||0
  triangles+=(o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3
  for(const m of (Array.isArray(o.material)?o.material:[o.material]))for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(m[key])textures.add(m[key])
 })
 return {vertices,triangles:Math.round(triangles),meshes,skinned,bones:bones.size,textures:textures.size,clips:clips.map(c=>c.name),secondary}
}

function makeActor(renderer){
 const model=clone(source.scene),root=new THREE.Group(),scene=new THREE.Scene(),bones={},layers=[]
 root.add(model);scene.add(root)
 const mixer=new THREE.AnimationMixer(model)
 mixer.clipAction(source.animations[0]).play()

 const palette=new Map()
 model.traverse(o=>{
  if(o.isBone)bones[o.name]=o
  if(!o.isMesh)return
  const n=o.material.name
  if(!palette.has(n)){
   const material=n==='Amber'?new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}):
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:n==='Gold'?.32:.76,metalness:n==='Gold'?.46:0,side:THREE.DoubleSide})
   if(o.geometry.userData.furReady&&(n==='Tabby'||n==='Amber'))fitFur(material,n==='Amber')
   material.name=n;material.userData.yuzuRole=n==='Amber'?'eye':n==='Tabby'?'fur':'detail';palette.set(n,material)
  }
  o.material=palette.get(n)
  if(n.startsWith('Silk'))layers.push(o)
 })
 const key=new THREE.DirectionalLight(0xffefda,2.15)
 key.position.set(3,6,4)
 const rimLight=new THREE.DirectionalLight(0xffdfac,2.1)
 rimLight.position.set(-3,4,-4)
 scene.add(key,rimLight,new THREE.HemisphereLight(0xfffaff,0xe7cabd,1.82))
 guardianTelemetry.asset=auditGuardianAsset(model,source.animations,true)
 let last,phase=0,travel=0,gallop=0,turn=0,heading,rest=0,sleep=0,feed=0,clean=0,stretch=0,stomp=0
 function animate(mode,time,o){
  const t=time*.001,dt=Math.min(.1,Math.max(0,t-(last??t)))
  const distance=o.distance||0
  const level=({low:0,medium:1,high:2,ultra:3})[o.detail]??(distance>6?0:distance>3?1:3)
  layers.forEach((item,i)=>item.visible=i<level)
  if(last!=null&&t>=last&&dt<.95/guardianAnimationHz(distance,o.inspection))return
  const ease=(a,b,r=7)=>last==null?+b:THREE.MathUtils.lerp(a,+b,1-Math.exp(-dt*r))
  bones.Head.scale.set(.935,.90,.901)
  const moving=['walk','trot','run'].includes(mode)
  travel=ease(travel,moving)
  gallop=ease(gallop,mode==='run')
  sleep=ease(sleep,mode==='sleep',3)
  rest=ease(rest,['rest','groom','watch'].includes(mode),4)
  feed=ease(feed,mode==='eat'||mode==='investigate')
  clean=ease(clean,mode==='groom')
  stretch=ease(stretch,mode==='play'||mode==='stretch',3)
  stomp=ease(stomp,mode==='jump',12)
  const delta=(o.heading||0)-(heading??o.heading??0)
  turn=ease(turn,Math.max(-.18,Math.min(.18,Math.atan2(Math.sin(delta),Math.cos(delta))*2)))
  heading=o.heading||0
  last=t
  mixer.setTime(t)
  const {sin,cos,PI}=Math,B=bones,run=mode==='run'
  const settle=o.ground?Math.min(0,o.ground(.284,.076),o.ground(.284,-.076),o.ground(-.36,.076),o.ground(-.36,-.076)):0
  phase+=dt*Math.min(3.7,Math.max(.48,(o.speed||.4)/(run?.64:.46)))*PI*2
  const nod=sin(t*1.5),lick=sin(9*t),stride=sin(phase)*travel
  // Extension and recovery alternate once per stride. Shoulders lead the hips.
  const extension=(1+cos(phase+.35))*.5*gallop
  const length=.109+.016*extension
  B.Pelvis.position.x=-.191-length
  B.Lumbar.position.x=.159+length
  B.Chest.position.x=.182+length
  B.Pelvis.position.y=131/314+settle+.064*extension+(.006*cos(phase*2)*travel-.017*travel-.152*rest-.179*sleep-.019)
  B.Pelvis.rotation.set(.02*stride,turn*.3,.32*rest+.027*stride-.245*extension+.12*(gallop-extension))
  B.Lumbar.rotation.set(0,.055*stride,.14*rest+.022*stride-.25*(gallop-extension))
  B.Chest.rotation.set(0,-.07*stride,-.34*rest+.126*extension-.08*feed-.26*stretch+.12*stomp)
  B.Neck.rotation.set(0,turn,-.262-.471*gallop-.49*feed-.23*clean+.026*nod-.36*sleep-.34*stretch+(mode==='alert'?.11:0))
  B.Head.position.y=.124+.024*rest+.024*gallop
  B.Head.rotation.set(.064*sin(t*.97)+.24*clean,.115*sin(.82*t)+.2*clean+turn,.158+.592*gallop-.12*rest-.4*feed-.34*clean+.12*lick*clean+.028*nod)
  B.Jaw.rotation.z=-.12*(feed+clean)*(.5+.5*lick)
  B.Bell.rotation.x=.14*stride+.03*nod
  // Solve shoulder and elbow in the sagittal plane with a flexed hock.
  // The target follows the local ground under each paw.
  root.updateMatrixWorld(true)
  const inv=new THREE.Matrix4().copy(root.matrixWorld).invert()
  for(const side of ['L','R']){
   const sign=side==='L'?1:-1
   B['Ear'+side].rotation.x=sign*(.04*nod+.31*Math.pow(Math.max(0,sin(3*t+sign)),18)+.3*sleep)
   const eye=B['Eye'+side]
   eye.scale.set(1,1-.97*Math.max(sleep,guardianBlink(t)),1)
   eye.rotation.y=0
   for(const front of [false,true]){
    const id=(front?'F':'B')+side
    const a=phase+(sign<0?(run?.96:PI):0)+(front?(run?0:mode==='trot'?PI:1.84):run?PI:0)
    // Lift on the forward swing. The planted paw sweeps back relative to the torso.
    const reach=(run?.84:.36)*cos(a)*travel,lift=Math.max(0,-sin(a))*travel
    const flight=front?0:.135*extension
    const curl=front&&sign===1?clean:0
    const arm=B[id+'Arm'],shin=B[id+'Shin'],hock=B[id+'Hock'],paw=B[id+'Paw']
    const joint=arm.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv)
    const parent=new THREE.Matrix4().multiplyMatrices(inv,arm.parent.matrixWorld).elements
    const base=Math.atan2(parent[1],parent[0])
    const ankle=(front?-.46:.64)*lift+(front?.04:1.01)*rest+(front?.32:.94)*sleep
    const lower=paw.position.clone().applyAxisAngle(new THREE.Vector3(0,0,1),ankle).add(hock.position)
    const l1=shin.position.length(),l2=lower.length()
    const targetX=(front?.158+length:-.237-length)+reach*(front?.35:.32)+(front?.24:.072)*sleep+(front?-.025:.09)*rest+.17*curl+(front?.15:0)*stretch
    const ground=o.ground?.(targetX,sign*.076)||0
    const dx=targetX-joint.x,dy=(front?.052:.041)+ground+flight+.087*lift+.34*curl+.065*stomp-joint.y
    const reach2=dx*dx+dy*dy
    const bend=(front?1:-1)*Math.acos(THREE.MathUtils.clamp((reach2-l1*l1-l2*l2)/(2*l1*l2),-.994,.9999))
    const upper=Math.atan2(dy,dx)-Math.atan2(l2*sin(bend),l1+l2*cos(bend))
    arm.rotation.z=upper-base-Math.atan2(shin.position.y,shin.position.x)
    shin.rotation.z=bend+Math.atan2(shin.position.y,shin.position.x)-Math.atan2(lower.y,lower.x)
    hock.rotation.z=ankle
    paw.rotation.z=-base-arm.rotation.z-shin.rotation.z-ankle-.24*lift+(front?.18:-.8)*extension
   }
  }
  const uncurl=[.34,.28,.55,.53,.39,.54,.57,.46,.39]
  for(let i=0;i<9;i++){
   B['Fan'+i].rotation.y=.071*sin(t*1.52-i*.42)+.04*stride+.11*rest+.13*sleep
   B['Fan'+i].rotation.x=i===0?.71+.09*nod:0
   B['Fan'+i].rotation.z=.032*sin(t*2-i*.45)+uncurl[i]*(gallop*.95+sleep*.84+rest*.68)
  }
  guardianTelemetry.pose=mode
 }
 return {root,scene,renderer,animate,forward:Math.PI/2}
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
 const coverage=gl.getParameter(gl.SAMPLES)>1
 const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
 const instancing=gl.getExtension('ANGLE_instanced_arrays'),vao=gl.getExtension('OES_vertex_array_object'),maxAttrs=gl.getParameter(gl.MAX_VERTEX_ATTRIBS)
 const pr=gl.createProgram()
 function compile(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(pr,shader);gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`precision highp float;
 varying mediump vec3 restPoint;
 attribute vec3 point,normal;attribute vec2 coord,normalCoord;attribute vec4 joints,weights,vertexPigment;
 uniform mat4 world,bind,unbind;uniform sampler2D bones;
 uniform float boneCount,skinned;uniform vec4 view;uniform float aspect,hasVertexPigment;
 varying mediump vec3 N,V;varying mediump vec2 uv,nuv;varying mediump vec4 pigment;varying mediump float depth;
 mat4 bone(float j){float y=(j+.5)/boneCount;return mat4(texture2D(bones,vec2(.125,y)),texture2D(bones,vec2(.375,y)),texture2D(bones,vec2(.625,y)),texture2D(bones,vec2(.875,y)));}
 void main(){
  restPoint=point;vec4 p=vec4(point,1.),n=vec4(normal,0.);
  if(skinned>.5){mat4 s=unbind*(bone(joints.x)*weights.x+bone(joints.y)*weights.y+bone(joints.z)*weights.z+bone(joints.w)*weights.w)*bind;p=s*p;n=s*n;}
  vec3 v=(world*p).xyz;v.z=-v.z;N=(world*n).xyz;N.z=-N.z;V=v;uv=coord;nuv=normalCoord;pigment=mix(vec4(1.),vertexPigment,hasVertexPigment);
  v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
  v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
  depth=v.z;gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);
 }`)
 compile(gl.FRAGMENT_SHADER,(derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision mediump float;
 uniform sampler2D coat,normalMap,aoMap,roughMap,detailMap;uniform float hasAO,hasRough,aoStrength,furFinish,softCard,coverageEnabled;uniform mat3 uvMatrix,normalUV,aoUV,roughUV;uniform vec4 tint;
 uniform float cutoff,hasNormal,storm,roughness,eyeDetail;uniform vec2 normalScale;
 varying mediump vec3 N,V;varying mediump vec2 uv,nuv;varying mediump vec4 pigment;varying mediump float depth;
 ${faceGLSL}
 ${guardianLightingGLSL}
 void main(){
  vec2 t=(uvMatrix*vec3(uv,1.)).xy;vec4 c=texture2D(coat,t)*tint;
  // glTF COLOR_0 is linear RGB, while the sampled coat and tint are sRGB.
  c.rgb*=pow(max(pigment.rgb,vec3(0.)),vec3(1./2.2));c.a*=pigment.a;
  float coverageAlpha=1.;
  if(softCard>.5){
   float width=${derivatives?'clamp(fwidth(c.a)*1.15,.045,.19)':'0.055'};
   coverageAlpha=smoothstep(cutoff-width,cutoff+width,c.a);
   if(coverageEnabled<.5){
    // Stable 4x4 ordered coverage only at the edge; interior remains opaque.
    vec2 p=mod(floor(gl_FragCoord.xy),4.);vec2 lo=mod(p,2.),hi=floor(p*.5);float h=4.*(2.*mod(lo.x+lo.y,2.)+lo.y)+(2.*mod(hi.x+hi.y,2.)+hi.y);
    if(coverageAlpha<(h+.5)/16.)discard;
    coverageAlpha=1.;
   }else if(coverageAlpha<.005)discard;
  }else if(c.a<cutoff)discard;
  if(furFinish>.5||eyeDetail>.5){
   vec4 face=portraitSample(detailMap,eyeDetail);
   if(furFinish>.5)c.rgb=chestCoat(coat,c.rgb);
   c.rgb=mix(c.rgb,face.rgb,face.a);
  }
  // Resolve the strand direction in the deformed skin tangent frame.
  vec3 n=normalize(N);if(dot(n,V)>0.)n=-n;
  vec3 hair=vec3(0.,1.,0.);
  ${derivatives?`{
   vec2 nt=(normalUV*vec3(nuv,1.)).xy;
   vec3 dp=dFdx(V),dq=dFdy(V);vec2 a=dFdx(nt),b=dFdy(nt);
   vec3 r=cross(dq,n),ss=cross(n,dp),T=r*a.x+ss*b.x,B=r*a.y+ss*b.y;
   float len=max(dot(T,T),dot(B,B));
   if(len>1.e-8){
    hair=dot(B,B)>1.e-8?normalize(B):hair;
    if(hasNormal>.5){
     vec3 d=texture2D(normalMap,nt).xyz*2.-1.;d.xy*=normalScale;
     n=normalize(n+(T*d.x+B*d.y)*inversesqrt(len));
    }
   }
  }`:''}
  float ao=mix(1.,texture2D(aoMap,(aoUV*vec3(uv,1.)).xy).r,hasAO*aoStrength);
  float rough=clamp(roughness*mix(1.,texture2D(roughMap,(roughUV*vec3(uv,1.)).xy).g,hasRough),.08,1.);
  vec3 linear=guardianLighting(toLinear(c.rgb),n,-normalize(V),hair,rough,ao,furFinish,eyeDetail,softCard,storm);
  vec3 rgb=toDisplay(linear);
  float haze=.91*(1.-exp(-(.013+storm*.013)*depth*depth));
  gl_FragColor=vec4(mix(rgb,vec3(.62,.70,.65),haze),coverageAlpha);
 }`)
 const attrs=['point','normal','coord','joints','weights','vertexPigment','normalCoord'];attrs.forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 const loc={};for(const n of ['world','bind','unbind','bones','boneCount','skinned','view','aspect','coat','normalMap','uvMatrix','normalUV','tint','cutoff','hasNormal','normalScale','storm','roughness','eyeDetail','hasVertexPigment','aoMap','hasAO','aoStrength','aoUV','roughMap','hasRough','roughUV','detailMap','furFinish','softCard','coverageEnabled'])loc[n]=gl.getUniformLocation(pr,n)
 const identity=new THREE.Matrix4(),identityUV=new THREE.Matrix3(),meshes=new WeakMap(),textures=new WeakMap(),skeletons=new WeakMap()
 function imageTexture(tex){
  const key=tex||null;if(key&&textures.has(key))return textures.get(key)
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  const image=tex?.image
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!tex?.flipY)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  // A mapped material must never silently turn into an untextured white coat.
  if(tex){
   if(!image||!(image.width||image.naturalWidth)||!(image.height||image.naturalHeight))throw Error('Missing imported material image: '+(tex.name||'unnamed'))
   for(let i=0;i<8&&gl.getError()!==gl.NO_ERROR;i++){}
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   const error=gl.getError()
   if(error!==gl.NO_ERROR){gl.deleteTexture(t);throw Error('Imported texture upload failed: '+error)}
  }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]))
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
  for(let i=0;i<count;i++)for(let j=0;j<size;j++)data[i*size+j]=attr&&j<attr.itemSize?[attr.getX,attr.getY,attr.getZ,attr.getW][j].call(attr,i):defaults[j]
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b
 }
 function geometry(mesh){
  if(meshes.has(mesh.geometry))return meshes.get(mesh.geometry)
  const g=mesh.geometry,n=g.attributes.position.count
  if(!g.attributes.normal)g.computeVertexNormals()
  const uv0=buffer(g.attributes.uv,2,n,[0,0]);
  const uvChannels=[uv0];for(let j=1;j<4;j++)uvChannels[j]=g.attributes['uv'+j]?buffer(g.attributes['uv'+j],2,n,[0,0]):uv0;
  const list=[buffer(g.attributes.position,3,n,[0,0,0]),buffer(g.attributes.normal,3,n,[0,1,0]),uv0,buffer(g.attributes.skinIndex,4,n,[0,0,0,0]),buffer(g.attributes.skinWeight,4,n,[1,0,0,0]),buffer(g.attributes.color,4,n,[1,1,1,1]),uv0]
  let index=null,type=gl.UNSIGNED_SHORT,stride=2,count=n
  if(g.index){
   const wide=g.index.array instanceof Uint32Array
   if(wide&&!uint)throw Error('32-bit model indices unavailable')
   const values=wide?new Uint32Array(g.index.array):new Uint16Array(g.index.array)
   index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,values,gl.STATIC_DRAW)
   type=wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;stride=wide?4:2;count=values.length
  }
  const data={list,index,type,stride,count,uvChannels,hasColor:!!g.attributes.color};meshes.set(g,data);return data
 }
 const actor=makeActor(null),drawables=[];actor.root.traverse(o=>{if(o.isMesh)drawables.push(o)})
 let frameSerial=0
 return o=>{
  const started=performance.now();frameSerial++
  actor.root.position.set(o.dx,o.dy,-o.dz);actor.root.rotation.y=Math.PI/2+o.heading-actor.forward;actor.root.scale.setScalar(o.size)
  actor.animate(o.mode,o.time,{distance:Math.hypot(o.dx,o.dz),heading:o.heading,lookYaw:o.lookYaw,light:o.light,speed:o.speed,detail:o.detail,ground:o.ground});actor.root.updateMatrixWorld(true)
  // Do not inherit attribute divisors or alpha/depth state from wildlife.
  vao?.bindVertexArrayOES(null)
  for(let i=0;i<maxAttrs;i++){gl.disableVertexAttribArray(i);instancing?.vertexAttribDivisorANGLE(i,0)}
  gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.colorMask(true,true,true,true)
  gl.uniform4f(loc.view,Math.sin(o.yaw),Math.cos(o.yaw),Math.sin(o.pitch),Math.cos(o.pitch));gl.uniform1f(loc.aspect,o.aspect)
  gl.uniform1f(loc.storm,o.storm?1:0);gl.uniform1i(loc.detailMap,3);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,imageTexture(faceTexture));
  gl.uniform1i(loc.aoMap,2);gl.uniform1i(loc.roughMap,4);gl.uniform1i(loc.bones,5);gl.uniform1i(loc.coat,6);gl.uniform1i(loc.normalMap,7)
  let draws=0
  try{
   for(const mesh of drawables){
    if(!mesh.visible)continue
    const g=geometry(mesh)
    gl.uniformMatrix4fv(loc.world,false,mesh.matrixWorld.elements)
    gl.activeTexture(gl.TEXTURE5)
    if(mesh.isSkinnedMesh){
     const skeleton=mesh.skeleton,count=skeleton.bones.length;let entry=skeletons.get(skeleton)
     if(!entry){
      entry={texture:gl.createTexture(),frame:-1};skeletons.set(skeleton,entry);gl.bindTexture(gl.TEXTURE_2D,entry.texture)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,4,count,0,gl.RGBA,gl.FLOAT,null)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
     }
     gl.bindTexture(gl.TEXTURE_2D,entry.texture)
     if(entry.frame!==frameSerial){skeleton.update();gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,count,gl.RGBA,gl.FLOAT,skeleton.boneMatrices);entry.frame=frameSerial}
     gl.uniform1f(loc.skinned,1);gl.uniform1f(loc.boneCount,count)
     gl.uniformMatrix4fv(loc.bind,false,mesh.bindMatrix.elements);gl.uniformMatrix4fv(loc.unbind,false,mesh.bindMatrixInverse.elements)
    }else{
     // Complete sampler even for rigid accessories.
     gl.bindTexture(gl.TEXTURE_2D,white);gl.uniform1f(loc.skinned,0);gl.uniform1f(loc.boneCount,1)
     gl.uniformMatrix4fv(loc.bind,false,identity.elements);gl.uniformMatrix4fv(loc.unbind,false,identity.elements)
    }
    for(let i=0;i<7;i++){gl.bindBuffer(gl.ARRAY_BUFFER,g.list[i]);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,[3,3,2,4,4,4,2][i],gl.FLOAT,false,0,0)}
    if(g.index)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.index)
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material],groups=mesh.geometry.groups.length?mesh.geometry.groups:[{start:0,count:g.count,materialIndex:0}]
    for(const group of groups){
     const m=materials[group.materialIndex]||materials[0];if(!m||m.visible===false)continue
     // Match Three's authored COLOR_0 and TEXCOORD_n semantics in both views.
     gl.uniform1f(loc.hasVertexPigment,g.hasColor&&m.vertexColors?1:0)
     gl.uniform1f(loc.furFinish,m.userData?.yuzuRole==='fur'?1:0)
     const card=!!m.userData?.yuzuSoftCard;gl.uniform1f(loc.softCard,card?1:0);gl.uniform1f(loc.coverageEnabled,coverage?1:0)
     if(card&&coverage)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);else gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
     gl.bindBuffer(gl.ARRAY_BUFFER,g.uvChannels[m.map?.channel||0]||g.uvChannels[0]);gl.vertexAttribPointer(2,2,gl.FLOAT,false,0,0)
     gl.bindBuffer(gl.ARRAY_BUFFER,g.uvChannels[m.normalMap?.channel||0]||g.uvChannels[0]);gl.vertexAttribPointer(6,2,gl.FLOAT,false,0,0)
     // The two former projection samplers now carry authored AO and roughness.
     // Only sample if their UV channel is the active coat channel.
     const channel=m.map?.channel||0,ao=m.aoMap&&(m.aoMap.channel||0)===channel?m.aoMap:null,rough=m.roughnessMap&&(m.roughnessMap.channel||0)===channel?m.roughnessMap:null
     gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,ao?imageTexture(ao):white);gl.uniform1f(loc.hasAO,ao?1:0);gl.uniform1f(loc.aoStrength,Math.max(0,Math.min(1,m.aoMapIntensity??1)))
     gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,rough?imageTexture(rough):white);gl.uniform1f(loc.hasRough,rough?1:0)
     if(ao?.matrixAutoUpdate)ao.updateMatrix();if(rough?.matrixAutoUpdate)rough.updateMatrix()
     gl.uniformMatrix3fv(loc.aoUV,false,(ao?.matrix||identityUV).elements);gl.uniformMatrix3fv(loc.roughUV,false,(rough?.matrix||identityUV).elements)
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
   gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.activeTexture(gl.TEXTURE0);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true)
  }
  guardianTelemetry.surfaceDraws=draws;guardianTelemetry.surfaceMs=guardianTelemetry.surfaceMs*.9+(performance.now()-started)*.1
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
// Cluster vertices once for the map. Use the original skin, UVs and normals of
// the representative vertex. The full geometry remains intact for close views.
function mapGeometry(full,step){
 const {position}=full.attributes,indices=full.index.array
 const cells=new Map(),remap=new Uint32Array(position.count)
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const cell=Math.round(x/step)*65536+Math.round(y/step)*256+Math.round(z/step)
  if(!cells.has(cell))cells.set(cell,i)
  remap[i]=cells.get(cell)
 }
 const triangles=[]
 for(let j=0;j<indices.length;j+=3){
  const a=remap[indices[j]],b=remap[indices[j+1]],c=remap[indices[j+2]]
  if(a!==b&&b!==c&&a!==c)triangles.push(a,b,c)
 }
 const small=new THREE.BufferGeometry()
 for(const [name,attr] of Object.entries(full.attributes))small.setAttribute(name,attr)
 small.setIndex(triangles)
 return small
}
function prepareMapActor(actor){
 const parts=[]
 actor.root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return
  const full=mesh.geometry,role=mesh.material.userData.yuzuRole
  const small=role==='detail'?null:mapGeometry(full,role==='eye'?.006:.032)
  parts.push({mesh,full,small})
 })
 guardianTelemetry.mapTriangles=parts.reduce((n,p)=>n+(p.small?.index.count||0)/3,0)
 actor.setCloseView=close=>{
  for(const {mesh,full,small} of parts){
   mesh.visible=close||!!small
   mesh.geometry=close?full:small||full
  }
 }
 actor.frame=document.createElement('canvas')
}
let previewActor,previewAt=0,previewKey=''
export function preview(mode,heading,tilt,roll,time,options={}){
 requestModel()
 if(!source)return null
 try{
  if(!previewActor){
   const canvas=document.createElement('canvas')
   const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
   renderer.setSize(512,512,false);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace
   previewActor=makeActor(renderer)
   prepareMapActor(previewActor)
   previewActor.camera=new THREE.OrthographicCamera(-1/1.37,1/1.37,1/1.37,-1/1.37,.01,10)
  }
  const {renderer,scene,root,camera}=previewActor
  const now=performance.now(),resolution=options.inspection?896:({low:152,medium:212,high:320,ultra:448}[options.detail]||256),key=[mode,resolution,Math.round(heading*24),Math.round(tilt*24),Math.round(roll*24)].join(':')
  if(renderer.domElement.width!==resolution)renderer.setSize(resolution,resolution,false)
  const {frame}=previewActor
  const moving=['walk','trot','run'].includes(mode)
  const interval=options.inspection?33:moving?50:options.detail==='low'?180:120
  if(key===previewKey&&now-previewAt<interval)return options.inspection?renderer.domElement:frame
  previewActor.setCloseView(!!options.inspection||options.pixels>190)
  // Allow room for the extended tail during a gallop.
  const zoom=options.inspection ? .77 : .72
  if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
  root.rotation.y=heading;root.position.set(.056*Math.cos(heading),-.45,-.056*Math.sin(heading))
  camera.rotation.set(-tilt,0,roll,'XYZ');camera.position.set(0,0,3).applyQuaternion(camera.quaternion);camera.updateMatrixWorld(true)
  previewActor.animate(mode,time,{...options,distance:options.inspection?0:5,heading});renderer.render(scene,camera);previewKey=key
  if(!options.inspection){
   if(frame.width!==resolution)frame.width=frame.height=resolution
   const ctx=frame.getContext('2d')
   ctx.globalCompositeOperation='copy'
   ctx.drawImage(renderer.domElement,0,0)
  }
  previewAt=performance.now()
  guardianTelemetry.previewMs=guardianTelemetry.previewMs*.9+(performance.now()-now)*.1
  return options.inspection?renderer.domElement:frame
 }catch(e){console.warn('Yuzu preview model:',e.message);return null}
}
export function preload(){requestModel()}
