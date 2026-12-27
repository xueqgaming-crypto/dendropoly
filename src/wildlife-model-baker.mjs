import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
const clips=['Idle','Walk','Gallop','Eating','Idle_2'];
const pause=()=>new Promise(resolve=>setTimeout(resolve,16));
export async function bakeDeer(rows,anchorFor){return bakeWildlife('deer',rows,anchorFor)}
export async function bakeWildlife(type,rows,anchorFor){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const gltf=await loader.loadAsync('/wildlife-model/'+type+'.glb');
 const model=gltf.scene,scene=new THREE.Scene(),mixer=new THREE.AnimationMixer(model);
 scene.add(model);
 scene.add(new THREE.HemisphereLight(0xfff4df,0x77877b,2.3));
 const light=new THREE.DirectionalLight(0xfff4e6,2.5);light.position.set(-3,5,4);scene.add(light);
 const fill=new THREE.DirectionalLight(0xc5deff,1.1);fill.position.set(3,2,-4);scene.add(fill);
 const actions=type==='deer'?clips.map(name=>{const clip=THREE.AnimationClip.findByName(gltf.animations,name);if(!clip)throw Error('Missing deer clip '+name);return mixer.clipAction(clip)}):null;
 const staticPose=actions?null:makeStaticPose(model,type);
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.001,10000);
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;const g=atlas.getContext('2d',{willReadFrequently:true});
 try{
  let active=-1;
  function pose(row,phase){if(staticPose){staticPose(row,phase);model.updateMatrixWorld(true);return}if(active!==row){mixer.stopAllAction();actions[row].reset().play();active=row}actions[row].time=actions[row].getClip().duration*phase;mixer.update(0);model.updateMatrixWorld(true)}
  pose(0,0);
  const base=new THREE.Box3().setFromObject(model,true),size=base.getSize(new THREE.Vector3()),origin=base.getCenter(new THREE.Vector3());
  if(!Number.isFinite(size.length())||size.length()<=0)throw Error('Invalid rig bounds');
  // Quaternius animals face along their long horizontal axis. Determine the
  // side view from the model's overall dimensions, preserving a right-facing sprite.
  const alongZ=size.z>=size.x,axis=type==='termite'?new THREE.Vector3(-.01,1,.01):alongZ?new THREE.Vector3(-1,.10,.08):new THREE.Vector3(.08,.10,1);
  const extent=size.length(),up=type==='termite'?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
  camera.position.copy(origin).addScaledVector(axis,extent*3);camera.up.copy(up);camera.lookAt(origin);camera.updateMatrixWorld(true);
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion),vertical=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const jobs=[];let globalWidth=0,globalHeight=0;
  function projectedBounds(){const b=new THREE.Box3().setFromObject(model,true);let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new THREE.Vector3(x,y,z).sub(origin),u=v.dot(right),w=v.dot(vertical);minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,w);maxY=Math.max(maxY,w)}
   return {minX,maxX,minY,maxY}
  }
  for(let row=0;row<rows.length;row++)for(let i=0;i<rows[row].length;i++){const phase=i/rows[row].length;pose(row,phase);const b=projectedBounds();globalWidth=Math.max(globalWidth,b.maxX-b.minX);globalHeight=Math.max(globalHeight,b.maxY-b.minY);jobs.push({row,phase,frame:rows[row][i],b})}
  for(const {row,phase,frame,b} of jobs){
   pose(row,phase);const [x,y,w,h]=frame.map(n=>n*2),anchor=anchorFor(frame,row),aspect=w/h;
   const viewH=Math.max(globalWidth/aspect,globalHeight/(type==='fish'?1:anchor)) *1.06;
   const target=origin.clone().addScaledVector(right,(b.minX+b.maxX)*.5).addScaledVector(vertical,type==='fish'?(b.minY+b.maxY)*.5:b.minY+(anchor-.5)*viewH);
   camera.position.copy(target).addScaledVector(axis,extent*3);camera.lookAt(target);
   camera.left=-viewH*aspect/2;camera.right=viewH*aspect/2;camera.top=viewH/2;camera.bottom=-viewH/2;camera.near=extent*.01;camera.far=extent*8;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);renderer.render(scene,camera);g.drawImage(renderer.domElement,x,y);
   let count=0,p=g.getImageData(x,y,w,h).data;for(let j=3;j<p.length;j+=4)if(p[j]>32)count++;
   if(count<w*h*.008)throw Error('Empty '+type+' frame');
   await pause();
  }
  return atlas;
 }finally{mixer.stopAllAction();model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m||{}))if(v?.isTexture)v.dispose();m?.dispose()}}});renderer.dispose();renderer.forceContextLoss()}
}

