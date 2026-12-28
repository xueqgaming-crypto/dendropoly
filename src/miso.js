const catImage=new Image()
catImage.src='/miso'
catImage.addEventListener('load',()=>{for(const f of [8,9,0,13,6,14,1,5])yuzuMesh(f)})
// Original anime atlas: retain the painted pixels and alpha without filters.
const yuzuSkins=[]
function yuzuSkin(frame){
 if(!catImage.naturalWidth)return null
 frame=Math.max(0,Math.min(15,frame|0))
 if(yuzuSkins[frame])return yuzuSkins[frame]
 const tile=document.createElement('canvas'),w=catImage.naturalWidth/4,h=catImage.naturalHeight/4
 tile.width=Math.round(w);tile.height=Math.round(h)
 const g=tile.getContext('2d')
 g.drawImage(catImage,(frame%4)*w,Math.floor(frame/4)*h,w,h,0,0,tile.width,tile.height)
 return yuzuSkins[frame]=tile
}
// Actual hand-painted atlas direction is LEFT. Contact frames, crouch,
// stretched airborne pose and landing form a deliberate gallop cycle.
const yuzuWalkCycle=[0,1,2,3,4,5,6,7],yuzuDashCycle=[13,6,14,14,1,5]
function yuzuSpriteFrame(mode,time,speed=.36,travel=null){
 const seconds=Math.max(0,time*.001)
 if(['dash','run','sprint'].includes(mode)){
  const phase=travel==null?seconds*2.8:travel/.46
  return yuzuDashCycle[Math.floor((phase%1+1)%1*yuzuDashCycle.length)]
 }
 if(['walk','trot','stalk'].includes(mode)){
  const hz=mode==='trot'?10:mode==='stalk'?5:8
  const phase=travel==null?seconds*hz/8:travel/.29
  return yuzuWalkCycle[Math.floor((phase%1+1)%1*8)]
 }
 if(mode==='eat'||mode==='groom')return 11
 if(mode==='jump'||mode==='pounce')return 14
 if(mode==='land'||mode==='crouch'||mode==='stalk-pause')return 13
 if(mode==='sleep')return 15
 if(mode==='stretch')return 12
 if(mode==='wait'||mode==='alert'||mode==='investigate'||mode==='watch')return 0
 // Frames 8 and 9 are the same illustrated sitting pose, with a real blink.
 if(mode==='rest'||mode==='idle'||mode==='socialize')return seconds%5.8>5.55?9:8
 return 10
}
function yuzuGait(mode,time,travel){
 const frame=yuzuSpriteFrame(mode,time,0,travel)
 const dash=['dash','run','sprint'].includes(mode)
 const phase=travel==null?(Math.max(0,time*.001)*2.8)%1:(travel/.46%1+1)%1
 const lift=dash?Math.max(0,Math.sin((phase-.18)/.60*Math.PI))*((phase>.18&&phase<.78)?.105:0):0
 return {frame,lift}
}
// The projection, not angular sign guesses, determines which way the cat faces.
function yuzuScreenFacing(current,ahead,previous=false){
 if(!current||!ahead||Math.abs(ahead[0]-current[0])<.25)return previous
 return ahead[0]>current[0]
}
const gifts={spring:'Moon spring',rise:'Cedar ridge',bloom:'Sun meadow'}
function sector(i){return i<324?String.fromCharCode(65+tx(i))+(1+tz(i)):'['+tx(i)+', '+tz(i)+']'}
let catRect=null
function catLocation(){
 let m=S.w?.miso
 if(!m)return null
 let day=S.day+clamp((Date.now()+offset-S.tick)/5000,0,1.3),f=clamp((day-m.start)/(m.arrive-m.start),0,1)
 const at=guardianAt(m,P.k,day),prev=guardianAt(m,P.k,day-.01),next=guardianAt(m,P.k,day+.01)
 let {x,z,u,dx,dz,travel}=at,moving=at.moving,speed=Math.hypot(next.x-prev.x,next.z-prev.z)/.10
 if(Math.hypot(next.x-prev.x,next.z-prev.z)>.00001){dx=next.x-prev.x;dz=next.z-prev.z}
 let t=S.w.twister
 if(t){
  const end=t.end??day,blend=clamp((day-end)/Math.max(.5,t.start+5-end),0,1)
  const g=chaseAt(t,Math.min(day,end)),before=chaseAt(t,Math.min(day-.01,end)),after=chaseAt(t,Math.min(day+.01,end))
  if(blend>0){dx=x-g.x;dz=z-g.z}else if(Math.hypot(after.x-before.x,after.z-before.z)>.0001){dx=after.x-before.x;dz=after.z-before.z}
  x=g.x+(x-g.x)*blend;z=g.z+(z-g.z)*blend;u=.5
  moving=blend<1;speed=moving?Math.max(speed,.6):speed;travel+=Math.hypot(g.x-t.mx,g.z-t.mz)*(1-blend)
 }
  let y=Math.max(0,surfaceY(x,z,P.k))
 return {m,f,x,z,y,u,dx,dz,speed,moving,travel}
}
let prints=[],lastBeat='',arrivalBeat='',printWorld='',catFacingRight=false
const pawUniforms=new Float32Array(40)
function updatePaws(time){
 let key=S.code+'-'+P.k+'-'+valleySeed
 if(key!==printWorld){prints=[];printWorld=key;lastBeat='';arrivalBeat='';catFacingRight=false}
 let c=catLocation(),beat=Math.floor((c?.travel||0)/.16),beatKey=c?c.m.start+':'+beat:''
 if(c&&c.moving&&beatKey!==lastBeat&&!S.paused){
 let a=Math.atan2(c.dz,c.dx),s=beat%2?1:-1,r=(1.02+.05*c.m.power)*.41
 let x=c.x+r*(.48*cos(a)-s*.292*sin(a)),z=c.z+r*(.48*sin(a)+s*.292*cos(a))
 let i=indexAt(x,z),t=terrainTiles[i],u=x-tx(i),v=z-tz(i)
 if(surfaceClass(x,z,P.k,terrainTiles)==='land'&&!t?.yard&&(!t||['plot','grove','bloom'].includes(t.kind))&&
 !streets(i,t).some(([a,b,c,d])=>Math.hypot(x-clamp(x,a,c),z-clamp(z,b,d))<.185)){
 prints.unshift({x,z,a,at:time})
 }
 }
 if(c&&!S.paused){
  if(c.moving&&beatKey!==lastBeat)yuzuImpact(c,time);
  if(c.f>.97&&arrivalBeat!==String(c.m.arrive)){arrivalBeat=String(c.m.arrive);yuzuImpact(c,time)}
 }
 lastBeat=beatKey
 prints=prints.filter(p=>time-p.at<12500).slice(0,10)
 pawUniforms.fill(0)
 prints.forEach((p,i)=>{
 p.age=(time-p.at)/1000
 p.force=Math.min(1,(12.5-p.age)/3)
 pawUniforms.set([p.x,p.z,p.force,0],i*4)
 })
}
function pawDust(g,map){
 for(let {x,z,a,age,force} of prints){
 let y=surfaceY(x,z,P.k),p=project(x,y+.005,z)
 if(!p||!map&&(p[2]<.05||!canSee(x,y+.02,z)))continue
 let r=map?scale()*.088:W*.055/p[2]
 g.save();g.translate(p[0],p[1]);g.globalAlpha=force*.55
 if(map){
 g.save();g.scale(1,.55);g.rotate(a+angle)
 for(let [u,v,w] of [[-.23,0,.57],[.17,-.67,.22],[.56,-.26,.245],[.56,.26,.245],[.17,.67,.22]]){
 disk(g,u*r,v*r,w*r,'#efc273b0');disk(g,(u-.05)*r,v*r,w*r*.93,'#482e20d9')
 }
 g.restore()
 }
 if(age<.72){
 let f=age/.72
 g.globalAlpha=(1-f)*.88
 for(let j=0;j<12;j++){
 let q=j*2.4,b=r*(.34+f*(.81+rand(j)))
 disk(g,cos(q)*b,sin(q)*b*.37-r*sin(Math.PI*f)*rand(j),r*(.08+f*.165),j%3?'#e3bb86ad':'#986943')
 }
 }
 g.restore()
 }
}
function guardianView(g,time,map){
 pawDust(g,map)
 drawYuzuHarvest(g,time,map);
 catRect=null
 let state=catLocation()
 if(!state||!catImage.naturalWidth)return
 let {m,f,x,z,y,u,dx,dz}=state,p=project(x,y,z)
 if(map&&!p)return
 let size=1.02+.05*m.power,r=map?clamp(scale()*(.98+.037*m.power),60,220):W*.66*size/Math.max(.1,p?.[2]||.1)
 let [X,Y]=p||[0,0]
 if(map&&(X<-r||X>W+r||Y<-r||Y>H+r))return
 const direction=Math.hypot(dx,dz),ahead=direction>0?project(x+.16*dx/direction,y,z+.16*dz/direction):null
 catFacingRight=yuzuScreenFacing(p,ahead,catFacingRight)
 const facing=catFacingRight,seconds=time*.001
 let walking=state.moving,[mode]=yuzuPoseState(state,0,time),motion=yuzuGait(mode,time,state.travel),frame=motion.frame
 let eating=mode==='eat',jump=motion.lift*r
 if(!map){
  const distance=Math.hypot(x-pos[0],z-pos[2])
  if(distance>12.4)return
  if(drawGiant&&!failedGL&&drawGiant(state,frame,facing,size,jump/r,time))return
  // Canvas fallback retains terrain line of sight when WebGL is unavailable.
  if(!p||!canSee(x,y+size*.42,z))return
 }
 if(!p)return
 g.save();g.translate(X,Y)
 // Quieter illustrated scene: a soft contact shadow and blessing flashes,
 // rather than constant floating rings and particles.
 disk(g,0,0,r*.34,'#26361f55',r*.09)
 if(f<.06&&m.count){
  const u=f/.06
  g.save();g.globalAlpha=(1-u)*.55;g.lineWidth=1.3;g.strokeStyle='#ffe7a4'
  g.beginPath();g.ellipse(0,0,r*(.34+u*.55),r*(.11+u*.17),0,0,tau);g.stroke();g.restore()
 }
 const tile=yuzuSkin(frame)
 const directionAngle=Math.atan2(dz,dx)+angle
 const yawAngle=direction?Math.atan2(-Math.sin(directionAngle),-Math.cos(directionAngle)):(facing?Math.PI:0)
 // Maintain recognisable artwork at overhead distances and use real depth.
 const base=facing?Math.PI:0,delta=Math.atan2(Math.sin(yawAngle-base),Math.cos(yawAngle-base))
 const model=map?yuzuVolumeTile(frame,base+clamp(delta,-.83,.83),Math.min(.52,mapTilt*.68),mapRoll):null
 if(model){g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(model,-r/1.62,-r*1.25/1.62-jump,r*2/1.62,r*2/1.62);g.restore()}
 else if(tile){g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';if(facing)g.scale(-1,1);g.drawImage(tile,-r*.5,-r*catFootLine(frame)-jump,r,r);g.restore()}
 if(map){
 if(!cleanHud){let top=-r*(walking?.81:.99)-jump
 g.fillStyle='#19392fde';g.beginPath();g.roundRect(-34,top-18,68,19,9);g.fill()
 g.fillStyle='#ffec9b';g.font='bold 11px system-ui';g.textAlign='center';g.fillText(eating?'♥  +1':'✦  YUZU',0,top-5)}
 catRect=[X,Y,r]
 }
 g.restore()
}
function guardianMenu(){
 let m=S.w?.miso
 if(!m)return '<h1>Yuzu</h1><p>Establish a settlement to awaken the guardian here.</p>'
 let log=m.history.map(h=>'<p>Day '+h.day+' · '+sector(h.i)+' · '+gifts[h.effect]+(h.storm?' · Storm shield':'')+'</p>').join('')
 let intent=catLocation()?.moving?'dashing':m.mind?.intent||'rest',drives=m.mind?.needs;let intro='<small>World guardian · Power '+m.power+'</small><h1>Yuzu</h1><p>Behavior: '+intent+(drives?' · Energy '+Math.round((1-drives.fatigue)*100)+'%':'')+'</p><p>Heading to '+sector(m.to)+' to create a <b>'+gifts[m.action]+'</b> on day '+m.arrive+'.</p>'
 let visitor=residents.find(a=>a.wild&&a.type!=='bird'&&!m.away?.[a.seed])
 return intro+btn('Find Yuzu','locate','','main')+(visitor?btn('Feed a wild '+names[visitor.type].toLowerCase(),'guest',visitor.seed):'')+'<p>Drag wildlife onto Yuzu or use Life to feed a resident. Each meal adds strength to the next blessing.</p><b>Meals '+(m.fed||0)+' / 3</b><progress max="3" value="'+(m.fed||0)+'"></progress>'+'<p>One guardian roams this world. Higher eras strengthen blessings. Yuzu shapes unclaimed land and leaves buildings untouched.</p><hr><small>Offer 3 food · '+sector(selected)+'</small><p>Select your land and request the next blessing nearby. The current journey finishes first.</p>'+(m.request?'<p>Queued · '+gifts[m.request.effect]+' near '+sector(m.request.i)+'</p>':btn('Spring · purify water','wish','spring')+btn('Ridge · enrich soil','wish','rise')+btn('Meadow · clear vines','wish','bloom'))+'<hr><small>'+m.count+' blessings</small>'+log+'<p>The 16 most recent landscapes can coexist. Claim one to take over its care.</p>'
}

function yuzuPoseState(state,frame,time){
 const {m,f,u,speed=0}=state,moving=state.moving??(u>0&&u<1&&speed>0)
 if(m?.meal&&time-m.meal.at>=0&&time-m.meal.at<1900)return ['eat',0]
 if(moving)return [speed>.24?'dash':speed>.12?'trot':'walk',0]
 if(u>0&&u<1)return ['wait',0]
 const intent=m?.mind?.intent||'rest'
 const mode=({sleep:'sleep',groom:'groom',watch:'watch',investigate:'investigate',alert:'alert',play:'stretch',socialize:'socialize',rest:'rest'})[intent]||'idle'
 return [mode,0]
}
let drawGiant
// Keep the world-space sprite available during streaming. It shares terrain
// depth, so hills and previously rendered objects can occlude it.
function uploadYuzuAtlas(gl,tex){
 let atlasSize=1024
  // A fully decoded power-of-two RGBA image avoids the WebGL 1 incomplete
  // texture path (which samples opaque black). Fail closed to the 2D renderer.
  const atlas=document.createElement('canvas')
  atlasSize=Math.min(1024,gl.getParameter(gl.MAX_TEXTURE_SIZE))
  atlas.width=atlas.height=atlasSize
  const c=atlas.getContext('2d',{willReadFrequently:true})
  c.clearRect(0,0,atlasSize,atlasSize);c.drawImage(catImage,0,0,atlasSize,atlasSize)
  const pixels=c.getImageData(0,0,atlasSize,atlasSize).data
  const data=new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength)
  let sample=-1
  for(let i=0;i<data.length;i+=4)if(data[i+3]===255&&data[i]+data[i+1]+data[i+2]>200){sample=i/4;break}
  if(sample<0)throw Error('Yuzu atlas has no opaque painted pixels')
  for(let i=0;i<16&&gl.getError()!==gl.NO_ERROR;i++){}
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,atlasSize,atlasSize,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
  if(gl.getError()!==gl.NO_ERROR)throw Error('Yuzu atlas upload failed')
  // Check that the GPU actually has a painted pixel before drawing a quad.
  // Restore the terrain framebuffer immediately after the one-time read.
  const prior=gl.getParameter(gl.FRAMEBUFFER_BINDING),fb=gl.createFramebuffer(),actual=new Uint8Array(4)
  try{
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Yuzu atlas incomplete')
   gl.readPixels(sample%atlasSize,Math.floor(sample/atlasSize),1,1,gl.RGBA,gl.UNSIGNED_BYTE,actual)
   if(gl.getError()!==gl.NO_ERROR||actual[3]<230||Math.abs(actual[0]-data[sample*4])>8)throw Error('Yuzu atlas GPU sample mismatch')
  }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,prior);gl.deleteFramebuffer(fb)}
  return atlasSize
 }
