import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
const clips=['Idle','Walk','Gallop','Eating','Idle_2'];
const pause=()=>new Promise(resolve=>setTimeout(resolve,16));
export async function bakeDeer(rows,anchorFor){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const gltf=await loader.loadAsync('/wildlife-model/deer.glb');
 const model=gltf.scene,scene=new THREE.Scene(),mixer=new THREE.AnimationMixer(model);
 scene.add(model);
 scene.add(new THREE.HemisphereLight(0xfff4df,0x77877b,2.3));
 const light=new THREE.DirectionalLight(0xfff4e6,2.5);light.position.set(-3,5,4);scene.add(light);
 const fill=new THREE.DirectionalLight(0xc5deff,1.1);fill.position.set(3,2,-4);scene.add(fill);
 const actions=clips.map(name=>{const clip=THREE.AnimationClip.findByName(gltf.animations,name);if(!clip)throw Error('Missing deer clip '+name);return mixer.clipAction(clip)});
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.001,10000);
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;const g=atlas.getContext('2d',{willReadFrequently:true});
 try{
  let active=-1;
  function pose(row,phase){if(active!==row){mixer.stopAllAction();actions[row].reset().play();active=row}actions[row].time=actions[row].getClip().duration*phase;mixer.update(0);model.updateMatrixWorld(true)}
  pose(0,0);
  const base=new THREE.Box3().setFromObject(model,true),size=base.getSize(new THREE.Vector3()),origin=base.getCenter(new THREE.Vector3());
  if(!Number.isFinite(size.length())||size.length()<=0)throw Error('Invalid rig bounds');
  // Quaternius animals face along their long horizontal axis. Determine the
  // side view from the model's overall dimensions, preserving a right-facing sprite.
  const alongZ=size.z>=size.x,axis=alongZ?new THREE.Vector3(-1,.10,.08):new THREE.Vector3(.08,.10,1);
  const extent=size.length(),up=new THREE.Vector3(0,1,0);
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
   const viewH=Math.max(globalWidth/aspect,globalHeight/Math.max(.5,anchor)) *1.10;
   const target=origin.clone().addScaledVector(right,(b.minX+b.maxX)*.5).addScaledVector(vertical,b.minY+(anchor-.5)*viewH);
   camera.position.copy(target).addScaledVector(axis,extent*3);camera.lookAt(target);
   camera.left=-viewH*aspect/2;camera.right=viewH*aspect/2;camera.top=viewH/2;camera.bottom=-viewH/2;camera.near=extent*.01;camera.far=extent*8;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);renderer.render(scene,camera);g.drawImage(renderer.domElement,x,y);
   let count=0,p=g.getImageData(x,y,w,h).data;for(let j=3;j<p.length;j+=4)if(p[j]>32)count++;
   if(count<w*h*.008)throw Error('Empty deer frame');
   await pause();
  }
  return atlas;
 }finally{mixer.stopAllAction();model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m||{}))if(v?.isTexture)v.dispose();m?.dispose()}}});renderer.dispose();renderer.forceContextLoss()}
}
