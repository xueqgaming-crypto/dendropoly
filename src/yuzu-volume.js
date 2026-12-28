// The same illustrated frames are closed, textured volume meshes rather
// than camera-facing planes. Unpack only needed poses and reuse GPU buffers.
const yuzuDecoded=[],yuzuPending=new Set()
function yuzuMesh(frame){
 if(yuzuDecoded[frame])return yuzuDecoded[frame]
 if(!yuzuPending.has(frame)&&typeof DecompressionStream==='function'){
  yuzuPending.add(frame)
  Promise.resolve().then(async()=>{
   const res=await fetch('/yuzu-pose/'+frame)
   if(!res.ok||!res.body)throw Error('Yuzu pose request failed')
   const buf=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   const header=new Uint32Array(buf,0,2),n=header[0],count=header[1]
   if(n<3||count<3||8+n*14+count*2!==buf.byteLength)throw Error('Invalid Yuzu pose')
   yuzuDecoded[frame]={vertices:new Uint8Array(buf,8,n*14),indices:new Uint16Array(buf,8+n*14,count)}
  }).catch(e=>console.warn('Yuzu pose fallback:',e.message))
 }
 return null
}
function yuzuVolumePass(gl,program,preview=false){
 const pr=program(`attribute vec3 position;attribute vec3 normal;attribute vec2 coord;
 uniform vec4 view;uniform float aspect;uniform vec3 anchor;uniform vec3 axes;uniform float size,foot;
 uniform vec2 tile;uniform mat3 ortho;varying vec2 uv;varying float shade;
 void main(){
  vec3 p=position*2.;p.y-=1.-foot;
  vec3 n=normalize(normal);
  // Preserve the hand-painted side palette; only light the curvature.
  shade=.81+.19*abs(n.z)+.095*max(0.,n.y)-.055*max(0.,-n.y);
  uv=(tile+coord)/4.;
  ${preview?'vec3 q=ortho*p;gl_Position=vec4(q.x,q.y-.25,q.z*.45,1.);':
  'vec3 v=anchor+size*vec3(p.x*axes.x+p.z*axes.z,p.y,p.x*axes.z-p.z*axes.x);v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);'}
 }`,`varying vec2 uv;varying float shade;uniform sampler2D skin;
 void main(){vec4 c=texture2D(skin,uv);if(c.a<.10||dot(c.rgb,vec3(1.))<.004)discard;gl_FragColor=vec4(c.rgb*shade,c.a);}`)
 const a={position:gl.getAttribLocation(pr,'position'),normal:gl.getAttribLocation(pr,'normal'),coord:gl.getAttribLocation(pr,'coord')}
 const u=Object.fromEntries(['view','aspect','anchor','axes','size','foot','tile','ortho','skin'].map(k=>[k,gl.getUniformLocation(pr,k)]))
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
  gl.useProgram(pr);gl.uniform1i(u.skin,2);gl.uniform2f(u.tile,frame%4,Math.floor(frame/4));gl.uniform1f(u.foot,catFootLine(frame))
  if(preview)gl.uniformMatrix3fv(u.ortho,false,settings.matrix)
  else{
   gl.uniform4f(u.view,sin(yaw),cos(yaw),sin(pitch),cos(pitch));gl.uniform1f(u.aspect,W/H)
   gl.uniform3fv(u.anchor,settings.anchor);gl.uniform3fv(u.axes,settings.axes);gl.uniform1f(u.size,settings.size)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i)
  gl.enableVertexAttribArray(a.position);gl.vertexAttribPointer(a.position,3,gl.SHORT,true,14,0)
  gl.enableVertexAttribArray(a.normal);gl.vertexAttribPointer(a.normal,3,gl.BYTE,true,14,6)
  gl.enableVertexAttribArray(a.coord);gl.vertexAttribPointer(a.coord,2,gl.SHORT,true,14,10)
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE)
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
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
  const k=1.62,rotate=(x,y,z)=>[k*(x*R+y*r),k*(-x*r+y*R),z]
  const matrix=new Float32Array([...rotate(c,-s*e,s*v),...rotate(0,v,e),...rotate(s,c*e,-c*v)])
  gl.viewport(0,0,450,450);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  if(!draw(frame,{matrix}))return null
  yuzuPreviewKey=key;return canvas
 }catch(e){yuzuPreviewFailed=true;console.warn('Yuzu preview fallback:',e.message);return null}
}
