const catImage=new Image()
catImage.src='/miso'
// Preserve the hand-drawn strokes and transparent whiskers. Cache each
// finished pose for the journal, map and WebGL upload.
const yuzuSkins=[]
function yuzuSkin(frame){
 if(yuzuSkins[frame])return yuzuSkins[frame]
 const tile=document.createElement('canvas'),s=catImage.naturalWidth/4,n=512
 tile.width=tile.height=n
 const g=tile.getContext('2d')
 g.imageSmoothingQuality='high'
 g.drawImage(catImage,frame%4*s+1,(frame>>2)*s+1,s-2,s-2,1,1,n-2,n-2)
 const image=g.getImageData(0,0,n,n),p=image.data,src=p.slice(),row=n*4
 for(let i=3*row+12;i<p.length-3*row-12;i+=4){
  if(!src[i+3])continue
  const r=src[i],b=src[i+2],green=src[i+1]
  const l=.27*r+.63*green+.1*b
  const ink=clamp((140-l)/95,0,1)
  const orange=clamp((r-green-14)/64,0,1)
  const edge=clamp((src[i+3]-src[i-2*row-5])/255,0,1)
  const detail=clamp((green-(src[i-7]+src[i+9]+src[i-2*row+1]+src[i+2*row+1])*.25)*.46,-20,14)
  const glow=edge*(1-ink)
  p[i]=r+detail+orange*10+glow*42+ink*5
  p[i+1]=green+detail-orange*10+glow*29-ink*9
  p[i+2]=b+detail+6-orange*13+ink*10+glow*12
  // Jewel-green iris pixels, excluding cream fur and dark lashes.
  if(green>r+3&&green>b+10&&l>48){
   p[i]=r*.78;p[i+1]=green*1.12;p[i+2]=b+27
  }
 }
 g.putImageData(image,0,0)
 return yuzuSkins[frame]=tile
}
const gifts={spring:'Moon spring',rise:'Cedar ridge',bloom:'Sun meadow'}
function sector(i){return i<324?String.fromCharCode(65+tx(i))+(1+tz(i)):'['+tx(i)+', '+tz(i)+']'}
let catRect=null
function catLocation(){
 let m=S.w?.miso
 if(!m)return null
 let day=S.day+clamp((Date.now()+offset-S.tick)/5000,0,1.3),f=clamp((day-m.start)/(m.arrive-m.start),0,1)
 let a=lot(m.from,P.k),b=lot(m.to,P.k),u=clamp((f-.15)/.73,0,1),turn=sin(u*Math.PI)*.33
 let x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u+turn
 let t=S.w.twister
 if(t){let g=chaseAt(t,Math.min(day,t.end??day)),blend=clamp((day-(t.end??day))/Math.max(.5,t.start+5-(t.end??day)),0,1);x=g.x+(x-g.x)*blend;z=g.z+(z-g.z)*blend;u=.5;a={x:0,z:0};b=g}
 let y=Math.max(0,surfaceY(x,z,P.k))
 return {m,f,x,z,y,u,dx:b.x-a.x,dz:b.z-a.z}
}
let prints=[],lastBeat=-1,printWorld=''
const pawUniforms=new Float32Array(40)
function updatePaws(time){
 let key=S.code+'-'+P.k+'-'+valleySeed
 if(key!==printWorld){prints=[];printWorld=key}
 let c=catLocation(),beat=Math.floor(time*.005/Math.PI)
 if(c&&c.u>0&&c.u<1&&beat!==lastBeat&&!S.paused){
 let a=Math.atan2(c.dz,c.dx),s=beat%2?1:-1,r=(1.02+.05*c.m.power)*.41
 let x=c.x+r*(.48*cos(a)-s*.292*sin(a)),z=c.z+r*(.48*sin(a)+s*.292*cos(a))
 let i=indexAt(x,z),t=terrainTiles[i],u=x-tx(i),v=z-tz(i)
 if(surfaceClass(x,z,P.k,terrainTiles)==='land'&&!t?.yard&&(!t||['plot','grove','bloom'].includes(t.kind))&&
 !streets(i,t).some(([a,b,c,d])=>Math.hypot(x-clamp(x,a,c),z-clamp(z,b,d))<.185)){
 prints.unshift({x,z,a,at:time})
 }
 }
 if(c&&beat!==lastBeat&&!S.paused&&(c.u>0&&c.u<1||c.f>.97))yuzuImpact(c,time);
 lastBeat=beat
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
 let r=map?scale()*.132:W*.085/p[2]
 g.save();g.translate(p[0],p[1]);g.globalAlpha=force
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
 if(!state)return
 let {m,f,x,z,y,u,dx,dz}=state,p=project(x,y,z)
 if(map&&!p)return
 let size=1.02+.05*m.power,r=map?clamp(scale()*(.98+.037*m.power),60,220):W*.66*size/Math.max(.1,p?.[2]||.1)
 let [X,Y]=p||[0,0]
 if(map&&(X<-r||X>W+r||Y<-r||Y>H+r))return
 let facing=dx*cos(map?angle:yaw)-dz*sin(map?angle:yaw),seconds=time*.001
 let walking=u>0&&u<1,frame=walking?Math.floor(seconds*8)%8:f<.061&&m.count?13:f<.15?10:f>.97?14:12
 let eating=m.meal&&time-m.meal.at<1900
 if(eating)frame=11
 let jump=f>.97?sin((f-.97)/.03*Math.PI)*r*.18:0
 if(!map&&drawGiant&&!failedGL){drawGiant(state,frame,facing>0,size,jump/r,time);return}
 if(!p)return
 g.save();g.translate(X,Y)
 disk(g,0,0,r*.39,'#26361f55',r*.112)
 let light=g.createRadialGradient(0,-r*.28,0,0,-r*.28,r*.67)
 light.addColorStop(0,'#fff6a924');light.addColorStop(1,'#fff2aa00');g.fillStyle=light;g.fillRect(-r,-r,r*2,r*2)
 g.lineWidth=1.4;g.strokeStyle='#ffe897'
 for(let i=0;i<2;i++){
 let radius=r*(.39+.055*i+.022*sin(seconds*3))
 g.beginPath();g.ellipse(0,0,radius,radius*.32,0,0,tau);g.stroke()
 }
 if(f<.15&&m.count){
 let radius=r*(.55+f*8);g.strokeStyle='rgba(255,248,173,'+(1-f/.15)+')'
 g.beginPath();g.ellipse(0,0,radius,radius*.52,0,0,tau);g.stroke()
 }
 for(let j=0;j<8;j++){let a=j*2.4+seconds*.9;disk(g,cos(a)*r*.48,-((j*.31+seconds*.36)%1)*r,1.5,'#fff7a9')}
 if(catImage.naturalWidth){g.save();if(facing>0)g.scale(-1,1);g.drawImage(yuzuSkin(frame),-r*.5,-r*catFootLine(frame)-jump,r,r);g.restore()}
 if(map){
 let top=-r*(walking?.81:.99)-jump
 g.fillStyle='#19392fde';g.beginPath();g.roundRect(-34,top-18,68,19,9);g.fill()
 g.fillStyle='#ffec9b';g.font='bold 11px system-ui';g.textAlign='center';g.fillText(eating?'♥  +1':'✦  YUZU',0,top-5)
 catRect=[X,Y,r]
 }
 g.restore()
}
function guardianMenu(){
 let m=S.w?.miso
 if(!m)return '<h1>Yuzu</h1><p>Establish a settlement to awaken the guardian here.</p>'
 let log=m.history.map(h=>'<p>Day '+h.day+' · '+sector(h.i)+' · '+gifts[h.effect]+(h.storm?' · Storm shield':'')+'</p>').join('')
 let intro='<small>World guardian · Power '+m.power+'</small><h1>Yuzu</h1><p>Heading to '+sector(m.to)+' to create a <b>'+gifts[m.action]+'</b> on day '+m.arrive+'.</p>'
 let visitor=residents.find(a=>a.wild&&a.type!=='bird'&&!m.away?.[a.seed])
 return intro+btn('Find Yuzu','locate','','main')+(visitor?btn('Feed a wild '+names[visitor.type].toLowerCase(),'guest',visitor.seed):'')+'<p>Drag wildlife onto Yuzu or use Life to feed a resident. Each meal adds strength to the next blessing.</p><b>Meals '+(m.fed||0)+' / 3</b><progress max="3" value="'+(m.fed||0)+'"></progress>'+'<p>One guardian roams this world. Higher eras strengthen blessings. Yuzu shapes unclaimed land and leaves buildings untouched.</p><hr><small>Offer 3 food · '+sector(selected)+'</small><p>Select your land and request the next blessing nearby. The current journey finishes first.</p>'+(m.request?'<p>Queued · '+gifts[m.request.effect]+' near '+sector(m.request.i)+'</p>':btn('Spring · purify water','wish','spring')+btn('Ridge · enrich soil','wish','rise')+btn('Meadow · clear vines','wish','bloom'))+'<hr><small>'+m.count+' blessings</small>'+log+'<p>The 16 most recent landscapes can coexist. Claim one to take over its care.</p>'
}

