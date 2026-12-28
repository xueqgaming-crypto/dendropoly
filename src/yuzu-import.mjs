// Imported, skeletal guardian. Three r160 is used here because the valley
// shares an existing WebGL 1 context. No second perspective overlay.
import * as THREE from 'three-yuzu'
import {GLTFLoader} from 'three-yuzu/addons/loaders/GLTFLoader.js'
import {clone} from 'three-yuzu/addons/utils/SkeletonUtils.js'

const MODEL_URL='/yuzu.glb'
let source,loading,retryAt=0
const referenceFace64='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'
let referenceFace,referenceLoading,referenceSide,furDetailMap
const referenceSide64='UklGRsQFAABXRUJQVlA4WAoAAAAQAAAATwAAOwAAQUxQSGcBAAARJ6CobSM2VVrr1u8iIsD7goNIsuqIc8DGARsHPBwc/k2x70MURPTfYNI2aUe37pOWCADavToC/a5Aot9dS9VTXtwMRpLlZqaZmVtqJQCSNK/3LKk1KbuTW57YOsOz995LF3Hc6cjx3ypZcmunsb1MHFddE4MM2UvsI0gA4AzOLeUbV5IPAAyGeGslaHbgnLHiquv9a62DM2OZaSQ0jATxK+F50IpsF7e4+AIfLal7gSAi0BrAHIkMAIP2L7DOKQzlZIltL+UBOEgr3OEJgA9AVnOv4AFAppTBw5uk1VIeSuuCFdOjAgark9E/o2Gw+k/puGAZn99X4APk/ogVf1ofNzAEY9oH9x1mfGI4rfwnwg84K580FSuQp+f+7w67/zsqsfJsDYOWhXZJKjOxdlnqSUtd6ISCzd68E4/M5jIXEsuUMvU6U8tTqUU3k9gNWkmB59nOlDMweTtqCLgbZwAyt3K0D1RsAQBWUDggNgQAAJAVAJ0BKlAAPAA+3V6kTKilIyIs2/1REBuJaAC9jL6RJat2092q7w1aBub3hH5Zwdx0d5KGT3qahPSuELhfLdS2w5xHpI+zy2MQYFf3xZkPjW9UL63kU8HHJhgjwpnXlTvEdn1rS7T8uWLl0nRHMWIOFNl2HDjjvWyDlCVgwUGzd2ZiaUHH4HgubYK9N6EisoHmJEXDFX37A863BOi5HUT3qGrkBsHNc6HchxGtnrjy2zonpgAA/ETxtKYHfFvh6N8+1Z2fkYKDFAWh9LibLCR78MkqgbENG9KegCXKXNuuDdfuXUjQxeKdFTP5EPQ2N3ANTADEPSwmtZglTgjgCbp2B38fICfGVYCadbntK6U7AJN1DJCX+pJVK2lDPpvcFQKqyznGy1dffGVAatz6H69mkgpkUywTB3sN29TjnzEq4dx59sT1IUBCdYnwNkdMs5MgoIaBqyIGAwyRJxwmNRCHfDVpmG56CS0gSf9r+vmeCY1KqyBU7Bny07S1ksfHElDaMlH10D7BuoAGrGj1lfG2XRifsMbRGuOrK6uvk5SP9vw0qBz4wDXxbfIz33hxaDMfw8TUf6vkFboMC6V3TD3rkodYInCT6vV6/LVvG+zFJV6np9Y5Htz+s20BK+qMA/W0sJfeXmBFo00i9qTT0mSeCB+z9/hGxMXwfgE5wq2h36J4+/fx3fePNIRN7WRsjNXyHrdlt7H3wzyWoagAwPxtCNOEEYYYj89shWTS24VoLyCuoF1X+03UM/9SkjAdKI3IqeM2HBY6/MnStGjBtcq+1zpukcWkETrPPMUU5036SfmEpl80gZfjg3LCgxX0Hn9y/tPe60EXfAnEfSFbss1LgwO0nRHsr/HRo/lx/+m/ge1tcYtBVR8fpCpRkOVhfMfLZN90ZMwJyC3b0aOYGqaos3ePynHvFVbkwZePvBivw6+2rKjmK7j+tiZ+6ugpixWgzM4EFgErP7fHd9xithhufvWpbEhPLItNEUJaXYTCA5/0iOqpA8ovyMtluHuGL5oUs+tUPwdN/wEfPVyHA5OOb7CiI3TmmGsgRxfVssyk85yLXDM6XP2C4RKfUJjiOwKAWH+S01/ergtqyALLNkUl/2ZAjhK++trIKQybb8KS5xdKB0j9FEDPJEQAnx+w/OuMiDDq3NeE1MPYyedfHEiB59ISKxbiGNHNcL6sb91+/YVpMtbjMDC64yLaDYWHA9j0zjdOdImt1JFcG6YhLe+Yzld08WFpVzPgu5iNQpEcCzi8CUwcqRBKffe0yaYzxp/CRje5pul7vlUJpTh6ptvZ70CVpaYQwyXXsCCYwv0mcG4PsRgJnlDTURJmXvgBN0/sFx/Zpnxu4U3nKXNI+GcvwuIFPfvjhtTqpm0EjpfEKug37Mef2k0PhdDljFH7PoLyS4IM29K6rNI8KRsBsG7fl/gAAAA='
const referenceFur=Uint8Array.from(atob('cXWKgXh3amZqfn6XrpyAZW5mZmhdbI6rlYykjGFWYXN8aGiKh3dsd3N3g4GXrqCBaGpudXFhbIeilYCgnHdfcaWSYWaFgHFleHx8kpCQpaV6VGFxfm5jeJCkinicqXdfiZyHWGF1bGVhg353pKmZqXxTXGFleHh6k6KigW6JjmybkJJ3WmVsamNvnod3raeXpGxLX2ZsjIyZoKKOZWiJh7CckpNuVGxzd3eJq5B+p4dzjmVRbHiDmYeTspxvU26Krq11dY5uWHp+h4OcqZKFknVxkG9fgIOJnnWTtIVhWHeTtpxlWnpoaH6JiXyenpeMhW93hWNoiYqZnmiQmXFsb1yem4lYVHFld4mOfH6rpZmbgF91fl+AkqKcg12Oh3F+Y3GckHxWZWFujJOKeoW0oomOblNzc3eKlaSMcWyQb4elY4ebhW9fbmaBnqSXfomckmqKZVhzboWVpJyAZXxsh7abXImAelxmfG6Qq7CThX6QZmV8XW9qdaWiopVjb2xxiqV8U19sY1aBinqbsLCOioFoTWZsZnVxnKuJpH5jbm+TgJ5jSlxmY3ickI6QsKJ8gGVaXWxmaHyTqYyFk2Vqd7KiipdRWF9vb5OinoOApJd8d2NvY3NmgJmlk2iHZmp4ererm3NGVGhzd5mcpXiHp5d+bGxmb3pskqmgbGpvZnx1ermlilRGVm+Bg5Wwnnp3k5J+bHFqinF4nJmAXGpqioWQgaCnfk1KY5KVgK62imNNjKJuc2WBiX6TeodaYWqZeJ6gWJWpZk9ciquTkLmXd1FjkHhmZXOXjJdvfGhdaqBWjp5vQZmJXFR4nqeBoK18WmF1b2FzbJCKl4Bud1x1mVhomYNKXI54VmqOqZJ4rYdcYXVzZnx8h4yKjF13ZomTjFiJomNTc4dzaH6irmiFjFhaeHVveIWZlYeJU2x1kJOrcWytfkpmeI5zfJO5iV+HX1x1c293haCriYdNaIeMl6KVZpWgTVxzgYl3g6uiWndlXHFqc3iHkquQfFRxl4eJkK1vc6JdRmqBiYpvjKtmbmZhZWZ3kIWJl5JvX36cgXh4rpthkHxGXYeHmYFvonFfY3FjaHqijo6FkGFjk5yAbmqZonNxlUtaiZOZm2+TgVZlfHFfeKCXm4eHXWygk3Vdc4mrZmOgX1iAm46nfH6KWGyBemZ6mZOcinhodaSHamWHfraDVpN4WHGbjpyJZX5hdYF6bIGciZeJb3V+nHhxfpeBpZVTdY5daoeblZVmb2+Ah3pxgJyFm4pogIWVg3x6gJKXoGNlk29zfJ6eoHhofIqbfnyApImbinOQg4Obd4BhlZewemqZg4GDoK2liW+QkqeJhYGnkpyJeqKHfpOFkg=='),c=>c.charCodeAt(0))
function loadReferenceSide(){
 return new Promise(resolve=>{
  const im=new Image();im.onload=()=>{
   referenceSide=new THREE.Texture(im);referenceSide.flipY=false;referenceSide.colorSpace=THREE.NoColorSpace;referenceSide.minFilter=THREE.LinearFilter;referenceSide.magFilter=THREE.LinearFilter;referenceSide.generateMipmaps=false;referenceSide.needsUpdate=true;resolve()
  };im.onerror=()=>resolve();im.src='data:image/webp;base64,'+referenceSide64
 })
}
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
// One pigment function for overhead and first-person; black pupils and
// neutral specular glints are excluded from the amber iris transform.
// Iris detection uses the original green pigment in the source image, before
// the amber finish. Keep the source texture immutable and cache the UV bounds.
const irisCache=new WeakMap()
const emptyIris=[0,0,0,0]
function pupilOpenness(seconds){
 const cycle=((seconds%67)+67)%67
 // Brief alert/focus episodes with soft transitions. Mostly wide pupils.
 return 1-faceSmooth(59,60.2,cycle)*(1-faceSmooth(62.2,63.6,cycle))
}
const pupilState={value:1}
function detectIrisRegions(pixels,w,h,flipY=false){
 const mask=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h),regions=[]
 for(let i=0;i<w*h;i++){
  const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2]
  if(pixels[j+3]>100&&g>49&&g-r>9&&g-b>17&&g>r*1.06)mask[i]=1
 }
 for(let i=0;i<mask.length;i++){
  if(!mask[i]||seen[i])continue
  let head=0,tail=1,x0=w,y0=h,x1=0,y1=0
  queue[0]=i;seen[i]=1
  while(head<tail){
   const p=queue[head++],x=p%w,y=Math.floor(p/w)
   x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const X=x+dx,Y=y+dy,j=Y*w+X
    if(X>=0&&X<w&&Y>=0&&Y<h&&mask[j]&&!seen[j]){seen[j]=1;queue[tail++]=j}
   }
  }
  if(tail>=9)regions.push({x0,y0,x1,y1,n:tail})
 }
 // The original black slit may split an iris into two green components.
 // Join only neighboring halves that overlap vertically.
 let changed=true
 while(changed){
  changed=false
  outer:for(let i=0;i<regions.length;i++)for(let j=i+1;j<regions.length;j++){
   const a=regions[i],b=regions[j],ha=a.y1-a.y0+1,hb=b.y1-b.y0+1
   const overlap=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)+1,gap=Math.max(0,Math.max(a.x0,b.x0)-Math.min(a.x1,b.x1)-1)
   const width=Math.max(a.x1,b.x1)-Math.min(a.x0,b.x0)+1,height=Math.max(a.y1,b.y1)-Math.min(a.y0,b.y0)+1
   if(overlap<.48*Math.min(ha,hb)||gap>Math.max(2,.24*Math.min(ha,hb))||width>1.65*height)continue
   regions[i]={x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1),n:a.n+b.n};regions.splice(j,1);changed=true;break outer
  }
 }
 return regions.filter(a=>{
  const W=a.x1-a.x0+1,H=a.y1-a.y0+1
  return W>=5&&H>=5&&W/H>=.44&&W/H<=1.65&&a.n/(W*H)>.25
 }).sort((a,b)=>b.n-a.n).slice(0,2).map(a=>{
  const x=(a.x0+a.x1+1)/(2*w),y=(a.y0+a.y1+1)/(2*h)
  return [x,flipY?1-y:y,(a.x1-a.x0+1)/(2*w),(a.y1-a.y0+1)/(2*h)]
 })
}
function irisRegions(map){
 if(!map?.image)return []
 if(irisCache.has(map))return irisCache.get(map)
 let result=[]
 try{
  const image=map.image,w0=image.width||image.naturalWidth,h0=image.height||image.naturalHeight
  if(w0&&h0){
   const c=document.createElement('canvas'),scale=Math.min(1,512/Math.max(w0,h0))
   c.width=Math.max(1,Math.round(w0*scale));c.height=Math.max(1,Math.round(h0*scale))
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,c.width,c.height)
   result=detectIrisRegions(g.getImageData(0,0,c.width,c.height).data,c.width,c.height,!!map.flipY)
  }
 }catch(e){console.warn('Yuzu pupil texture:',e.message)}
 irisCache.set(map,result);return result
}
// Reconstruct the dark original slit from the adjacent iris pigment, then
// shade a new round-to-slit pupil inside the measured iris. Reflections
// and the outer limbal ring remain the original artwork.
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

