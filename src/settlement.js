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
const fieldCrew=[
 ['Rowan','Botanist','Studies new growth and the spread of native oaks.'],
 ['Iris','Ecologist','Records how species return as the soil recovers.'],
 ['Elias','Wildlife photographer','Follows the deer and watches the forest edge.'],
 ['Mei','Entomologist','Surveys pollinators and meadow insects.']
]
const crewStill=new Image(),crewStep=new Image()
crewStill.src='/fieldcrew';crewStep.src='/strides'
function residentCount(w,p){
 if(!w||!p)return 0
 let homes=Object.values(w.tiles).filter(t=>t.id===p.id&&t.kind==='home'&&!t.stripped).length
 return Math.min(18,Math.max(0,Math.floor(p.pop||0)),homes*12)
}
function crewCards(){
 if(!residentCount(S.w,P))return ''
 return '<hr><small>Field team</small>'+fieldCrew.map(([name,role,note],j)=>'<article class="scientist"><div style="background-position:'+(j%2*100)+'% '+(Math.floor(j/2)*100)+'%"></div><h2>'+name+' · '+role+'</h2><p>'+note+'</p></article>').join('')
}
function village(g,map,now){
 if(!S.w)return
 let lots=Object.entries(S.w.tiles).filter(([,t])=>t.id===P.id)
 let recent=lots.filter(([,t])=>S.day-t.built<3)
 let routes=lots.flatMap(([i,t])=>streets(+i,t))
 if(!routes.length)return
 let time=now*.001,people=[],residents=residentCount(S.w,P)
 // Paths alone do not attract people; only occupied, intact housing does.
 let homes=lots.filter(([,t])=>t.kind==='home'&&!t.stripped)
 let entrances=homes.flatMap(([i,t])=>streets(+i,t).slice(-1))
 for(let j=0;j<residents;j++){
 let [a,b,c,d]=(j<entrances.length?entrances[j]:routes[j%routes.length]),len=Math.hypot(c-a,d-b)
 let cycle=time*(.16+.037*rand(j))/(.8+len)+j*2.4,part=.5+.73*sin(cycle)
 let f=.06+.88*clamp(part,0,1),walk=part>0&&part<1
 let x=a+f*(c-a)+(a===c?.017*cos(j*2):0),z=b+f*(d-b)+(b===d?.018*sin(j*2):0)
 let h=Math.max(0,surfaceY(x,z,P.k))+.01,p=project(x,h,z)
 if(!p||!map&&(p[2]<.061||p[2]>4||!canSee(x,h+.07,z)))continue
 let size=(map?scale()*.228:W*.063/p[2])*[1,.954,1.055,.926][j%4]
 let look=Math.sign(cos(cycle)*((c-a)*cos(map?angle:yaw)-(d-b)*sin(map?angle:yaw)))||1
 people.push({j,p,size,look,walk,beat:time*(3.15+.45*rand(j))+j})
 }
 people.sort((a,b)=>map?a.p[1]-b.p[1]:b.p[2]-a.p[2])
 for(let {j,p,size,look,walk,beat} of people){
 let who=j%4,img=walk?crewStep:crewStill
 if(!img.naturalWidth)continue
 let w=img.naturalWidth/4,h=img.naturalHeight/(walk?2:1),row=walk?Math.floor(beat)%2:0
 let facing=walk?look:who===2?1:-1
 g.save();g.translate(p[0],p[1])
 disk(g,0,0,size*.193,'#21181247',size*.042)
 disk(g,-size*.105,0,size*.29,'#271c1129',size*.056)
 g.scale(facing,1)
 g.drawImage(img,who*w+1,row*h+1,w-2,h-2,-size*w/h*.5,-size*(.99+(walk?.012*cos(beat*Math.PI*2):0)),size*w/h,size)
 g.restore()
 }
 if(map)for(let [i,t] of recent){
 let l=lot(+i,P.k),[x,y]=project(l.x,surfaceY(l.x,l.z,P.k),l.z),r=scale()
 g.fillStyle='#634025';g.fillRect(x-r*.36,y-r*.4,2,r*.44);g.fillStyle='#ffd472';g.fillRect(x-r*.36,y-r*.4,r*.16,r*.1)
 }
}