// The guardian shares the valley depth attachment. Separate mip chains keep
// adjacent poses out of the silhouette when she is only a few pixels tall.
// Sculpt a relief from the ink silhouette once per pose. The distance field
// rounds narrow paws and whisker tufts separately from the broader torso.
function guardianRelief(tile,frame){
 const n=80,w=n+1,count=w*w
 const c=document.createElement('canvas');c.width=c.height=w
 const g=c.getContext('2d')
 g.drawImage(tile,0,0,w,w)
 const pixels=g.getImageData(0,0,w,w).data
 let d=new Float32Array(count),tmp=new Float32Array(count)
 for(let i=0;i<count;i++)if(i%w&&i%w<n&&i>=w&&i<count-w&&pixels[i*4+3]>85)d[i]=n
 for(let dir of [1,-1]){
  for(let j=w;j<count-w;j++){
   const i=dir===1?j:count-1-j,k=i-dir*w
   if(d[i])d[i]=Math.min(d[i],d[i-dir]+1,d[k]+1,d[k-dir]+1.414,d[k+dir]+1.414)
  }
 }
 for(let i=0;i<count;i++){
  const x=i%w/n,y=Math.floor(i/w)/n
  const cheek=frame<8?Math.exp(-65*((x-.24)**2+(y-.36)**2)):0
  d[i]=.125*Math.sqrt(1-Math.exp(-d[i]*.14))*(1+.23*cheek)
 }
 for(let pass=0;pass<5;pass++){
  for(let i=w+1;i<count-w-1;i++)tmp[i]=(d[i]*4+d[i-1]+d[i+1]+d[i-w]+d[i+w])*.125
  ;[d,tmp]=[tmp,d]
 }
 const vertices=new Float32Array(count*5),indices=[]
 for(let i=0;i<count;i++){
  const x=i%w,y=Math.floor(i/w)
  vertices[i*5]=x/n-.5;vertices[i*5+1]=1-y/n;vertices[i*5+2]=d[i]
  vertices[i*5+3]=((d[i-1]||0)-(d[i+1]||0))*n*.5
  vertices[i*5+4]=((d[i+w]||0)-(d[i-w]||0))*n*.5
  if(x<n&&y<n&&(d[i]+d[i+1]+d[i+w]+d[i+w+1])>0)
   indices.push(i,i+w,i+1,i+1,i+w,i+w+1)
 }
 return {vertices,indices:new Uint16Array(indices)}
}
let drawGiant
function giantPass(gl,program){
 const shader=program(`attribute vec3 position;
 attribute vec2 slope;
 uniform vec2 motion;
 varying vec3 normal;
 uniform vec4 view,anchor,pose;
 varying vec2 uv;
 varying float depth,height;
 void main(){
  vec3 v=anchor.xyz;
  v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
  float bulge=position.z*motion.x;
  v.x+=(position.x*pose.y+bulge*motion.y)*anchor.w;
  v.z-=bulge*anchor.w;
  normal=vec3(slope.x*pose.y+motion.y,slope.y,1.);
  v.y+=(position.y+pose.x)*anchor.w;
  height=v.y+pose.w;
  v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
  depth=v.z;
  uv=vec2(.5+position.x,1.-position.y);
  gl_Position=vec4(v.x*1.32,v.y*pose.z*1.32,v.z*1.001-.012,v.z);
 }`,`uniform sampler2D coat;
 varying vec3 normal;
 uniform float storm;
 varying vec2 uv;
 varying float depth,height;
 void main(){
  vec4 p=texture2D(coat,uv);
  if(p.a<.18)discard;
  vec3 N=normalize(normal);
  float light=dot(N,vec3(-.43,.74,.51));
  float nearWeight=1.-smoothstep(3.,8.,depth);
  float shade=mix(smoothstep(-.65,.86,light),.68*smoothstep(-.12,.02,light)+.32*smoothstep(.53,.68,light),nearWeight);
  vec3 fill=mix(vec3(.78,.73,.86),vec3(1.07,1.04,1.01),shade);
  float rim=smoothstep(.26,.74,1.-N.z)*smoothstep(-.06,.7,N.y-.25*N.x);
  float ink=smoothstep(.15,.52,p.g/max(.18,p.a));
  p.rgb=p.rgb*fill+vec3(1.,.76,.42)*(.32*rim*p.a*ink*nearWeight);
  float haze=.91*(1.-exp(-(.013+storm*.013)*depth*depth));
  vec3 horizon=mix(vec3(.51,.61,.57),vec3(.91,.82,.68),clamp(height*.22,0.,1.));
  gl_FragColor=vec4(mix(p.rgb,horizon*p.a,haze),p.a);
 }`)
 const loc=name=>gl.getUniformLocation(shader,name)
 const view=loc('view'),anchor=loc('anchor'),pose=loc('pose'),storm=loc('storm'),coat=loc('coat')
 const motion=loc("motion"),slope=gl.getAttribLocation(shader,"slope"),frames=[]
 return ({x,y,z,dx:travelX,dz:travelZ},frame,flip,size,jump,time)=>{
  if(!catImage.naturalWidth)return
  let dx=x-pos[0],dz=z-pos[2],forward=dx*sin(yaw)+dz*cos(yaw)
  if(forward>11.6||forward<.025)return
  gl.activeTexture(gl.TEXTURE5)
  if(!frames[frame]){
   const tile=yuzuSkin(frame)
   const mesh=guardianRelief(tile,frame)
   const part=frames[frame]={coat:gl.createTexture(),v:gl.createBuffer(),i:gl.createBuffer(),count:mesh.indices.length}
   gl.bindBuffer(gl.ARRAY_BUFFER,part.v)
   gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.i)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW)
   gl.bindTexture(gl.TEXTURE_2D,frames[frame].coat)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  }else gl.bindTexture(gl.TEXTURE_2D,frames[frame].coat)
  gl.activeTexture(gl.TEXTURE0)
  gl.useProgram(shader)
  gl.uniform1i(coat,5)
  gl.uniform1f(storm,front?1:0)
  gl.uniform4f(view,sin(yaw),cos(yaw),sin(pitch),cos(pitch))
  gl.uniform4f(anchor,dx,y-cameraY,dz,size)
  gl.uniform4f(pose,catFootLine(frame)-1+jump,flip?-1:1,W/H,cameraY)
  const part=frames[frame],turn=(travelX*sin(yaw)+travelZ*cos(yaw))/Math.max(.1,Math.hypot(travelX,travelZ))
  gl.uniform2f(motion,clamp(forward/2,.12,1)*(1+.035*sin(time*.003)),turn*.16*(flip?1:-1))
  gl.bindBuffer(gl.ARRAY_BUFFER,part.v)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.i)
  for(let i=1;i<=3;i++)gl.disableVertexAttribArray(i)
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0)
  gl.enableVertexAttribArray(slope);gl.vertexAttribPointer(slope,2,gl.FLOAT,false,20,12)
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0)
  gl.disableVertexAttribArray(slope)
  gl.disable(gl.BLEND)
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
 if(e.owner===P.id){g.textAlign='center';g.font='bold 12px system-ui';g.fillStyle='#ffe2a0';g.fillText('+'+e.gain+' '+e.resource,p[0],p[1]-r*(.8+u))}
 g.restore()
 }
}

const catFootCache=new Map();
function catFootLine(frame){
 if(catFootCache.has(frame))return catFootCache.get(frame);
 if(!catImage.naturalWidth)return .91;
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),sw=catImage.naturalWidth/4;
 g.drawImage(catImage,frame%4*sw,Math.floor(frame/4)*sw,sw,sw,0,0,128,128);
 let data=g.getImageData(0,0,128,128).data,foot=.91;
 for(let y=127;y>50;y--){let solid=0;for(let x=25;x<104;x++)if(data[(y*128+x)*4+3]>190)solid++;if(solid>=5){foot=(y+.5)/128;break}}
 catFootCache.set(frame,foot);return foot
}
