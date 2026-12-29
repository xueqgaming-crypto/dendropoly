// Local coordinates in parcel widths. Distinct profiles stay readable at map scale.
function roofDetail(g,A,B,r,kind,floors,tile){
 let y=-floors*.16
 g.save();g.translate(A,B);g.scale(r,r)
 let cap=(x,z,w,h,c)=>disk(g,x,z,w,c,h),path=(points,c)=>poly(g,points,c)
 let lit=(tile?.developmentEra??plans[kind]?.[1]??1)>=4?'#ffe390':'#c8e6da'
 for(let j=0;j<floors;j++)for(let x of [-.16,-.08,0,.08,.16]){
 g.fillStyle=lit;g.fillRect(x,-j*.16-.079+x*x,.033,.045)
 }
 if(kind==='home'||kind==='den'){
 path([[-.32,y],[0,y-.23],[.32,y],[0,y+.09]],'#c47542')
 path([[0,y-.23],[.32,y],[0,y+.09]],'#924632')
 }else if(kind==='port'){
 path([[-.04,y-.2],[-.15,y+.015],[.15,y+.015],[.04,y-.2]],'#e77846')
 cap(0,y-.16,.063,.21,'#fffbda');cap(0,y-.24,.039,.04,'#386478')
 }else if(kind==='lab'||kind==='ark'){
 cap(0,y,.19,.17,'#a5e3d7');cap(-.05,y-.08,.08,.04,'#edfffb')
 g.fillStyle='#447a77';g.fillRect(-.2,y,.4,.035)
 }else if(kind==='sun'){
 cap(0,y-.08,.17,.17,'#ffc765');cap(0,y-.08,.1,.1,'#fff1ac')
 }else if(kind==='mill'){
 for(let j of [-.1,.09]){g.fillStyle='#a15330';g.fillRect(j,y-.17,.075,.2);cap(j+.036,y-.17,.048,.022,'#fadb99')}
 }else if(kind!=='trail'){
 path([[-.11,y],[0,y-.41],[.11,y],[0,y+.06]],'#def8cc')
 path([[0,y-.41],[.11,y],[0,y+.06]],'#56afab')
 for(let h of [.12,.22]){g.strokeStyle='#fef6bd';g.lineWidth=.019;g.beginPath();g.ellipse(0,y-h,.19,.065,-.32,0,tau);g.stroke()}
 }
 g.restore()
}
// Array order is the atlas order. Visits are local visual state only.
const fieldCrew=[
 ['Hikaru Aoi','Research Intern',.94,['bloom','grove'],'Hi! Can you help me count pollinators? Visiting the same flowers at the same time each day makes our counts easier to compare.'],
 ['Dr. Kiyomi Morisawa','Botanist',1,['grove','bloom'],'Look under the canopy with me. Shade slows water loss from the soil, giving delicate seedlings a chance to take root.'],
 ['Prof. Genzo Takamine','Wildlife Researcher',1.05,['den','grove'],'See that gap between the trees? A strip of connected habitat lets animals reach food and mates without crossing open ground.'],
 ['Ren Kuroda','Field Ecologist',1.09,['trail','grove'],'Come check my map! I mark where forest meets meadow. The different light and shelter along that edge attract a mix of species.'],
 ['Mina Shirasaki','Marine and Wetland Biologist',1,['pool','sun'],'Listen to the water! Hydroelectricity starts when flowing water spins a turbine. A generator turns that motion into electricity. Fish passages can help migrating fish get around dams.'],
 ['Dr. Sota Hoshino','Molecular Ecologist',1.04,['lab','ark'],'Want to see what lives upstream? A water sample can hold traces of DNA from skin and scales, even after the fish swim away.'],
 ['Natsuki Saegusa','Conservation Researcher',.98,['den','pool'],'Join my survey! I revisit the same sites each season. A single quiet morning might just mean the animals are hiding.'],
 ['Daichi Enomoto','Environmental Educator',1.02,['mill','lab'],'Feel that sunshine? In the Sun, atomic fusion combines hydrogen nuclei into helium. A little of their mass becomes energy, and some of it reaches our leaves as light.']
]
function crewCards(){
 return arrival.slice(0,residentCount(S.w,P)).map(j=>btn('Talk · '+fieldCrew[j][0],'talkCrew',j)).join('')
}
let civilianHits=[],team=[],district='',stops=[],lastVisit=0,chatTimer
function talkCivilian(j){
 const [name,role,,,line]=fieldCrew[j],a=team.find(a=>a.j===j)
 const offer=laserOffer(S.w,P)
 if(!a&&!(j===0&&offer))return
 if(a){a.pause=7;a.velocity=0}
 if(document.pointerLockElement)releasePointer()
 let card=document.getElementById('fieldChat')||document.createElement('div')
 card.id='fieldChat'
 card.style.cssText='position:fixed;left:50%;top:12%;transform:translateX(-50%);width:min(410px,90vw);box-sizing:border-box;background:#142f2af5;color:#fff6dc;border:1px solid #ddb97a;padding:15px;border-radius:14px;box-shadow:0 8px 32px #0005;z-index:9998;font:15px/1.45 system-ui'
 card.innerHTML='<button aria-label="Close" style="float:right;width:auto">×</button><canvas style="position:static;float:left;width:74px;height:154px;margin-right:10px" width="148" height="308"></canvas><b>'+name+'</b><br><small style="color:#edd69f">'+role+'</small><div style="margin-top:7px">'+(offer&&!offer.remaining?
  'I can tune your harvest laser to deal '+(offer.level+1)+' damage per hit.'+
  btn('Upgrade laser · Level '+offer.level,'laserUpgrade',offer.level,'main'):
  line+(offer?'<p>Defenses until next upgrade · '+offer.remaining+'</p>':''))+'</div>'
 document.body.append(card)
 let g=card.querySelector('canvas').getContext('2d')
 if(crewSheet.naturalWidth)drawPortrait(g,j)
 card.querySelector('button').onclick=()=>card.remove()
 clearTimeout(chatTimer);chatTimer=setTimeout(()=>card.remove(),13000)
}
function greetAt(x,y){
 if(wide||!['map','surface'].includes(P?.mode))return false
 let hit=civilianHits.findLast(h=>Math.abs(x-h.x)<h.w&&Math.abs(y-h.y)<h.r)
 if(!hit)return false
 talkCivilian(hit.j);return true
}
// Follow connected parcels. A pool is a destination on the bank, never a shortcut.
let streetLots=new Map(),crewLots=[]
function visit(a){
 let origin=streetLots.get(indexAt(a.x,a.z))
 if(!origin){a.pause=1;return}
 let queue=[origin],parent=new Map([[origin,null]])
 for(let q of queue){
 if(q.kind==='pool'&&q!==origin)continue
 for(let [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
 let next=streetLots.get(indexAt(q.x+dx,q.z+dz))
 if(next&&!parent.has(next)){parent.set(next,q);queue.push(next)}
 }
 }
 let preferred=queue.filter(s=>fieldCrew[a.j][3].includes(s.kind))
 let choices=preferred.length&&a.trip%2===0?preferred:queue
 let stop=choices[(Math.floor(a.trip/2)+a.j)%choices.length],route=[]
 for(let q=stop;q!==origin;q=parent.get(q))route.unshift(q)
 a.trip++;a.path=[]
 let last=origin
 for(let q of route){
 if(q.z!==last.z)a.path.push([last.x+.878,last.z+.878])
 a.path.push([q.x+.878,q.z+.878])
 last=q
 }
 // At a lone station, each colleague patrols one side of the door.
 if(queue.length===1){
  let side=arrival.indexOf(a.j)%2?1:-1
  a.path.push([stop.x+.5+side*(a.trip%2?.11:.33),stop.z+.878])
  return
 }
 let end=stop.x+((a.trip+a.j)%2?.27:.71)
 if(Math.abs(a.x-end)<.08&&origin===stop)end=stop.x+((a.trip+a.j)%2?.71:.27)
 a.path.push([end,stop.z+.878])
}
function advanceCrew(dt){
 for(let a of team){
  a.chat=false;a.speed=0;a.travelled=0
  if(a.pause>0){a.pause-=dt;a.velocity=0;continue}
  if(!a.path.length)visit(a)
  if(!a.path.length)continue
  let [x,z]=a.path[0],dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz)
  if(d<.001){
   a.path.shift()
   if(!a.path.length)a.pause=3+a.j%3
   continue
  }
  // Brake at the destination, carrying momentum across straight junctions.
  let cruise=.11+.008*(a.j%4),target=Math.min(cruise,Math.sqrt(2*.38*d))
  a.velocity=Math.min(target,(a.velocity||0)+dt*.38)
  let step=Math.min(dt*a.velocity,d)
  a.dx=dx/d;a.dz=dz/d;a.x+=a.dx*step;a.z+=a.dz*step
  a.distance+=step;a.travelled=step;a.speed=a.velocity/cruise
 }
 // Pair once so a third arrival cannot redirect a conversation mid-sentence.
 for(let a of team)for(let b of team){
  if(a===b||a.chat||b.chat||a.pause<=0||b.pause<=0)continue
  let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
  if(d<.14||d>.54)continue
  a.chat=b.chat=true;a.partner=b.j;b.partner=a.j
  a.dx=dx/d;a.dz=dz/d;b.dx=-a.dx;b.dz=-a.dz
 }
}
function village(g,map,now){
 civilianHits=[]
 if(!S.w||wide)return
 let key=P.k+'|'+P.id+'|'+worldRevision+'|'+valleySeed
 if(key!==district){
 district=key
 crewLots=Object.entries(S.w.tiles).filter(([,t])=>intact(t,P))
 stops=crewLots.map(([i,t])=>({x:tx(+i),z:tz(+i),kind:t.kind}))
 streetLots=new Map(stops.map(s=>[indexAt(s.x,s.z),s]))
 let buildings=stops.filter(s=>workplaces.has(s.kind))
 team=arrival.slice(0,residentCount(S.w,P)).map((j,n)=>{
 let s=buildings[n>>1]
 let old=team.find(a=>a.j===j&&a.k===P.k&&streetLots.has(indexAt(a.x,a.z)))
 if(old){
  // A wildlife or weather update can rebuild terrain without changing streets.
  if(old.path.some(([x,z])=>!streetLots.has(indexAt(x,z))))old.path=[]
  return old
 }
 return {j,k:P.k,x:s.x+(n%2?.74:.26),z:s.z+.878,dx:n%2?-1:1,dz:0,distance:0,path:[],pause:1.55+n*.24,trip:0,face:n%2?-1:1}
 })
 }
 let dt=clamp((now-lastVisit)/1000,0,.12);lastVisit=now
 advanceCrew(dt)
 let people=[]
 for(let a of team){
 let {x,z,j}=a,h=surfaceY(x,z,P.k),p=project(x,h,z)
 if(!p||!map&&(p[2]<.061||p[2]>12||!canSee(x,h+.07,z)))continue
 let size=(map?Math.max(30,scale()*.44):W*.085/p[2])*fieldCrew[j][2]
 if(p[0]<-size||p[0]>W+size||p[1]<0||p[1]>H+size)continue
 // Reproject the previous foot position in the current camera. Camera
 // panning or zooming alone must never cause an idle person to step.
 let px=x-a.dx*a.travelled,pz=z-a.dz*a.travelled
 let prev=a.travelled?project(px,surfaceY(px,pz,P.k),pz):null
 let dir=prev?p[0]-prev[0]:a.dx*cos(map?angle:yaw)-a.dz*sin(map?angle:yaw)
 if(Math.abs(dir)>.01)a.face=Math.sign(dir)
 if(prev){
  let stride=144/(crewRig[j][3]-crewRig[j][1])
  let ground=Math.hypot(dir,p[1]-prev[1])
  a.phase=((a.phase||0)+Math.min(1.75*dt,ground/(size*stride)))%1
 }
 a.blend=clamp((a.blend||0)+(a.speed?1:-1)*dt*6,0,1)
 people.push({a,p,size})
 }
 people.sort((a,b)=>map?a.p[1]-b.p[1]:b.p[2]-a.p[2])
 for(let {a,p,size} of people){
 if(!crewSheet.naturalWidth)break
 g.save();g.translate(p[0],p[1]);disk(g,0,0,size*.16,'#21181247',size*.032)
 paintCrew(g,a,size,now*.001)
 if(a.j===0&&laserOffer(S.w,P)?.remaining===0){
  g.translate(0,-size-12);disk(g,0,0,10,'#143b3bd9')
  g.fillStyle='#ffe19e';g.font='bold 16px system-ui';g.textAlign='center';g.fillText('↑',0,5)
 }
 g.restore()
 civilianHits.push({j:a.j,x:p[0],y:p[1]-size*.5,w:Math.max(11,size*.19),r:Math.max(15,size*.5)})
 }
 if(map)for(let [i,t] of crewLots){
 if(!(S.day-t.built<3))continue
 let l=lot(+i,P.k),[x,y]=project(l.x,surfaceY(l.x,l.z,P.k),l.z),r=scale()
 g.fillStyle='#634025';g.fillRect(x-r*.36,y-r*.4,2,r*.44);g.fillStyle='#ffd472';g.fillRect(x-r*.36,y-r*.4,r*.16,r*.1)
 }
}

