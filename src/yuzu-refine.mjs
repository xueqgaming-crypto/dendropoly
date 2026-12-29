// Yuzu's painted orange-and-cream character design in the original atlas.
// A continuous bind-space deformation, not disconnected replacement limbs.
// Each resolution uses the same landmarks and pigments before actor cloning,
// so guide, valley and map stay in agreement.
const sat = t=>Math.max(0,Math.min(1,t))
const smooth = (a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*sat(t)
const blend=(c,d,t)=>{t=sat(t);for(let i=0;i<3;i++)c[i]=mix(c[i],d[i],t);return c}
const rgb=(r,g,b)=>[r,g,b]
const ginger=rgb(230,153,98),sun=rgb(252,192,130),stripe=rgb(172,94,64),cream=rgb(252,235,207)
const ear=rgb(205,132,120),muzzle=rgb(255,245,218)
const channels=['getX','getY','getZ','getW']
const rad=(x,c,r)=>Math.exp(-(((x-c)/r)**2))
const bands=(v)=>smooth(.40,.83,.5+.5*Math.cos(v*Math.PI*2))
function tailStation(mesh,i){
 const {skinIndex,skinWeight}=mesh.geometry.attributes;let w=0,t=0
 for(let j=0;j<4;j++){const n=mesh.skeleton.bones[skinIndex[channels[j]](i)]?.name||''
  if(!n.startsWith('Fan'))continue
  const p=skinWeight[channels[j]](i);w+=p;t+=p*Number(n.slice(3))}
 return [w,w?t/w:0]
}
export function coatAt(x,y,z,tail=0,station=0){
 const a=Math.abs(z)
 const c=ginger.slice()
 // Broad irregular tabby stripes, shaped by the underlying volumes. No
 // photographic hairs, forced front projection, or seam at the centerline.
 blend(c,sun,.26*smooth(.18,.55,y)+.16*rad(y,.68,.2))
 // Soft brushed highlights, in the local coat coordinates so they do not
 // crawl across the body when the rig moves. Limited contrast keeps this
 // legible in the lightweight map LOD.
 const brush=(.5+.5*Math.sin(x*83+a*96+2*Math.sin(y*21)))*(.5+.5*Math.cos(y*55-a*26))
 blend(c,sun,.045*brush)
 const trunk=smooth(-.40,-.29,x)*(1-smooth(.18,.37,x))*smooth(.23,.38,y)*(1-smooth(.61,.69,y))
 const stripePhase=(x+.026*Math.cos(y*13)+.031*Math.sin((y-.45)*8)+.014*Math.sin(x*29+y*18)+.013*Math.cos(a*22))/.155
 const taper=.72+.22*Math.cos(y*13+x*11)
 blend(c,stripe,trunk*bands(stripePhase)*taper)
 blend(c,cream,trunk*smooth(.70,.93,.5+.5*Math.cos((stripePhase+.48)*Math.PI*2))*.16)
 const legs=(1-smooth(.22,.34,y))*smooth(.025,.09,a)
 const legPhase=(y+.014*Math.cos(x*18))/.115
 blend(c,stripe,legs*bands(legPhase)*.72)
 const belly=smooth(-.33,-.22,x)*(1-smooth(.19,.39,x))*(1-smooth(.23,.35,y))*(1-smooth(.09,.15,a))
 const bib=smooth(.16,.34,x+.007*Math.sin(y*58))*smooth(.23,.40,y)*(1-smooth(.58,.66,y))*(1-smooth(.095,.157,a))
 const chin=smooth(.39,.49,x)*(1-smooth(.656,.703,y))*(1-smooth(.10,.145,a))
 const socks=(1-smooth(.078,.142,y+.006*Math.cos(x*35)))*smooth(.008,.04,a)
 blend(c,cream,Math.max(belly*.82,bib*.94,chin*.94,socks))
 // Character's cheek blaze, white muzzle and forehead M/temple markings.
 const head=smooth(.35,.45,x)*smooth(.55,.62,y)
 const brow=head*smooth(.71,.77,y)*(1-smooth(.82,.88,y))
 const faceStripe=bands((a+.017*Math.cos((y-.73)*26))/.073)
 blend(c,stripe,brow*faceStripe*.75)
 const temple=head*smooth(.08,.14,a)*smooth(.61,.65,y)*(1-smooth(.72,.77,y))
 blend(c,stripe,temple*bands((y+.043*Math.cos(a*15))/.087)*.68)
 const blaze=head*smooth(.52,.60,x)*(1-smooth(.035,.072,a))*smooth(.60,.64,y)*(1-smooth(.70,.76,y))
 blend(c,muzzle,Math.max(blaze,chin*.64,head*.23*rad(y,.641,.031)*rad(x,.55,.09)*(1-smooth(.10,.145,a))))
 // Nose leather and mouth line painted on the actual forward muzzle
 // surface, rather than a separate floating or buried accessory.
 const noseWidth=mix(.006,.020,smooth(.637,.652,y))
 const noseMask=smooth(.620,.641,x)*smooth(.636,.642,y)*(1-smooth(.652,.660,y))*(1-smooth(noseWidth*.73,noseWidth,a))
 blend(c,rgb(148,79,75),noseMask)
 const noseLight=noseMask*rad(y,.650,.0035)*rad(a,0,.009)
 blend(c,rgb(226,148,134),noseLight*.77)
 const lipY=.619+.010*smooth(0,.042,a)
 const smile=smooth(.629,.646,x)*smooth(.004,.011,a)*(1-smooth(.038,.047,a))*rad(y,lipY,.0037)
 const philtrum=smooth(.642,.650,x)*smooth(.622,.625,y)*(1-smooth(.640,.645,y))*(1-smooth(.0015,.006,a))
 blend(c,rgb(127,79,64),Math.max(smile,philtrum)*.85)
 const earInside=smooth(.756,.80,y)*smooth(.044,.071,a)*(1-smooth(.117,.151,a))*smooth(.425,.49,x)
 blend(c,ear,earInside*.82)
 // A lighter lip to the ears and cheek gives the hand-painted silhouette volume.
 blend(c,cream,.29*smooth(.78,.83,y)*smooth(.115,.15,a)*smooth(.37,.47,x))
 if(tail>.005){
  const t=ginger.slice();blend(t,sun,.26);blend(t,stripe,bands(station/2.05+.15)*.84)
  blend(t,cream,smooth(6.65,8,station));blend(c,t,smooth(.22,.78,tail))
 }
 return c.map(v=>Math.pow(sat(v/255),2.2))
}
export function eyeAt(x,y,z){
 // The elliptical cornea has separate geometry and its own blink pivot.
 // Bilateral pigments follow the model's own authored eye landmarks.
 const a=Math.abs(z),u=(a-.061)/.031,v=(y-.698-.194*(a-.061))/.0235
 const r=Math.sqrt(u*u+v*v),c=rgb(242,218,167)
 const irisR=Math.hypot((u+.07)/.67,v/.91)
 const iris=rgb(149,170,80)
 blend(iris,rgb(232,190,83),smooth(.07,.73,irisR)*.72)
 blend(iris,rgb(94,111,54),smooth(.63,.95,irisR)*.82)
 blend(c,iris,1-smooth(.83,.99,irisR))
 const pupil=Math.hypot((u+.06)/.32,(v-.015)/.82)
 blend(c,rgb(39,32,30),1-smooth(.85,1,pupil))
 blend(c,rgb(71,44,32),smooth(.81,1,r))
 const light=1-smooth(.72,1,Math.hypot((u+.22)/.19,(v-.36)/.23))
 const glint=1-smooth(.72,1,Math.hypot((u-.27)/.08,(v+.29)/.09))
 blend(c,rgb(255,250,229),Math.max(light,glint*.8))
 return c.map(v=>Math.pow(sat(v/255),2.2))
}
// Continuous sculpt in bind space. The neck is not a replacement sphere:
// chest, withers, jaw and cheek all share C1-continuous falloffs.
export function felineShape(x,y,z){
 const a=Math.abs(z)
 const trunk=smooth(.26,.41,y)*(1-smooth(.58,.69,y))*(1-smooth(.30,.49,x))*smooth(-.46,-.28,x)
 const waist=rad(x,-.04,.17)*.082,shoulder=rad(x,.21,.24)*.038
 z*=1-trunk*(waist+shoulder)
 const throat=smooth(.18,.33,x)*(1-smooth(.42,.52,x))*smooth(.40,.49,y)*(1-smooth(.62,.70,y))
 z*=1-.145*throat
 // Rounded shoulder blade and hindquarters, and an organic dorsal arc.
 const dorsum=smooth(.44,.56,y)*(1-smooth(.63,.71,y))*smooth(-.41,-.27,x)*(1-smooth(.23,.43,x))
 y+=.018*dorsum*(.48+.52*rad(x,-.16,.25))
 const tummy=smooth(-.23,-.13,x)*(1-smooth(.08,.18,x))*smooth(.22,.29,y)*(1-smooth(.35,.44,y))
 const breast=smooth(.13,.24,x)*(1-smooth(.34,.43,x))*smooth(.22,.28,y)*(1-smooth(.36,.48,y))*(1-smooth(.052,.105,a))
 y+=.026*tummy+.023*breast
 // A more compact face: broad round cheekbones, a short nose bridge and
 // small chin, with both ears tapering into the same underlying skin.
 const head=smooth(.34,.48,x)*smooth(.54,.61,y)*(1-smooth(.78,.85,y))
 const cheeks=rad(y,.649,.070)*rad(x,.51,.14)
 z*=1+head*(.105*cheeks+.025)*(1-smooth(.112,.168,a))
 x-=.023*smooth(.57,.66,x)*smooth(.57,.62,y)*(1-smooth(.70,.75,y))
 y+=.007*head*rad(y,.62,.04)
 const pinna=smooth(.795,.9,y)*smooth(.36,.45,x)
 y-=.028*pinna
 z*=1+.035*pinna
 return [x,y,z]
}
export function refineYuzu(THREE,scene){
 const body=scene.getObjectByName('Tabby'),eyes=scene.getObjectByName('Amber')
 if(!body?.isSkinnedMesh||!eyes?.isSkinnedMesh)throw Error('Yuzu requires its continuous skinned body and paired eyes')
 if(body.geometry.userData.yuzuRefined)return
 const g=body.geometry,p=g.attributes.position,colors=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const [tw,ts]=tailStation(body,i)
  const c=coatAt(x,y,z,tw,ts);colors.set(c,3*i)
  ;[x,y,z]=felineShape(x,y,z)
  p.setXYZ(i,x,y,z)
 }
 g.setAttribute('color',new THREE.BufferAttribute(colors,3));p.needsUpdate=true
 // Indexed connectivity and skin weights are preserved; rebuild continuous normals.
 const original=g.attributes.normal.clone()
 g.computeVertexNormals()
 const normals=g.attributes.normal
 let sign=0
 for(let i=0;i<normals.count;i++)sign+=normals.getX(i)*original.getX(i)+normals.getY(i)*original.getY(i)+normals.getZ(i)*original.getZ(i)
 if(sign<0)for(let i=0;i<normals.count;i++)normals.setXYZ(i,-normals.getX(i),-normals.getY(i),-normals.getZ(i))
 normals.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();g.userData.yuzuRefined=true
 const eg=eyes.geometry,ep=eg.attributes.position,eyeColors=new Float32Array(ep.count*3)
 for(let i=0;i<ep.count;i++){
  const x=ep.getX(i),y=ep.getY(i),z=ep.getZ(i)
  eyeColors.set(eyeAt(x,y,z),i*3)
  const [xx,yy,zz]=felineShape(x,y,z)
  // The same cheek warp keeps the convex eyes aligned with their lids.
  // A very small outward relief avoids coplanar z-fighting at grazing angles.
  ep.setXYZ(i,xx+.0024,yy,zz)
 }
 ep.needsUpdate=true;eg.computeBoundingBox();eg.computeBoundingSphere()
 eg.setAttribute('color',new THREE.BufferAttribute(eyeColors,3));eg.userData.yuzuRefined=true
 // Rebuild the old paper-thin whisker strips as shorter, tapered round
 // strands. A single shared skinned drawable uses fewer vertices than the
 // source strips and continues to disappear in the map LOD.
 const whiskers=scene.getObjectByName('Whiskers')
 const wg=whiskers?.geometry,wp=wg?.attributes.position
 if(wp&&wp.count===12*24*11){
  const vertices=[],normals=[],pigment=[],joints=[],weights=[],uv=[],indices=[]
  const color=[191,164,137].map(v=>Math.pow(v/255,2.2))
  const sides=6,rows=20
  for(const strip of [0,2,4,5,6,8,10,11]){
   const path=[]
   for(let row=0;row<rows;row++){
    const i=(strip*24+row)*11+5
    path.push(new THREE.Vector3(...felineShape(wp.getX(i),wp.getY(i),wp.getZ(i))))
   }
   const base=vertices.length/3
   const joint=wg.attributes.skinIndex.getX(strip*24*11)
   for(let row=0;row<rows;row++){
    const tangent=path[Math.min(row+1,rows-1)].clone().sub(path[Math.max(0,row-1)]).normalize()
    const u=new THREE.Vector3(0,1,0).cross(tangent).normalize(),v=tangent.clone().cross(u).normalize()
    const t=row/(rows-1),r=.0022*(1-t)**.73+.00027
    for(let j=0;j<sides;j++){
     const angle=j/sides*Math.PI*2,n=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
     const point=path[row].clone().addScaledVector(n,r)
     vertices.push(...point.toArray());normals.push(...n.toArray());pigment.push(...color)
     joints.push(joint,0,0,0);weights.push(1,0,0,0);uv.push(j/sides,t)
     if(row<rows-1){
      const i=base+row*sides+j,k=base+row*sides+(j+1)%sides
      indices.push(i,k,k+sides,i,k+sides,i+sides)
     }
    }
   }
   // End caps use the two existing end rings; all strands are solid.
   for(let j=1;j<sides-1;j++)indices.push(base,base+j+1,base+j,base+(rows-1)*sides,base+(rows-1)*sides+j,base+(rows-1)*sides+j+1)
  }
  const strands=new THREE.BufferGeometry()
  for(const [name,values,size] of [['position',vertices,3],['normal',normals,3],['color',pigment,3],['skinWeight',weights,4],['uv',uv,2]])strands.setAttribute(name,new THREE.Float32BufferAttribute(values,size))
  strands.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4))
  strands.setIndex(indices);strands.computeBoundingBox();strands.computeBoundingSphere()
  whiskers.geometry=strands
 }
 // The source includes an old scarf and buried muzzle accessories.
 // Paint the face on the actual skin and retain legacy props invisibly so
 // moving poses cannot expose them.
 for(const name of ['Gold','Keyhole','Knot','Ribbon','Nose','Mouth']){
  const item=scene.getObjectByName(name);if(item)item.visible=false
 }
}
