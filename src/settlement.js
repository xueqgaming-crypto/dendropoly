// Local coordinates in parcel widths. Distinct profiles stay readable at map scale.
function roofDetail(g,A,B,r,kind,floors){
 let y=-floors*.16
 g.save();g.translate(A,B);g.scale(r,r)
 let cap=(x,z,w,h,c)=>disk(g,x,z,w,c,h),path=(points,c)=>poly(g,points,c)
 let lit=P.era>=4?'#ffe390':'#c8e6da'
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
const arrival=[0,3,1,2,4,5,6,7], workplaces=new Set(['home','lab','sun','mill','tower','port','relay','ark','cloud','nexus','barracks'])
function intact(t,p){return t.id===p.id&&!t.stripped&&!t.ash}
function residentCount(w,p){
 if(!w||!p)return 0
 return Math.min(8,2*Object.values(w.tiles).filter(t=>intact(t,p)&&workplaces.has(t.kind)).length)
}
function crewCards(){
 return arrival.slice(0,residentCount(S.w,P)).map(j=>btn('Talk · '+fieldCrew[j][0],'talkCrew',j)).join('')
}
let civilianHits=[],team=[],district='',stops=[],lastVisit=0,chatTimer
function talkCivilian(j){
 const [name,role,,,line]=fieldCrew[j],a=team.find(a=>a.j===j)
 if(!a)return
 a.pause=7
 let card=document.getElementById('fieldChat')||document.createElement('div')
 card.id='fieldChat'
 card.style.cssText='position:fixed;left:50%;top:12%;transform:translateX(-50%);width:min(410px,90vw);box-sizing:border-box;background:#142f2af5;color:#fff6dc;border:1px solid #ddb97a;padding:15px;border-radius:14px;box-shadow:0 8px 32px #0005;z-index:9998;font:15px/1.45 system-ui'
 card.innerHTML='<button aria-label="Close" style="float:right;width:auto">×</button><canvas style="position:static;float:left;width:74px;height:154px;margin-right:10px" width="148" height="308"></canvas><b>'+name+'</b><br><small style="color:#edd69f">'+role+'</small><div style="margin-top:7px">'+line+'</div>'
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
 let end=stop.x+(a.trip%2?.27:.71)
 if(Math.abs(a.x-end)<.08&&origin===stop)end=stop.x+(a.trip%2?.71:.27)
 a.path.push([end,stop.z+.878])
}
function advanceCrew(dt){
 for(let a of team){
 a.chat=false;a.speed=0
 if(a.pause>0){a.pause-=dt;continue}
 if(!a.path.length)visit(a)
 let [x,z]=a.path[0],dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz)
 if(d<.001){a.path.shift();if(!a.path.length)a.pause=3+a.j%3;continue}
 let step=Math.min(dt*(.11+.008*(a.j%4)),d)
 a.dx=dx/d;a.dz=dz/d;a.x+=a.dx*step;a.z+=a.dz*step
 a.distance+=step;a.speed=Math.min(1,d/.035)
 }
 for(let a of team)for(let b of team){
 if(a===b||a.pause<=0||b.pause<=0||Math.hypot(a.x-b.x,a.z-b.z)>.51)continue
 if(!a.chat)a.partner=b.j;a.chat=true;a.dx=b.x-a.x;a.dz=b.z-a.z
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
 if(old){old.path=[];return old}
 return {j,k:P.k,x:s.x+(n%2?.76:.21),z:s.z+.878,dx:n%2?-1:1,dz:0,distance:0,path:[],pause:1+n*.24,trip:0,face:n%2?-1:1}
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
 let dir=a.dx*cos(map?angle:yaw)-a.dz*sin(map?angle:yaw)
 if(Math.abs(dir)>.01)a.face=Math.sign(dir)
 people.push({a,p,size})
 }
 people.sort((a,b)=>map?a.p[1]-b.p[1]:b.p[2]-a.p[2])
 for(let {a,p,size} of people){
 if(!crewSheet.naturalWidth)break
 g.save();g.translate(p[0],p[1]);disk(g,0,0,size*.16,'#21181247',size*.032)
 paintCrew(g,a,size,now*.001)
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
const crewSheet=new Image(),poses=new Map()
crewSheet.src='/nerea'
function drawPortrait(g,j){
 let [l,t,r,b]=crewRig[j],s=Math.min(148/(r-l),306/(b-t))
 g.drawImage(crewSheet,l,t,r-l,b-t,74-(r-l)*s/2,1,(r-l)*s,(b-t)*s)
}
function crewPose(j,walk,frame,blink,detail){
 let key=[j,walk,frame,blink,detail].join('/')
 if(poses.has(key))return poses.get(key)
 let [l,t,r,b,p,hip,knee,ankle,u,v,w,eye,ey,hand,hy]=crewRig[j]
 let c=document.createElement('canvas'),h=detail?448:136,s=h/(b-t)
 c.width=Math.ceil(440*s);c.height=h+8
 let g=c.getContext('2d'),phase=frame/24*tau
 let wave=sin(phase),bob=walk?7*wave*wave:3*wave,look=walk?2*wave:6*cos(phase)
 // Sample the textured limbs from the knee and ankle anchors. The
 // support foot moves backwards linearly, the returning foot lifts.
 function leg(side){
 let f=(frame/24+(side<0?.5:0))%1,q=Math.max(0,2*f-1)
 let dx=f<.5?1-4*f:-1+2*q*q*(3-2*q)
 return [walk?dx*36:0,walk?sin(q*Math.PI)*26:0]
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
 let tilt=look*head,dy=bob*(walk?1:breath)
 let grip=Math.max(0,1-Math.abs(y-hy)/115)
 let x1=Math.max(l,hand-58),x2=Math.min(r,hand+58)
 let eyelid=blink&&Math.abs(y-ey)<4
 if(eyelid){strip(y,l,eye-20,tilt,dy,n);strip(ey-5,eye-20,eye+20,tilt,dy+ey-5-y,n);strip(y,eye+20,r,tilt,dy,n)}
 else if(grip){
 let swing=grip*(walk?-wave*6:wave*3),raise=grip*(walk?wave*2:9*wave)
 strip(y,l,x1+8,tilt,dy,n);strip(y,x2-8,r,tilt,dy,n)
 strip(y,x1,x2,tilt+swing,dy+raise,n)
 }else strip(y,l,r,tilt,dy,n)
 }else{
 let a=clamp((y-hip)/(knee-hip),0,1),d=clamp((y-knee)/(ankle-knee),0,1)
 let seam=u+(v-u)*a+(w-v)*d
 for(let i of [0,1]){
 let [dx,up]=legs[i],bend=dx*.52+up*.42
 strip(y,i?seam:l,i?r:seam,bend*a+(dx-bend)*d,bob*(1-a)+up*(.32*a+.68*d),n)
 }
 }
 }
 if(poses.size>=320)poses.delete(poses.keys().next().value)
 poses.set(key,c);return c
}
function paintCrew(g,a,size,time){
 let j=a.j,walk=a.speed>0,detail=size>140
 let step=walk?a.distance/(.107*fieldCrew[j][2]):time/(a.chat?1.7:3.8)+j*.21
 let frame=Math.floor(step*24)%24,blink=!walk&&(time+j*.47)%4.2<.135
 let flip=a.face*([1,2].includes(j)?-1:1)
 if(a.lastFace!==flip){a.turn=a.lastFace?time:-1;a.lastFace=flip}
 g.scale(flip*(1-.24*Math.max(0,1-(time-a.turn)*6)),1)
 if(size<23){let [l,t,r,b,p]=crewRig[j],s=size/(b-t);g.drawImage(crewSheet,l,t,r-l,b-t,(l-p)*s,-size,(r-l)*s,size);return}
 let c=crewPose(j,walk,frame,blink,detail),s=size/(c.height-8)
 g.drawImage(c,-c.width*s/2,-size-6*s,c.width*s,c.height*s)
 if(a.chat&&((Math.floor(time*.85)%2===0)===(j<a.partner))){for(let i=-1;i<=1;i++)disk(g,i*4,-size-5,1.5,'#fff6d5')}
}