// Atlas anchors in source pixels: bounds, ground pivot, hip, knee,
// ankle, inner leg seams (hip/knee/boot), gaze and equipment grip.
const crewRig=[
 [60,52,264,612,166,364,451,530,193,171,152,183,105,207,254],
 [346,28,585,612,466,389,465,534,470,475,475,455,74,428,188],
 [680,17,905,610,769,334,428,521,771,769,771,784,58,773,168],
 [967,11,1198,615,1093,342,451,548,1117,1085,1076,1107,55,1091,284],
 [47,648,280,1244,157,954,1070,1181,193,172,146,184,701,162,944],
 [348,641,596,1245,455,950,1057,1165,488,469,450,474,690,515,837],
 [684,645,891,1245,785,947,1068,1175,819,803,776,792,700,842,815],
 [947,627,1218,1246,1080,956,1060,1171,1116,1092,1085,1089,707,1165,847]
]
let poseBytes=0
const crewSheet=new Image(),poses=new Map()
crewSheet.src='/nerea'
function drawPortrait(g,j){
 let [l,t,r,b]=crewRig[j],s=Math.min(148/(r-l),306/(b-t))
 g.drawImage(crewSheet,l,t,r-l,b-t,74-(r-l)*s/2,1,(r-l)*s,(b-t)*s)
}
function crewPose(j,walk,frame,blink,detail,weight=1){
 let key=[j,walk,frame,blink,detail,weight].join('/')
 if(poses.has(key)){let cached=poses.get(key);poses.delete(key);poses.set(key,cached);return cached}
 let [l,t,r,b,p,hip,knee,ankle,u,v,w,eye,ey,hand,hy]=crewRig[j]
 let c=document.createElement('canvas'),h=detail?448:136,s=h/(b-t)
 c.width=Math.ceil(440*s);c.height=h+8
 let g=c.getContext('2d'),phase=frame/24*tau
 let wave=sin(phase),bob=walk?6*wave*wave*weight:3*wave
 let orientation=[1,2].includes(j)?-1:1
 let inspect=walk?0:Math.max(0,-wave)**2
 let look=orientation*(walk?2*wave:5*cos(phase)+inspect*3)
 // Sample the textured limbs from the knee and ankle anchors. The
 // support foot moves backwards linearly, the returning foot lifts.
 function leg(side){
 let f=(frame/24+(side<0?.5:0))%1,q=Math.max(0,2*f-1)
 let dx=f<.5?1-4*f:-1+2*q*q*(3-2*q)
 return [walk?orientation*dx*36*weight:0,walk?weight*sin(q*Math.PI)*(24+8*cos(q*Math.PI)):0]
 }
 let legs=[leg(-1),leg(1)]
 function strip(y,x,end,dx,dy,height=1){
 if(end<=x)return
 g.drawImage(crewSheet,x,y,end-x,height,c.width/2+(x-p+dx)*s,6+(y-t-dy)*s,(end-x)*s,height*s+.65)
 }
 let stride=detail?1:3
 for(let y=t;y<b;y+=stride){
 let n=Math.min(b-y,stride)
 if(y<hip){
 let head=clamp((ey+95-y)/55,0,1),breath=clamp((hip-y)/155,0,1)
 let tilt=look*head,dy=bob*(walk?1:breath)-head*inspect*5
 let grip=clamp(1-Math.abs(y-hy)/115,0,1)*clamp((hip-y)/45,0,1)
 grip=grip*grip*(3-2*grip)
 let x1=Math.max(l,hand-58),x2=Math.min(r,hand+58)
 let eyelid=blink&&Math.abs(y-ey)<4
 if(eyelid){strip(y,l,eye-20,tilt,dy,n);strip(ey-5,eye-20,eye+20,tilt,dy+ey-5-y,n);strip(y,eye+20,r,tilt,dy,n)}
 else if(grip){
 // The hand and its instrument travel together. Arms holding a tray
 // or a specimen stay steadier than a free arm swinging with a map.
 let swing=grip*(walk?-weight*cos(phase)*[5,4,3,13,10,3,5,6][j]:wave*3)
 let raise=grip*(walk?wave*2:inspect*[13,10,6,12,7,9,14,8][j])
 strip(y,l,Math.min(r,x1+14),tilt,dy,n);strip(y,Math.max(l,x2-14),r,tilt,dy,n)
 strip(y,x1,x2,tilt+swing,dy+raise,n)
 }else strip(y,l,r,tilt,dy,n)
 }else{
 let a=clamp((y-hip)/(knee-hip),0,1),d=clamp((y-knee)/(ankle-knee),0,1)
 let seam=u+(v-u)*a+(w-v)*d
 for(let i of [0,1]){
 let [dx,up]=legs[i],bend=dx*.52+orientation*up*.58
 strip(y,i?seam:l,i?r:seam,bend*a+(dx-bend)*d,bob*(1-a)+up*(.32*a+.68*d),n)
 }
 }
 }
 // Bound decoded canvas storage even when the player inspects every NPC.
 while(poses.size&&(poseBytes+c.width*c.height*4>16*1024*1024||poses.size>=416)){
  let [id,old]=poses.entries().next().value
  poseBytes-=old.width*old.height*4;poses.delete(id)
 }
 poseBytes+=c.width*c.height*4
 poses.set(key,c);return c
}
function paintCrew(g,a,size,time){
 let j=a.j,detail=size>140,flip=a.face*([1,2].includes(j)?-1:1)
 // Ease into a turn before mirroring on the narrowest frame.
 if(!a.lastFace)a.lastFace=flip
 if(flip!==a.lastFace&&!a.turn)a.turn=time
 if(a.turn&&time-a.turn>=.1)a.lastFace=flip
 let turn=a.turn?sin(Math.PI*clamp((time-a.turn)/.2,0,1)):0
 if(a.turn&&time-a.turn>=.2)a.turn=0
 g.scale(a.lastFace*(1-.23*turn),1)
 if(size<23){let [l,t,r,b,p]=crewRig[j],s=size/(b-t);g.drawImage(crewSheet,l,t,r-l,b-t,(l-p)*s,-size,(r-l)*s,size);return}
 let blink=(time+j*.47)%4.2<.135
 // Reduce the stride itself at stops. Keep a single opaque silhouette.
 let weight=Math.round(a.blend*4)*.25,walk=weight>0
 let phase=walk?a.phase||0:time/(a.chat?1.7:3.8)+j*.21
 let c=crewPose(j,walk,Math.floor(phase*24)%24,blink,detail,weight),s=size/(c.height-8)
 g.drawImage(c,-c.width*s/2,-size-6*s,c.width*s,c.height*s)
 if(a.chat&&((Math.floor(time*.85)%2===0)===(j<a.partner))){
  for(let i=-1;i<=1;i++)disk(g,i*4,-size-5-1.3*sin(time*8+i),1.5,'#fff6d5')
 }
}
