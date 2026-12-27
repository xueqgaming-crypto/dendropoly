let destination=null
function plotCourse(e){
 if(cinema||choosing)return
 if(buildMode){editBlock(true);return}
 if(e.shiftKey){destination=null;tell('Waypoint cleared');return}
 if(P.mode==='flight'){
 let [a,b,d]=bearing(pos,target(P.dest))
 yaw=a;pitch=b;tell('Facing '+planet(P.dest).name+' · '+Math.round(d)+' km · W for thrust');return
 }
 let x,z
 if(P.mode==='map'){
 let i=pick(e.clientX,e.clientY)
 if(!validPlot(i))return tell('Point at a parcel to set a waypoint')
 x=tx(i)+.5;z=tz(i)+.5
 }else{
 let u=document.pointerLockElement?0:(e.clientX-W/2)/(W*.66),v=document.pointerLockElement?0:(H/2-e.clientY)/(W*.66)
 let forward=cos(pitch)-v*sin(pitch),rise=sin(pitch)+v*cos(pitch)
 for(let d=.035;d<=6;d+=.025){
 let X=pos[0]+d*(u*cos(yaw)+forward*sin(yaw)),Z=pos[2]+d*(forward*cos(yaw)-u*sin(yaw))
 if(!inBounds(X,Z))break
 x=X;z=Z
 if(cameraY+rise*d<=Math.max(0,surfaceY(x,z,P.k)))break
 }
 if(x==null)return
 }
 let i=indexAt(x,z)
 if(destination?.k===P.k&&destination.i===i){destination=null;return tell('Waypoint cleared')}
 destination={x,z,i,k:P.k}
 tell('Waypoint · '+sector(i)+' · Shift + right-click to clear')
}
function directions(g){
 if(!destination||destination.k!==P.k||P.mode==='flight'||cinema)return
 let {x,z,i}=destination,map=P.mode==='map'
 let loc=map?lot(selected,P.k):{x:pos[0],z:pos[2]},dx=x-loc.x,dz=z-loc.z,distance=Math.hypot(dx,dz)*20
 let dest=project(x,Math.max(0,surfaceY(x,z,P.k))+.045,z)
 let a=map?Math.atan2(dx*cos(angle)-dz*sin(angle),-(dz*cos(angle)+dx*sin(angle))*.55):Math.atan2(dx,dz)-yaw
 let label=sector(i)+'  ·  '+Math.round(distance)+' m'+(distance<2?'  ·  Here':!map&&Math.abs(Math.atan2(sin(a),cos(a)))>.5*Math.PI?'  ·  Behind':'')
 g.save()
 if(map){
 let p=project(loc.x,Math.max(0,surfaceY(loc.x,loc.z,P.k))+.03,loc.z)
 g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(dest[0],dest[1]);g.strokeStyle='#ffeb93';g.lineWidth=2;g.setLineDash([6,5]);g.stroke();g.setLineDash([])
 }
 if(dest&&dest[2]>.05){
 let [X,Y]=dest
 disk(g,X,Y,10,'#ed912b',4);g.fillStyle='#ffe3a0';g.fillRect(X-1,Y-36,3,36)
 poly(g,[[X,Y-37],[X+23,Y-31],[X,Y-23]],'#ffab31','#563014')
 }
 let X=map&&W>740?(W-280)/2:W/2,Y=map?111:document.pointerLockElement?108:184
 g.translate(X,Y);g.font='bold 14px system-ui';g.textAlign='center'
 let n=g.measureText(label).width/2
 g.fillStyle='#173731eb';g.beginPath();g.roundRect(-n-40,-17,n*2+60,34,16);g.fill()
 g.fillStyle='#fff6cf';g.fillText(label,5,5)
 g.translate(-n-21,0);g.rotate(a);poly(g,[[0,-11],[8,9],[0,5],[-8,9]],'#ffd47d')
 g.restore()
}
