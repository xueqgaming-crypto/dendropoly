const LIMIT=Math.PI/2-.004
let velocityX=0,velocityZ=0,bob=0,stride=0,jumpHeld=false,coyote=0,jumpBuffer=0
let breeze=0,breezeAngle=0,gustStart=0,gustLength=0,nextGust=0,windGain,windCtx,lookDrag=null,trackCat=false
function startWind(){
 if(windCtx){windCtx.resume();return}
 if(!window.AudioContext)return
 windCtx=new AudioContext()
 const noise=windCtx.createBuffer(1,windCtx.sampleRate*4,windCtx.sampleRate),data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const source=windCtx.createBufferSource(),filter=windCtx.createBiquadFilter()
 source.buffer=noise;source.loop=true;filter.type='lowpass';filter.frequency.value=570
 windGain=windCtx.createGain();windGain.gain.value=0
 source.connect(filter).connect(windGain).connect(windCtx.destination);source.start()
}
function resetFeet(){
 edgeTurn=0
 velocityX=velocityZ=vy=bob=stride=coyote=jumpBuffer=0
 jumpHeld=false;lookDrag=null;trackCat=false;nextGust=performance.now()*.001+2.5
}
function wind(now){
 if(now>=nextGust){
 gustStart=now;gustLength=2+Math.random()*3;breezeAngle=Math.random()*tau
 nextGust=now+gustLength+5+Math.random()*13
 }
 breeze=now<gustStart+gustLength?sin((now-gustStart)/gustLength*Math.PI)**2:0
 if(reduce)breeze=0
 if(windGain)windGain.gain.setTargetAtTime(music.paused?0:breeze*.36,windCtx.currentTime,.16)
}
function turnView(x,y){
 yaw+=x;pitch=clamp(pitch+y,-LIMIT,LIMIT)
}
let edgeTurn=0
function turnMouse(e){
 edgeTurn=0
 if(!P||P.mode==='map')return
 if(!lookDrag&&e.target===canvas&&tab==='Explore'&&!document.pointerLockElement){
 edgeTurn=e.clientX<18?(e.clientX-18)/18:e.clientX>W-18?(e.clientX-W+18)/18:0
 turnView(e.movementX*sensitivity,-e.movementY*sensitivity);return
 }
 if(document.pointerLockElement===canvas){turnView(e.movementX*sensitivity,-e.movementY*sensitivity);return}
 if(lookDrag){
 turnView((e.clientX-lookDrag[0])*sensitivity,(lookDrag[1]-e.clientY)*sensitivity)
 lookDrag=[e.clientX,e.clientY]
 }
}
function enterLook(e){
 if(document.pointerLockElement===canvas){
 if(buildMode)editBlock(e.button===2)
 else if(e.button===0)attack()
 return
 }
 lookDrag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
 if(e.pointerType==='mouse'&&e.button===0&&canvas.requestPointerLock){
 try{canvas.requestPointerLock()?.catch(()=>tell('Move the mouse to look • arrow keys also turn'))}catch{tell('Drag to look')}
 }
}
document.onpointerlockchange=()=>{
 lookDrag=null;keys={}
 if(!document.pointerLockElement){
 if(!skipUnlock&&!menu.open&&P?.mode==='surface')escapeMenu()
 skipUnlock=false
 }
}
document.onpointerlockerror=()=>tell('Move the mouse to look • arrow keys also turn')
canvas.oncontextmenu=e=>e.preventDefault()
// Match the standing tree slots and seeded trunk coordinates used by the renderer.
function treeTrunkCollision(x,y,z,fromX=x,fromZ=z,cache={}){
 // Every trunk is inset by at least .08 and its combined collision
 // radius is at most .061. Adjacent parcels cannot overlap this point.
 const i=indexAt(x,z),k=P.k
 if(cache.i!==i){
  cache.i=i
  cache.slots=treeSlots(S.w,i,k,terrainTiles)
 }
 for(const j of cache.slots){
  const seed=i*100+k*99+j
  const X=tx(i)+.08+rand(seed+10)*.84,Z=tz(i)+.08+rand(seed+45)*.84
  const radius=.043+rand(seed+34)*.018
  const d=(x-X)**2+(z-Z)**2
  // Allow escape if a tree grows around the player.
  if(d>=radius*radius||d>(fromX-X)**2+(fromZ-Z)**2)continue
  const base=surfaceY(X,Z,k)
  if(base>=.025&&y>=base&&y-EYE<=base+.35)return true
 }
 return false
}
function collides(x,y,z){
 let h=homeAt(S.w,x,z)
 if(!h)return false
 for(let dx of [-.013,.013])for(let dz of [-.013,.013])for(let dy of [-EYE+.004,-.036,.005])
 if(blockAt(h,x+dx,y+dy,z+dz))return true
 return false
}
function floorAt(x,z,y){
 let base=Math.max(0,surfaceY(x,z,P.k))+wallFloor(S.w,x,z),h=homeAt(S.w,x,z)
 if(!h)return base
 for(let dx of [-.013,.013])for(let dz of [-.013,.013]){
 for(let j=Math.min(9,Math.floor((y-EYE-h.base+.024)/BLOCK));j>=0;j--){
 if(blockAt(h,x+dx,h.base+(j+.5)*BLOCK,z+dz)){base=Math.max(base,h.base+(j+1)*BLOCK);break}
 }}
 return base
}
function move(dt){
 if(P.mode!=='surface'&&windGain)windGain.gain.value=0
 if(P.mode==='map'){moveWorldCamera(dt);return}
 if(P.ride!=null)return
 if(edgeTurn&&!padActive&&!document.pointerLockElement&&tab==='Explore')turnView(edgeTurn*dt*2.45,0)
 let input=padActive?padKeys:keys
 turnView(dt*1.85*((keys.ArrowRight||0)-(keys.ArrowLeft||0)),dt*1.55*((keys.ArrowUp||0)-(keys.ArrowDown||0)))
 let f=(input.KeyW||0)-(input.KeyS||0),r=(input.KeyD||0)-(input.KeyA||0),norm=Math.max(1,Math.hypot(f,r))
 if(P.mode==='flight'){
 pos[1]+=f*sin(pitch)*dt*21;f*=cos(pitch)
 pos[0]+=(f*sin(yaw)+r*cos(yaw))*dt*21;pos[2]+=(f*cos(yaw)-r*sin(yaw))*dt*21
 return
 }
 wind(performance.now()*.001)
 let speed=(input.ShiftLeft?.385:.212)/norm
 let h=homeAt(S.w,pos[0],pos[2]),shelter=h&&Object.keys(h.cells).length>0?.15:1
 let drift=shelter*breeze*.012
 let vx=(f*sin(yaw)+r*cos(yaw))*speed+drift*sin(breezeAngle)
 let vz=(f*cos(yaw)-r*sin(yaw))*speed+drift*cos(breezeAngle)
 if(input.Space&&!jumpHeld)jumpBuffer=.16
 jumpHeld=!!input.Space
 const trunks={},gravity=planet(P.k).g
 let steps=Math.max(1,Math.ceil(dt*100)),delta=dt/steps
 for(let j=0;j<steps;j++){
 let feet=floorAt(pos[0],pos[2],pos[1])+EYE,grounded=pos[1]<feet+.004&&vy<=0
 coyote=grounded?.11:Math.max(0,coyote-delta)
 let weight=1-Math.exp(-delta*(grounded?15:5))
 velocityX+=(vx-velocityX)*weight;velocityZ+=(vz-velocityZ)*weight
 if(jumpBuffer>0&&coyote>0){vy=.44*Math.sqrt(gravity);jumpBuffer=coyote=0}
 jumpBuffer-=delta
 for(let dim of [0,2]){
 let old=pos[dim]
 pos[dim]=clamp(old+delta*(dim?velocityZ:velocityX),MIN+.04,MAX-.04)
 let floor=floorAt(pos[0],pos[2],pos[1])+EYE
 if(treeTrunkCollision(pos[0],pos[1],pos[2],dim===0?old:pos[0],dim===2?old:pos[2],trunks)){pos[dim]=old;if(dim===0)velocityX=0;else velocityZ=0;continue}
 if(collides(pos[0],pos[1],pos[2])){
 let base=homeAt(S.w,pos[0],pos[2])?.base
 if(grounded&&base!=null&&Math.abs(pos[1]-EYE-base)<.008&&!collides(pos[0],base+EYE+BLOCK,pos[2]))pos[1]=base+EYE+BLOCK
 else pos[dim]=old
 }else if(floor>pos[1]+.04)pos[dim]=old
 }
 vy-=1.18*gravity*delta
 let next=pos[1]+vy*delta,base=floorAt(pos[0],pos[2],pos[1])+EYE
 if(vy>0&&collides(pos[0],next,pos[2])){vy=0;next=pos[1]}
 if(next<=base){next=base;vy=0}
 pos[1]=next
 }
 let rate=Math.hypot(velocityX,velocityZ)
 const beat=Math.floor(stepPhase/Math.PI)
 stepPhase+=dt*rate*41
 if(vy===0&&rate>.06&&Math.floor(stepPhase/Math.PI)!==beat&&typeof playFootfall==='function'){
  playFootfall(surfaceClass(pos[0],pos[2],P.k,terrainTiles),beat)
 }
 stride+=(clamp(rate*4,0,1)*(vy===0?1:0)-stride)*(1-Math.exp(-dt*10))
 bob=reduce?0:.00165*sin(stepPhase)*stride+.0011*breeze*sin(performance.now()*.005)
}

