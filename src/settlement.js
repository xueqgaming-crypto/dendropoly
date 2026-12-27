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
 ['Hikaru Aoi','Research intern','Curious field assistant in a yellow jacket.','#d9a943','#a58a5f','#4b3327','#e8bb94','pony','shorts','notebook',.94,.94],
 ['Dr. Kiyomi Morisawa','Botanist','Studies plant diversity and ecosystem resilience.','#e9e5d8','#617153','#272a2d','#e9c9ad','bun','coat','plant',1,.86],
 ['Prof. Genzo Takamine','Wildlife researcher','Veteran conservation biologist and mentor.','#9a8964','#555048','#d4d0c5','#c29b78','hatbeard','vest','binoculars',1.06,1.15],
 ['Ren Kuroda','Field ecologist','Surveys landscapes and habitat connectivity.','#697d46','#b29b73','#302e26','#b88663','goggles','vest','map',1.1,1.12],
 ['Mina Shirasaki','Wetland biologist','Studies rivers, wetlands and aquatic life.','#426d9d','#d6d0be','#dcd0ae','#c28d66','sunhat','jacket','camera',1.01,.88],
 ['Dr. Sota Hoshino','Molecular ecologist','Analyzes samples and genetic diversity.','#edeae6','#3e485a','#9b754c','#edc4a4','curly','coat','vial',1.04,.9],
 ['Natsuki Saegusa','Biodiversity monitor','Tracks species and habitat health.','#536c4d','#54634b','#292d36','#e4bca2','cap','vest','binoculars',.98,.89],
 ['Daichi Enomoto','Environmental educator','Connects local communities with nature.','#84905a','#b59b71','#282a24','#d8ad87','hat','vest','net',1.02,1.35]
]
// Continuous joint animation, rather than two-frame billboard flips.
function researcher(g,j,t,speed,facing){
 let [name,role,note,top,pants,hair,skin,head,style,prop,height,bulk]=fieldCrew[j%8],phase=t*(6.5+j%3*.25),stride=sin(phase)*speed,breath=sin(t*2.4)*.006
 let outline='#34382f',boot='#514b3e',dark='#3d4437'
 function ell(x,y,rx,ry,c,line=outline){g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);g.fillStyle=c;g.fill();if(line){g.strokeStyle=line;g.lineWidth=.009;g.stroke()}}
 function shape(points,c,line=outline){poly(g,points,c,line,.009)}
 function limb(x,y,a,len,w,c){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.strokeStyle=outline;g.lineWidth=.008;g.beginPath();g.roundRect(-w/2,0,w,len,w*.42);g.fill();g.stroke();g.restore();return [x-sin(a)*len,y+cos(a)*len]}
 let hip=-.45+breath+.012*Math.abs(stride),shoulder=hip-.27,headY=shoulder-.145
 g.save();g.scale(facing,1);g.scale(bulk,1)
 // Back leg, independent knee flex and planted boots.
 for(let side of [-1,1]){
 let a=side*stride*.56,knee=limb(side*.065,hip,a,.22,.093,pants),b=a+Math.max(0,-side*stride)*.74
 let ankle=limb(knee[0],knee[1],b,.205,.074,style==='shorts'?'#34383b':pants)
 ell(ankle[0]+.024,Math.min(-.015,ankle[1]+.025),.066,.034,boot)
 shape([[ankle[0]-.035,ankle[1]-.01],[ankle[0]+.07,ankle[1]-.01],[ankle[0]+.08,ankle[1]+.015],[ankle[0]-.04,ankle[1]+.015]],'#665f4c')
 }
 // Backpack, straps and field coat with natural sway.
 ell(-.105,shoulder+.125,.094,.154,'#69734c');ell(-.14,shoulder+.19,.056,.071,'#414b37')
 if(style==='coat'){let sway=.025*stride;shape([[-.115,shoulder], [.115,shoulder],[.14+sway,hip+.22],[.016,hip+.19],[-.02,hip+.19],[-.14+sway,hip+.22]],top)}
 else shape([[-.12,shoulder],[.115,shoulder],[.10,hip+.018],[-.105,hip+.018]],top)
 shape([[-.043,shoulder-.01],[.045,shoulder-.01],[.023,hip-.045],[-.018,hip-.045]],style==='coat'?'#596c59':'#e4d9bc',null)
 g.strokeStyle=dark;g.lineWidth=.022;for(let side of [-1,1]){g.beginPath();g.moveTo(side*.09,shoulder+.01);g.lineTo(side*.065,hip-.035);g.stroke()}
 g.fillStyle='#6f6246';g.fillRect(-.103,hip-.032,.206,.027);g.fillStyle='#d5b36b';g.fillRect(-.022,hip-.034,.044,.031)
 for(let side of [-1,1]){g.fillStyle=style==='coat'?'#a8aa99':'#b7aa82';g.fillRect(side*.076-.029,hip-.095,.058,.053)}
 // Arm swing is phase shifted; forearm bends naturally when carrying gear.
 let hands=[]
 for(let side of [-1,1]){let a=-side*stride*.48+(side===1?.14:-.06),el=limb(side*.12,shoulder+.012,a,.14,.065,top),b=a+side*.22-(side===1?.43:0),hand=limb(el[0],el[1],b,.13,.049,skin);ell(hand[0],hand[1],.033,.041,skin);hands.push(hand)}
 let [hx,hy]=hands[1]
 if(prop==='map'||prop==='notebook'){g.save();g.translate(hx,hy-.04);g.rotate(-.25);g.fillStyle=prop==='map'?'#d8e2bd':'#687b54';g.fillRect(-.059,-.055,.118,.107);g.strokeStyle='#384b39';g.lineWidth=.008;g.strokeRect(-.059,-.055,.118,.107);g.restore()}
 if(prop==='binoculars'||prop==='camera'){ell(.02,shoulder+.12,.055,.036,'#343b38');ell(.046,shoulder+.13,.024,.028,'#89918a')}
 if(prop==='vial'){g.fillStyle='#d9ecdc';g.fillRect(hx-.014,hy-.075,.028,.068);g.fillStyle='#70c17e';g.fillRect(hx-.01,hy-.037,.02,.029)}
 if(prop==='plant'){g.strokeStyle='#567b40';g.lineWidth=.012;g.beginPath();g.moveTo(hx,hy);g.lineTo(hx+.03,hy-.14);g.stroke();ell(hx+.014,hy-.095,.033,.016,'#78a652');ell(hx+.044,hy-.135,.023,.022,'#f4ebc6')}
 if(prop==='net'){g.strokeStyle='#827358';g.lineWidth=.014;g.beginPath();g.moveTo(-.15,hip+.09);g.lineTo(-.19,headY-.08);g.stroke();ell(-.19,headY-.12,.075,.105,'#e1dfbd66','#827358')}
 // Face, hair, hat and glasses distinct to each character.
 ell(0,headY+.03,.093,.112,hair);ell(.01,headY+.055,.077,.086,skin)
 if(head==='pony'||head==='bun'){ell(-.09,headY+.005,.058,head==='pony'?.095:.052,hair);if(head==='pony')ell(-.115-.015*stride,headY+.085,.042,.087,hair)}
 if(head==='curly')for(let k=0;k<7;k++)ell(.076*cos(k*.55+3.4),headY-.018+.032*sin(k*.55+3.4),.035,.035,hair)
 else shape([[-.076,headY+.024],[-.062,headY-.04],[.034,headY-.05],[.081,headY+.008],[.026,headY-.014],[-.014,headY+.035],[-.04,headY+.008]],hair)
 if(head==='hatbeard'||head==='sunhat'||head==='hat'){let c=head==='sunhat'?'#e8d5a4':'#a58d60';ell(0,headY-.02,.157,.034,c);ell(-.012,headY-.057,.092,.056,c);g.fillStyle='#6a6047';g.fillRect(-.088,headY-.042,.176,.014)}
 if(head==='cap'){ell(-.006,headY-.038,.095,.047,'#65714b');ell(.066,headY-.012,.089,.017,'#4c5b3d')}
 if(head==='goggles'){ell(-.036,headY-.032,.035,.02,'#313b40');ell(.038,headY-.032,.035,.02,'#313b40')}
 if(head==='hatbeard'){ell(.008,headY+.104,.063,.053,'#dfdbd0');ell(.015,headY+.084,.045,.018,'#d3cfc3')}
 let blink=sin(t*.71+j*2.7)>.996
 for(let side of [-1,1])ell(.013+side*.028,headY+.053,.01,blink?.003:.015,'#34352d',null)
 if([1,5,7].includes(j%8)){g.strokeStyle='#51493c';g.lineWidth=.008;for(let side of [-1,1]){g.beginPath();g.arc(.013+side*.028,headY+.055,.025,0,tau);g.stroke()}}
 if(head!=='hatbeard'){g.strokeStyle='#895d4b';g.lineWidth=.006;g.beginPath();g.arc(.019,headY+.085,.022,.05,Math.PI-.05);g.stroke()}
 g.restore()
}
function residentCount(w,p){
 if(!w||!p)return 0
 let buildings=Object.values(w.tiles).filter(t=>t.id===p.id&&!t.stripped&&!t.ash&&['home','lab','sun','mill','tower','port','relay','ark','cloud','nexus','barracks'].includes(t.kind)),homes=buildings.filter(t=>t.kind==='home').length;
 if(!buildings.length&&!p.genesis)return 0;
 return Math.min(32,Math.max(p.genesis?2:0,Math.min(8,buildings.length*2),Math.min(homes*12,Math.floor(p.pop||0))))
}
function crewCards(){
 if(!residentCount(S.w,P))return ''
 return '<hr><small>NEREA · Field research team</small>'+fieldCrew.map(([name,role,note,top])=>'<article><h2 style="border-left:4px solid '+top+';padding-left:8px">'+name+' · '+role+'</h2><p>'+note+'</p></article>').join('')
}
function village(g,map,now){
 if(!S.w)return
 let lots=Object.entries(S.w.tiles).filter(([,t])=>t.id===P.id)
 let recent=lots.filter(([,t])=>S.day-t.built<3)
 let routes=lots.filter(([,t])=>!t.stripped&&!t.ash).flatMap(([i,t])=>streets(+i,t))
 if(!routes.length&&residentCount(S.w,P))for(let [i] of lots.filter(([,t])=>!t.stripped&&!t.ash)){let x=tx(+i),z=tz(+i);routes.push([x+.15,z+.18,x+.85,z+.18])}
 if(!routes.length)return
 civilianHits=[];
 let time=now*.001,people=[],residents=residentCount(S.w,P)
 // Paths alone do not attract people; only occupied, intact housing does.
 let homes=lots.filter(([,t])=>t.kind==='home'&&!t.stripped)
 let entrances=homes.flatMap(([i,t])=>{let x=tx(+i),z=tz(+i);return [[x+.13,z+.13,x+.87,z+.13],[x+.87,z+.18,x+.87,z+.83]]})
 for(let j=0;j<residents;j++){
 let [a,b,c,d]=(j<entrances.length?entrances[j]:routes[j%routes.length]),len=Math.hypot(c-a,d-b)
 let cycle=time*(.16+.037*rand(j))/(.8+len)+j*2.4,part=.5+.73*sin(cycle)
 let f=.06+.88*(.5+.5*sin(cycle)),walk=Math.abs(cos(cycle)),speed=walk*walk
 let x=a+f*(c-a)+(a===c?.017*cos(j*2):0),z=b+f*(d-b)+(b===d?.018*sin(j*2):0)
 let h=Math.max(0,surfaceY(x,z,P.k))+.01,p=project(x,h,z)
 if(!p||!map&&(p[2]<.061||p[2]>12||!canSee(x,h+.07,z)))continue
 let character=[0,3,1,2,4,5,6,7][j%8];let size=(map?Math.max(28,scale()*.38):W*.085/p[2])*fieldCrew[character][10]
 let look=Math.sign(cos(cycle)*((c-a)*cos(map?angle:yaw)-(d-b)*sin(map?angle:yaw)))||1
 people.push({j:character,p,size,look,walk,beat:time+j*.39,speed})
 }
 people.sort((a,b)=>map?a.p[1]-b.p[1]:b.p[2]-a.p[2])
 for(let {j,p,size,look,beat,speed} of people){
 g.save();g.translate(p[0],p[1]);disk(g,0,0,size*.193,'#21181247',size*.042);g.scale(size,size)
 researcher(g,j,beat,speed,look)
 civilianHits.push({j,x:p[0],y:p[1]-size*.45,r:Math.max(12,size*.48)})
 g.restore()
 }
 if(map)for(let [i,t] of recent){
 let l=lot(+i,P.k),[x,y]=project(l.x,surfaceY(l.x,l.z,P.k),l.z),r=scale()
 g.fillStyle='#634025';g.fillRect(x-r*.36,y-r*.4,2,r*.44);g.fillStyle='#ffd472';g.fillRect(x-r*.36,y-r*.4,r*.16,r*.1)
 }
}

let civilianHits=[];
const creationLessons=[
 ['Welcome. I am glad you are here.','Hydroelectricity uses moving water to turn a turbine. A generator converts that rotation into electricity.'],
 ['It is wonderful to see this valley growing.','Atomic fusion joins light nuclei into heavier nuclei, releasing energy from the difference in mass. Stars shine through fusion.'],
 ['Thank you for caring for our home.','Solar cells use semiconductors to convert light into electricity.'],
 ['Every new tree makes this place feel alive.','Fungi recycle nutrients from organic material, making them available to plants.']
];
function talkCivilian(j){let line=creationLessons[j%creationLessons.length];tell(line[0]+' '+line[1]);}
