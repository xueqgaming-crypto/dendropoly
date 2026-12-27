// Original segmented annelid and cladoceran. Generates the same skinned
// single-primitive layout as field-meshes so both share its GPU path.
import fs from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
const uint=n=>{let b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
const {cos,sin,PI}=Math
for(const id of ['worm','flea']){
 const worm=id==='worm',positions=[],normals=[],uv=[],indices=[],joints=[],weights=[]
 // Each section is [forward, elevation, lateral, vertical radius, lateral radius].
 function sweep(rows,band,bone,steps=16){
  let start=positions.length/3
  for(let i=0;i<rows.length;i++){
   let [x,y,z,h,w]=rows[i],left=rows[Math.max(0,i-1)],right=rows[Math.min(i+1,rows.length-1)]
   for(let j=0;j<=steps;j++){
    const a=2*PI*j/steps,f=i/(rows.length-1),k=start+i*(steps+1)+j
    positions.push(z+sin(a)*w,y+cos(a)*h,x)
    const dz=sin(a),dy=cos(a),dx=-(dy*(right[1]-left[1])+dz*(right[2]-left[2])+right[3]-left[3])/Math.max(.0001,right[0]-left[0])
    let length=Math.hypot(dx,dy,dz)
    normals.push(dz/length,dy/length,dx/length)
    uv.push(f*.98+.01,(band+.08+.84*j/steps)/6)
    let b=worm?f*12:bone,l=Math.floor(b),q=Math.round((b-l)*255)
    joints.push(l,Math.min(l+1,14),0,0);weights.push(255-q,q,0,0)
    if(i&&j)indices.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1)
   }
  }
 }
 if(worm){
  const rows=[]
  for(let i=0;i<=192;i++){
   let t=i/192,r=.077*Math.pow(Math.max(.0001,sin(PI*t)),.29)*(i%3===0?.90:1)
   if(t>.64&&t<.77)r=.088
   rows.push([2*t-1,r,0,r,r])
  }
  sweep(rows,0,0)
 }else{
  sweep([[-.94,.06,0,.004,.004],[-.56,.29,0,.108,.084],[-.45,.38,0,.24,.12],[-.24,.47,0,.39,.22],[.06,.5,0,.42,.24],[.32,.59,0,.34,.21],[.51,.71,0,.2,.17],[.62,.72,0,.06,.058],[.65,.71,0,.002,.002]],1,0,28)
  for(let side of [-1,1]){
   const b=side<0?13:14
   sweep([[.32,.75,.14*side,.001,.001],[.37,.75,.14*side,.082,.067],[.46,.75,.14*side,.083,.071],[.5,.75,.14*side,.001,.001]],2,0)
   for(let i=0;i<5;i++)sweep([[.33,.65,.12*side,.035,.035],[.51,.93,.31*side,.026,.026],[.78,.98+i*.047,.43*side,.012,.011],[1,.94+i*.061,.58*side,.003,.003]],3,b,8)
   for(let i=0;i<6;i++){
    const x=-.3+i*.095
    sweep([[x,.13,.115*side,.006,.006],[x+.12,.24,.15*side,.024,.023],[x+.17,.42,.135*side,.01,.01]],4,b,8)
   }
  }
 }
 function image(map){
  const pix=Buffer.alloc(256*256*3)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   let band=Math.floor(y*6/256),color=[[169,87,67],[196,159,84],[24,20,16],[220,200,147],[167,101,49],[232,223,183]][band]
   let shade=.87+.085*sin(x*1.57)+.04*cos(3*x+9*y)+.075*sin(y*.31)
   if(band===0&&x>161&&x<195){color=[203,136,105];shade=.98}
   for(let i=0;i<3;i++)pix[3*(y*256+x)+i]=map===1?[255,99,0][i]:map===2?[128,128,255][i]:Math.min(255,color[i]*shade)
  }
  return execFileSync('convert',['-size','256x256','-depth','8','rgb:-','-quality','94','jpeg:-'],{input:pix})
 }
 const template=gunzipSync(fs.readFileSync('src/field/buck.glb.gz'))
 const j=JSON.parse(template.subarray(20,20+template.readUInt32LE(12)))
 const views=[positions,normals,uv].map(a=>Buffer.from(new Float32Array(a).buffer))
 views.push(Buffer.from(new Uint16Array(indices).buffer),image(0),image(1),image(2),Buffer.from(joints),Buffer.from(weights))
 j.extras={landmarks:[0,0,0,0,0,0,0,0],floor:0,source:'Dendropoly '+id}
 j.nodes[0].name=id
 j.accessors.forEach((a,i)=>{a.count=i===3?indices.length:positions.length/3;delete a.min;delete a.max})
 for(const key of ['min','max'])j.accessors[0][key]=[0,1,2].map(k=>Math[key](...positions.filter((_,i)=>i%3===k)))
 let n=0
 const bin=Buffer.concat(views.flatMap((buf,i)=>{
  Object.assign(j.bufferViews[i],{byteOffset:n,byteLength:buf.length})
  let pad=Buffer.alloc((4-buf.length%4)%4);n+=buf.length+pad.length;return [buf,pad]
 }))
 j.buffers[0].byteLength=n
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
 const glb=Buffer.concat([Buffer.from('glTF'),uint(2),uint(28+n+json.length),uint(json.length),Buffer.from('JSON'),json,uint(n),Buffer.from('BIN\0'),bin])
 fs.writeFileSync('src/field/'+id+'.glb.gz',gzipSync(glb,{level:9}))
}
