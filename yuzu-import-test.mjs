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
assert(model.includes('Math.PI/2-heading-previewActor.forward'))
assert(guardian.includes('dx*cos(map?angle:yaw)-dz*sin(map?angle:yaw)'))
assert(model.includes('neck.attach(group)'))
assert(!guardian.includes('importedYuzu()?.surface'))
assert(!guardian.includes('importedYuzu()?.preview'))
assert(!guardian.includes("import('/yuzu-engine.js')"))
assert(server.includes('0x46546c67'))
assert(server.includes("path==='/yuzu.glb'"))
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
 const modelYaw=Math.PI/2+h
 assert(Math.abs(Math.sin(modelYaw)-Math.cos(h))<1e-9)
 assert(Math.abs(-Math.cos(modelYaw)-Math.sin(h))<1e-9)
 const mapHeading=h+yaw,mapYaw=Math.PI/2-mapHeading
 assert(Math.abs(Math.sin(mapYaw)-Math.cos(h+yaw))<1e-9)
 assert(Math.abs(Math.cos(mapYaw)-Math.sin(h+yaw))<1e-9)
}
console.log('Archived imported renderer checks passed; active guardian is original anime artwork.')


// The imported coat is the source of truth; do not replace its texture image
// or attach generated fur cards to the authored model.
assert(model.includes('m.map=original.map'))
assert(model.includes('m.normalMap=original.normalMap'))
assert(!model.includes('addGuardianFur'))
assert(!model.includes('coatTexture('))
assert(model.includes('Imported texture upload failed'))
