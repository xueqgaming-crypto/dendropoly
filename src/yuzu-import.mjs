// Imported, skeletal guardian. Three r160 is used here because the valley
// shares an existing WebGL 1 context. No second perspective overlay.
import * as THREE from 'three-yuzu'
import {GLTFLoader} from 'three-yuzu/addons/loaders/GLTFLoader.js'
import {clone} from 'three-yuzu/addons/utils/SkeletonUtils.js'

const MODEL_URL=localStorage.getItem('guardianDetail')==='ultra'?'/yuzu-ultra.glb?v=tabby1':'/yuzu.glb?v=tabby1'
let source,loading,retryAt=0
let furDetailMap
const referenceFur=Uint8Array.from(atob('cXWKgXh3amZqfn6XrpyAZW5mZmhdbI6rlYykjGFWYXN8aGiKh3dsd3N3g4GXrqCBaGpudXFhbIeilYCgnHdfcaWSYWaFgHFleHx8kpCQpaV6VGFxfm5jeJCkinicqXdfiZyHWGF1bGVhg353pKmZqXxTXGFleHh6k6KigW6JjmybkJJ3WmVsamNvnod3raeXpGxLX2ZsjIyZoKKOZWiJh7CckpNuVGxzd3eJq5B+p4dzjmVRbHiDmYeTspxvU26Krq11dY5uWHp+h4OcqZKFknVxkG9fgIOJnnWTtIVhWHeTtpxlWnpoaH6JiXyenpeMhW93hWNoiYqZnmiQmXFsb1yem4lYVHFld4mOfH6rpZmbgF91fl+AkqKcg12Oh3F+Y3GckHxWZWFujJOKeoW0oomOblNzc3eKlaSMcWyQb4elY4ebhW9fbmaBnqSXfomckmqKZVhzboWVpJyAZXxsh7abXImAelxmfG6Qq7CThX6QZmV8XW9qdaWiopVjb2xxiqV8U19sY1aBinqbsLCOioFoTWZsZnVxnKuJpH5jbm+TgJ5jSlxmY3ickI6QsKJ8gGVaXWxmaHyTqYyFk2Vqd7KiipdRWF9vb5OinoOApJd8d2NvY3NmgJmlk2iHZmp4ererm3NGVGhzd5mcpXiHp5d+bGxmb3pskqmgbGpvZnx1ermlilRGVm+Bg5Wwnnp3k5J+bHFqinF4nJmAXGpqioWQgaCnfk1KY5KVgK62imNNjKJuc2WBiX6TeodaYWqZeJ6gWJWpZk9ciquTkLmXd1FjkHhmZXOXjJdvfGhdaqBWjp5vQZmJXFR4nqeBoK18WmF1b2FzbJCKl4Bud1x1mVhomYNKXI54VmqOqZJ4rYdcYXVzZnx8h4yKjF13ZomTjFiJomNTc4dzaH6irmiFjFhaeHVveIWZlYeJU2x1kJOrcWytfkpmeI5zfJO5iV+HX1x1c293haCriYdNaIeMl6KVZpWgTVxzgYl3g6uiWndlXHFqc3iHkquQfFRxl4eJkK1vc6JdRmqBiYpvjKtmbmZhZWZ3kIWJl5JvX36cgXh4rpthkHxGXYeHmYFvonFfY3FjaHqijo6FkGFjk5yAbmqZonNxlUtaiZOZm2+TgVZlfHFfeKCXm4eHXWygk3Vdc4mrZmOgX1iAm46nfH6KWGyBemZ6mZOcinhodaSHamWHfraDVpN4WHGbjpyJZX5hdYF6bIGciZeJb3V+nHhxfpeBpZVTdY5daoeblZVmb2+Ah3pxgJyFm4pogIWVg3x6gJKXoGNlk29zfJ6eoHhofIqbfnyApImbinOQg4Obd4BhlZewemqZg4GDoK2liW+QkqeJhYGnkpyJeqKHfpOFkg=='),c=>c.charCodeAt(0))
// Mipmapped microcoat from the actual reference's high-frequency fur crop.
// Multiple fine strands are represented per texel, not as added geometry.
function makeFurDetail(){
 if(furDetailMap)return furDetailMap
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d'),im=g.createImageData(512,512)
 const sample=(x,y)=>{
  const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y
  const p=(a,b)=>referenceFur[((b%32+32)%32)*32+((a%32+32)%32)]
  return (p(X,Y)*(1-u)+p(X+1,Y)*u)*(1-v)+(p(X,Y+1)*(1-u)+p(X+1,Y+1)*u)*v
 }
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const i=(y*512+x)*4,u=x/512,v=y/512
  const grain=sample(u*32,v*32)-128
  const bend=3*Math.sin(v*6.283)+1.4*Math.sin(v*12.566+u*6.283)
  const strand=6*Math.sin(u*6.283*81+bend)+3.5*Math.sin(u*6.283*143+bend*1.7)+2.2*Math.sin(u*6.283*211-v*12.566)
  const value=128+grain*.48+strand*.55
  im.data[i]=im.data[i+1]=im.data[i+2]=value;im.data[i+3]=255
 }
 g.putImageData(im,0,0)
 furDetailMap=new THREE.CanvasTexture(c);furDetailMap.colorSpace=THREE.NoColorSpace;furDetailMap.wrapS=furDetailMap.wrapT=THREE.RepeatWrapping;furDetailMap.anisotropy=8
 return furDetailMap
}
const emptyIris=[0,0,0,0]
const pupilState={value:1}
const pupilGLSL=`
vec3 pupilRegion(sampler2D tex,vec2 uv,vec3 original,vec4 eye,float openness,float linearMap){
 if(eye.z<=0.||eye.w<=0.)return original;
 vec2 p=(uv-eye.xy)/eye.zw;
 float r=length(p);
 if(r>.98||openness<.004)return original;
 float green=smoothstep(.015,.12,original.g-original.r)*smoothstep(.025,.15,original.g-original.b);
 float dark=1.-smoothstep(.06,.24,max(original.r,max(original.g,original.b)));
 float restore=dark*(1.-smoothstep(.17,.40,abs(p.x)))*(1.-smoothstep(.84,.98,r));
 vec2 sampleP=vec2((p.x<0.?-1.:1.)*max(.43,abs(p.x)),clamp(p.y,-.70,.70));
 vec3 fill=texture2D(tex,eye.xy+sampleP*eye.zw).rgb;
 if(linearMap>.5)fill=pow(max(fill,vec3(0.)),vec3(1./2.2));
 vec3 iris=mix(original,fill,restore);
 vec2 pupilR=vec2(mix(.095,.68,openness),mix(.86,.72,openness));
 float d=length(p/pupilR);
 float pupil=1.-smoothstep(.94,1.04,d);
 float white=smoothstep(.78,.96,min(original.r,min(original.g,original.b)));
 float edge=1.-smoothstep(.87,.98,r);
 vec3 color=mix(iris,vec3(.019,.015,.012),pupil*(1.-white));
 return mix(original,color,edge*clamp(openness*2.4,0.,1.)*max(max(green,dark),.70));
}
`;