let offer=null
function updateFrontier(surface){
 let el=document.getElementById('frontier')
 offer=null
 if(!surface||buildMode||!S.w){el.hidden=true;return}
 let here=indexAt(pos[0],pos[2]),region=regions[biome(here,P.k)]
 let text=region[0]+(S.w.tiles[here]?.id===P.id?' · Yours':!core(pos[0],pos[2])&&!S.w.tiles[here]?' · Unclaimed frontier':'')
 for(let d=.04;d<1.06;d+=.05){
 let x=pos[0]+sin(yaw)*d,z=pos[2]+cos(yaw)*d,i=indexAt(x,z)
 if(i===here)continue
 if(!inBounds(x,z)){text+=' · Outer limit';break}
 if(canExpand(S.w,i,P.k)){
 let cost=frontierCost(i,P.k),r=P.bag.wood>=cost?'wood':'food'
 offer={i,r};text+=' → '+regions[biome(i,P.k)][0]+'  ·  Expand '+sector(i)+'  · −'+cost+' '+r
 break
 }
 if(surfaceY(x,z,P.k)<=0){text+=' · Water ahead';break}
 }
 if(!offer&&canExpand(S.w,here,P.k)){
 let cost=frontierCost(here,P.k),r=P.bag.wood>=cost?'wood':'food'
 offer={i:here,r};text+=' · Expand here · −'+cost+' '+r
 }
 text+=salvageSite(S.w,parcelInSight(),P.id)?' · G dismantles structure':' · G harvest'
 el.hidden=false;if(el.textContent!==text)el.textContent=text
}
function takeOffer(){if(offer)send('claim',{...offer});else tell('Look toward unclaimed dry land')}

