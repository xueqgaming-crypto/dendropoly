// Offline packer for the single-primitive CC0 sources in docs/wildlife-assets.md.
// Usage: node scripts/field-meshes.mjs source_directory (requires ImageMagick).
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
const sources={buck:'white-tailed-deer-buck',doe:'white-tailed-doe',fawn:'spotted-fawn',rabbit:'cottontail-rabbit',bear:'bear',cub:'brown-bear-cub',cougar:'cougar',heron:'heron',fish:'fish',bird:'barn-swallow',bee:'honey-bee',worker:'termite',soldier:'termite'}
// Fore and hind attachment centers, hip height, carpus height, neck, tail, lateral stance.
const landmarks={
 buck:[.13,-.57,.74,.36,.32,1.04,-.61,.13],
 doe:[.23,-.55,.86,.44,.37,1.14,-.63,.13],
 fawn:[.15,-.54,.85,.42,.25,1.1,-.59,.13],
 rabbit:[.43,-.28,.49,.21,.34,1.04,-.63,.18],
 bear:[.25,-.62,.63,.31,.39,.92,-.81,.22],
 cub:[.25,-.62,.67,.31,.35,.91,-.8,.23],
 cougar:[.45,-.39,.52,.23,.53,.8,-.5,.10],
 heron:[-.04,-.04,.77,.39,.21,1.26,-.41,.055],
 bee:[0,0,0,0,.43,.45,-.4,.15],worker:[0,0,0,0,.27,.24,-.1,.2],soldier:[0,0,0,0,.27,.24,-.1,.2],fish:[0,0,0,0,.52,.5,-.26,.1],bird:[0,0,0,0,.27,.95,-.12,.15]
}
const fade=(v,a,b)=>{let f=Math.min(1,Math.max(0,(v-a)/(b-a)));return f*f*(3-2*f)}
const uint=n=>{let b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
for(const [id,name] of Object.entries(sources)){
 if(process.argv.length>3&&!process.argv.slice(3).includes(id))continue
 const file=fs.readFileSync(process.argv[2]+'/'+name+'.glb')
 const end=20+file.readUInt32LE(12),j=JSON.parse(file.subarray(20,end))
 const views=j.bufferViews.map(v=>file.subarray(end+8+v.byteOffset,end+8+v.byteOffset+v.byteLength))
 if(j.meshes.length!==1||views.length!==7||j.accessors[3].componentType!==5125)throw Error(name)
 const count=j.accessors[0].count,weights=Buffer.alloc(count*4),joints=Buffer.alloc(count*4)
 const [fore,hind,hip,knee,neck,throat,tail]=landmarks[id]
 const termite=id==='worker'||id==='soldier'
 if(termite||id==='bee'){
  let min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
  for(let i=0;i<count;i++)for(let stream of [0,1]){
   const v=views[stream],o=12*i
   let x=v.readFloatLE(o),y=v.readFloatLE(o+4),z=v.readFloatLE(o+8)
   if(termite){
    ;[y,z]=[-z*.81915+y*.57358,y*.81915+z*.57358]
    if(id==='soldier'&&!stream){
     const f=fade(z,.27,.61)
     x*=1+.54*f;y=(y+.09)*(1+.33*f)-.09;z+=.09*f
    }
   }else if(!stream){
    // Shorten and broaden the abdomen, retaining the wing roots.
    const f=fade(-z,.08,.81)*fade(-y,.12,.31)
    x*=1+.24*f;y=(y+.39)*(1+.3*f)-.39;z*=1-.19*f
   }
   for(const [k,t] of [x,y,z].entries()){
    v.writeFloatLE(t,o+k*4)
    if(!stream){min[k]=Math.min(min[k],t);max[k]=Math.max(max[k],t)}
   }
  }
  Object.assign(j.accessors[0],{min,max})
 }
 const floor=j.accessors[0].min[1]
 for(let i=0;i<count;i++){
  const x=views[0].readFloatLE(i*12+8),y=views[0].readFloatLE(i*12+4)-floor,z=views[0].readFloatLE(i*12)
  const w=new Float32Array(15)
  let limb=hip?1-fade(y,knee*.88,hip+.08):0
  if(id==='heron')limb*=1-fade(Math.abs(x-fore),.12,.32)*fade(y,.12,.6)
  if(id==='cougar'&&x<-.49)limb*=fade(x,-.61,-.49)
  if(id==='rabbit'&&x<-.55)limb*=fade(x,-.7,-.55)
  const leg=1+(z>0?2:0)+(id!=='heron'&&x<(fore+hind)/2?4:0)
  w[leg]=limb*fade(y,knee-.09,knee+.09);w[leg+1]=limb-w[leg]
  let head=fade(x,neck-.16,neck+.16)*fade(y,throat-.34,throat+.17)
  if(id==='heron')head=fade(y,1.1,1.66)
  let ear=fade(y,id==='rabbit'?1.35:1.59,id==='rabbit'?1.57:1.81)*head
  w[9]=(1-limb)*(head-ear);w[z>0?10:11]=(1-limb)*ear
  w[12]=(1-limb)*(1-head)*fade(x,tail+.09,tail-.23)
  if(id==='bird')w[z<0?13:14]=fade(Math.abs(z),.08,.29)
  if(id==='bee'||termite){
   w.fill(0)
   if(id==='bee')w[z<0?13:14]=fade(y,.57,.81)
   else{
    const root=x>.2?1:x>-.12?3:5
    w[root+(z>0?1:0)]=fade(Math.abs(z),.22,.46)*fade(x,-.61,-.38)
   }
  }
  w[0]=Math.max(0,1-w.reduce((a,b)=>a+b,0))
  const ids=Array.from(w.keys()).sort((a,b)=>w[b]-w[a]).slice(0,4)
  let sum=ids.reduce((a,b)=>a+w[b],0),remain=255
  ids.forEach((b,k)=>{joints[4*i+k]=b;let q=Math.min(remain,Math.round(255*w[b]/sum));weights[4*i+k]=q;remain-=q})
  weights[4*i]+=remain
 }
 for(const [key,bytes] of [['JOINTS_0',joints],['WEIGHTS_0',weights]]){
  j.meshes[0].primitives[0].attributes[key]=j.accessors.length
  j.accessors.push({bufferView:views.length,componentType:5121,type:'VEC4',count,normalized:key==='WEIGHTS_0'})
  views.push(bytes);j.bufferViews.push({buffer:0,target:34962})
 }
 // Joints use bind-space transforms. The game evaluates the chain in model space.
 const bones=['spine','foreL','wristL','foreR','wristR','hindL','hockL','hindR','hockR','head','earL','earR','tail','wingL','wingR']
 j.nodes[0].skin=0;j.skins=[{joints:bones.map((_,i)=>i+1),skeleton:1}]
 j.nodes.push(...bones.map(name=>({name})))
 j.nodes[1].children=[2,4,6,8,10,13,14,15]
 for(let i of [2,4,6,8])j.nodes[i].children=[i+1]
 j.nodes[10].children=[11,12];j.scenes[0].nodes.push(1)
 j.extras={landmarks:landmarks[id],floor,source:name}
 let indices=Buffer.alloc(j.accessors[3].count*2)
 for(let i=0;i<indices.length/2;i++)indices.writeUInt16LE(views[3].readUInt32LE(i*4),i*2)
 views[3]=indices;j.accessors[3].componentType=5123
 for(let i=4;i<=6;i++)views[i]=execFileSync('convert',['jpeg:-','-resize',i===4?'512x512!':'256x256!','-strip','-quality','88','jpeg:-'],{input:views[i]})
 let n=0
 const bin=Buffer.concat(views.flatMap((b,i)=>{
  Object.assign(j.bufferViews[i],{byteOffset:n,byteLength:b.length})
  let pad=Buffer.alloc((4-b.length%4)%4);n+=b.length+pad.length;return [b,pad]
 }))
 j.buffers[0].byteLength=n
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const glb=Buffer.concat([Buffer.from('glTF'),uint(2),uint(28+n+json.length),uint(json.length),Buffer.from('JSON'),json,uint(n),Buffer.from('BIN\0'),bin])
 fs.writeFileSync('src/field/'+id+'.glb.gz',gzipSync(glb,{level:9}))
}