const guardianPigmentGLSL=`
vec3 guardianPigment(vec3 rgb, float detail, float fur, float eye){
 float green=smoothstep(.025,.15,rgb.g-rgb.b)*smoothstep(-.035,.10,rgb.g-rgb.r)*smoothstep(.08,.25,rgb.g)*(1.-smoothstep(.84,1.,rgb.g));
 float iris=green*eye;
 vec3 amber=vec3(rgb.g*1.04+rgb.r*.12,rgb.g*.76+rgb.r*.10,rgb.b*.73);
 rgb=mix(rgb,amber,iris*.93);
 float l=dot(rgb,vec3(.299,.587,.114));
 float warm=smoothstep(.06,.24,l)*(1.-smoothstep(.66,.96,l));
 vec3 coat=rgb+vec3(.038,.008,-.023)*warm;
 coat=mix(vec3(l),coat,1.04);
 coat*=.91+.14*smoothstep(.16,.75,l);
 coat*=1.+(detail-.5)*.18;
 return clamp(mix(rgb,coat,fur),0.,1.);
}
`
// Linear-light dielectric fur and corneal shading. Directional scattering
// follows the authored UV direction; no camera-facing fur overlays.
const guardianLightingGLSL=`
vec3 toLinear(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
vec3 toDisplay(vec3 c){return pow(max(c,vec3(0.)),vec3(1./2.2));}
vec3 guardianLighting(vec3 color,vec3 n,vec3 v,vec3 hair,float rough,float ao,float fur,float eye,float card,float storm){
 vec3 l=normalize(vec3(-.45,.74,-.48));
 vec3 h=normalize(l+v+vec3(.00001));
 float nl=max(0.,dot(n,l)),nv=max(.001,dot(n,v)),nh=max(.001,dot(n,h)),vh=max(0.,dot(v,h));
 float hemi=.5+.5*clamp(n.y,-1.,1.);
 vec3 ambient=mix(vec3(.24,.25,.26),vec3(.53,.60,.67),hemi);
 ambient=mix(ambient,vec3(.29,.36,.46),storm*.65);
 float wrap=mix(nl,clamp((dot(n,l)+.34)/1.34,0.,1.),fur);
 wrap=mix(wrap,.32+.30*abs(dot(n,l)),card*.65);
 vec3 incident=mix(vec3(1.05,.91,.75),vec3(.46,.54,.64),storm*.75);
 float a=max(.045,rough*rough),a2=a*a;
 float denom=nh*nh*(a2-1.)+1.;
 float distribution=a2/max(.001,3.14159*denom*denom);
 float k=(rough+1.)*(rough+1.)*.125;
 float visibility=nv/(nv*(1.-k)+k)*nl/max(.001,nl*(1.-k)+k);
 float fresnel=.04+.96*pow(1.-vh,5.);
 float spec=min(1.8,distribution*visibility*fresnel/max(.015,4.*nv*nl))*nl;
 float th=clamp(dot(hair,h),-1.,1.);
 float anis=pow(max(0.,1.-th*th),mix(18.,7.,rough));
 float sheen=anis*pow(1.-nv,2.)*.16*fur;
 vec3 base=color*(ambient*ao+incident*wrap*.77);
 base+=incident*spec*mix(.38,1.,eye);
 base+=incident*sqrt(max(color,vec3(0.)))*sheen*(.4+.6*ao);
 return base;
}
`;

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
function faceSmooth(a,b,v){let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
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
 model.traverse(o=>{
  if(o.isBone)bones[o.name]=o
  if(!o.isMesh)return
  const n=o.material.name
  o.material.userData.yuzuRole=n==='Amber'?'eye':/Tabby|Silk/.test(n)?'fur':'detail'
  if(n.startsWith('Silk'))layers.push(o)
 })
 const key=new THREE.DirectionalLight(0xffecd5,1.93)
 key.position.set(3,6,4)
 scene.add(key,new THREE.HemisphereLight(0xfff9f1,0xe1c8bf,1.86))
 guardianTelemetry.asset=auditGuardianAsset(model,source.animations,true)
 let last,phase=0,travel=0,turn=0,heading,rest=0,sleep=0,feed=0,clean=0,stretch=0,stomp=0
 function animate(mode,time,o){
  const t=time*.001,dt=Math.min(.1,Math.max(0,t-(last??t)))
  const distance=o.distance||0
  const level=({low:0,medium:1,high:2,ultra:3})[o.detail]??(distance>6?0:distance>3?1:3)
  layers.forEach((item,i)=>item.visible=i<level)
  if(last!=null&&t>=last&&dt<.95/guardianAnimationHz(distance,o.inspection))return
  const ease=(a,b,r=7)=>last==null?+b:THREE.MathUtils.lerp(a,+b,1-Math.exp(-dt*r))
  const moving=['walk','trot','run'].includes(mode)
  travel=ease(travel,moving)
  sleep=ease(sleep,mode==='sleep',3)
  rest=ease(rest,['rest','groom','watch'].includes(mode),4)
  feed=ease(feed,mode==='eat'||mode==='investigate')
  clean=ease(clean,mode==='groom')
  stretch=ease(stretch,mode==='play'||mode==='stretch'||(mode==='idle'&&Math.sin(t*.19)>.966),3)
  stomp=ease(stomp,mode==='jump',12)
  const delta=(o.heading||0)-(heading??o.heading??0)
  turn=ease(turn,Math.max(-.18,Math.min(.18,Math.atan2(Math.sin(delta),Math.cos(delta))*2)))
  heading=o.heading||0
  last=t
  mixer.setTime(t)
  const {sin,cos,PI}=Math,B=bones,run=mode==='run'
  phase+=dt*Math.min(3.7,Math.max(.48,(o.speed||.4)/(run?.64:.46)))*PI*2
  const nod=sin(t*1.5),lick=sin(9*t),stride=sin(phase)*travel
  B.Pelvis.position.y=131/314+(.006*cos(phase*2)*travel-.017*travel-.177*rest-.23*sleep-.009)
  B.Pelvis.rotation.set(.02*stride,turn*.3,.32*rest+.027*stride)
  B.Lumbar.rotation.set(0,.055*stride,.14*rest+(run?.09: .022)*stride)
  B.Chest.rotation.set(0,-.07*stride,-.34*rest-.08*feed-.26*stretch+.12*stomp)
  B.Neck.rotation.set(0,turn,-.44*feed-.23*clean+.026*nod-.36*sleep-.34*stretch+(mode==='alert'?.11:0))
  B.Head.rotation.set(.064*sin(t*.97)+.24*clean,.115*sin(.82*t)+.2*clean+turn,-.12*rest-.4*feed-.34*clean+.12*lick*clean+.028*nod)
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
   eye.scale.y=1-.98*Math.max(sleep,guardianBlink(t))
   eye.rotation.y=.043*sin(1.23*t)
   for(const front of [false,true]){
    const id=(front?'F':'B')+side
    const a=phase+(sign<0?(run?.7:PI):0)+(front?(run?PI:mode==='trot'?PI:1.84):0)
    const reach=(run?.59:.36)*cos(a)*travel,lift=Math.max(0,sin(a))*travel
    const curl=front&&sign===1?clean:0
    const arm=B[id+'Arm'],shin=B[id+'Shin'],hock=B[id+'Hock'],paw=B[id+'Paw']
    const joint=arm.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv)
    const parent=new THREE.Matrix4().multiplyMatrices(inv,arm.parent.matrixWorld).elements
    const base=Math.atan2(parent[1],parent[0])
    const ankle=(front?-.46:.64)*lift+(front?.04:1.32)*rest+1.28*sleep
    const lower=paw.position.clone().applyAxisAngle(new THREE.Vector3(0,0,1),ankle).add(hock.position)
    const l1=shin.position.length(),l2=lower.length()
    const targetX=(front?.22:-.255)+reach*.29+(front?.21:.19)*sleep+(front?-.025:.09)*rest+.17*curl+(front?.15:0)*stretch
    const ground=o.ground?.(targetX,sign*.076)||0
    const dx=targetX-joint.x,dy=.047+ground+.087*lift+.34*curl+.065*stomp-joint.y
    const reach2=dx*dx+dy*dy
    const bend=(front?1:-1)*Math.acos(THREE.MathUtils.clamp((reach2-l1*l1-l2*l2)/(2*l1*l2),-.994,.9999))
    const upper=Math.atan2(dy,dx)-Math.atan2(l2*sin(bend),l1+l2*cos(bend))
    arm.rotation.z=upper-base-Math.atan2(shin.position.y,shin.position.x)
    shin.rotation.z=bend+Math.atan2(shin.position.y,shin.position.x)-Math.atan2(lower.y,lower.x)
    hock.rotation.z=ankle
    paw.rotation.z=-base-arm.rotation.z-shin.rotation.z-ankle-.24*lift
   }
  }
  for(let i=0;i<9;i++){
   B['Fan'+i].rotation.y=.105*sin(t*1.52-i*.42)+.04*stride+.17*rest+.14*sleep
   B['Fan'+i].rotation.z=.032*sin(t*2-i*.45)+.07*sleep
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
 attribute vec3 point,normal;attribute vec2 coord,normalCoord;attribute vec4 joints,weights,vertexPigment;
 uniform mat4 world,bind,unbind;uniform sampler2D bones;
 uniform float boneCount,skinned;uniform vec4 view;uniform float aspect,hasVertexPigment;
 varying mediump vec3 N,V;varying mediump vec2 uv,nuv;varying mediump vec4 pigment;varying mediump float depth;
 mat4 bone(float j){float y=(j+.5)/boneCount;return mat4(texture2D(bones,vec2(.125,y)),texture2D(bones,vec2(.375,y)),texture2D(bones,vec2(.625,y)),texture2D(bones,vec2(.875,y)));}
 void main(){
  vec4 p=vec4(point,1.),n=vec4(normal,0.);
  if(skinned>.5){mat4 s=unbind*(bone(joints.x)*weights.x+bone(joints.y)*weights.y+bone(joints.z)*weights.z+bone(joints.w)*weights.w)*bind;p=s*p;n=s*n;}
  vec3 v=(world*p).xyz;v.z=-v.z;N=(world*n).xyz;N.z=-N.z;V=v;uv=coord;nuv=normalCoord;pigment=mix(vec4(1.),vertexPigment,hasVertexPigment);
  v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
  v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
  depth=v.z;gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);
 }`)
 compile(gl.FRAGMENT_SHADER,(derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision mediump float;
 uniform sampler2D coat,normalMap,aoMap,roughMap,detailMap;uniform float hasAO,hasRough,aoStrength,furFinish,softCard,coverageEnabled;uniform mat3 uvMatrix,normalUV,aoUV,roughUV;uniform vec4 tint;
 uniform float cutoff,hasNormal,storm,roughness,eyeDetail,pupilOpen;uniform vec2 normalScale;uniform vec4 irisA,irisB;
 varying mediump vec3 N,V;varying mediump vec2 uv,nuv;varying mediump vec4 pigment;varying mediump float depth;
 ${pupilGLSL}
 ${guardianPigmentGLSL}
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
  c.rgb=pupilRegion(coat,t,c.rgb,irisA,pupilOpen,0.);c.rgb=pupilRegion(coat,t,c.rgb,irisB,pupilOpen,0.);
  c.rgb=guardianPigment(c.rgb,texture2D(detailMap,t*vec2(4.,3.)).r,furFinish,max(eyeDetail,furFinish*.70));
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
 const loc={};for(const n of ['world','bind','unbind','bones','boneCount','skinned','view','aspect','coat','normalMap','uvMatrix','normalUV','tint','cutoff','hasNormal','normalScale','storm','roughness','eyeDetail','hasVertexPigment','aoMap','hasAO','aoStrength','aoUV','roughMap','hasRough','roughUV','detailMap','furFinish','softCard','coverageEnabled','pupilOpen','irisA','irisB'])loc[n]=gl.getUniformLocation(pr,n)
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
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,tex===furDetailMap?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,tex===furDetailMap?gl.REPEAT:gl.CLAMP_TO_EDGE)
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
  gl.uniform1f(loc.storm,o.storm?1:0);gl.uniform1i(loc.detailMap,3);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,imageTexture(makeFurDetail()));
  gl.uniform1i(loc.aoMap,2);gl.uniform1i(loc.roughMap,4);gl.uniform1i(loc.bones,5);gl.uniform1i(loc.coat,6);gl.uniform1i(loc.normalMap,7)
  gl.uniform1f(loc.pupilOpen,pupilState.value)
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
     const irises=m.userData?.yuzuIrises||[];gl.uniform4fv(loc.irisA,irises[0]||emptyIris);gl.uniform4fv(loc.irisB,irises[1]||emptyIris)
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
   previewActor.camera=new THREE.OrthographicCamera(-1/1.37,1/1.37,1/1.37,-1/1.37,.01,10)
  }
  const {renderer,scene,root,camera}=previewActor
  const now=performance.now(),resolution=options.inspection?896:({low:192,medium:320,high:512,ultra:768}[options.detail]||384),key=[mode,resolution,Math.round(heading*24),Math.round(tilt*24),Math.round(roll*24)].join(':')
  if(renderer.domElement.width!==resolution)renderer.setSize(resolution,resolution,false)
  if(key===previewKey&&now-previewAt<(options.inspection?16:66))return renderer.domElement
  root.rotation.y=heading;root.position.set(0,-.45,0)
  camera.rotation.set(-tilt,0,roll,'XYZ');camera.position.set(0,0,3).applyQuaternion(camera.quaternion);camera.updateMatrixWorld(true)
  previewActor.animate(mode,time,{...options,distance:options.inspection?0:5,heading});renderer.render(scene,camera);previewKey=key;previewAt=now
  guardianTelemetry.previewMs=guardianTelemetry.previewMs*.9+(performance.now()-now)*.1
  return renderer.domElement
 }catch(e){console.warn('Yuzu preview model:',e.message);return null}
}
export function preload(){requestModel()}
