// Perspective renderer. Positive camera Z faces forward, as in project().
const valley=document.createElement('canvas')
cache.before(valley);valley.style.pointerEvents='none';valley.hidden=true
let renderer,failedGL=false,worldRevision=0,cameraY=0,stepPhase=0
function makeValley(){
 const gl=valley.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'})
 if(!gl)throw Error('No WebGL context')
 const normals=gl.getExtension('OES_standard_derivatives')
 const shader=(kind,src)=>{
 let o=gl.createShader(kind);gl.shaderSource(o,src);gl.compileShader(o)
 if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o))
 return o}
 function program(v,f){
 let p=gl.createProgram()
 gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,(normals?'#extension GL_OES_standard_derivatives : enable\n':'')+'precision highp float;\n'+f))
 gl.bindAttribLocation(p,0,'position');gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return p}
 const air=program(`attribute vec2 position;
 varying vec2 uv;
 void main(){uv=position;gl_Position=vec4(position,1.,1.);}`,`
 varying vec2 uv;
 uniform vec4 view;
 uniform vec3 daylight;uniform float storm;
 uniform float aspect,clock;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float cloud(vec2 p){return noise(p)*.55+noise(p*2.1)*.25+noise(p*4.5)*.13+noise(p*9.)*.07;}
 void main(){
 vec3 r=normalize(vec3(uv.x,uv.y/aspect,1.32));
 r.yz=mat2(view.w,-view.z,view.z,view.w)*r.yz;
 r.xz=mat2(view.y,-view.x,view.x,view.y)*r.xz;
 float sun=max(dot(r,daylight),0.);
 vec3 haze=vec3(.99,.93,.77);
 vec3 sky=mix(haze,vec3(.22,.46,.59),smoothstep(-.1,.62,r.y));
 sky+=vec3(1.,.74,.37)*(.43*pow(sun,12.)+.7*pow(sun,210.)+smoothstep(.9994,.99965,sun));
 if(r.y>.01){
 vec2 p=r.xz/(r.y+.13)*1.46+vec2(clock*.009,2.);
 float a=cloud(p),b=cloud(p+.06);
 vec3 c=mix(vec3(.66,.79,.87),vec3(1.,.995,.91),.56+clamp(4.*(a-b),-.5,.5));
 sky=mix(sky,c,smoothstep(.47,.62,a)*smoothstep(.01,.18,r.y));}
 for(int j=0;j<3;j++){
 float i=float(j);
 float ridge=.08+.19*cloud(r.xz*5.+i*7.)-.052*i+.025*noise(r.xz*44.);
 vec3 col=mix(vec3(.61,.76,.81),vec3(.22,.50,.53),i*.39);
 if(r.y<ridge)sky=mix(col,haze,.37*smoothstep(0.,.2,ridge-r.y));
 }
 gl_FragColor=vec4(mix(sky,sky*vec3(.49,.57,.68),storm),1.);
 }`)
 const space=`vec3 lightSpace(vec3 p){
 return vec3(dot(p,vec3(.8525,0.,.5226)),dot(p,vec3(.272,-.854,-.444)),dot(p,vec3(.446,-.52,-.727))*.42)/3.25;
 }`
 const caster=program(`attribute vec3 position;uniform vec3 origin;varying vec3 casterPoint;`+space+`
 void main(){casterPoint=position;gl_Position=vec4(lightSpace(position-origin),1.);}`,`
 varying vec3 casterPoint;uniform vec4 front;
 void main(){
 if(front.w>0.&&all(lessThan(abs(casterPoint.xz-front.xy),vec2(.49)))&&casterPoint.y>front.z)discard;
 float d=gl_FragCoord.z*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}`)
 let shadowFrame=gl.createFramebuffer(),sunTexture=gl.createTexture(),sunDepth=gl.createRenderbuffer()
 let shadowKey='',shadowSize=0,center=[0,0,0]
 const maxShadow=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 function resizeShadow(size){
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFrame)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,sunTexture)
  // WebGL 1 requires edge clamping on non-power-of-two shadow maps.
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.bindRenderbuffer(gl.RENDERBUFFER,sunDepth)
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sunTexture,0)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,sunDepth)
  gl.activeTexture(gl.TEXTURE0)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow framebuffer unavailable')
  shadowSize=size;shadowKey=''
 }
 function sunlight(cut){
 const size=Math.min(maxShadow,graphicsMode==='Low'?768:graphicsMode==='Medium'?1024:graphicsMode==='Ultra'?2048:1536)
 if(size!==shadowSize)resizeShadow(size)
 let id=geometryRevision+':'+revision+':'+Math.round(pos[0])+':'+Math.round(pos[2])+':'+(cut?.site&&cut.site!=='tree'?Math.floor(cut.f*8):-1)+':'+(cut?.site?cut.i:'')
 if(id===shadowKey)return
 shadowKey=id;center=[Math.round(pos[0]),pos[1],Math.round(pos[2])]
 gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFrame);gl.viewport(0,0,shadowSize,shadowSize)
 gl.enable(gl.DEPTH_TEST);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.useProgram(caster);gl.uniform3fv(gl.getUniformLocation(caster,'origin'),center)
 gl.uniform4f(gl.getUniformLocation(caster,'front'),cut?.x||0,cut?.z||0,cut?.site?cut.ground+Math.max(0,cut.limit):0,cut?.site&&cut.site!=='tree'?1:0)
 gl.enableVertexAttribArray(0)
 for(let j=1;j<=3;j++)gl.disableVertexAttribArray(j)
 for(let [buf,size] of [[buffer,count],[buildings,blockCount]]){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);gl.drawArrays(gl.TRIANGLES,0,size)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,valley.width,valley.height)
 }
 const inst=gl.getExtension("ANGLE_instanced_arrays")
 const land=program(`attribute vec3 position,color;
 attribute vec2 tex;
 attribute float mat;
 uniform vec3 eye;
 uniform float aspect,clock,gust;
 uniform vec4 paws[10];
 uniform vec3 yuzuContact;
 uniform vec4 view;
 varying vec2 uv;
 varying vec3 tint,world;
 varying float depth,kind;
 varying vec3 original;
 void main(){
 original=position;
 if(${inst?"mat==2.":"false"})original.y+=tex.y*color.x/.7;
 vec3 v=original-eye;
 float dent=0.;
 if(dot(v.xz,v.xz)<36.&&(mat<.5||abs(mat-3.)<.5||abs(mat-2.)<.5)){
 for(int j=0;j<10;j++){
 vec2 delta=position.xz-paws[j].xy;
 dent=max(dent,paws[j].z*(1.-smoothstep(.001,.035,dot(delta,delta))));
 }
 v.y-=.016*dent;
 }
 if(mat>2.5&&mat<3.5&&dot(v.xz,v.xz)<16.)v.x+=tex.y*(.003+.008*gust)*(sin(clock*2.+position.z*4.+position.x*2.)+.25*cos(clock*4.+position.z));
 if(mat>1.5&&mat<2.5){v.x+=view.y*tex.x*color.x;v.z-=view.x*tex.x*color.x;v.x+=(.015+.044*gust)*tex.y*sin(clock+position.z*5.);vec2 away=position.xz-yuzuContact.xy;float dist=length(away);float push=(1.-smoothstep(.28,1.3,dist))*yuzuContact.z;v.xz+=away/max(.12,dist)*push*tex.y*tex.y*.55;v.y-=push*tex.y*.19;}
 world=v+eye;
 v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
 v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
 depth=v.z;uv=tex;tint=mat<.5?mix(color,vec3(.244,.128,.058),dent):color;kind=mat;
 gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);
 }`,`
 uniform vec3 catShade;uniform vec2 catAxis;
 varying vec2 uv;
 varying vec3 tint,world;
 varying float depth,kind;
 varying vec3 original;
 uniform vec4 cutting;
 uniform vec3 cutBounds;uniform vec2 dismantle;
 uniform vec4 forming;
 uniform vec3 formBounds;
 uniform float clock;
 uniform vec3 eye;
 uniform sampler2D foliage;
 `+space+`
  uniform sampler2D grain,letters,shadeMap;
 uniform vec3 origin;
 uniform float storm,autumn,snow,shadowStep;
 vec3 sunDir=normalize(vec3(-.48,.56,.783));
 float shadow(vec3 n){
 vec3 p=lightSpace(world-origin)*.5+.5;
 float fade=smoothstep(.415,.49,max(abs(p.x-.5),abs(p.y-.5)));
 if(fade>=1.)return 1.;
 float a=0.;
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
 vec2 d=texture2D(shadeMap,p.xy+vec2(float(i),float(j))*.52*shadowStep).rg;
 a+=step(p.z-.00018-.00048*(1.-abs(dot(n,sunDir))),d.x+d.y/255.);
 }
 return mix(.43+.57*a/4.,1.,fade);
 }
 float mottling(vec2 q){return texture2D(grain,q).r-.5;}
 vec3 finish(vec3 c,vec2 q,float m,vec3 n,vec3 ray){
 vec3 noise=texture2D(grain,q*3.4).rgb-.5;
 float fine=mottling(q*14.);
 float age=.96+.33*noise.r+.14*fine+.12*noise.g;
 if(m>19.5){
 float id=floor(m+.5)-20.;
 return texture2D(letters,(vec2(mod(id,2.),floor(id/2.))+.016+.968*vec2(uv.x,1.-uv.y))/vec2(2.,8.)).rgb*age;
 }
 if(m==11.||m==5.){
 vec2 w=q*vec2(1.4,18.);
 float fib=mottling(w+noise.r*.11);
 float plank=fract(q.y*46.);
 c*=.92+.48*fib+.09*sin(94.*fib+q.y*650.)+.16*noise.b;
 c+=vec3(.048,.024,.009)*mottling(q*vec2(.6,8.));
 c*=mix(.53,1.,smoothstep(.0,.085,plank));
 }else if(m==12.||m==6.||m==8.){
 vec2 r=q*(m==6.?vec2(24.,52.):vec2(48.,112.))+.056*noise.gb;
 r.x+=mod(floor(r.y),2.)*.5;
 vec2 f=fract(r);float joint=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));
 c*=1.+mottling(floor(r)*.127)*.85+.28*fine;
 c=mix(vec3(.63,.566,.465)*(.74+noise.r),c,smoothstep(.037,.103,joint));
 }else if(m==13.){
 vec3 ref=reflect(ray,normalize(n+noise*.013));
 float glint=pow(max(dot(ref,sunDir),0.),86.);
 float fres=pow(1.-abs(dot(ray,n)),3.);
 vec3 sky=mix(vec3(.11,.17,.16),vec3(.69,.81,.85),smoothstep(-.08,.15,ref.y+.09*noise.r));
 float blind=smoothstep(.08,.2,fract((world.y-ray.y*.009)*111.));
 c=mix(c+vec3(.68,.36,.118)*(.16+.42*blind),sky,.53+.43*fres)+glint;
 }else if(m==14.||m==7.){
 vec3 r=reflect(ray,normalize(n+noise*.058));
 c+=vec3(1.,.79,.49)*pow(max(dot(r,sunDir),0.),42.)*.88+.13*max(r.y,0.);
 c*=1.+noise.r*.43+fine*.25;
 }else if(m==15.||m==10.)return vec3(1.4,1.06,.52);
 else {c*=1.+fine*.42+noise.r*.29;float fleck=smoothstep(.22,.43,noise.g+fine*.45);c+=vec3(.045,.035,.022)*fleck;}
 return c*age;
 }

 void main(){
 vec3 c=tint;
 vec3 ray=normalize(world-eye);
 vec3 n=${normals?'normalize(cross(dFdx(world),dFdy(world)))':'vec3(0.,1.,0.)'};
 if(dot(n,ray)>0.)n=-n;
 float m=floor(kind+.5);
 if(kind>.5&&kind<1.5){
 vec2 q=world.xz;
 float ripple=sin(q.y*116.+sin(q.x*35.+clock*2.)+clock*2.4)*.5+.5*sin(q.y*54.-clock*2.+q.x*9.);
 vec3 dir=ray;
 float edge=pow(1.-abs(dir.y),4.);
 float shoal=mottling(q*.23+vec2(ripple*.03,0.));
 vec3 lagoon=mix(vec3(.036,.23,.29),vec3(.10,.46,.40),.5+shoal);
 c=mix(lagoon,vec3(.68,.83,.81),clamp(edge+.10*ripple,0.,1.));
 vec3 ref=reflect(dir,normalize(vec3(.07*ripple,1.,.095*sin(q.y*48.+clock))));
 c+=vec3(.98,.84,.53)*pow(max(0.,dot(ref,normalize(vec3(-.48,.4,.79)))),120.);
 c+=vec3(.32)*smoothstep(.88,1.,ripple);
 }else if(kind>1.5&&kind<2.5){
 // Interpolated integer IDs can land just below a row boundary.
 // Round before modulo so one crown cannot sample a different row.
 float crown=floor(tint.y+.5);
 vec4 pixel=texture2D(foliage,(clamp(vec2(uv.x+.5,1.-uv.y),vec2(.006),vec2(.994))+vec2(mod(crown,4.),floor(crown/4.)))/vec2(4.,3.));
 if(pixel.a<.45||depth<.14)discard;
 c=pixel.rgb*(.72+.42*uv.y)*tint.z+vec3(.065,.047,.013)*uv.y;
 if(crown>=5.)c=mix(c,c*vec3(1.72,.78,.37),autumn);
 c=mix(c,vec3(.88,.92,.94),snow*smoothstep(.17,.7,uv.y)*.77);
 c*=.94+.14*mottling(world.xz*11.+uv*2.);
 }else if(kind>3.5){
 vec3 axis=abs(n);
 vec2 q=axis.y>.75?world.xz:(axis.z>axis.x?world.xy:world.zy);
 c=depth>4.25&&m<19.5?c:finish(c,q,m,n,ray);
 if(m<=10.){
 vec2 e=min(uv,1.-uv);
 c*=.73+.27*smoothstep(0.,.043,min(e.x,e.y));}
 }else if(kind<.5){
 vec2 p=world.xz;
 vec3 grit=texture2D(grain,p*2.4).rgb-.5;
 float soil=mottling(p*.51);
 // World-anchored soil, meadow and rock microstructure; no extra texture assets.
 float green=smoothstep(.015,.16,c.g-c.r*.82)*(1.-smoothstep(.54,.78,c.b));
 float patch=mottling(p*.87),fine=mottling(p*18.);
 float nearDetail=1.-smoothstep(2.5,7.5,depth);
 float blades=mottling(p*vec2(31.,13.));
 float pebble=smoothstep(.25,.43,grit.b+fine*.48);
 vec3 dirt=c*(.91+.34*soil+.32*grit.r+.18*fine)+vec3(.055,.027,.009)*patch;
 float meadow=mottling(p*.31+vec2(.17,.63));
 vec3 grass=c*(.94+.40*patch+.29*grit.g+.28*meadow)+vec3(-.025,.034,-.014)*soil;
 grass+=vec3(.085,-.012,-.045)*smoothstep(.06,.37,meadow)-vec3(.035,.012,-.018)*smoothstep(.06,.37,-meadow);
 grass*=1.+nearDetail*(.24*blades+.20*fine);
 dirt=mix(dirt,dirt*1.24+vec3(.035,.025,.012),pebble*.55*nearDetail);
 c=mix(dirt,grass,green);
 float frost=max(snow,smoothstep(1.68,2.52,world.y+.29*soil));
 c=mix(c,vec3(.84,.89,.91)+fine*.13,frost*smoothstep(.28,.81,n.y));
 n=normalize(n+vec3(grit.r,fine*.22,grit.g)*(.12+.20*nearDetail));
 }
 if(m!=10.&&m!=15.){
 float direct=m==2.?.7:max(0.,dot(n,sunDir));
 float visibility=depth>4.5||m==2.||m==3.?1.:shadow(n);
 float sun=direct*visibility*(1.-storm*.83);
 vec3 fill=mix(vec3(.49,.54,.61),vec3(.68,.74,.81),n.y*.5+.5);
 c*=fill*(.68+.32*visibility)+vec3(.76,.61,.399)*sun;
 c=mix(c,c*vec3(.64,.73,.84),storm);
 if(m==13.)c+=vec3(.21,.094,.023);
 }
 if(m<.5){
  vec2 q=world.xz-catShade.xy;
  if(catShade.z>0.&&dot(q,q)<4.){
   vec2 local=vec2(dot(q,catAxis),dot(q,vec2(-catAxis.y,catAxis.x)));
   vec2 feet=abs(local)-vec2(.32,.076);
   float contact=exp(-dot(feet,feet)*165.);
   float shade=exp(-dot(local*vec2(7.,23.),local));
   c*=1.-.38*shade-.35*contact;
  }
 }
 // Dissolve real material fragments outward from the laser contact; the ground is scorched, never made transparent.
 if(cutting.w>0.&&all(greaterThanEqual(original.xz,cutBounds.xy))&&all(lessThan(original.xz,cutBounds.xy+vec2(1.)))){
 if(m==0.)c=mix(c,vec3(.48,.34,.21),cutting.w);
 if(dismantle.x>1.5){
 if(m==3.&&texture2D(grain,original.xz*17.).r<cutting.w)discard;
 if(m==2.){
 float edge=1.-cutting.w-uv.y+.075*(texture2D(grain,floor(uv*36.)/36.).r-.5);
 if(edge<0.||cutting.w>=1.)discard;
 c=mix(c,vec3(.06,.028,.012),1.-smoothstep(.025,.22,edge));
 c+=vec3(1.,.22,.018)*exp(-edge*21.);
 c+=vec3(1.9,1.05,.46)*exp(-edge*90.);
 }
 }else if(dismantle.x>.5){
 if(m>4.5){
 float dust=texture2D(grain,floor(original.xz*65.)/10.+floor(original.y*65.)/5.).r;
 float line=dismantle.y-original.y+(dust-.5)*.029;
 if(line<0.||cutting.w>=1.)discard;
 c=mix(c,vec3(.055,.025,.012),(1.-smoothstep(.025,.15,line))*.95);
 c+=vec3(1.35,.26,.025)*exp(-line*27.)*(.65+.35*dust);
 c+=vec3(1.9,1.1,.55)*exp(-line*105.);
 }
 }else{
 float d=length((world-cutting.xyz)*vec3(1.,.55,1.));
 float radius=mix(.025,.62,cutting.w);
 float grainCut=texture2D(grain,world.xz*8.+vec2(world.y*11.,world.y*17.)).r;
 float edge=radius-d+(grainCut-.5)*.14;
 bool solid=m>1.5||original.y>cutBounds.z+.024;
 if(m!=1.&&edge>0.){
 if(solid&&m>1.5&&edge>.026)discard;
 float ash=smoothstep(0.,.13,edge);
 c=mix(c,vec3(.16,.115,.075),ash*.92);
 c+=vec3(1.,.36,.035)*exp(-abs(edge)*58.)*(.45+.55*grainCut);
 }
 }
 }
 // Actual server-confirmed geometry reveals in a rising, grain-textured reconstruction front.
 if(forming.w>=0.&&all(greaterThanEqual(original.xz,formBounds.xy))&&all(lessThan(original.xz,formBounds.xy+vec2(1.)))){
 float f=forming.w;
 float d=length(world.xz-forming.xz);
 float h=max(0.,original.y-formBounds.z);
 float ncut=texture2D(grain,world.xz*9.+vec2(world.y*11.,world.y*17.)).r;
 float threshold=f*2.4-d*.65-h*.77+(ncut-.5)*.14;
 if(m>1.5&&threshold<0.)discard;
 if(m==0.)c=mix(vec3(.29,.19,.12),c,smoothstep(-.15,.24,threshold));
 c+=vec3(.25,.8,.13)*exp(-abs(threshold)*25.)*(1.-f)*.9;
 }
 c=clamp((c-.32)*1.085+.32,0.,1.);
  float fog=1.-exp(-(.013+storm*.013)*depth*depth);
 vec3 farColor=mix(vec3(.51,.61,.57),vec3(.91,.82,.68),clamp(world.y*.22,0.,1.));
 gl_FragColor=vec4(mix(c,farColor,fog*.91),1.);
 }`)
 gl.bindAttribLocation(land,1,'color');gl.bindAttribLocation(land,2,'tex');gl.bindAttribLocation(land,3,'mat');gl.linkProgram(land)
 const restoreMaterials=finishTextures(gl,land)
 gl.uniform1i(gl.getUniformLocation(land,'shadeMap'),1)
 let quad=gl.createBuffer(),buffer=gl.createBuffer(),count=0,key='',lastQuality=0
 gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const atlas=document.createElement('canvas');atlas.width=896;atlas.height=960
 for(let j=0;j<12;j++)atlas.getContext('2d').drawImage(crowns[j]??=makeTree(j),j%4*224,(j/4|0)*320)
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
 for(let v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 // Cache only the active 23 x 23 window. A harvest usually changes one
 // parcel. The packed GPU buffer contains no gaps for removed geometry.
 const trunks=gl.createBuffer(),corners=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,corners)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,0,.5,0,-.5,1,.5,1]),gl.STATIC_DRAW)
 let treeCount=0
 function canopyPass(){
  if(!inst||!treeCount)return
  gl.bindBuffer(gl.ARRAY_BUFFER,trunks)
  for(let i=0;i<2;i++){
   gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)
   inst.vertexAttribDivisorANGLE(i,1)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,corners)
  gl.vertexAttribPointer(2,2,gl.FLOAT,false,0,0)
  gl.disableVertexAttribArray(3);gl.vertexAttrib1f(3,2)
  inst.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP,0,4,treeCount)
  inst.vertexAttribDivisorANGLE(0,0);inst.vertexAttribDivisorANGLE(1,0)
  gl.enableVertexAttribArray(3)
 }
 let parcels=new Map(),geometryRevision=0
 function build(){
 let out=[],stems=[],k=P.k,growth=S.w?.bareStart?0:1
 function vertex(p,c,m=0,u=0,v=0){out.push(p[0],p[1],p[2],c[0],c[1],c[2],u,v,m)}
 function tri(a,b,c,color,m=0){vertex(a,color,m);vertex(b,color,m);vertex(c,color,m)}
 function column(x,y,z,r1,r2,h,color,mat=0){
 for(let i=0;i<12;i++){
 let a=i*tau/12,b=a+tau/12,shade=color.map(n=>n*(.77+.18*cos(a+2)))
 let j=[x+r1*sin(a),y,z+r1*cos(a)],l=[x+r1*sin(b),y,z+r1*cos(b)],u=[x+r2*sin(a),y+h,z+r2*cos(a)],v=[x+r2*sin(b),y+h,z+r2*cos(b)]
 tri(j,l,v,shade,mat);tri(j,u,v,shade,mat)
 }}
 // Ground plants are built once with the parcel. Fronds have paired leaflets
 // and curved midribs. Wetlands use floating, notched pads.
 function undergrowth(X,Y,Z,seed,kind){
  const a=seed*tau
  if(kind==='pad'){
   const r=.022+seed*.024
   for(let n=1;n<11;n++){
    let point=i=>[X+r*cos(a+i*tau/11),Y+.003,Z+r*sin(a+i*tau/11)]
    tri([X,Y+.002,Z],point(n),point(n+1),[.22,.46+.06*cos(n),.18],3)
   }
   return
  }
  const fern=kind==='fern',count=fern?6:13
  for(let i=0;i<count;i++){
   let theta=a+i*2.4,c=cos(theta),s=sin(theta),len=.066+.032*sin(i*17+seed)
   let leaf=(t,w)=>[X+len*(c*t-s*w),Y+len*(1.58*t-t*t)+(fern?0:i*.006),Z+len*(s*t+c*w)]
   for(let side of [-1,1]){
    if(fern)for(let j=1;j<=5;j++){
     let t=j*.15
     tri(leaf(t,0),leaf(t+.21,side*(.22-.12*t)),leaf(t+.16,0),[.13+.018*j,.3+.063*j,.105],3)
    }
    else tri(leaf(0,0),leaf(.58,side*.32),leaf(1,0),[.12+.01*i,.26+.019*i,.11],3)
   }
  }
 }
 function stormLog(X,Y,Z,angle){
  let c=cos(angle),s=sin(angle),end=surfaceY(X+c*.34,Z+s*.34,k)
  if(Math.abs(end-Y)>.12)return
  function ring(j,t){
   let r=.045-.012*t,u=j*tau/8
   return [X+t*.34*c-r*s*cos(u),Y+t*(end-Y)+r*(.7+sin(u)),Z+t*.34*s+r*c*cos(u)]
  }
  for(let j=0;j<8;j++){
   let a=ring(j,0),b=ring(j+1,0),c1=ring(j,1),d=ring(j+1,1)
   let color=j<4?[.26,.33,.12]:[.32,.2,.12]
   tri(a,b,c1,color,11);tri(c1,b,d,color,11)
   tri([X,Y+.032,Z],a,b,[.71,.52,.27],11)
   tri([X+c*.34,end+.022,Z+s*.34],c1,d,[.68,.44,.21],11)
  }
 }
 let next=new Map(),length=0,changed=false
 let X0=Math.floor(pos[0]/5)*5,Z0=Math.floor(pos[2]/5)*5
 for(let z=Z0-9;z<Z0+14;z++)for(let x=X0-9;x<X0+14;x++){
 let i=indexAt(x,z),t=terrainTiles[i],kind=t?.kind,R=j=>rand(i*100+k*99+j)
 let cover=groundCover(i,k,terrainTiles,growth),trees=remainingTrees(S.w,i,canopyCount(i,k,t,cover,R(3))),forest=trees>0,pool=kind==='pool',h=surfaceY(x+.5,z+.5,k)
 let stress=strain(S.w,i),key=x+','+z
 let distance=Math.hypot(X0+2-x,Z0+2-z),detail=distance<5.5,far=distance>7
 let near=Math.hypot(x-pos[0],z-pos[2])<4.2,tuft=near&&stress<2?[Math.floor(pos[0]),Math.floor(pos[2])]:null
 // Cover includes neighboring moisture. Road endpoints depend on adjacent ownership.
 let signature=JSON.stringify([treeStage(t,1,stress),S.w?.windfall?.[i]?.loss,valleySeed,k,t,cover,trees,S.w?.felled?.[i],stress,!!S.w?.picked?.[i],
 !!S.w?.aftermath,!!S.w?.erased?.[i],pool?growth:0,t?roadGrade(t):0,t?streets(i,t):null,detail,near,far,tuft])
 let part=parcels.get(key)
 if(part?.signature!==signature){
 changed=true
 out.length=stems.length=0
 emitParcel()
 let lo=Infinity,hi=-Infinity,span=.8
 for(let j=0;j<out.length;j+=9){
  lo=Math.min(lo,out[j+1]);hi=Math.max(hi,out[j+1])
  let radius=Math.hypot(out[j]-x-.5,out[j+2]-z-.5)
  if(out[j+8]===2)radius+=out[j+3]*.5+.62
  span=Math.max(span,radius)
 }
 part={signature,stems:new Float32Array(stems),mesh:new Float32Array(out),x:x+.5,z:z+.5,y:(lo+hi)*.5,radius:Math.hypot(span,(hi-lo)*.5+.26)}
 }
 next.set(key,part)
 length+=part.mesh.length
 function emitParcel(){
 if(pool){
 let rows=shoreRings(i,k,t),mid=[x+.5,waterLevel(i,k,t),z+.5]
 if(t?.seedCover&&!far)for(const p of seededPlants(i,k,t))if(basinDistance(i,p.x,p.z)<=0)undergrowth(p.x,mid[1],p.z,p.seed,'pad')
 for(let j=0;j<80;j++){
 let l=(j+1)%80
 tri(mid,rows[0][j],rows[0][l],[.13,.43,.44],1)
 for(let b=0;b<3;b++){
 let col=[[.78,.67,.43],[.54,.57,.26],[.77-.23*growth,.599-.01*growth,.412-.18*growth]][b]
 let A=rows[b][j],B=rows[b][l],C=rows[b+1][l],D=rows[b+1][j]
 tri(A,B,C,col);tri(A,C,D,col)
 }
 if(near&&j%13===0&&stress<2){
  const p=rows[0][j]
  undergrowth(mid[0]*.29+p[0]*.71,mid[1],mid[2]*.29+p[2]*.71,R(j+610),'pad')
 }
 if(R(j+222)>.61+.1*strain(S.w,i)){
 let [X,Y,Z]=rows[1][j]
 for(let m=-2;m<=2;m++){
 vertex([X-.003,Y,Z],[.22,.31,.07],3)
 vertex([X+.003,Y,Z+.004],[.22,.31,.07],3)
 vertex([X+.01*m,Y+.032+.056*R(j+m+55),Z+.01*cos(m)],[.71,.77,.26],3,0,1)
 }}
 }
 return
 }
 let a=t?.cuts?10:S.w?.erased?.[i]&&!t?.excavation&&!t?.pond&&Math.abs(h)>.25?2:t?8:4
 cover*=S.w?.erased?.[i]?0:1-.25*stress
 function point(u,v){
 let X=x+u/a,Z=z+v/a,Y=surfaceY(x+clamp(u/a,.0001,.9999),z+clamp(v/a,.0001,.9999),k)
 return [X,Y,Z]}
 for(let u=0;u<a;u++)for(let v=0;v<a;v++){
 let A=point(u,v),B=point(u+1,v),C=point(u+1,v+1),D=point(u,v+1)
 let X=x+(u+.5)/a,Z=z+(v+.5)/a,Ht=surfaceY(X,Z,k),water=pool||Ht<=0
 let sun=clamp(.95+(B[1]-A[1]+D[1]-A[1])*a*.3+.06*R(u*a+v),.58,1.22)
 let path=t?.track&&Math.abs(Z-z-.5-.1*sin(6*(X-x-.5)))<.09
 let color=Ht>2?[.43,.5,.46]:path||Ht<.045?[.86,.75,.46]:forest?[.32,.39,.14]:[[.54,.59,.23],[.86,.64,.24],[.33,.51,.31],[.4,.5,.46]][biome(i,k)]
 if(cover<1&&Ht>=.045&&Ht<2&&!path){
 let band=sin(X*1.09+Z*.53+valleySeed)+.6*cos(Z*1.35+.22*X)+.36*sin(3*Z-X)
 const wet=k||t||stress||S.w?.erased?.[i]?null:valleyMoisture(X,Z,Ht)
 const soil=wet==null?[.77,.599,.412]:[.91-wet*.66,.68-wet*.15,.32+wet*.065]
 color=color.map((v,j)=>v*cover+(soil[j]+band*.046)*(1-cover))
 }
 if(S.w?.picked?.[i]&&!water&&Math.hypot(X-x-.5,Z-z-.5)<.11*stress+.08*R(u*a+v))color=color.map((c,j)=>c*.53+[.24,.147,.078][j])
 if(S.w?.aftermath)color=[.77,.84,.89];
 color=color.map(q=>q*sun)
 // Shared edge colours avoid sawtooth sand and grass bands along the shore.
 const natural=!k&&!t&&!stress&&!S.w?.aftermath&&!S.w?.erased?.[i]&&cover===0
 if(natural){
  for(const p of [A,B,C,D]){
   const wet=valleyMoisture(p[0],p[2],p[1]),bank=clamp(p[1]/.082,0,1)
   p[3]=[(.87+bank*(.04-.66*wet))*sun,(.75-bank*(.07+.15*wet))*sun,(.51-bank*(.19-.065*wet))*sun]
  }
 }
 if(Math.min(A[1],B[1],C[1],D[1])<0){
  for(const v of [[A,B,C],[A,C,D]])for(const wet of [false,true]){
   const cut=shoreCut(v,wet)
   for(let l=2;l<cut.length;l++)for(const p of [cut[0],cut[l-1],cut[l]])
    vertex(p,wet?color:p[3]||[.87,.75,.51],+wet)
  }
 }else if(natural){
  for(const p of [A,B,C,A,C,D])vertex(p,p[3],0)
 }else{tri(A,B,C,color);tri(A,C,D,color)}
 }
 if(t)streetMesh(i,t,k,tri,column)
 if(pool||h>2.6||t?.yard)return
 if(kind&&!['plot','grove','bloom'].includes(kind)){
 for(let [pts,c] of lodge(kind,near&&detail)){
 if(!keptFace(t,pts))continue
 let [a,b,d,e]=pts.map(([u,v,w])=>[x+.5+u,h+v,z+.5+w])
 let m=c[3]|| (c[0]===1?15:14)
 for(let [v,u,w] of [[a,0,0],[b,1,0],[d,1,1],[a,0,0],[d,1,1],[e,0,1]])vertex(v,c,m,u,w)
 }
 return
 }
 if(S.w?.erased?.[i]||stress>=4)return
 if(t?.seedCover)for(const [j,p] of seededPlants(i,k,t).entries()){
  if(far&&j%3)continue;const y=surfaceY(p.x,p.z,k);if(y>.025&&y<2.6)undergrowth(p.x,y,p.z,p.seed,p.kind)
 }
 if(!S.w?.picked?.[i]&&cover<.65&&R(66)>.72&&h<2)for(let j=0;j<3;j++){
 let X=x+.24+R(76)*.42+R(82+j)*.19,Z=z+.3+R(77)*.4+R(86+j)*.12,Y=surfaceY(X,Z,k),r=.019+.048*R(91+j)
 if(Y>.045){column(X,Y-r*.6,Z,r*1.3,r*.65,r,[.54,.43,.32]);column(X,Y+r*.4,Z,r*.65,0,r*.28,cover>.39?[.31,.43,.18]:[.75,.61,.42])}
 }
 if(near&&S.w?.windfall?.[i]?.loss)stormLog(x+.5,h,z+.5,R(437)*tau)
 if(near&&cover>.45&&stress<2&&(forest||kind==='bloom')){
  for(let j=0;j<3;j++){
   let X=x+.12+.76*R(420+j),Z=z+.12+.76*R(430+j),Y=surfaceY(X,Z,k)
   if(Y>.035)undergrowth(X,Y,Z,R(j+230),j===2?'bush':'fern')
  }
 }
 if(!far&&S.w?.felled?.[i]){
 for(let slot=0;slot<12;slot++)if(S.w.felled[i]&(1<<slot)){
 let X=x+.08+R(10+slot)*.84,Z=z+.08+R(45+slot)*.84,Y=surfaceY(X,Z,k)
 column(X,Y-.02,Z,.065,.043,.083,[.32,.19,.11],11)
 column(X,Y+.063,Z,.044,0,.002,[.71,.52,.29],11)
 }}
 if(forest)for(let j of treeSlots(S.w,i,k,terrainTiles)){
 let X=x+.08+R(10+j)*.84,Z=z+.08+R(j+45)*.84,Y=surfaceY(X,Z,k)
 if(Y<.025)continue
 let profile=canopyProfile(t,j,stress,R),Ht=(.59+R(j+34)*.78)*(.58+.42*cover)*profile.factor,info=[Ht*.7,profile.id,.9+R(j+61)*.23]
 if(near&&stress<2&&j<2)for(let l=0;l<4;l++){
 let a=R(81+j)*tau+l*1.57,d=.08+.06*R(91+l)
 let U=X+d*cos(a),V=Z+d*sin(a),L=surfaceY(U,V,k)
 if(Math.abs(Y-L)<.08)tri([X-.022*sin(a),Y+.004,Z+.022*cos(a)],[X,Y+.047,Z],[U,L+.002,V],[.32,.21,.1],11)
 }
 if(inst){stems.push(X,Y-.018,Z,...info);continue}
 for(let [u,v] of [[-.5,0],[.5,0],[.5,1],[-.5,0],[.5,1],[-.5,1]])vertex([X,Y+Ht*v-.018,Z],info,2,u,v)
 }
 const prairie=!k&&!t&&!stress&&!S.w?.aftermath&&!S.w?.erased?.[i]
 const grassCover=prairie?Math.max(cover,near?.47:.18):cover
 for(let j=0;j<(1-stress*.25)*(.08+.92*grassCover)*(far?3:forest||stress?24:near?155:32);j++){
 let X=x+R(333+j),Z=z+R(555+j),Y=surfaceY(X,Z,k)
 if(Y<.035||Y>2.4)continue
 let patch=.5+.25*sin(X*4.1+Z*2.7+valleySeed)+.25*cos(Z*5.3-X*2.1)
 let tall=(.009+R(j+776)*.039)*(.65+.7*patch),w=.001+R(j+399)*.0028
 let blade=cover<.32?[.51,.34,.15]:forest?[.17,.25,.07]:[.27,.34,.07],tip=cover<.32?[.93,.76,.45]:[.63+.18*R(j+111),.69,.24]
 if(prairie&&cover<.32){
  const wet=valleyMoisture(X,Z,Y)
  blade=[.49-.39*wet,.31+.07*wet,.09+.09*wet]
  tip=[1-.47*wet,.81-.06*wet,.4-.07*wet]
  tall*=1.12
 }
 let tone=R(j+1201),dry=cover>.32&&tone>.88
 if(dry){blade=[.40,.35,.13];tip=[.78,.69,.35]}else{blade=blade.map((c,b)=>c*(.77+.44*tone)+(b===1?.035*patch:0));tip=tip.map((c,b)=>c*(.83+.23*tone)+(b===2?.045*(1-patch):0))}
 let tuft=stress>=2?1:Math.abs(X-pos[0])<2&&Math.abs(Z-pos[2])<2?5:1
 for(let n=0;n<tuft;n++){
 let a=n*2.4+j,lean=.003+.009*R(j+1300+n),dx=lean*cos(a),dz=lean*sin(a)
 vertex([X-w-dz*.25,Y-.006,Z+dx*.25],blade,3);vertex([X+w+dz*.25,Y-.006,Z-dx*.25],blade,3)
 vertex([X+dx,Y+tall*(.8+.26*cos(a)),Z+dz],tip,3,0,1)
 }
 if(cover>.26&&R(j+455)<(kind==='bloom'?.09+.1*(t.growth||0):.045)){
 let col=j%3?[1,.72,.19]:[1,.95,.77],h=Y+tall
 for(let n=0;n<5;n++){
 let a=n*tau/5
 tri([X,h,Z],[X+.007*cos(a),h+.005,Z+.007*sin(a)],[X+.007*cos(a+1),h+.004,Z+.007*sin(a+1)],col)
 }
 }
 }
 }
 }
 if(!changed)return
 geometryRevision++
 let packed=new Float32Array(length),offset=0
 for(let part of next.values()){part.first=offset/9;packed.set(part.mesh,offset);offset+=part.mesh.length}
 if(inst){
 let n=0
 for(let part of next.values())n+=part.stems.length
 const data=new Float32Array(n)
 n=0
 for(let part of next.values()){data.set(part.stems,n);n+=part.stems.length}
 treeCount=n/6
 gl.bindBuffer(gl.ARRAY_BUFFER,trunks);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
 }
 parcels=next
 count=length/9
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW)
 }
 // Keep contiguous spans in the existing static buffer. Bounds include
 // wind, camera-facing crowns and displacement from guardian contact.
 const multi=gl.getExtension('WEBGL_multi_draw')
 const starts=new Int32Array(529),sizes=new Int32Array(529)
 function visibleLand(){
  const sx=sin(yaw),cx=cos(yaw),sy=sin(pitch),cy=cos(pitch)
  const lens=1.32*W/H,hx=Math.hypot(1,1.32),hy=Math.hypot(1,lens)
  let n=0
  for(const part of parcels.values()){
   const x=part.x-pos[0],z=part.z-pos[2],y=part.y-cameraY,r=part.radius
   const f=x*sx+z*cx,d=f*cy+y*sy
   if(d+r<0||d-r>12||Math.abs(x*cx-z*sx)*1.32>d+r*hx||Math.abs(y*cy-f*sy)*lens>d+r*hy)continue
   if(n&&starts[n-1]+sizes[n-1]===part.first)sizes[n-1]+=part.mesh.length/9
   else{starts[n]=part.first;sizes[n++]=part.mesh.length/9}
  }
  if(multi&&n)multi.multiDrawArraysWEBGL(gl.TRIANGLES,starts,0,sizes,0,n)
  else for(let i=0;i<n;i++)gl.drawArrays(gl.TRIANGLES,starts[i],sizes[i])
 }
 const uniforms=new Map([air,land].map(p=>[p,Object.fromEntries(['view','clock','aspect','eye','daylight','gust','origin','storm','autumn','snow','shadowStep','paws[0]','catShade','catAxis','yuzuContact','dismantle','cutting','cutBounds','forming','formBounds'].map(n=>[n,gl.getUniformLocation(p,n)]))]))
 function use(p,time){
 gl.useProgram(p)
 let u=uniforms.get(p)
 gl.uniform4f(u.view,sin(yaw),cos(yaw),sin(pitch),cos(pitch))
 gl.uniform1f(u.aspect,W/H);gl.uniform1f(u.clock,time*.001)
 }
 try{surfaceZoo=wildlifeRenderer(gl)}catch(e){console.warn(e.message)}
 drawGiant=giantPass(gl,program)
 let resolution=1,lastFrame=0,samples=0,elapsed=0
 let buildings=gl.createBuffer(),revision=-1,blockCount=0
 return time=>{
 let next=[P.k,P.era,valleySeed,worldRevision,S.day,Math.floor(pos[0]/5),Math.floor(pos[2]/5)].join(':')
 if(next!==key){let start=performance.now();build();key=next;groundMs=performance.now()-start}
 let interval=time-lastFrame;lastFrame=time
 if(graphicsMode!=="Auto"){resolution=1;samples=elapsed=0}
 else if(interval>0&&interval<2500){
 elapsed+=Math.min(80,interval)
 if(++samples>=24){
 let mean=elapsed/samples
 resolution=clamp(resolution+(mean>38?-.16:mean>21&&resolution>.72?-.07:mean<17.5?.05:0),.5,1)
 samples=elapsed=0
 }}
 let d=Math.min(devicePixelRatio,1.6,1920/W)*quality*resolution
 if(valley.width!==Math.floor(W*d)||valley.height!==Math.floor(H*d)){
 valley.width=W*d;valley.height=H*d;gl.viewport(0,0,valley.width,valley.height)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,buildings)
 if(revision!==houseRevision){
 let mesh=houseGeometry();blockCount=mesh.length/9;revision=houseRevision
 gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
 }
 let cut=cutField(time);sunlight(cut)
 gl.disable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
 use(air,time);gl.uniform1f(uniforms.get(air).storm,front?1:0);gl.uniform3f(uniforms.get(air).daylight,-.446,.52,.727)
 gl.bindBuffer(gl.ARRAY_BUFFER,quad)
 for(let i=1;i<=3;i++)gl.disableVertexAttribArray(i)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3)
 restoreMaterials()
 gl.enable(gl.DEPTH_TEST);use(land,time)
 const locations=uniforms.get(land)
 gl.uniform1f(locations.shadowStep,1/shadowSize)
 let season=(S.day%120)/120
 gl.uniform1f(uniforms.get(land).autumn,Math.max(0,1-7*Math.abs(season-.66)))
 gl.uniform1f(uniforms.get(land).snow,S.w?.aftermath?1:Math.max(0,1-8*Math.abs(season-.86)))
 gl.uniform4fv(locations['paws[0]'],pawUniforms)
 let cat=catLocation(),heading=cat?companionHeading(cat):0
 const catSize=cat?1.02+.05*cat.m.power:1
 gl.uniform2f(locations.catAxis,cos(heading)/catSize,sin(heading)/catSize)
 gl.uniform3f(locations['catShade'],cat?.x||0,cat?.z||0,cat?1:0);gl.uniform3f(locations['yuzuContact'],cat?.x||0,cat?.z||0,cat?.moving?1:0)
 gl.uniform2f(locations['dismantle'],cut?.site==='tree'?2:cut?.site?1:0,cut?.site?cut.ground+cut.limit:0)
 gl.uniform4f(locations['cutting'],cut?.x||0,cut?.y||0,cut?.z||0,cut?.f||0);gl.uniform3f(locations['cutBounds'],cut?tx(cut.i):0,cut?tz(cut.i):0,cut?.ground||0)
 let form=formationField(time);gl.uniform4f(locations['forming'],form?.x||0,form?.y||0,form?.z||0,form?.f??-1);gl.uniform3f(locations['formBounds'],form?tx(form.i):0,form?tz(form.i):0,form?.ground||0)
 gl.uniform3fv(uniforms.get(land).origin,center);gl.uniform1f(uniforms.get(land).storm,front?1:0)
 gl.uniform1f(uniforms.get(land).gust,breeze);gl.uniform3f(uniforms.get(land).eye,pos[0],cameraY,pos[2])
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(let [index,len,off] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]]){
 gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,len,gl.FLOAT,false,36,off)
 }
 visibleLand()
 canopyPass()
 gl.bindBuffer(gl.ARRAY_BUFFER,buildings)
 if(blockCount){
 for(let [index,len,off] of [[0,3,0],[1,3,12],[2,2,24],[3,1,32]])gl.vertexAttribPointer(index,len,gl.FLOAT,false,36,off)
 gl.drawArrays(gl.TRIANGLES,0,blockCount)
 }
 }
}
function perspective(time){
 if(failedGL)return false
 try{
 renderer??=makeValley()
 renderer(time);return true
 }catch(e){failedGL=true;console.warn(e.message);return false}
}
function canSee(x,y,z){
 let dx=x-pos[0],dz=z-pos[2],d=Math.hypot(dx,dz)
 if(d>9)return false
 for(let a=.14;a<d-.06;a+=.14){
 let f=a/d
 if(surfaceY(pos[0]+dx*f,pos[2]+dz*f,P.k)>cameraY+(y-cameraY)*f+.03)return false
 }
 return true
}
