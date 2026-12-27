// Close-range models share the valley context, projection and depth buffer.
// The offline packer defines the GLB layout. All transforms use +X forward.
function fieldSpecies(a){
 if(a.type==='deer'){
  const rows=familyRows(a.a)
  return rows===doeRows?'doe':rows===fawnRows?'fawn':'buck'
 }
 if(a.type==='bear'&&!a.a.wild&&a.a.ordinal%5===4)return 'cub'
 return a.type
}
let surfaceField
const fieldScale={bee:2.2,worm:1.65,flea:1.75,worker:1,soldier:1,buck:1.77,doe:1.64,fawn:1.7,cougar:1.92,bear:1.74,cub:1.8,rabbit:1.75,heron:2.1,fish:2,bird:1.69}
function fieldRenderer(gl){
 const pr=gl.createProgram()
 function compile(kind,code){
  let shader=gl.createShader(kind)
  gl.shaderSource(shader,code);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(pr,shader);gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`
 attribute vec3 point,normal;
 attribute vec2 coord;
 attribute vec4 joints,weights;
 uniform mat4 bones[15];
 uniform vec4 origin,view,actor,lens;
 uniform vec2 roll;
 varying vec2 uv;
 varying vec3 N,V;
 varying float depth;
 void main(){
  mat4 skin=bones[int(joints.x)]*weights.x+bones[int(joints.y)]*weights.y+
            bones[int(joints.z)]*weights.z+bones[int(joints.w)]*weights.w;
  vec3 p=(skin*vec4(point.zyx-vec3(0.,actor.z,0.),1.)).xyz;
  N=(skin*vec4(normal.zyx,0.)).xyz;
  mat2 rot=mat2(actor.x,actor.y,-actor.y,actor.x);
  p.xz=rot*p.xz;N.xz=rot*N.xz;
  vec3 v=p*origin.w+origin.xyz;V=v;uv=coord;
  v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
  if(lens.z>0.){
   vec2 pos=vec2(v.x,v.y*view.w-v.z*view.z);
   pos=mat2(roll.y,-roll.x,roll.x,roll.y)*pos;
   gl_Position=vec4(lens.xy+pos*lens.zw,-(v.z*view.w+v.y*view.z)*.012,1.);
   depth=0.;V=-vec3(view.x*view.w,view.z,view.y*view.w);
   return;
  }
  v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
  depth=v.z;
  gl_Position=vec4(v.x*1.32,v.y*actor.w*1.32,v.z*1.001-.012,v.z);
 }`)
 const derivatives=gl.getExtension('OES_standard_derivatives')
 compile(gl.FRAGMENT_SHADER,(derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`
 precision highp float;
 uniform sampler2D albedo,roughness,bump;
 uniform vec3 coat;
 uniform float rain;
 varying vec2 uv;
 varying vec3 N,V;
 varying float depth;
 void main(){
  vec3 n=normalize(N);
  ${derivatives?`
  vec3 dp=dFdx(V),dq=dFdy(V);
  vec2 a=dFdx(uv),b=dFdy(uv);
  vec3 r=cross(dq,n),s=cross(n,dp);
  vec3 t=r*a.x+s*b.x,bt=r*a.y+s*b.y;
  vec3 detail=texture2D(bump,uv).xyz*2.-1.;
  n=normalize(n+.53*(detail.x*t+detail.y*bt)*inversesqrt(max(1.e-16,max(dot(t,t),dot(bt,bt)))));
  `:''}
  vec3 light=normalize(vec3(-.48,.56,.78)),eye=-normalize(V);
  vec3 c=texture2D(albedo,uv).rgb*coat;
  float rough=texture2D(roughness,uv).g;
  float diffuse=max(0.,dot(n,light));
  float spec=pow(max(0.,dot(n,normalize(light+eye))),mix(64.,6.,rough));
  c*=.71+.13*n.y+.48*diffuse;
  c+=vec3(.98,.93,.82)*(.28*(1.-rough)*spec+.075*pow(1.-abs(clamp(dot(n,eye),-1.,1.)),3.));
  c*=1.-rain*.23;
  gl_FragColor=vec4(mix(c,vec3(.54,.64,.6),1.-exp(-.013*depth*depth)),1.);
 }`)
 const attrs=['point','normal','coord','joints','weights']
 attrs.forEach((name,i)=>gl.bindAttribLocation(pr,i,name));gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 const u={}
 for(const name of ['bones[0]','lens','roll','view','actor','origin','coat','rain','albedo','roughness','bump'])u[name]=gl.getUniformLocation(pr,name)
 const cache=new Map(),pending=new Set(),retry=new Map()
 let draws=0,frameId=0
 async function load(id){
  pending.add(id)
  try{
   const res=await fetch('/field/'+id+'.glb')
   if(!res.ok)throw Error('Missing '+id)
   const data=await res.arrayBuffer(),header=new DataView(data),end=20+header.getUint32(12,true)
   if(header.getUint32(0,true)!==0x46546c67||end>data.byteLength)throw Error('Invalid GLB')
   const file=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,end-20)))
   function bytes(index){
    const view=file.bufferViews[index]
    return new Uint8Array(data,end+8+view.byteOffset,view.byteLength)
   }
   const maps=await Promise.all(file.images.map(image=>createImageBitmap(new Blob([bytes(image.bufferView)],{type:image.mimeType}))))
   const buffers=[0,1,2,7,8,3].map((index,i)=>{
    const buffer=gl.createBuffer(),target=i===5?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER
    gl.bindBuffer(target,buffer);gl.bufferData(target,bytes(index),gl.STATIC_DRAW)
    return buffer
   })
   gl.activeTexture(gl.TEXTURE5)
   const textures=maps.map(bitmap=>{
    const tex=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bitmap)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    bitmap.close();return tex
   })
   cache.set(id,{last:frameId,buffers,textures,count:file.accessors[3].count,...file.extras})
  }catch(e){retry.set(id,performance.now()+60000);console.warn('Field model',id,e.message)}
  finally{pending.delete(id);gl.activeTexture(gl.TEXTURE0)}
 }
 const palette=new Float32Array(15*16)
 return {
  begin(){
   draws=0
   if(++frameId%120===0)for(const [id,mesh] of cache){
    if(frameId-mesh.last<600)continue
    for(const buffer of mesh.buffers)gl.deleteBuffer(buffer)
    for(const texture of mesh.textures)gl.deleteTexture(texture)
    cache.delete(id)
   }
  },
  draw(a,time,mode=0,spin=0,tilt=0){
   const book=mode===2,map=mode===1
   if(map&&a.r<25)return false
   if(a.r<(a.type==='flea'||a.type==='worm'?6:map?22:26)||!a.a||draws>=(book?1:canvasResolution<.8?2:4)||a.type==='heron'&&a.sprite?.row===4)return false
   const id=fieldSpecies(a)
   if(!Object.hasOwn(fieldScale,id))return false
   const mesh=cache.get(id)
   if(!mesh){
    if(pending.size<2&&!pending.has(id)&&!(retry.get(id)>performance.now()))load(id)
    return false
   }
   mesh.last=frameId
   const size=book?1:map?a.size*({bear:1.5,cub:1.5,worker:1,soldier:1,cougar:1.67,heron:1.52,bird:1.32,bee:1.12,fish:1.31,worm:1.8,flea:1.38,rabbit:1.13}[id]||1.5):fieldScale[id]*a.size
   if(size<.0001)return false
   const c=cos(a.heading),s=sin(a.heading)
   fieldPosePalette(palette,a,id,mesh.landmarks,size,time,c,s)
   gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
   if(!draws++){
    const turn=book?spin:map?angle:yaw,vertical=book?tilt:map?mapTilt:pitch
    gl.uniform4f(u.view,sin(turn),cos(turn),sin(vertical),cos(vertical))
    gl.uniform2f(u.roll,map?sin(mapRoll):0,map?cos(mapRoll):1)
    if(book)gl.uniform4f(u.lens,0,0,.87*gl.canvas.height/gl.canvas.width,.87)
    else if(map)gl.uniform4f(u.lens,interiorRoom||W<=740?0:-245/W,interiorRoom?.02:W>740?0:.26,2*scale()/W,2*scale()/H)
    else gl.uniform4f(u.lens,0,0,0,0)
    gl.uniform1f(u.rain,front?1:0)
    gl.uniform1i(u.albedo,5);gl.uniform1i(u.roughness,6);gl.uniform1i(u.bump,7)
   }
   gl.uniformMatrix4fv(u['bones[0]'],false,palette)
   gl.uniform4f(u.actor,c,s,mesh.floor,W/H)
   if(book)gl.uniform4f(u.origin,0,-({buck:.94,doe:.94,fawn:.91,bear:.73,cub:.75,cougar:.53,heron:.94,rabbit:.9,worker:.41,soldier:.41,worm:.08,bee:.37}[id]||0),0,1)
   else if(map)gl.uniform4f(u.origin,a.x-cx,a.y,a.z-cz,size)
   else gl.uniform4f(u.origin,a.x-pos[0],a.y-cameraY,a.z-pos[2],size)
   if(id==='cub')gl.uniform3f(u.coat,.41,.50,.59)
   else if(id==='soldier')gl.uniform3f(u.coat,1.08,.69,.39)
   else if(id==='fish'||id==='flea')gl.uniform3f(u.coat,.68,.92,1.02)
   else if(id==='heron')gl.uniform3f(u.coat,.83,.94,1.09)
   else gl.uniform3f(u.coat,1,1,1)
   for(let i=0;i<3;i++){gl.activeTexture(gl.TEXTURE5+i);gl.bindTexture(gl.TEXTURE_2D,mesh.textures[i])}
   gl.activeTexture(gl.TEXTURE0)
   for(let i=0;i<5;i++){
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffers[i]);gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,i<2?3:i===2?2:4,i<3?gl.FLOAT:gl.UNSIGNED_BYTE,i===4,0,0)
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.buffers[5])
   gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)
   gl.disableVertexAttribArray(4)
   return true
  }
 }
}