function giantPass(gl,program){
 let volume=null;try{volume=yuzuVolumePass(gl,program)}catch(e){console.warn('Yuzu mesh fallback:',e.message)}
 const pr=program(`attribute vec3 position;attribute vec2 coord;
 uniform vec4 view;uniform float aspect;varying vec2 uv;
 void main(){
 vec3 v=position;
 v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
 v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
 uv=coord;gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);
 }`,`varying vec2 uv;uniform sampler2D skin;
 void main(){vec4 c=texture2D(skin,uv);if(c.a<.12||dot(c.rgb,vec3(1.))<.004)discard;gl_FragColor=c;}`)
 const slot=gl.getAttribLocation(pr,'coord'),buf=gl.createBuffer(),tex=gl.createTexture()
 const view=gl.getUniformLocation(pr,'view'),aspect=gl.getUniformLocation(pr,'aspect'),skin=gl.getUniformLocation(pr,'skin')
 const inst=gl.getExtension('ANGLE_instanced_arrays'),vao=gl.getExtension('OES_vertex_array_object'),maxAttrs=gl.getParameter(gl.MAX_VERTEX_ATTRIBS)
 let ready=false,textureFailed=false,atlasSize=1024
 function uploadAtlas(){atlasSize=uploadYuzuAtlas(gl,tex);ready=true}
 return (m,frame,flip,size,jump,time)=>{
  if(textureFailed||!catImage.complete||!catImage.naturalWidth)return false
  const x=m.x-pos[0],z=m.z-pos[2],dist=Math.hypot(x,z)
  if(dist>12.4||dist<.035)return false
  const f=x*sin(yaw)+z*cos(yaw),depth=f*cos(pitch)+(m.y-cameraY+size*.45)*sin(pitch)
  if(depth<-.8*size)return true
  // World-space orientation follows the guardian rather than a sky-facing plane.
  const speed=Math.hypot(m.dx,m.dz)
  const side=flip?-1:1
  let hx=speed>.00001?-m.dx/speed:side*z/dist,hz=speed>.00001?-m.dz/speed:-side*x/dist
  // Retain the distinctive profile at highly foreshortened angles while
  // admitting a real three-quarter view and visible rounded sides.
  const bx=side*z/dist,bz=-side*x/dist
  if(hx*bx+hz*bz<.42){hx=.58*hx+.42*bx;hz=.58*hz+.42*bz}
  const h=Math.hypot(hx,hz)||1;hx/=h;hz/=h
  if(volume?.(frame,{anchor:[x,m.y-cameraY+size*jump,z],axes:[hx,0,hz],size}))return true

  gl.activeTexture(gl.TEXTURE2);const previousTexture=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,tex)
  if(!ready){
   try{uploadAtlas()}catch(e){
    textureFailed=true;console.warn('Yuzu texture; drawing illustrated canvas fallback:',e.message)
    gl.bindTexture(gl.TEXTURE_2D,previousTexture);gl.activeTexture(gl.TEXTURE0);return false
   }
  }
  const verts=[],foot=catFootLine(frame),ix=1/atlasSize,iy=1/atlasSize
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const w=size*(u-.5)
   verts.push(x+w*z/dist,m.y-cameraY+size*(foot-v+jump),z-w*x/dist,frame%4/4+ix+(flip?1-u:u)*(.25-2*ix),Math.floor(frame/4)/4+iy+v*(.25-2*iy))
  }
  vao?.bindVertexArrayOES(null)
  for(let i=0;i<maxAttrs;i++){gl.disableVertexAttribArray(i);inst?.vertexAttribDivisorANGLE(i,0)}
  gl.useProgram(pr);gl.uniform4f(view,sin(yaw),cos(yaw),sin(pitch),cos(pitch));gl.uniform1f(aspect,W/H);gl.uniform1i(skin,2)
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STREAM_DRAW)
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,2,gl.FLOAT,false,20,12)
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  gl.drawArrays(gl.TRIANGLES,0,6)
  gl.disable(gl.BLEND);gl.depthFunc(gl.LESS);if(slot!==0)gl.disableVertexAttribArray(slot);gl.bindTexture(gl.TEXTURE_2D,previousTexture);gl.activeTexture(gl.TEXTURE0)
  return true
 }
}

