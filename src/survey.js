// Invert the oblique projection, tracing from the camera toward the ground.
// Sampling in depth order also picks the visible slope on steep hills.
let walkPoint=null
function surveyPoint(px,py){
 const clear=typeof cleanHud!=='undefined'&&cleanHud
 let U=(px-(clear?W*.5:W>740?(W-245)*.5:W*.5))/scale(),V=(py-H*(clear?.5:W>740?.5:.37))/scale(),u=U*cos(mapRoll)+V*sin(mapRoll),v=-U*sin(mapRoll)+V*cos(mapRoll)
 let a=sin(angle),b=cos(angle)
 function at(y){
 let d=(v+cos(mapTilt)*y)/sin(mapTilt),x=cx+u*b+d*a,z=cz-u*a+d*b
 if(!inBounds(x,z))return null
 let i=indexAt(x,z),h=Math.max(0,surfaceY(x,z,P.k))
 let t=terrainTiles[i]
 if(t&&stations.includes(t.kind)&&t.kind!=='trail'&&Math.abs(x-tx(i)-.5)<.29&&Math.abs(z-tz(i)-.5)<.23)h=Math.max(h,surfaceY(tx(i)+.5,tz(i)+.5,P.k)+.345)
 return {i,x,z,y,h}
 }
 for(let j=320;j>=0;j--){
 let y=j/40,p=at(y)
 if(!p||p.h<y)continue
 let lo=y,hi=y+.025
 for(let n=0;n<10;n++){
 let m=(lo+hi)*.5,q=at(m)
 if(q&&q.h>=m){lo=m;p=q}else hi=m
 }
 return p
 }
 return null
}
function selectPoint(p){
 if(!p)return
 selected=p.i;walkPoint=p;dirty=true
}
function walkArgs(i){
 return walkPoint?.i===i?{i,x:walkPoint.x,z:walkPoint.z}:{i}
}
// Zoom is camera-only. The authenticated walk / return actions cross the surface boundary.
let orbitYaw=0,orbitTilt=.3,orbitRoll=0;
let lift=0,wide=0,focusWorld=0,starHits=[],wheelGoal=0,changingView=false
let wheelLockUntil=0,desiredLift=0;
function changeView(e){
 if(!P||travel||choosing||e.ctrlKey||!e.deltaY)return
 e.preventDefault()
 if(buildMode){selectMaterial(chosen+Math.sign(e.deltaY));return}
 if(P.mode==='flight'||P.ride!=null||changingView||performance.now()<wheelLockUntil)return
 if(interiorRoom){let amount=clamp(e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?550:1),-156,156),start=scale(),target=surveyPoint(e.clientX,e.clientY);zoom=clamp(zoom*Math.exp(-amount*.00212),.5,3.25);if(target){let ratio=start/scale();cx=clamp(target.x+(cx-target.x)*ratio,MIN,MAX);cz=clamp(target.z+(cz-target.z)*ratio,MIN,MAX)}wide=0;dirty=true;return}
 if(P.mode==='map'&&e.altKey){if(wide){orbitRoll+=e.deltaY*.002}else{mapRoll+=e.deltaY*.002;dirty=true}return}
 let amount=clamp(e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?550:1),-156,156)
 if(cinema||e.shiftKey){if(P.mode==='map'){zoom=clamp(zoom*Math.exp(-amount*.0017),.5,3.25);dirty=true}return}
 if(P.mode==='surface'){
 desiredLift=clamp(Math.max(0,desiredLift)+amount*.0018,0,1)
 if(desiredLift===1){
 if(P.k&&!counts(S.w||{tiles:{}},P.id).land){lift=.92;tell('Settle before opening the planetary map');return}
 changingView=true;wheelLockUntil=performance.now()+700;send('return',{wheel:true})
 }
 return
 }
 if(wide>0||zoom<=.501&&amount>0){
 if(wide===0)focusWorld=P.k
 wide=clamp(wide+amount*.00135,0,1)
 if(!wide)dirty=true
 return
 }
 let start=scale(),target=surveyPoint(e.clientX,e.clientY)
 if(amount<0&&target&&enterableBuilding(target.i)){offerInterior(target.i);if(zoom>=2.9)return}
 zoom=clamp(zoom*Math.exp(-amount*.00212),.5,3.25)
 if(target){
 let ratio=start/scale()
 cx=clamp(target.x+(cx-target.x)*ratio,MIN,MAX)
 cz=clamp(target.z+(cz-target.z)*ratio,MIN,MAX)
 if(amount<0){let changed=target.i!==selected;selectPoint(target);if(changed&&tab==='Land')render()}
 }
 dirty=true
 if(zoom<3.25||amount>=0)return
 if(P.k&&!counts(S.w,P.id).land){tell('Harvest a parcel to enter first person');return}
 if(!target){tell('Point at the valley to walk there');return}
 changingView=true;wheelLockUntil=performance.now()+700;send('walk',{...walkArgs(target.i),wheel:true})
}
function selectStar(e){
 let b=starHits.find(([x,y,r])=>Math.hypot(x-e.clientX,y-e.clientY)<r+8)
 if(!b)return
 focusWorld=b[3];tell(planet(focusWorld).name+' · '+(P.era<6?(focusWorld===0?'Home':'Distant world'):S.colonies.includes(focusWorld)?'Settled':focusWorld>3&&P.era<8?'Requires era 8':'Explore with a ship'))
}
function systemView(g,now){
 let A=cleanHud?W/2:W>740?(W-270)/2:W/2,B=H*(cleanHud?.5:W>740?.51:.36),unit=Math.min(A*1.85,H*(W>740?.68:.44))
 let f=clamp((wide-.41)/.59,0,1),k=P.k
 starHits=[]
 g.save();g.globalAlpha=clamp(wide*3.4,0,1)
 let space=g.createRadialGradient(A,B,0,A,B,W*.7)
 space.addColorStop(0,'#1a3553');space.addColorStop(.54,'#091427');space.addColorStop(1,'#030711')
 g.fillStyle=space;g.fillRect(0,0,W,H)
 for(let i=0;i<fxCount(580);i++)disk(g,W*rand(i),H*rand(i+1201),rand(i+17)*1.15,'#d7e5ffab')
 let r=unit*(.41-.32*f)
 globe(g,A,B,r,k,true,{yaw:orbitYaw,tilt:orbitTilt,roll:orbitRoll})
 g.textAlign='center';g.fillStyle='#fff9d7';g.font='bold 14px system-ui'
 if(!cleanHud)g.fillText(planet(k).name+' · Home view',A,B+r+22)
 starHits.push([A,B,r,k])
 if(f>.01){
 g.globalAlpha=f
 for(let ring=0;ring<3;ring++){
 let R=unit*(.265+.117*ring)*(1.7-.7*f)
 if(!cleanHud){g.beginPath();g.ellipse(A,B,R*1.18,R*Math.max(.12,Math.abs(cos(orbitTilt))),orbitRoll,0,tau);g.strokeStyle='#c4e4ff40';g.lineWidth=1;g.stroke()}
 let n=[7,10,14][ring]
 for(let j=0;j<n;j++){
 let i=(k+1+[0,7,17][ring]+j)%32,a=j*tau/n+ring*.4+orbitYaw
 let u=R*1.18*cos(a),v=R*cos(orbitTilt)*sin(a),x=A+u*cos(orbitRoll)-v*sin(orbitRoll),y=B+u*sin(orbitRoll)+v*cos(orbitRoll),size=unit*(.015+.011*rand(i+71))
 globe(g,x,y,size,i,false);starHits.push([x,y,size,i])
 if(!cleanHud&&(S.colonies.includes(i)||focusWorld===i)){
 g.beginPath();g.arc(x,y,size+5,0,tau);g.strokeStyle=focusWorld===i?'#ffd583':'#adffc1';g.stroke()
 }
 }
 }
 }
 if(!cleanHud){g.globalAlpha=clamp(wide*3,0,1);g.fillStyle='#f1f7dd';g.font='bold 14px system-ui'
 let selectedPlanet=planet(focusWorld)
 g.fillText(selectedPlanet.name+'   ·   '+selectedPlanet.g.toFixed(2)+' g   ·   '+selectedPlanet.species+'   ·   '+(P.era<6?(focusWorld===0?'Home':'Distant world'):S.colonies.includes(focusWorld)?'Settled':'Unsettled'),A,W>740?H-120:104)
 g.font='13px system-ui';g.fillText('Drag to orbit · Alt+scroll to roll · Scroll in to return'+(P.era>=6?'   ·   Orbit for travel':''),A,W>740?H-98:124)}
 g.restore()
}