// Vertex-space fallback motion for textured but unrigged source meshes. Flatten
// transforms once; deform only during atlas baking, never for every world animal.
function makeStaticPose(model,type){
 model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model,true),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 const longZ=size.z>=size.x,span=Math.max(.001,longZ?size.z:size.x),height=Math.max(.001,size.y),wide=Math.max(.001,longZ?size.x:size.z);
 const parts=[];
 model.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;let geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);let a=geometry.attributes.position;
  parts.push({mesh:new THREE.Mesh(geometry,o.material),a,base:new Float32Array(a.array)});
 });
 model.clear();for(const p of parts)model.add(p.mesh);
 return (row,phase)=>{
  const t=phase*Math.PI*2,move=row===1||row===2,run=row===2,feed=row===3,rest=row===4;
  for(const {mesh,a,base} of parts){for(let i=0;i<a.count;i++){
   const x=base[i*3],y=base[i*3+1],z=base[i*3+2],u=((longZ?z:x)-(longZ?center.z:center.x))/span,v=(y-bounds.min.y)/height,s=((longZ?x:z)-(longZ?center.x:center.z))/wide;
   let d=0,lift=height*.009*Math.sin(t)*Math.max(0,v-.25),side=0;
   if(type==='fish'){side=wide*.52*Math.sin(t-u*6)*Math.pow(Math.max(0,.25-u),1.4)*(move?1.5:.65);lift=height*.045*Math.sin(t-u*2)}
   else if(type==='termite'){const leg=Math.max(0,(Math.abs(s)-.23)*3);d=span*.052*leg*Math.sin(t+u*16+(s<0?Math.PI:0));side=wide*.025*Math.sin(t+u*18)*leg}
   else if(type==='heron'){const foot=Math.max(0,1-v*2);const step=Math.sin(t+(s<0?Math.PI:0));d=move?span*.14*foot*step:0;lift=move?height*.07*foot*Math.max(0,Math.cos(t+(s<0?Math.PI:0))):0;if(feed){const neck=Math.max(0,(v-.55)/.45);d+=span*.27*neck;lift-=height*.31*neck}}
   else{
    const leg=Math.pow(Math.max(0,1-v*2.1),1.5),step=t+(s<0?Math.PI:0)+(u<0?Math.PI*.85:0);
    if(move){d=span*(run?.15:.09)*leg*Math.sin(step);lift=height*(run?.13:.07)*leg*Math.max(0,Math.cos(step));if(type==='rabbit'||type==='cottontail-rabbit'){d=span*.14*leg*Math.sin(t+(u<0?0:1.7));lift=height*.12*Math.max(0,Math.sin(t))*leg}}
    if(feed){const neck=Math.max(0,u+.04)*Math.max(0,v-.35);lift-=height*.42*neck*2;d+=span*.08*neck}
    if(rest){lift-=height*.26*Math.max(0,v-.14)}
    side=wide*.045*Math.sin(t-u*5)*Math.max(0,-u-.15);
   }
   a.setXYZ(i,x+(longZ?side:d),y+lift,z+(longZ?d:side));
  }a.needsUpdate=true;mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();mesh.geometry.computeVertexNormals()}
 };
}