function guideMiso(){
 let c=catLocation()
 if(!c||!trackCat)return ''
 let dx=c.x-pos[0],dz=c.z-pos[2],delta=Math.atan2(dx,dz)-yaw
 return '   ✦ Yuzu '+Math.round(Math.hypot(dx,dz)*20)+' m '+(cos(delta)>.97?'↑':sin(delta)>0?'→':'←')
}

// A greeting belongs to the creation of a save, never to a reconnect.
function welcomeMiso(){
 const card=document.createElement('section')
 card.id='welcomeMiso';card.setAttribute('aria-label','Meet Yuzu')
 card.innerHTML='<div class="sittingCat"></div><div><small>Valley guardian</small><h2>Hi, I’m Yuzu.</h2><p>I grow groves and bring springs to dry ground. Claim a parcel and plant your first grove. Feed me to strengthen my next blessing.</p></div><button aria-label="Dismiss greeting">×</button>'
 document.body.append(card)
 const paint=()=>{const icon=yuzuSkin(12);if(!icon||!card.isConnected)return;const canvas=document.createElement('canvas');canvas.className='sittingCat';canvas.width=canvas.height=160;canvas.style.background='none';canvas.getContext('2d').drawImage(icon,0,0,160,160);card.querySelector('.sittingCat').replaceWith(canvas)}
 if(catImage.naturalWidth)paint();else catImage.addEventListener('load',paint,{once:true})
 const dismiss=()=>card.remove()
 card.querySelector('button').onclick=dismiss
 setTimeout(dismiss,13000)
}

