// All damage is decided by the server. These local records only drive feedback.
let heldPest=null,combatImpacts=[],combatGrace=0
function activeSiege(){
 if(S?.w?.singularity&&!S.w.singularity.done)return
 const groups=S?.w?.termites
 return groups?.[P.id]||Object.values(groups||{}).find(a=>a.hp.some(Boolean))
}
function pointAtSite(i){
 if(!validPlot(i))return
 const x=tx(i)+.5,z=tz(i)+.5
 if(P.mode==='map'){
  wide=0;cx=x;cz=z;zoom=Math.max(zoom,1.28);dirty=true
 }else{
  yaw=Math.atan2(x-pos[0],z-pos[2])
  pitch=Math.atan2(surfaceY(x,z,P.k)+.09-cameraY,Math.hypot(x-pos[0],z-pos[2]))
 }
}
function combatPanel(){
 const a=activeSiege(),offer=laserOffer(S.w,P)
 const upgrade=offer&&!offer.remaining
 let html=''
 if(a){
  const hint=padActive?'Aim and hold LT':P.mode==='surface'?'Aim and hold G':'Press and hold a termite'
  html='<section class="defense-card"><small>Wave '+((a.rank||0)+1)+' · '+sector(a.site)+'</small>'+
   btn('Defend '+(plans[S.w.tiles[a.site]?.kind]?.[0]||'the parcel'),'focusSiege','','main')+
   '<p>'+hint+' · '+laserDamage(P)+' damage per hit</p></section>'
 }
 if(upgrade)html+=btn('Hikaru · Upgrade harvest laser +'+offer.level,'talkCrew',0,'calibration')
 return html
}
function combatUpdate(data,op,opts){
 if(!S?.w||!data.w||P.k!==data.p.k||op==='join'){
  $('fieldChat')?.remove()
  heldPest=null;combatImpacts=[];combatGrace=0;return
 }
 const hit=data.w.wallHit
 if(hit?.owner===P.id&&hit.day!==S.w.wallHit?.day)
  tell('Wall held at '+sector(hit.site)+' · '+(hit.hp?hit.hp+' layers left':'Last layer spent'))
 if(!data.error&&op==='excavate'&&!P.matter&&data.p.matter)
  tell('Matter stored · Rematerializer unlocked'+(navigator.maxTouchPoints||padActive?'':' · Press 4'))
 if(!data.error&&op==='rematerialize'){
  formingWall={i:opts.i,at:performance.now()}
  tell('Wall '+data.w.tiles[opts.i].wall+'/3 · '+data.p.matter+' matter left')
  if(!data.p.matter){desktopStop();stopBeam()}
 }
 const breach=data.w.lastBreach
 if(breach?.owner===P.id&&breach.day!==S.w.lastBreach?.day){
  const x=tx(breach.site)+.5,z=tz(breach.site)+.5
  combatImpacts.push({point:[x,surfaceY(x,z,P.k)+.1,z],at:performance.now(),breach:true})
  tell('Termites damaged '+sector(breach.site)+' · Rebuild from Develop')
 }
 if(data.error)return
 if(op==='laserUpgrade'){
  $('fieldChat')?.remove()
  tell('Laser upgraded · '+laserDamage(data.p)+' damage per hit')
 }
 if(op!=='termiteLaser')return
 const a=S.w.termites?.[opts.owner]
 if(!a||a.id!==opts.swarm)return
 const after=data.w.termites?.[opts.owner],hp=after?.hp[opts.i]||0
 const point=termitePosition(a,opts.i,data.now,S.w)
 combatImpacts.push({point,at:performance.now(),kill:!hp,damage:a.hp[opts.i]-hp})
 if(combatImpacts.length>10)combatImpacts.shift()
 beamRumble(performance.now(),!hp)
 if(soundEnabled&&rewardAudio?.state==='running'&&!menu.open){
  const audio=rewardAudio,at=audio.currentTime
  const osc=audio.createOscillator(),gain=audio.createGain()
  osc.type='triangle';osc.frequency.setValueAtTime(hp?520:280,at)
  osc.frequency.exponentialRampToValueAtTime(hp?210:48,at+.15)
  gain.gain.setValueAtTime(.001,at);gain.gain.linearRampToValueAtTime(hp?.048:.11,at+.008)
  gain.gain.exponentialRampToValueAtTime(.001,at+.24)
  osc.connect(gain);gain.connect(audio.destination);osc.onended=()=>{osc.disconnect();gain.disconnect()}
  osc.start();osc.stop(at+.25)
 }
 if(!after)tell('Swarm cleared · +4 credits')
}
function fireTermite(target,now=performance.now()){
 if(menu.open||choosing||cinema||!target)return
 clearCut()
 combatGrace=now+460
 stewardshipBeam={kind:'harvest',point:target,at:now}
 if(busy||now<beamNext)return
 beamNext=now+laserDelay(P)+45
 send('termiteLaser',{i:target.j,owner:target.owner,swarm:target.swarm,beam:'harvest'})
}
function lockTermite(e){
 if(e.button!==0||e.altKey||!desktopEligible()||interiorRoom)return false
 const lock=document.pointerLockElement||P.mode==='surface'
 const pest=termiteHit(lock?W/2:e.clientX,lock?H/2:e.clientY)
 if(!pest)return false
 heldPest={...pest,pointer:e.pointerId}
 fireTermite(pest)
 return true
}
function releasePest(e){
 if(heldPest&&(!e||heldPest.pointer===e.pointerId))heldPest=null
}
window.addEventListener('pointerup',releasePest,true)
window.addEventListener('pointercancel',releasePest,true)
window.addEventListener('blur',()=>releasePest())
function drawImpacts(g,now){
 if(!combatImpacts.length)return
 g.save()
 for(let j=combatImpacts.length-1;j>=0;j--){
  const a=combatImpacts[j],f=(now-a.at)/(a.breach?1250:a.kill?630:340)
  if(f>=1){combatImpacts.splice(j,1);continue}
  const q=project(...a.point)
  if(!q)continue
  g.save();g.translate(q[0],q[1])
  const radius=(a.breach?120:a.kill?50:23)*Math.sqrt(Math.max(.01,f))
  g.globalAlpha=(1-f)*.85;g.strokeStyle=a.breach?'#ff7148':a.kill?'#ffbd71':'#a4ffff'
  g.lineWidth=2*(1-f)+.6
  if(!reduce){
   g.globalCompositeOperation='lighter'
   g.beginPath();g.ellipse(0,0,radius,.49*radius,0,0,tau);g.stroke()
   g.beginPath()
   for(let i=0,n=fxCount(a.kill?18:7);i<n;i++){
    const angle=i*2.4,d=radius*(.4+rand(i+1))
    const x=d*cos(angle),y=d*sin(angle)+f*f*27
    g.moveTo(x,y);g.lineTo(x*.81,y*.81-3)
   }
   g.stroke()
  }
  if(!cleanHud){
   g.globalCompositeOperation='source-over';g.textAlign='center';g.font='bold 14px system-ui'
   g.shadowColor='#102422';g.shadowBlur=3;g.fillStyle='#fff6ca'
   g.fillText(a.breach?'Breach':'−'+a.damage,0,-21-24*f)
  }
  g.restore()
 }
 g.restore()
}
// A ring marks the actual parcel. At the screen edge it becomes a bearing.
function drawObjective(g,now){
 if(cleanHud||cinema||choosing||wide||interiorRoom||buildMode||P.weapon||!S.w||S.w.singularity&&!S.w.singularity.done)return
 const siege=activeSiege()
 const i=siege?.site??(guide&&!destination?guidedSite:null)
 if(i==null||!validPlot(i))return
 const x=tx(i)+.5,z=tz(i)+.5,map=P.mode==='map'
 const q=project(x,Math.max(0,surfaceY(x,z,P.k))+.035,z)
 const right=W-(map&&W>740?298:32),bottom=H*(map&&W<=740?.56:.82)
 const ox=(right+32)/2,oy=(bottom+92)/2
 const dir=q?Math.atan2(q[1]-oy,q[0]-ox):Math.atan2(x-pos[0],z-pos[2])-yaw-Math.PI/2
 const visible=q&&q[0]>32&&q[0]<right&&q[1]>92&&q[1]<bottom
 const pulse=reduce?0:sin(now*.006)
 g.save();g.strokeStyle=g.fillStyle=siege?'#ff9157':'#fff1a9'
 g.lineWidth=2;g.shadowBlur=4;g.shadowColor='#242a1c'
 if(visible){
  g.translate(q[0],q[1])
  const r=map?clamp(scale()*.56,18,85):clamp(W*.18/q[2],12,65)
  g.globalAlpha=.72;g.rotate(map?mapRoll:0)
  g.beginPath();g.ellipse(0,0,r+pulse*2,r*(map?sin(mapTilt):.32),0,0,tau);g.stroke()
  g.rotate(map?-mapRoll:0);g.translate(0,-r-10+pulse*3);g.rotate(Math.PI/2)
 }else{
  const d=Math.min(Math.max(10,right-ox)/Math.abs(cos(dir)),Math.max(10,bottom-oy)/Math.abs(sin(dir)))
  g.translate(ox+d*cos(dir),oy+d*sin(dir));g.rotate(dir)
 }
 g.beginPath();g.moveTo(9,0);g.lineTo(-6,-7);g.lineTo(-3,0);g.lineTo(-6,7);g.closePath();g.fill()
 g.restore()
}
function termiteRadius(q,soldier){
 return (P.mode==='map'?clamp(scale()*.145,10,25):clamp(W*.036/q[2],6,65))*(soldier?1.27:1)
}
function drawTermites(g){
 const now=performance.now(),time=Date.now()+offset
 const threat=activeSiege(),map=P.mode==='map'
 if(!threat){heldPest=null;drawImpacts(g,now);return}
 if(!desktopEligible()||interiorRoom)heldPest=null
 g.save()
 for(const [owner,a] of Object.entries(S.w.termites)){
  for(let j=0;j<a.hp.length;j++){
   if(!a.hp[j])continue
   const point=termitePosition(a,j,time,S.w),q=project(...point)
   if(!q)continue
   const [x,y]=q,soldier=j%4===0,r=termiteRadius(q,soldier)
   if(x<-r*2||y<-r*2||x>W+r*2||y>H+r*2)continue
   const dest=termitePosition(a,j,time+90,S.w),future=project(...dest)
   const angle=future?Math.atan2(future[1]-y,future[0]-x):0
   const focus=heldPest?.swarm===a.id&&heldPest.j===j
   if(focus)fireTermite({...heldPest,x:point[0],y:point[1],z:point[2]},now)
   const recent=time-(a.hits?.[j]??-Infinity)<260
   const phase=reduce?0:time*.014+j
   const model=!map&&surfaceField&&!failedGL&&surfaceField.draw({
    a,type:soldier?'soldier':'worker',x:point[0],y:point[1]-.064,z:point[2],r,
    size:soldier?.137:.105,seed:j,heading:Math.atan2(dest[2]-point[2],dest[0]-point[0]),gait:phase
   },time)
   if(!model){
    g.save();g.translate(x,y)
    disk(g,0,r*.23,r*1.34,'#170e0b70',r*.48)
    g.rotate(angle)
    if(recent&&!reduce)g.rotate(.14*sin(time*.046))
    const frame=reduce?0:Math.floor(phase*1.28)%8
    g.drawImage(termiteSprite(frame,soldier),-r*2.04,-r*1.41,r*4.39,r*2.82)
    g.restore()
   }
   if(cleanHud)continue
   const width=clamp(r*2.1,22,56),top=y-r*1.18-5
   const max=a.maxHp?.[j]||a.hp[j]
   g.fillStyle='#1c1413bb';g.fillRect(x-width/2-1,top-1,width+2,6)
   g.fillStyle=recent?'#fff5cd':soldier?'#ff654c':'#ffb963'
   g.fillRect(x-width/2,top,width*a.hp[j]/max,4)
   if(focus||recent){
    g.strokeStyle='#ffe9a4cc';g.lineWidth=1.6
    for(let k=0;k<4;k++){g.beginPath();g.arc(x,y,r*1.44,k*Math.PI/2+.42,k*Math.PI/2+1.16);g.stroke()}
   }
  }
 }
 if(heldPest&&!S.w.termites[heldPest.owner]?.hp[heldPest.j])heldPest=null
 if(!cleanHud){
  const remaining=Math.max(0,Math.ceil((threat.due-time)/1000))
  const count=threat.hp.filter(Boolean).length
  const label=sector(threat.site)+'   /   '+count+(count===1?' termite':' termites')+'   /   '+remaining+'s to impact'
  g.font='bold 13px system-ui';g.textAlign='center'
  const width=g.measureText(label).width+32
  const x=map&&W>740?(W-245)/2:W/2,y=W>740?92:110
  if(remaining<=8&&!reduce){
   const glow=g.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)/2)
   glow.addColorStop(.6,'#ff4d1200')
   glow.addColorStop(1,'rgba(245,67,13,'+(.17+.08*cos(time*.007))+')')
   g.fillStyle=glow;g.fillRect(0,0,W,H)
  }
  g.fillStyle='#321c1ab0';g.beginPath();g.roundRect(x-width/2,y-18,width,34,13);g.fill()
  g.fillStyle=remaining<=8?'#ff9a71':'#ffe9bc';g.fillText(label,x,y+4)
  const fraction=clamp((threat.due-time)/(threat.due-threat.start),0,1)
  g.fillRect(x-width/2+12,y+11,(width-24)*fraction,2)
 }
 g.restore()
 drawImpacts(g,now)
}

