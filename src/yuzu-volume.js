// The same illustrated frames are closed, textured volume meshes rather
// than camera-facing planes. Unpack only needed poses and reuse GPU buffers.
const yuzuDecoded=[],yuzuPending=new Set()
function yuzuMesh(frame){
 if(yuzuDecoded[frame])return yuzuDecoded[frame]
 if(!yuzuPending.has(frame)&&typeof DecompressionStream==='function'){
  yuzuPending.add(frame)
  Promise.resolve().then(async()=>{
   const res=await fetch('/yuzu-pose/'+frame+'?v=3')
   if(!res.ok||!res.body)throw Error('Yuzu pose request failed')
   const buf=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   const header=new Uint32Array(buf,0,2),n=header[0],count=header[1]
   if(n<3||count<3||8+n*16+count*2!==buf.byteLength)throw Error('Invalid Yuzu pose')
   yuzuDecoded[frame]={vertices:new Uint8Array(buf,8,n*16),indices:new Uint16Array(buf,8+n*16,count)}
  }).catch(e=>console.warn('Yuzu pose fallback:',e.message))
 }
 return null
}
// Pose-specific facial landmarks match the original artwork; the frontal
// markings and eyes appear only on the curved muzzle-facing surface.
const yuzuFaceParams=[
 ...Array.from({length:8},()=>[.105,.361,.397,.050]),
 [.277,.180,.218,.065],[.277,.180,.218,.065],[.213,.285,.315,.060],[.254,.316,.372,.061],
 [.242,.668,.708,.053],[.066,.643,.692,.051],[.104,.386,.418,.047],[.182,.624,.681,.055]
]
function yuzuVolumePass(gl,program,preview=false){
 const pr=program(`attribute vec3 position;attribute vec3 normal;attribute vec2 coord;attribute float wrapPaint;
 uniform vec4 view;uniform float aspect;uniform vec3 anchor;uniform vec3 axes;uniform float size,foot;
 uniform vec2 tile;uniform mat3 ortho;varying vec2 uv;varying vec3 curvedPaint,localPos,smoothNormal;
 void main(){
  vec3 p=position*2.;localPos=vec3(p.x+.5,1.-p.y,p.z);p.y-=1.-foot;
  smoothNormal=normal;
  // RGB565 stores solid wrap paint compactly without a second texture.
  curvedPaint=vec3(floor(wrapPaint/2048.)/31.,mod(floor(wrapPaint/32.),64.)/63.,mod(wrapPaint,32.)/31.);
  uv=(tile+coord)/4.;
  ${preview?'vec3 q=ortho*p;gl_Position=vec4(q.x,q.y-.36,q.z*.45,1.);':
  'vec3 v=anchor+size*vec3(p.x*axes.x+p.z*axes.z,p.y,p.x*axes.z-p.z*axes.x);v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);'}
 }`,`varying vec2 uv;varying vec3 curvedPaint,localPos,smoothNormal;uniform sampler2D skin;
 uniform vec4 face;uniform float blink,seated;
 float ellipse(vec2 p,vec2 radius){return length(p/radius);}
 vec3 frontalFace(vec3 paint,vec3 q,vec3 n){
  // The cap is softly blended into the original illustrated profile.
  // Only the head (not paws or tail) receives these symmetric markings.
  float region=(1.-smoothstep(face.x+.14,face.x+.215,q.x))*smoothstep(face.y-.075,face.y-.053,q.y)*(1.-smoothstep(face.z+.038,face.z+.070,q.y));
  float front=smoothstep(.17,.72,-n.x)*region;
  float z=abs(q.z),ey=q.y-face.y;
  vec3 orange=vec3(.91,.55,.30),cream=vec3(.95,.86,.69),ink=vec3(.255,.17,.12);
  vec3 coat=mix(paint,orange,.37);
  float muzzle=smoothstep(face.y+.008,face.z-.004,q.y)*(1.-smoothstep(.062,.102,z));
  coat=mix(coat,cream,muzzle*.94);
  // Tabby forehead markings converge naturally between the eyes.
  float bar=1.-smoothstep(.006,.011,abs(z-(.012+max(0.,-ey)*.34)));
  coat=mix(coat,vec3(.57,.32,.18),bar*(1.-smoothstep(-.017,.001,ey))*.57);
  vec2 e=vec2(z-face.w,ey+(z-face.w)*.13);
  float outline=1.-smoothstep(.84,1.07,ellipse(e,vec2(.026,.014)));
  float iris=1.-smoothstep(.80,1.04,ellipse(e,vec2(.020,.0104)));
  float pupil=1.-smoothstep(.76,1.0,ellipse(e,vec2(.0044,.0094)));
  float gleam=1.-smoothstep(.65,1.0,ellipse(e-vec2(-.006,-.004),vec2(.0042,.0035)));
  float closed=(1.-smoothstep(.0013,.0038,abs(e.y+e.x*e.x*5.)))*(1.-smoothstep(.018,.025,abs(e.x)));
  coat=mix(coat,ink,outline*(1.-blink)+closed*blink);
  coat=mix(coat,vec3(.61,.69,.29),iris*(1.-blink));
  coat=mix(coat,vec3(.135,.15,.095),pupil*(1.-blink));
  coat=mix(coat,vec3(1.,.97,.82),gleam*(1.-blink)*.86);
  // Pink nose and little split muzzle, painted continuously over the tip.
  float noseLine=(1.-smoothstep(.005,.009,z+abs(q.y-face.z)*.65))*(1.-smoothstep(.003,.008,abs(q.y-face.z)));
  coat=mix(coat,vec3(.68,.31,.30),noseLine);
  float mouth=(1.-smoothstep(.001,.003,abs(q.y-face.z-.013-z*.15)))*(1.-smoothstep(.014,.027,z));
  coat=mix(coat,ink,mouth*.76);
  return mix(paint,coat,front);
 }
 void main(){
  vec4 c=texture2D(skin,uv);vec3 n=normalize(smoothNormal);
  // Side-painted colour blends into solid skin around the curved front,
  // underside and back. No transparent fragments: a closed mesh cannot
  // develop a black or transparent seam at a silhouette or a texture edge.
  float side=smoothstep(.33,.79,abs(n.z))*smoothstep(.13,.91,c.a);
  vec3 coat=mix(curvedPaint,c.rgb,side);
  // The two seated paws have white toes on their forward-facing tips;
  // the lower chest retains a pale bib rather than a stretched side stripe.
  float forward=smoothstep(.15,.72,-n.x)*(1.-smoothstep(.33,.77,abs(n.z)));
  float toes=seated*forward*smoothstep(.865,.927,localPos.y)*(1.-smoothstep(.44,.56,localPos.x));
  float bib=seated*forward*smoothstep(.28,.37,localPos.y)*(1.-smoothstep(.59,.68,localPos.y))*(1.-smoothstep(.45,.55,localPos.x));
  coat=mix(coat,vec3(.94,.86,.72),max(toes*.92,bib*.62));
  coat=frontalFace(coat,localPos,n);
  float light=.87+.13*abs(n.z)+.105*max(0.,n.y)-.075*max(0.,-n.y);
  gl_FragColor=vec4(coat*light,1.);
 }`)
 const a={position:gl.getAttribLocation(pr,'position'),normal:gl.getAttribLocation(pr,'normal'),coord:gl.getAttribLocation(pr,'coord'),wrapPaint:gl.getAttribLocation(pr,'wrapPaint')}
 const u=Object.fromEntries(['view','aspect','anchor','axes','size','foot','tile','ortho','skin','face','blink','seated'].map(k=>[k,gl.getUniformLocation(pr,k)]))
 const tex=gl.createTexture(),buffers=[]
 const inst=gl.getExtension('ANGLE_instanced_arrays'),vao=gl.getExtension('OES_vertex_array_object'),maxAttrs=gl.getParameter(gl.MAX_VERTEX_ATTRIBS)
 let ready=false,failed=false
 return (frame,settings)=>{
  const mesh=yuzuMesh(frame)
  if(!mesh||failed||!catImage.complete||!catImage.naturalWidth)return false
  gl.activeTexture(gl.TEXTURE2)
  const previousTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,tex)
  if(!ready)try{uploadYuzuAtlas(gl,tex);ready=true}catch(e){failed=true;console.warn('Yuzu volume texture fallback:',e.message);gl.bindTexture(gl.TEXTURE_2D,previousTexture);gl.activeTexture(gl.TEXTURE0);return false}
  vao?.bindVertexArrayOES(null)
  for(let i=0;i<maxAttrs;i++){gl.disableVertexAttribArray(i);inst?.vertexAttribDivisorANGLE(i,0)}
  let b=buffers[frame]
  if(!b){
   b=buffers[frame]={v:gl.createBuffer(),i:gl.createBuffer(),count:mesh.indices.length}
   gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
  }
  gl.useProgram(pr);gl.uniform1i(u.skin,2);gl.uniform2f(u.tile,frame%4,Math.floor(frame/4));gl.uniform1f(u.foot,catFootLine(frame));gl.uniform4fv(u.face,yuzuFaceParams[frame]);gl.uniform1f(u.blink,[9,11,12,15].includes(frame)?1:0);gl.uniform1f(u.seated,[8,9,10].includes(frame)?1:0)
  if(preview)gl.uniformMatrix3fv(u.ortho,false,settings.matrix)
  else{
   gl.uniform4f(u.view,sin(yaw),cos(yaw),sin(pitch),cos(pitch));gl.uniform1f(u.aspect,W/H)
   gl.uniform3fv(u.anchor,settings.anchor);gl.uniform3fv(u.axes,settings.axes);gl.uniform1f(u.size,settings.size)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i)
  gl.enableVertexAttribArray(a.position);gl.vertexAttribPointer(a.position,3,gl.SHORT,true,16,0)
  gl.enableVertexAttribArray(a.normal);gl.vertexAttribPointer(a.normal,3,gl.BYTE,true,16,6)
  gl.enableVertexAttribArray(a.coord);gl.vertexAttribPointer(a.coord,2,gl.SHORT,true,16,10)
  gl.enableVertexAttribArray(a.wrapPaint);gl.vertexAttribPointer(a.wrapPaint,1,gl.UNSIGNED_SHORT,false,16,14)
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE)
  gl.disable(gl.BLEND)
  gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0)
  gl.disable(gl.BLEND);gl.depthFunc(gl.LESS)
  for(let i of Object.values(a))if(i!==0)gl.disableVertexAttribArray(i)
  gl.bindTexture(gl.TEXTURE_2D,previousTexture);gl.activeTexture(gl.TEXTURE0)
  return true
 }
}
let yuzuPreview=null,yuzuPreviewFailed=false,yuzuPreviewKey=''
// A small transparent render target shared by overhead view and field guide.
// Map bounds and contact point are identical to the previous painted tile.
function yuzuVolumeTile(frame,turn,elevation,roll=0){
 if(yuzuPreviewFailed||!yuzuMesh(frame)||!catImage.naturalWidth)return null
 try{
  if(!yuzuPreview){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=450
   const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,depth:true})
   if(!gl)throw Error('WebGL unavailable')
   function program(v,f){
    const p=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'precision highp float;'+f]]){
     const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
     gl.attachShader(p,s)
    }
    gl.bindAttribLocation(p,0,'position');gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
   }
   yuzuPreview={canvas,gl,draw:yuzuVolumePass(gl,program,true)}
   canvas.addEventListener('webglcontextlost',()=>{yuzuPreviewFailed=true})
  }
  const {canvas,gl,draw}=yuzuPreview
  // Quantization avoids redundant redraws while keeping rotations smooth.
  turn=Math.round(turn*32)/32;elevation=Math.round(elevation*32)/32;roll=Math.round(roll*32)/32
  const key=[frame,turn,elevation,roll].join(':')
  if(key===yuzuPreviewKey)return canvas
  const s=Math.sin(turn),c=Math.cos(turn),e=Math.sin(elevation),v=Math.cos(elevation),R=Math.cos(roll),r=Math.sin(roll)
  const k=1.34,rotate=(x,y,z)=>[k*(x*R+y*r),k*(-x*r+y*R),z]
  const matrix=new Float32Array([...rotate(c,-s*e,s*v),...rotate(0,v,e),...rotate(s,c*e,-c*v)])
  gl.viewport(0,0,450,450);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  if(!draw(frame,{matrix}))return null
  yuzuPreviewKey=key;return canvas
 }catch(e){yuzuPreviewFailed=true;console.warn('Yuzu preview fallback:',e.message);return null}
}