// Pivot rotations in model space. A translated pivot lets a child follow its parent.
function fieldBone(out,i,x,y,angle,dx=0,dy=0,dz=0,roll=0){
 let m=i*16,c=cos(angle),s=sin(angle),u=cos(roll),v=sin(roll)
 out[m]=c;out[m+1]=s;out[m+2]=0;out[m+3]=0
 out[m+4]=-s*u;out[m+5]=c*u;out[m+6]=v;out[m+7]=0
 out[m+8]=s*v;out[m+9]=-c*v;out[m+10]=u;out[m+11]=0
 out[m+12]=x+dx-c*x+s*u*y;out[m+13]=y+dy-s*x-c*u*y
 out[m+14]=dz-v*y;out[m+15]=1
}
function fieldPosePalette(out,a,id,marks,size,time,c,s){
 const [fore,hind,hip,knee,neck,throat,tail,width]=marks
 const t=time*.001+a.seed*1.73,move=a.moving,phase=a.gait
 const fish=id==='fish',bird=id==='bird',wader=id==='heron',rabbit=id==='rabbit'
 if(id==='worm'){
  for(let i=0;i<13;i++){
   const wave=phase*1.5-i*.66
   fieldBone(out,i,i/6-1,0,0,.061*sin(wave),.022*(1+cos(wave)),.108*sin(wave*.81))
  }
  return
 }
 if(id==='worker'||id==='soldier'||id==='bee'||id==='flea'){
  const center=id==='bee'?-.38:id==='flea'?-.5:0
  for(let i=0;i<15;i++)fieldBone(out,i,0,0,0,0,center)
  if(id==='worker'||id==='soldier'){
   for(let j=0;j<6;j++){
    const beat=phase+Math.PI*((j%2)+(j>>1))
    fieldBone(out,j+1,0,0,0,.068*sin(beat),.052*Math.max(0,cos(beat)))
   }
  }else for(let i=0;i<2;i++){
   const bee=id==='bee'
   fieldBone(out,13+i,.17,.66,0,0,center,0,(i?1:-1)*(bee?-.57+.8*sin(t*58):.42*sin(t*16)))
  }
  return
 }
 const body=fish?-.50:bird?-.87:.009*sin(t*2.6)+.014*move*cos(phase*2)
 const slope=fish||bird?0:a.slope
 fieldBone(out,0,0,0,slope,0,body)
 const feeding=a.sprite?.row===3&&!fish&&!bird
 const state=a.a.articulation??={feet:[],bend:0,at:time}
 const dt=clamp((time-state.at)*.001,0,.15)
 state.at=time
 state.bend+=((feeding?1:0)-state.bend)*(1-Math.exp(-dt*5))
 const dip=wader?-.54*state.bend*(.5+.5*sin(t*3)):(rabbit?-.24:-.62)*state.bend
 const nod=dip+.033*sin(t*1.9)+.045*move*cos(phase*2)
 const nx=neck*cos(slope)-throat*sin(slope)-neck,ny=neck*sin(slope)+throat*cos(slope)-throat+body
 fieldBone(out,9,neck,throat,slope+nod,nx,ny)
 for(let j=0;j<2;j++){
  const twitch=Math.max(0,sin(t*2.2+j*4)-.88)*1.5*sin(t*21)
  fieldBone(out,10+j,neck,throat,slope+nod+twitch,nx,ny)
 }
 fieldBone(out,12,tail,0,slope,0,body,fish?.22*sin(t*6+phase):.068*sin(t*3.3+phase))
 for(let j=0;j<2;j++)fieldBone(out,13+j,0,.86,0,0,body,0,(j?1:-1)*(.52+.69*sin(t*29)))
 if(!hip)return
 // Solve two segments per leg. Retain the world-space contact until toe-off.
 for(let j=0;j<(wader?2:4);j++){
  const rear=j>1,x=rear?hind:fore,z=width*(j%2?1:-1)
  const pair=rabbit?(rear?.22:0):((j===1||j===2)?.5:0)+(rear?.12:0)
  const f=(phase/tau+pair)%1,stance=move>.8?.47:.64
  const reach=(wader?.16:rabbit?.10:id==='cougar'?.17:.135)*move
  const swing=clamp((f-stance)/(1-stance),0,1)
  let target=x+reach*(f<stance?1-2*f/stance:-cos(Math.PI*swing))
  let wx=a.x+size*(c*target-s*z),wz=a.z+size*(s*target+c*z)
  const foot=state.feet[j]??={}
  if(f<stance&&move>.025&&dt>0){
   if(!foot.lock||Math.hypot(wx-foot.x,wz-foot.z)>size*.24){
    foot.x=wx;foot.z=wz;foot.lock=true
   }
   wx=foot.x;wz=foot.z
  }else foot.lock=false
  target=((wx-a.x)*c+(wz-a.z)*s)/size
  const lateral=((wz-a.z)*c-(wx-a.x)*s)/size-z
  const ground=a.inspection?0:wader?-.055:clamp((surfaceY(wx,wz,P.k)-a.y+(a.sprite?.lift||0))/size,-.28,.28)
  const lift=(wader?.18:.115)*move*sin(Math.PI*swing)
  const rootX=x*cos(slope)-hip*sin(slope),rootY=hip*cos(slope)+x*sin(slope)+body
  const dx=target-rootX,dy=ground+lift-rootY
  const upper=hip-knee,lower=knee,d=clamp(Math.hypot(dx,dy),Math.abs(upper-lower)+.001,hip)
  const theta=Math.atan2(dx,-dy)+(rear||wader?-1:1)*Math.acos(clamp((d*d+upper*upper-lower*lower)/(2*d*upper),-1,1))
  const jointX=rootX+upper*sin(theta),jointY=rootY-upper*cos(theta)
  const lowerAngle=Math.atan2(target-jointX,jointY-ground-lift)
  fieldBone(out,1+2*j,x,hip,theta,rootX-x,rootY-hip,lateral*.35)
  fieldBone(out,2+2*j,x,knee,lowerAngle,jointX-x,jointY-knee,lateral)
 }
}