// Cache the protected parcels and their terrain samples until the world changes.
let wallTiles,perimeters=[],formingWall=null
function drawWalls(g,now){
 if(interiorRoom||!S.w||wide)return
 if(wallTiles!==terrainTiles){
  wallTiles=terrainTiles;perimeters=[]
  for(const [key,t] of Object.entries(wallTiles)){
   if(!t.wall)continue
   const i=+key,x=tx(i)+.5,z=tz(i)+.5
   const posts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
    const X=x+u*.465,Z=z+v*.465
    return [X,Math.max(0,surfaceY(X,Z,P.k)),Z]
   })
   perimeters.push({i,x,z,posts,hp:t.wall})
  }
 }
 if(!perimeters.length)return
 const map=P.mode==='map',underAttack=activeSiege()?.site
 g.save()
 for(const {i,x,z,posts,hp} of perimeters){
  if(!map&&Math.hypot(pos[0]-x,pos[2]-z)>8)continue
  const center=project(x,posts[0][1],z)
  if(!center)continue
  const unit=map?scale():W*.66/center[2]
  if(center[0]<-unit||center[0]>W+unit||center[1]<-unit||center[1]>H+unit)continue
  const f=formingWall?.i===i&&!reduce?clamp((now-formingWall.at)/600,0,1):1
  const height=wallHeight(hp-1+f)
  const edge=f<1?'#fcfff1':hp===1?'#ffc680':hp===2?'#9ce9d1':'#68ffff'
  for(let j=0;j<4;j++){
   const a=posts[j],b=posts[(j+1)%4]
   function at(t,h){
    return project(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,a[2]+(b[2]-a[2])*t)
   }
   // Split the stone parapet at the gate. A charged field bridges the gap.
   poly(g,[at(.39,0),at(.61,0),at(.61,height),at(.39,height)],edge+'66')
   for(const lo of [0,.61]){
    const hi=lo+.39
    poly(g,[at(lo,-.025),at(hi,-.025),at(hi,height),at(lo,height)],j%2?'#244344de':'#416362de','#193834a6')
    for(let n=1;n<=hp;n++){
     const y=height*n/hp
     poly(g,[at(lo,y-.017),at(hi,y-.017),at(hi,y),at(lo,y)],n===hp?edge:'#9ab6a5')
    }
    if(unit>55){
     for(let m=1;m<=3;m++){
      const u=lo+.0975*m
      poly(g,[at(u,0),at(u,height-.018)],null,'#10232c99',1)
      poly(g,[at(u-.025,height),at(u+.025,height),at(u+.025,height+.028),at(u-.025,height+.028)],'#627b76')
     }
     poly(g,[at(lo,height),at(hi,height)],null,edge,1.5)
    }
    for(const t of [lo,hi]){
     const foot=at(t,0),cap=at(t,height+.034)
     if(!foot||!cap)continue
     const r=clamp(unit*.024,1,15)
     poly(g,[foot,cap],null,'#345555',r*2)
     disk(g,cap[0],cap[1],r*1.3,edge,r*.77)
    }
   }
  }
  if(!cleanHud&&(terrainTool==='rematerialize'||underAttack===i)){
   const left=center[0]-16,top=center[1]+unit*.36+6
   g.fillStyle='#102c32cc';g.fillRect(left-2,top-2,38,8)
   for(let n=0;n<hp;n++){g.fillStyle=edge;g.fillRect(left+12*n,top,10,4)}
  }
 }
 g.restore()
}