// Resolve a patch of ground from the center ray. If looking at sky, use the ground underfoot.
function parcelInSight(){
 let current=indexAt(pos[0],pos[2])
 for(let d=.025;d<1.75;d+=.024){
 let x=pos[0]+sin(yaw)*cos(pitch)*d,z=pos[2]+cos(yaw)*cos(pitch)*d
 if(!inBounds(x,z))break
 if(cameraY+sin(pitch)*d<=Math.max(0,surfaceY(x,z,P.k)))return indexAt(x,z)
 }
 return current
}
function fieldPanel(name){
 if(!S.w)return tell('Scan a site and establish a colony first')
 if(document.pointerLockElement)releasePointer()
 selected=parcelInSight()
 keys={};tab=name;panel.scrollTop=0;render()
}
function facePoint(x,y,z){
 let [a,b,d]=bearing([pos[0],cameraY,pos[2]],[x,y,z])
 yaw+=Math.atan2(sin(a-yaw),cos(a-yaw));pitch=clamp(b,-LIMIT,LIMIT)
 return Math.round(20*d)
}
function findResident(type){
 let a=residents.find(a=>!a.wild&&a.type===type)
 if(!a)return
 let [x,z,y]=pose(a,Date.now()+offset)
 let distance=facePoint(x,Math.max(0,surfaceY(x,z,P.k))+y+.046,z)
 tell(names[type]+' • '+sector(a.site)+' • '+distance+' m')
}
function fieldSelect(){
 let current=indexAt(pos[0],pos[2]),aimed=parcelInSight()
 let nearby=Object.keys(S.w.tiles).map(Number).filter(i=>S.w.tiles[i].id===P.id).sort((a,b)=>Math.hypot(tx(a)+.5-pos[0],tz(a)+.5-pos[2])-Math.hypot(tx(b)+.5-pos[0],tz(b)+.5-pos[2]))
 let ids=[...new Set([selected,current,aimed,...nearby])]
 return '<div class="fieldselect"><small>Manage parcel</small><select aria-label="Manage parcel" id="parcel">'+ids.map(i=>{
 let t=S.w.tiles[i]
 return '<option value="'+i+'">'+sector(i)+(i===current?' · Here':i===aimed?' · In sight':'')+' · '+(t?plans[t.kind]?.[0]||'Claimed':'Wild')+'</option>'
 }).join('')+'</select></div>'
}
function highlightParcel(){
 if(document.pointerLockElement||buildMode||!['Build','Land','Terrain','Life'].includes(tab))return
 let x=tx(selected),z=tz(selected)
 ctx.save();ctx.strokeStyle='#fff5ac';ctx.lineWidth=2
 for(let j=0;j<4;j++){
 let prev
 for(let k=0;k<=36;k++){
 let X=x+[k/36,1,1-k/36,0][j],Z=z+[0,k/36,1,1-k/36][j]
 let p=project(X,Math.max(0,surfaceY(X,Z,P.k))+.008,Z)
 if(prev&&p){ctx.beginPath();ctx.moveTo(prev[0],prev[1]);ctx.lineTo(p[0],p[1]);ctx.stroke()}prev=p
 }}
 ctx.restore()
}