let yuzuPulseAt=0,yuzuPulseStrength=0,yuzuLastHarvest=0,yuzuHarvestWorld='',yuzuEffects=[];
let lastYuzuBuzz=-Infinity,lastYuzuArrival=null
function yuzuImpact(c,time){
 let x=P.mode==='map'?cx:pos[0],z=P.mode==='map'?cz:pos[2],distance=Math.hypot(x-c.x,z-c.z),strength=clamp(1-distance/7,0,1);
 if(c.f>.97)strength=Math.min(1,strength*1.35);
 yuzuPulseAt=performance.now();yuzuPulseStrength=strength;
 // Keep visual footsteps independent. Only a nearby arrival can tap
 // the active controller, and never interrupt the player's tool feedback.
 if(reduce||c.f<=.97||distance>2.5||!padActive||!attached?.connected||
    stewardshipBeam||yuzuPulseAt-lastYuzuBuzz<4000)return
 const arrival=printWorld+'-'+c.m.arrive
 if(lastYuzuArrival===arrival)return
 lastYuzuArrival=arrival
 lastYuzuBuzz=yuzuPulseAt
 try{
  attached.vibrationActuator?.playEffect('dual-rumble',{
   duration:32,strongMagnitude:strength*.06,weakMagnitude:strength*.10
  })?.catch(()=>{})
 }catch{}
}
function yuzuCameraPulse(now){
 if(reduce)return 0;
 let t=(now-yuzuPulseAt)/1000;
 return t<.45?yuzuPulseStrength*Math.exp(-t*10)*Math.sin(t*42):0;
}
function drawYuzuHarvest(g,time,map){
 let key=S.code+'-'+P.k+'-'+valleySeed,m=S.w?.miso;
 if(key!==yuzuHarvestWorld){yuzuHarvestWorld=key;yuzuLastHarvest=Math.max(0,(m?.pawSerial||0)-1);yuzuEffects=[]}
 for(let e of m?.pawHarvest||[])if(e.n>yuzuLastHarvest){yuzuEffects.push({...e,at:time});yuzuLastHarvest=e.n}
 yuzuEffects=yuzuEffects.filter(e=>time-e.at<1250).slice(-12);
 for(let e of yuzuEffects){
 let u=clamp((time-e.at)/1250,0,1),p=project(e.x,Math.max(0,surfaceY(e.x,e.z,P.k))+.025,e.z);if(!p)continue;
 let r=clamp((map?scale():W*.66/Math.max(.15,p[2]))*.18,4,60);
 g.save();g.globalAlpha=1-u;g.strokeStyle='#ffc16d';g.lineWidth=1.5;g.beginPath();g.ellipse(p[0],p[1],r*(.4+u*1.6),r*(.2+u*.7),0,0,tau);g.stroke();
 if(!reduce)for(let j=0;j<9;j++){let a=j*2.399,rr=r*u*(.6+rand(j)),x=p[0]+cos(a)*rr,y=p[1]+sin(a)*rr*.4-r*Math.sin(u*Math.PI)*rand(j+19);g.fillStyle=u<.4?'#fff0a5':u<.75?'#ff8e38':'#a04928';g.fillRect(x,y,Math.max(1,r*.09*(1-u)),Math.max(1,r*.09*(1-u)))}
 if(!cleanHud&&e.owner===P.id){g.textAlign='center';g.font='bold 12px system-ui';g.fillStyle='#ffe2a0';g.fillText('+'+e.gain+' '+e.resource,p[0],p[1]-r*(.8+u))}
 g.restore()
 }
}

const catFootAnchors=[.864,.857,.860,.857,.856,.853,.853,.856,.971,.971,.968,.968,.908,.837,.746,.801]
function catFootLine(frame){return catFootAnchors[frame]??.86}