function installGuardianFinish(m){
 const isFur=m.userData?.yuzuRole==='fur',isEye=m.userData?.yuzuRole==='eye',ref=false
 const irises=m.userData?.yuzuIrises||[],hasPupils=irises.length>0&&!!m.map
 m.onBeforeCompile=shader=>{
  shader.uniforms.guardianPupil=pupilState
  shader.uniforms.guardianIrisA={value:new THREE.Vector4(...(irises[0]||emptyIris))}
  shader.uniforms.guardianIrisB={value:new THREE.Vector4(...(irises[1]||emptyIris))}
  shader.uniforms.guardianFurMap={value:makeFurDetail()}
  shader.uniforms.guardianFront={value:referenceFace||makeFurDetail()}
  shader.uniforms.guardianSide={value:referenceSide||referenceFace||makeFurDetail()}
  shader.vertexShader=(ref?'attribute vec4 referenceCoord;\n':'')+'varying vec2 guardianUV; varying vec4 guardianFace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nguardianUV=uv; guardianFace='+(ref?'referenceCoord':'vec4(0.)')+';')
  shader.fragmentShader='uniform sampler2D guardianFurMap,guardianFront,guardianSide; uniform float guardianPupil; uniform vec4 guardianIrisA,guardianIrisB; varying vec2 guardianUV; varying vec4 guardianFace;\n'+pupilGLSL+guardianPigmentGLSL+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 gp=pow(max(diffuseColor.rgb,vec3(0.)),vec3(1./2.2));
   ${hasPupils?'gp=pupilRegion(map,vMapUv,gp,guardianIrisA,guardianPupil,1.);gp=pupilRegion(map,vMapUv,gp,guardianIrisB,guardianPupil,1.);':''}
   vec4 frontRef=texture2D(guardianFront,guardianFace.xy),sideRef=texture2D(guardianSide,vec2(guardianFace.z,guardianFace.y));
   float sw=smoothstep(.18,.45,abs(guardianFace.x-.5))*${referenceSide?'1.':'0.'};
   vec4 painted=mix(frontRef,sideRef,sw);
   gp=pow(mix(pow(gp,vec3(2.2)),pow(painted.rgb,vec3(2.2)),painted.a*guardianFace.w*${ref?'1.':'0.'}),vec3(1./2.2));
   gp=guardianPigment(gp,texture2D(guardianFurMap,guardianUV*vec2(4.,3.)).r,${isFur?'1.':'0.'},${isEye?'1.':isFur?'.70':'0.'});
   diffuseColor.rgb=pow(gp,vec3(2.2));
  `)
 }
 m.customProgramCacheKey=()=> 'guardian-finish-v5-'+isFur+'-'+isEye+'-'+ref+'-'+hasPupils
 m.needsUpdate=true
}
function loadReferenceFace(){
 if(!referenceLoading)referenceLoading=new Promise(resolve=>{
  const im=new Image();im.onload=()=>{
   referenceFace=new THREE.Texture(im);referenceFace.flipY=false;referenceFace.colorSpace=THREE.NoColorSpace;referenceFace.minFilter=THREE.LinearFilter;referenceFace.magFilter=THREE.LinearFilter;referenceFace.generateMipmaps=false;referenceFace.needsUpdate=true;resolve()
  };im.onerror=()=>resolve();im.src='data:image/webp;base64,'+referenceFace64
 })
 return referenceLoading
}
function requestModel(){
 if(source)return
 if(loading||performance.now()<retryAt)return
 loading=new GLTFLoader().loadAsync(MODEL_URL).then(async gltf=>{
  if(!gltf.animations.length)throw Error('Yuzu model has no skeletal animation clips')
  let skinned=false;gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skinned=true})
  if(!skinned)throw Error('Yuzu model is not skinned')
  await Promise.all([loadReferenceFace(),loadReferenceSide()]);source=gltf
 }).catch(e=>{retryAt=performance.now()+30000;console.warn('Yuzu imported asset:',e.message)}).finally(()=>{loading=null})
}
// Keep the artist-authored GLB texture and alpha data intact.
// Do not redraw or substitute the original fur image.
const weaveRef=Uint8Array.from(atob('YomMboBxyGh9X4aVZU1ujGh0mIZ9dMJxa4ySj4xZWXp6ZYx9mGjCpHqVkomYgFZihmV0dIZ9rZVlp4mVjJtfYoxxYoB0boyzboawj3d9dFNxdF93dICPpF9rZY+wm5JNknRfaINfj7x3aKGJeneGa5iMcWJxcVzaX3qSpImGpGuYhoBrVn10y5hlgH2wnnGAm4yAfVlxXLOzd1lxen2PfXeSnn1fX2WVzph9WapxcZuGjIODcVZlerCMiWhxqnR3g4OGg4ZiX3e8eoZ0X2uhp3SYiYl6cWJonpJ3koyDiXF3j4x9dHRiXKqqaG5ljKF9Yn2Sg4yDcVaGsGVrfWhroQ=='),c=>c.charCodeAt(0))
function yuzuRole(m,o){
 const n=(m.name+' '+o.name).toLowerCase()
 return /pupil|cornea|iris|eye|ocul/.test(n)?'eye':/nose|mouth|tongue|teeth|tooth|gum|claw|pawpad|whisker|innerear/.test(n)?'feature':'fur'
}
function materialize(model){
 model.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false
  const change=original=>{
   const m=original.clone(),role=yuzuRole(m,o)
   m.userData={...m.userData,yuzuRole:role}
   m.map=original.map
   m.normalMap=original.normalMap
   // Eye maps can be separate materials or embedded in a fur atlas.
   if(m.map&&(role==='eye'||role==='fur'))m.userData.yuzuIrises=irisRegions(m.map)
   if(m.map)m.map.anisotropy=8
   // Preserve original alpha cutoff for authored fur cards.
   const card=role==='fur'&&!!m.map&&(m.transparent||m.alphaTest>.02)
   m.userData.yuzuSoftCard=card
   if(card){m.alphaTest=Math.max(.12,Math.min(.40,m.alphaTest||.28));m.transparent=false;m.depthWrite=true;m.side=THREE.DoubleSide;m.alphaToCoverage=true}
   if(role==='fur'&&m.roughness!==undefined){m.roughness=.82;m.metalness=0}
   if(role==='fur'&&m.normalMap&&m.normalScale)m.normalScale.multiplyScalar(card ? .12 : .27)
   if(/whisker/i.test(m.name+' '+o.name)&&m.color)m.color.multiplyScalar(.70)
   if(/nose/i.test(m.name+' '+o.name)&&m.roughness!==undefined){m.roughness=.57;m.metalness=0}
   if(role==='eye'&&m.roughness!==undefined){m.roughness=.17;m.metalness=0}
   installGuardianFinish(m)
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
// Fit the approved reference face to the existing head in its bind pose.
// Existing eyes, nose, muzzle, UVs and skeletal animation remain intact.
function faceSmooth(a,b,v){let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
function faceCoordinates(x,y,z,n,b){
 const u=(x-b[0])/(b[1]-b[0]),v=(b[3]-y)/(b[3]-b[2]),d=(z-b[4])/(b[5]-b[4])
 const edge=faceSmooth(0,.08,u)*faceSmooth(0,.08,1-u)*faceSmooth(0,.08,v)*faceSmooth(0,.08,1-v)
 const profile=faceSmooth(.18,.45,Math.abs(u-.5)),w=.72*edge*faceSmooth(-.22,.48,n+profile*.40)*faceSmooth(-.13,.45,d+profile*.30)
 return [Math.max(0,Math.min(1,u)),Math.max(0,Math.min(1,v)),Math.max(0,Math.min(1,1-d)),w]
}
// Rest-pose proportional correction. The same continuous deformation is
// applied to the coat, muzzle, eyes and accessories before skinning, so the
// original animation weights, UVs and all face parts stay aligned.
function yuzuHeadShape(x,y,z,H){
 const side=Math.abs(x)/H,up=y/H,forward=z/H
 const cheek=Math.exp(-Math.pow((up+.035)/.095,2))*Math.exp(-Math.pow((forward-.105)/.12,2))
 const forehead=Math.exp(-Math.pow((up-.085)/.12,2))*Math.exp(-Math.pow((forward-.025)/.16,2))
 const nose=faceSmooth(.04,.20,forward)*Math.exp(-Math.pow((up+.045)/.14,2))
 const ear=faceSmooth(.12,.29,up)*(1-faceSmooth(.04,.15,forward))
 const central=Math.exp(-Math.pow(side/.17,2))
 return [x*(1-.045*cheek-.018*forehead-.025*ear),y+H*(.008*forehead-.004*nose*central+.006*ear),z-H*.009*nose+.003*H*cheek]
}
function sculptGuardianHead(model,box,forward){
 const H=box.max.y-box.min.y
 if(!Number.isFinite(H)||H<=0)return
 const F=new THREE.Vector3(Math.sin(forward),0,Math.cos(forward)),R=new THREE.Vector3(F.z,0,-F.x)
 let head;model.traverse(o=>{if(!head&&o.isBone&&/head|skull/i.test(o.name)&&!/tip|end|nub/i.test(o.name))head=o})
 if(!head)return
 const origin=head.getWorldPosition(new THREE.Vector3()),v=new THREE.Vector3(),local=new THREE.Vector3()
 const belongs=b=>{for(let p=b;p;p=p.parent)if(p===head)return true;return false}
 const component=(a,i,k)=>[a.getX,a.getY,a.getZ,a.getW][k].call(a,i)
 model.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return
  const old=o.geometry,ps=old.attributes.position,si=old.attributes.skinIndex,sw=old.attributes.skinWeight
  const rigid=belongs(o),selected=o.isSkinnedMesh?o.skeleton.bones.map(belongs):null
  if(!rigid&&!selected?.some(Boolean))return
  const g=old.clone(),p=g.attributes.position,n=g.attributes.normal,inv=o.matrixWorld.clone().invert()
  const toWorldNormal=new THREE.Matrix3().getNormalMatrix(o.matrixWorld),toLocalNormal=new THREE.Matrix3().getNormalMatrix(inv)
  const normal=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),N=new THREE.Vector3()
  const q=(x,y,z,w)=>{
   const t=yuzuHeadShape(x,y,z,H)
   return [x+(t[0]-x)*w,y+(t[1]-y)*w,z+(t[2]-z)*w]
  }
  for(let i=0;i<p.count;i++){
   let weight=rigid?1:0
   if(!rigid&&si&&sw)for(let k=0;k<4;k++)if(selected[component(si,i,k)])weight+=component(sw,i,k)
   if(weight<.01)continue
   v.fromBufferAttribute(ps,i).applyMatrix4(o.matrixWorld).sub(origin)
   const x=v.dot(R),y=v.y,z=v.dot(F)
   if(Math.abs(x)>H*.42||Math.abs(y)>H*.50||Math.abs(z)>H*.46)continue
   const w=faceSmooth(.05,.85,weight),t=q(x,y,z,w)
   local.copy(origin).addScaledVector(R,t[0]).addScaledVector(F,t[2]);local.y+=t[1];local.applyMatrix4(inv)
   p.setXYZ(i,local.x,local.y,local.z)
   // Transform the authored smooth normal using the local deformation
   // Jacobian. Do not regenerate split normals at UV seams.
   if(n){
    const step=H*.0007,tx=q(x+step,y,z,w),ty=q(x,y+step,z,w),tz=q(x,y,z+step,w)
    a.set((tx[0]-t[0])/step,(tx[1]-t[1])/step,(tx[2]-t[2])/step)
    b.set((ty[0]-t[0])/step,(ty[1]-t[1])/step,(ty[2]-t[2])/step)
    c.set((tz[0]-t[0])/step,(tz[1]-t[1])/step,(tz[2]-t[2])/step)
    normal.fromBufferAttribute(old.attributes.normal,i).applyMatrix3(toWorldNormal).normalize()
    const nx=normal.dot(R),ny=normal.y,nz=normal.dot(F)
    N.crossVectors(b,c).multiplyScalar(nx).addScaledVector(new THREE.Vector3().crossVectors(c,a),ny).addScaledVector(new THREE.Vector3().crossVectors(a,b),nz).normalize()
    normal.copy(R).multiplyScalar(N.x).addScaledVector(F,N.z);normal.y=N.y;normal.applyMatrix3(toLocalNormal).normalize()
    n.setXYZ(i,normal.x,normal.y,normal.z)
   }
  }
  p.needsUpdate=true;if(n)n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g
 })
}

function referenceFaceFit(model,box,forward){
 if(!referenceFace)return
 const H=box.max.y-box.min.y,F=new THREE.Vector3(Math.sin(forward),0,Math.cos(forward)),R=new THREE.Vector3(F.z,0,-F.x)
 let head;model.traverse(o=>{if(!head&&o.isBone&&/head|skull/i.test(o.name)&&!/tip|end|nub/i.test(o.name))head=o})
 if(!head||!H)return
 const origin=head.getWorldPosition(new THREE.Vector3()),p=new THREE.Vector3(),n=new THREE.Vector3(),records=[],samples=[]
 const bounds=(a)=>{a.sort((x,y)=>x-y);return [a[Math.floor((a.length-1)*.04)],a[Math.floor((a.length-1)*.96)]]}
 const component=(a,i,k)=>[a.getX,a.getY,a.getZ,a.getW][k].call(a,i)
 const role=o=>(Array.isArray(o.material)?o.material:[o.material]).some(m=>m.userData?.yuzuRole==='fur')
 model.traverse(o=>{
  if(!o.isSkinnedMesh||!role(o))return
  const g=o.geometry,ps=g.attributes.position,ns=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight
  if(!ps||!ns||!si||!sw)return
  const selected=o.skeleton.bones.map(b=>{for(let q=b;q;q=q.parent){if(q===head)return true;if(/ear|jaw|tongue|eye/i.test(q.name))return false}return false})
  if(!selected.some(Boolean))return
  const norm=new THREE.Matrix3().getNormalMatrix(o.matrixWorld),data=new Float32Array(ps.count*5)
  for(let i=0;i<ps.count;i++){
   let weight=0;for(let k=0;k<4;k++)if(selected[component(si,i,k)])weight+=component(sw,i,k)
   if(weight<.25)continue
   p.fromBufferAttribute(ps,i).applyMatrix4(o.matrixWorld).sub(origin);n.fromBufferAttribute(ns,i).applyMatrix3(norm).normalize()
   const x=p.dot(R),y=p.y,z=p.dot(F),f=n.dot(F)
   data.set([x,y,z,f,weight],i*5)
   if(weight>.65&&f>.12&&Math.abs(x)<H*.36&&Math.abs(y)<H*.40&&Math.abs(z)<H*.38)samples.push([x,y,z])
  }
  records.push({o,data})
 })
 if(samples.length<40)return
 const b=[...bounds(samples.map(a=>a[0])),...bounds(samples.map(a=>a[1])),...bounds(samples.map(a=>a[2]))]
 if(b[1]-b[0]<H*.07||b[3]-b[2]<H*.07||b[5]-b[4]<H*.015)return
 for(const {o,data} of records){
  const g=o.geometry.clone(),coord=new Float32Array(g.attributes.position.count*4)
  for(let i=0;i<coord.length/4;i++){
   const j=i*5;if(data[j+4]<.25)continue
   const c=faceCoordinates(data[j],data[j+1],data[j+2],data[j+3],b);c[3]*=faceSmooth(.25,.85,data[j+4]);coord.set(c,i*4)
  }
  g.setAttribute('referenceCoord',new THREE.Float32BufferAttribute(coord,4));o.geometry=g
  for(const m of (Array.isArray(o.material)?o.material:[o.material])){
   if(m.userData?.yuzuRole!=='fur')continue
   m.userData.yuzuReference=true
   installGuardianFinish(m)
  }
 }
}

function addScarf(model,box,forward){
 let neck
 model.traverse(o=>{if(o.isBone&&/^(neck1|neck_01|neck)$/i.test(o.name))neck=o})
 if(!neck)model.traverse(o=>{if(!neck&&o.isBone&&/neck/i.test(o.name))neck=o})
 if(!neck)return
 model.updateMatrixWorld(true)
 const width=Math.min(box.max.x-box.min.x,box.max.z-box.min.z),r=width*.225,center=neck.getWorldPosition(new THREE.Vector3())
 const group=new THREE.Group()
 group.position.copy(model.worldToLocal(center.clone()));group.position.y-=r*.28;group.rotation.y=forward
 const neckAxis=new THREE.Vector3(0,.75,.66).normalize()
 let head;model.traverse(o=>{if(!head&&o.isBone&&/head|skull/i.test(o.name)&&!/tip|end|nub/i.test(o.name))head=o})
 if(head){const d=head.getWorldPosition(new THREE.Vector3()).sub(center);d.applyAxisAngle(new THREE.Vector3(0,1,0),-forward);if(d.lengthSq()>1e-8&&d.y>0)neckAxis.copy(d.normalize())}
 const cloth=new THREE.MeshStandardMaterial({map:scarfTexture(),color:0xffffff,roughness:.96,side:THREE.DoubleSide})
 const embroidered=cloth.clone();embroidered.map=scarfTexture(true)
 const gold=new THREE.MeshStandardMaterial({color:0xdca43b,metalness:.75,roughness:.35})
 const ring=new THREE.Mesh(new THREE.TorusGeometry(r,r*.14,16,64),cloth)
 ring.scale.set(1,.84,1.12);ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),neckAxis);group.add(ring)
 const fold=new THREE.Mesh(new THREE.TorusGeometry(r*.96,r*.085,10,48),cloth);fold.position.copy(neckAxis).multiplyScalar(r*.13);fold.quaternion.copy(ring.quaternion);group.add(fold)
 const knot=new THREE.Mesh(new THREE.SphereGeometry(r*.38,16,12),cloth)
 knot.scale.set(.80,.50,.45);knot.position.set(0,-r*.40,r*.89);group.add(knot)
 for(const side of [-1,1]){
  const geo=new THREE.PlaneGeometry(r*.51,r*1.16,10,20),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)/(r*.56)+.5,v=.5-p.getY(i)/(r*1.16)
   p.setXYZ(i,side*r*.34*v+(u-.5)*r*(.44+.15*v),-v*r*1.16,r*(.06*Math.sin(u*6.28+v*2.2)+.17*v*v))
  }
  geo.computeVertexNormals()
  const tie=new THREE.Mesh(geo,side===1?embroidered:cloth)
  tie.position.set(side*r*.07,-r*.39,r*.92);group.add(tie)
 }
 const bell=new THREE.Mesh(new THREE.SphereGeometry(r*.115,20,16),gold)
 bell.position.set(0,-r*.73,r*1.03);group.add(bell)
 model.add(group);model.updateMatrixWorld(true);neck.attach(group)
}
// Bounded rest-pose surface smoothing. UV seam duplicates share the same
// spatial node only if their skin influences agree. Open fur strips and
// material boundaries are pinned, preserving the silhouette and all UVs.
function polishSurfaceData(pos,norm,index,skinKeys,epsilon,extent,relax){
 const count=pos.length/3,lookup=new Map(),nodes=[],ids=new Int32Array(count)
 for(let i=0;i<count;i++){
  const k=i*3,key=Math.round(pos[k]/epsilon)+','+Math.round(pos[k+1]/epsilon)+','+Math.round(pos[k+2]/epsilon)+'/'+skinKeys[i]
  let id=lookup.get(key)
  if(id===undefined){id=nodes.length;lookup.set(key,id);nodes.push({p:[pos[k],pos[k+1],pos[k+2]],members:[],edges:new Map(),pin:false})}
  ids[i]=id;nodes[id].members.push(i)
 }
 const edge=(a,b)=>{if(a===b)return;const e=nodes[a].edges;e.set(b,(e.get(b)||0)+1)}
 for(let i=0;i<index.length;i+=3){
  const a=ids[index[i]],b=ids[index[i+1]],c=ids[index[i+2]]
  if(a===b||b===c||c===a)continue
  edge(a,b);edge(b,a);edge(b,c);edge(c,b);edge(c,a);edge(a,c)
 }
 for(const node of nodes)node.pin=node.edges.size<3||[...node.edges.values()].some(n=>n!==2)
 const p=nodes.map(n=>n.p.slice()),cap=extent*.0032
 // Taubin pair removes small tessellation kinks without shrinking the head.
 for(const step of relax?[.33,-.30,.27,-.24,.20,-.18]:[]){
  const next=p.map((a,i)=>{
   const n=nodes[i];if(n.pin)return a
   let x=0,y=0,z=0;for(const j of n.edges.keys()){x+=p[j][0];y+=p[j][1];z+=p[j][2]}
   const d=n.edges.size
   let q=[a[0]+step*(x/d-a[0]),a[1]+step*(y/d-a[1]),a[2]+step*(z/d-a[2])]
   const delta=q.map((v,k)=>v-n.p[k]),l=Math.hypot(...delta)
   if(l>cap)q=n.p.map((v,k)=>v+delta[k]*cap/l)
   return q
  })
  for(let i=0;i<p.length;i++)p[i]=next[i]
 }
 const out=new Float32Array(pos),nn=new Float32Array(norm)
 for(let i=0;i<count;i++){
  const k=i*3,node=nodes[ids[i]]
  out.set(p[ids[i]],k)
  const x=norm[k],y=norm[k+1],z=norm[k+2];let a=x,b=y,c=z,weight=1
  // Average compatible authored normals across UV duplicates, never across
  // opposing sides of a hair card or deliberately hard creases.
  for(const j of node.members){
   if(j===i)continue;const q=j*3,d=x*norm[q]+y*norm[q+1]+z*norm[q+2]
   if(d<.72)continue;const w=.65*d;a+=norm[q]*w;b+=norm[q+1]*w;c+=norm[q+2]*w;weight+=w
  }
  const l=Math.hypot(a,b,c);if(l>1e-8)nn.set([a/l,b/l,c/l],k)
 }
 return {positions:out,normals:nn}
}
function polishGuardianSurface(model){
 model.traverse(o=>{
  if(!o.isMesh)return
  const mats=Array.isArray(o.material)?o.material:[o.material]
  if(!mats.every(m=>m.userData?.yuzuRole==='fur'||/nose|muzzle/i.test(m.name+' '+o.name)))return
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal
  if(!p||!n||p.count>240000||p.count<3||g.morphAttributes.position?.length)return
  g.computeBoundingBox();const size=g.boundingBox.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z)
  if(!Number.isFinite(extent)||extent<1e-8)return
  const pos=new Float32Array(p.count*3),normal=new Float32Array(p.count*3),skinKeys=[]
  const si=g.attributes.skinIndex,sw=g.attributes.skinWeight,component=(a,i,k)=>[a.getX,a.getY,a.getZ,a.getW][k].call(a,i)
  for(let i=0;i<p.count;i++){
   pos.set([p.getX(i),p.getY(i),p.getZ(i)],i*3);normal.set([n.getX(i),n.getY(i),n.getZ(i)],i*3)
   let keys=[];if(si&&sw)for(let k=0;k<4;k++){const w=Math.round(component(sw,i,k)*1000);if(w)keys.push(component(si,i,k)+':'+w)}
   skinKeys.push(keys.sort().join(','))
  }
  const index=g.index?g.index.array:Uint32Array.from({length:p.count},(_,i)=>i)
  if(index.length%3)return
  const relax=mats.every(m=>!m.userData?.yuzuSoftCard)&&mats.length===1
  const result=polishSurfaceData(pos,normal,index,skinKeys,extent*.000025,extent,relax)
  const copy=g.clone();copy.setAttribute('position',new THREE.Float32BufferAttribute(result.positions,3));copy.setAttribute('normal',new THREE.Float32BufferAttribute(result.normals,3))
  copy.computeBoundingBox();copy.computeBoundingSphere();o.geometry=copy
 })
}

// Choose authored motion clips, never relabel an idle as a missing animation.
const guardianMotionAliases={
 walk:['walk'],trot:['trot','walk'],run:['run','gallop','trot','walk'],sprint:['sprint','run','gallop','walk'],
 stalk:['stalk','crouchwalk','walk'],crouch:['crouch','sit','idle'],jump:['jump','leap'],land:['land','idle'],
 climb:['climb'],rest:['sit','rest','idle'],sleep:['sleep','liedown','lying','rest','sit','idle'],
 groom:['groom','lick','sit','idle'],roll:['roll'],stretch:['stretch','idle'],scratch:['scratch','idle'],pounce:['pounce','jump'],
 turn:['turn','walk'],watch:['look','alert','idle'],investigate:['sniff','look','idle'],alert:['alert','look','idle'],
 play:['play','idle'],socialize:['meow','idle'],eat:['eat','drink','meow','idle'],idle:['idle','stand','sit']
}
const motionName=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'')
function selectGuardianClip(names,mode){
 for(const word of guardianMotionAliases[mode]||guardianMotionAliases.idle){
  const exact=names.find(n=>motionName(n)===word)
  if(exact)return exact
  const fuzzy=names.find(n=>motionName(n).includes(word)&&!/transition|start|end/.test(motionName(n)))
  if(fuzzy)return fuzzy
 }
 return names.find(n=>motionName(n).includes('idle'))||names[0]
}
function guardianAnimationHz(distance,inspection=false){return inspection||distance<3.2?60:distance<7?30:15}
function guardianBlink(seconds){
 const phase=((seconds%7.13)+7.13)%7.13
 return Math.max(0,1-Math.abs(phase-6.7)/.12)
}
function createSecondaryRig(model){
 const bones=[],blink=[],offsets=new Map()
 model.traverse(o=>{
  if(o.isBone)bones.push(o)
  if(o.isMesh&&o.morphTargetDictionary&&o.morphTargetInfluences){
   for(const [name,i] of Object.entries(o.morphTargetDictionary)){
    if(/^(blink|eyeblink|eyelidclose)(left|right|l|r)?$/i.test(motionName(name)))blink.push([o,i])
   }
  }
 })
 const safe=(pattern)=>bones.filter(b=>pattern.test(motionName(b.name))&&!/end|tip|nub|helper|ik|target/.test(motionName(b.name)))
 const head=safe(/^(head|skull|head01|head1)$/)[0]
 const ears=safe(/ear/).filter(b=>!bones.some(q=>q===b.parent&&/ear/.test(motionName(q.name)))).slice(0,2)
 const tail=safe(/tail/).slice(0,6)
 const chest=safe(/^(chest|spine2|spine02|spine3|spine03)$/)[0]
 let lastYaw=0,tailLag=0
 const apply=(bone,axis,angle)=>{
  if(!bone||!Number.isFinite(angle))return
  const q=new THREE.Quaternion().setFromAxisAngle(axis,angle)
  bone.quaternion.multiply(q);offsets.set(bone,{q})
 }
 const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1)
 function clear(){
  for(const [bone,o] of offsets){if(o.q)bone.quaternion.multiply(o.q.clone().invert());if(o.scale)bone.scale.copy(o.scale)}
  offsets.clear()
 }
 function step(seconds,mode,dt,options){
  const resting=/sleep|rest|idle|watch|groom|investigate/.test(mode),distance=options.distance??0,detail=distance<7
  const delta=Math.atan2(Math.sin((options.heading??lastYaw)-lastYaw),Math.cos((options.heading??lastYaw)-lastYaw))
  tailLag+=(Math.max(-.35,Math.min(.35,delta*2))-tailLag)*(1-Math.exp(-dt*5));lastYaw=options.heading??lastYaw
  if(chest&&detail){
   offsets.set(chest,{scale:chest.scale.clone()})
   const b=.009*Math.sin(seconds*(resting?2.5:4.5))
   chest.scale.multiply(new THREE.Vector3(1+b,1+b*.45,1+b))
  }
  if(head&&resting&&detail){
   const look=Number.isFinite(options.lookYaw)?Math.atan2(Math.sin(options.lookYaw),Math.cos(options.lookYaw)):Math.sin(seconds*.72)*.25
   apply(head,Y,Math.max(-.19,Math.min(.19,look*.25))+.025*Math.sin(seconds*.9))
  }
  if(detail)for(let i=0;i<ears.length;i++)apply(ears[i],Z,.045*Math.sin(seconds*1.7+i*2.4)+.035*Math.sin(seconds*3.1+i))
  if(tail.length)for(let i=0;i<tail.length;i++)apply(tail[i],Y,tailLag*(.09+.025*i)+.035*Math.sin(seconds*1.8-i*.54))
  for(const [mesh,i] of blink)mesh.morphTargetInfluences[i]=guardianBlink(seconds)
 }
 return {clear,step,capabilities:{head:!!head,ears:ears.length,tail:tail.length,chest:!!chest,blink:blink.length}}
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
 const scene=new THREE.Scene(),root=new THREE.Group(),model=clone(source.scene)
 materialize(model)
 model.updateMatrixWorld(true)
 const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3())
 if(!Number.isFinite(size.y)||size.y<=0)throw Error('Invalid guardian model bounds')
 const forward=nativeForward(model,box)
 try{sculptGuardianHead(model,box,forward)}catch(e){console.warn('Yuzu anatomical fit:',e.message)}
 try{polishGuardianSurface(model)}catch(e){console.warn('Yuzu surface polish:',e.message)}
 // Keep the authored face UVs and colors. Painted front/side images do not
 // represent a physically consistent three-dimensional albedo.
 addScarf(model,box,forward)
 const factor=.96/size.y,center=box.getCenter(new THREE.Vector3())
 model.position.sub(new THREE.Vector3(center.x,box.min.y,center.z))
 const normalized=new THREE.Group();normalized.scale.setScalar(factor);normalized.add(model);root.add(normalized);scene.add(root)
 scene.add(new THREE.HemisphereLight(0xe6efff,0x8c796b,1.32))
 const key=new THREE.DirectionalLight(0xffebd4,2.15);key.position.set(-3,5,4);scene.add(key)
 const rim=new THREE.DirectionalLight(0xcddfff,.56);rim.position.set(3,2,-4);scene.add(rim)
 const mixer=new THREE.AnimationMixer(model),actions=new Map(),secondary=createSecondaryRig(model)
 for(const clip of source.animations)actions.set(clip.name,mixer.clipAction(clip))
 const names=[...actions.keys()]
 guardianTelemetry.asset=auditGuardianAsset(model,source.animations,secondary.capabilities)
 let action,last=0,accumulator=0,rate=1,activeMode='',lastName=''
 function animate(mode,time,options={}){
  const now=performance.now(),dt=last?Math.min(.25,Math.max(0,(now-last)/1000)):0;last=now
  const name=selectGuardianClip(names,mode),next=actions.get(name)
  if(!next)return
  const changed=next!==action||mode!==activeMode,seconds=(Number.isFinite(time)?time:Date.now())*.001
  accumulator+=dt
  const hz=guardianAnimationHz(options.distance??0,!!options.inspection)
  pupilState.value=pupilOpenness(seconds)*(1-.13*Math.max(0,Math.min(1,options.light??.55)))
  if(!changed&&accumulator<1/hz)return
  secondary.clear()
  if(changed){
   if(next!==action){next.reset();next.setLoop(mode==='jump'||mode==='pounce'?THREE.LoopOnce:THREE.LoopRepeat,mode==='jump'||mode==='pounce'?1:Infinity);next.clampWhenFinished=mode==='jump'||mode==='pounce';next.play();if(action)action.crossFadeTo(next,.24,false);action=next}
   activeMode=mode;lastName=name
  }
  const walking=/^(walk|trot|run|sprint|stalk)$/.test(mode),speed=options.speed??.36
  const target=walking?Math.max(.55,Math.min(1.65,speed/(mode==='run'?.85:mode==='trot'?.58:.36))):1
  rate+=(target-rate)*(1-Math.exp(-accumulator*7))
  action.setEffectiveTimeScale(rate)
  const step=Math.min(.25,accumulator);mixer.update(step);accumulator=0
  secondary.step(seconds,mode,step,options)
  guardianTelemetry.pose={requested:mode,clip:lastName,hz,rate,openness:pupilState.value}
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
 attribute vec3 point,normal;attribute vec4 referenceCoord;attribute vec2 coord,normalCoord;attribute vec4 joints,weights,vertexPigment;
 uniform mat4 world,bind,unbind;uniform sampler2D bones;
 uniform float boneCount,skinned;uniform vec4 view;uniform float aspect,hasVertexPigment;
 varying mediump vec3 N,V;varying mediump vec4 yuzuRef;varying mediump vec2 uv,nuv;varying mediump vec4 pigment;varying mediump float depth;
 mat4 bone(float j){float y=(j+.5)/boneCount;return mat4(texture2D(bones,vec2(.125,y)),texture2D(bones,vec2(.375,y)),texture2D(bones,vec2(.625,y)),texture2D(bones,vec2(.875,y)));}
 void main(){
  vec4 p=vec4(point,1.),n=vec4(normal,0.);
  if(skinned>.5){mat4 s=unbind*(bone(joints.x)*weights.x+bone(joints.y)*weights.y+bone(joints.z)*weights.z+bone(joints.w)*weights.w)*bind;p=s*p;n=s*n;}
  vec3 v=(world*p).xyz;v.z=-v.z;N=(world*n).xyz;N.z=-N.z;V=v;uv=coord;nuv=normalCoord;pigment=mix(vec4(1.),vertexPigment,hasVertexPigment);yuzuRef=referenceCoord;
  v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
  v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
  depth=v.z;gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);
 }`)
 compile(gl.FRAGMENT_SHADER,(derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision mediump float;
 uniform sampler2D coat,normalMap,aoMap,roughMap,detailMap;uniform float hasAO,hasRough,aoStrength,furFinish,softCard,coverageEnabled;uniform mat3 uvMatrix,normalUV,aoUV,roughUV;uniform vec4 tint;
 uniform float cutoff,hasNormal,storm,roughness,eyeDetail,pupilOpen;uniform vec2 normalScale;uniform vec4 irisA,irisB;
 varying mediump vec3 N,V;varying mediump vec4 yuzuRef;varying mediump vec2 uv,nuv;varying mediump vec4 pigment;varying mediump float depth;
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
  vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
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
 const attrs=['point','normal','coord','joints','weights','vertexPigment','normalCoord','referenceCoord'];attrs.forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr)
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
  const list=[buffer(g.attributes.position,3,n,[0,0,0]),buffer(g.attributes.normal,3,n,[0,1,0]),uv0,buffer(g.attributes.skinIndex,4,n,[0,0,0,0]),buffer(g.attributes.skinWeight,4,n,[1,0,0,0]),buffer(g.attributes.color,4,n,[1,1,1,1]),uv0,buffer(g.attributes.referenceCoord,4,n,[0,0,0,0])]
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
  actor.animate(o.mode,o.time,{distance:Math.hypot(o.dx,o.dz),heading:o.heading,lookYaw:o.lookYaw,light:o.light,speed:o.speed});actor.root.updateMatrixWorld(true)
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
    for(let i=0;i<8;i++){gl.bindBuffer(gl.ARRAY_BUFFER,g.list[i]);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,[3,3,2,4,4,4,2,4][i],gl.FLOAT,false,0,0)}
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
  const now=performance.now(),resolution=options.inspection?896:512,key=[mode,resolution,Math.round(heading*24),Math.round(tilt*24),Math.round(roll*24)].join(':')
  if(renderer.domElement.width!==resolution)renderer.setSize(resolution,resolution,false)
  if(key===previewKey&&now-previewAt<(options.inspection?16:66))return renderer.domElement
  root.position.set(0,-.45,0);root.rotation.y=Math.PI/2-heading-previewActor.forward
  camera.rotation.set(-tilt,0,roll,'XYZ');camera.position.set(0,0,3).applyQuaternion(camera.quaternion);camera.updateMatrixWorld(true)
  previewActor.animate(mode,time,{...options,distance:options.inspection?0:5,heading});renderer.render(scene,camera);previewKey=key;previewAt=now
  guardianTelemetry.previewMs=guardianTelemetry.previewMs*.9+(performance.now()-now)*.1
  return renderer.domElement
 }catch(e){console.warn('Yuzu preview model:',e.message);return null}
}
export function preload(){requestModel()}