// Decode once. Run one pressure jet through a gain envelope per sustained
// beam, independent of how many targets are harvested during the hold.
let torchClip,torchLoading=false,torchVoice
function primeTorch(){
 if(torchLoading||torchClip||!windCtx)return
 torchLoading=true
 fetch('/torch').then(r=>r.arrayBuffer()).then(b=>windCtx.decodeAudioData(b))
 .then(clip=>{torchClip=clip}).catch(()=>{torchLoading=false})
}
function torch(active){
 if(!active||!soundEnabled||document.hidden||menu.open||fieldGuide.open){
 if(!torchVoice)return
 let {source,gain}=torchVoice,t=windCtx.currentTime
 gain.gain.setTargetAtTime(0,t,.055)
 source.stop(t+.38);torchVoice=null
 return
 }
 if(torchVoice||!windCtx||!torchClip||windCtx.state!=='running')return
 let source=windCtx.createBufferSource(),gain=windCtx.createGain(),t=windCtx.currentTime
 source.buffer=torchClip;source.loop=true
 // Keep the torch soft and steady without filtering wind or music.
 const warmth=windCtx.createBiquadFilter()
 warmth.type="lowpass";warmth.frequency.value=1250;warmth.Q.value=-3
 source.playbackRate.value=.87
 gain.gain.setValueAtTime(0,t);gain.gain.setTargetAtTime(.10,t,.085)
 source.connect(warmth).connect(gain).connect(windCtx.destination)
 source.onended=()=>{source.disconnect();warmth.disconnect();gain.disconnect()}
 source.start(t);torchVoice={source,gain}
}
addEventListener('blur',()=>torch(false))
document.addEventListener('visibilitychange',()=>torch(false))

let worldMouse=null;
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')worldMouse={x:e.clientX,y:e.clientY,over:e.target===canvas}},true);
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)worldMouse=null});
window.addEventListener('blur',()=>{worldMouse=null});
function moveWorldCamera(dt){
 if(wide||cinema||menu.open||fieldGuide.open||frontierDialog||document.hidden||rotateDrag||drag||held)return;
 let active=document.activeElement;if(active?.matches('input,textarea,select,[contenteditable=true]'))return;
 let x=(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),y=(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0);
 if(!padActive&&worldMouse?.over&&document.elementFromPoint(worldMouse.x,worldMouse.y)===canvas){
 let edge=36,rect=canvas.getBoundingClientRect(),right=!cleanHud&&W>740&&!document.getElementById('panel')?.hidden?Math.min(rect.right,W-245):rect.right;
 if(worldMouse.x<rect.left+edge)x-=clamp((rect.left+edge-worldMouse.x)/edge,0,1);
 if(worldMouse.x>right-edge&&worldMouse.x<=right+2)x+=clamp((worldMouse.x-right+edge)/edge,0,1);
 if(worldMouse.y<rect.top+edge)y-=clamp((rect.top+edge-worldMouse.y)/edge,0,1);
 if(worldMouse.y>rect.bottom-edge)y+=clamp((worldMouse.y-rect.bottom+edge)/edge,0,1);
 }
 if(!x&&!y)return;
 let speed=dt*(keys.ShiftLeft||keys.ShiftRight?6:3.2)/Math.max(.5,zoom)/Math.max(1,Math.hypot(x,y));
 let u=(x*cos(mapRoll)+y*sin(mapRoll))*speed,v=(-x*sin(mapRoll)+y*cos(mapRoll))*speed/Math.max(.22,sin(mapTilt));
 let nx=clamp(cx+u*cos(angle)+v*sin(angle),MIN,MAX),nz=clamp(cz-u*sin(angle)+v*cos(angle),MIN,MAX);
 if(nx!==cx||nz!==cz){cx=nx;cz=nz;dirty=true}
}
