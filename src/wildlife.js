const animalTurns=new Map()
// Time and habitat coordinates determine paths, so visitors see the same herd.
const names={bear:'American black bear',worm:'Earthworm',flea:'Water flea',deer:'White-tailed deer',rabbit:'Cottontail',cougar:'Cougar',cat:'Bobcat',bee:'Bumblebee',fish:'Largemouth bass',heron:'Grey heron',bird:'Swallow'}
const habitats={bear:'grove',worm:'grove',flea:'pool',deer:'grove',rabbit:'bloom',cougar:'den',cat:'den',bee:'bloom',fish:'pool',heron:'pool'}
let watching=null,watchUntil=0,watchTime=0
let residents=[],labels=false,lookAt=null,pointerX=-1,pointerY=-1
function populate(){
 residents=[]
 const w=S.w
 if(P.k===0){
 // Visitors from neighboring wilderness do not count towards restoration.
 for(let i of [133,136,187,190]){
 let l=lot(i,0)
 for(let j=0;j<4;j++)if(visiting(w,i*4+j))residents.push({type:j<2?'deer':'rabbit',x:l.x+(j%2?1:-1)*.76,z:l.z+(j<2?-.64:.7),seed:i*4+j,wild:true})
 }
 let forest=Object.keys(w?.tiles||{}).find(i=>w.tiles[i].kind==='grove')
 let den=lot(forest??134,0)
 if(visiting(w,9001))residents.push({type:'bear',x:den.x,z:den.z,seed:9001,wild:true})
 for(let i=0;i<6;i++)if(visiting(w,i))residents.push({type:'bird',x:8.65,z:8.6,seed:i,wild:true})
 }
 if(!w){animalTurns.clear();return}
 let landscape={...w.wildGrowth,...w.marks,...w.tiles};
 for(let [type,kind] of Object.entries(habitats)){
 let sites=Object.keys(landscape).filter(i=>landscape[i].kind===kind||type==='worm'&&String(w.releases?.worm)===i||type==='worm'&&landscape[i].seedCover>0)
 if(!sites.length&&!Object.keys(w.migration?.[type]||{}).length)continue
 let preferred=sites.indexOf(String(w.releases?.[type]))
 if(preferred>0)sites.unshift(sites.splice(preferred,1)[0])
 for(let j=0;j<Math.min(Math.floor(w.life[type]),72);j++){
 let m=w.migration?.[type]?.[j],i=m?indexAt(m.x,m.z):+sites[j%sites.length];if(!validPlot(i))continue;let l=lot(i,P.k)
 residents.push({type,x:m?.x??l.x,z:m?.z??l.z,seed:50000+Object.keys(habitats).indexOf(type)*1000+j,site:i,ordinal:j,migration:m,born:m?.born})
 }
 }
 residents=residents.filter(a=>!a.wild||(!w.miso?.away?.[a.seed]&&!(!w.singularity?.done&&w.singularity?.wildLost?.[a.seed])))
 const active=new Set(residents.map(a=>P.k+'-'+a.type+'-'+a.seed))
 for(let key of animalTurns.keys())if(!active.has(key))animalTurns.delete(key)
 const alive=b=>active.has(P.k+'-'+b.type+'-'+b.a.seed)
 beamAnimals=beamAnimals.filter(alive)
 visibleAnimals=visibleAnimals.filter(alive)
 for(let a of residents){
 let m=w.moves?.[a.wild?'wild'+a.seed:a.type+a.ordinal]
 if(!m||a.migration&&m.at<=(a.migration.releaseAt||0)||!acceptsAnimal(a.type,m.x,m.z,P.k,terrainTiles))continue
 a.x=m.x;a.z=m.z;a.site=indexAt(m.x,m.z);a.moved=m.at;a.born=m.born;a.migration=null
 }
}
// Stable habitat-based social groups. Shared clocks keep multiplayer motion deterministic.
// Shared time and seeds let visitors reconstruct decisions without adding
// per-frame network messages or changing the saved population schema.
function fieldNeeds(a,time){
 const age=a.born?Math.max(0,time-a.born):Infinity
 const phase=time*.001+rand(a.seed+137)*183
 const hunger=.5+.5*sin(phase*.116)
 const energy=.5+.5*cos(phase*.071)
 const maturity=clamp(age/120000,0,1)
 return {hunger,energy,maturity,fear:0,habitat:habitats[a.type]}
}
function foragePath(a,time,span,radius){
 const clock=time*.001/span+rand(a.seed)*251,lap=Math.floor(clock)
 const k=a.seed*137+lap
 const f=easeTravel((clock-lap)/.68)
 const x=rand(k)*2-1,z=rand(k+37)*2-1
 return [a.x+radius*(x+(rand(k+1)*2-1-x)*f),a.z+radius*(z+(rand(k+38)*2-1-z)*f),0]
}
function socialRoute(a,t){
 const deer=a.type==='deer',fish=a.type==='fish',bird=a.type==='bird';
 if(!deer&&!fish&&!bird||a.migration||a.moved)return null;
 let cell=deer?(a.wild?Math.floor(a.seed/4):a.site):fish?a.site:0;
 if(cell==null)return null;
 let key=cell+(deer?113:fish?331:719),clock=t*.001+rand(key)*90;
 let period=deer?22:fish?12:16,lap=Math.floor(clock/period),u=clock/period-lap;
 let travel=deer?easeTravel((u-.30)/.48):u;
 let start=tau*rand(key+lap*53),end=tau*rand(key+(lap+1)*53)
 let heading=start+Math.atan2(sin(end-start),cos(end-start))*easeTravel(travel)
 let reach=deer?.6+.4*((1-travel)*rand(key+lap*71)+travel*rand(key+(lap+1)*71)):1
 let rank=deer?(a.wild?a.seed%4:a.ordinal%8):fish?a.ordinal%12:a.seed%6;
 let radius=deer?(a.wild?.69:.26):fish?.18:2.6;
 let juvenile=deer&&familyRows(a)===fawnRows
 let spacing=deer?(a.wild?.22:juvenile?.055:.09):fish?.045:.25;
 let along=-(rank%4)*spacing,side=(Math.floor(rank/4)-.5)*spacing+(rank%2?.5:-.5)*spacing;
 let cx=a.x,cz=a.z;
 if(deer&&a.wild){let l=lot(cell,0);cx=l.x;cz=l.z}
 let x=cx+radius*reach*sin(heading)+along*cos(heading)-side*sin(heading);
 let z=cz+radius*reach*cos(heading)-along*sin(heading)-side*cos(heading);
 let y=bird?1.37+.12*sin(clock*2+rank*.2):fish?.004:0;
 return [x,z,y];
}
function wander(a,t){
 let {type,x,z,seed,wild}=a,phase=t*.001+seed*1.73,walk=.38*phase+sin(phase*.76)*.39
 if(wildlifeFrames[type]){phase=trailClock(a,t).seconds+seed*1.73;walk=.38*phase+sin(phase*.76)*.39}
 if(a.migration){
 let m=a.migration,progress=routeProgress(a,t),x=(m.fromX??m.x)+(m.x-(m.fromX??m.x))*progress,z=(m.fromZ??m.z)+(m.z-(m.fromZ??m.z))*progress
 let lift=type==='bee'?.23+.045*sin(phase*4):type==='fish'||type==='flea'||type==='worm'?.004:0
 return [x,z,lift]
 }
 let social=socialRoute(a,t);if(social)return social;
 if(type==='worm'||type==='flea')return [x+.21*sin(walk),z+.24*cos(walk),.004]
 if(type==='bear')return foragePath(a,t,11,.37)
 if(type==='cougar'||type==='cat')return foragePath(a,t,7,.39)
 if(type==='rabbit')return foragePath(a,t,3.8,wild?.57:.33)
 if(type==='bird')return [x+sin(phase*.33)*3.75,z+cos(phase*.33)*2.6,1.37+.18*sin(phase*2)]
 if(type==='bee'){
 let u=(phase%12)/12,reach=sin(Math.PI*u)**2
 let [X,Z]=foragePath(a,t,3,.34)
 return [x+(X-x)*reach,z+(Z-z)*reach,.06+.14*sin(Math.PI*u)**2+.017*sin(phase*6)]
 }
 if(type==='fish'){
 let swim=phase*.71+.25*sin(phase*1.71)
 return [x+.273*sin(swim),z+.241*cos(swim*1.35),.003+.002*sin(phase*3)]}
 if(type==='heron')return [x+.33*sin(walk*.35),z+.32*cos(walk*.35),.01]
 let u=sin(walk)
 return [x+(wild?.82:.39)*u,z+(wild?.56:type==='deer'?.1:.38)*(wild?cos(walk*1.38):sin(2.4*u)),0]
}
const chains={cougar:'deer',cat:'rabbit',heron:'fish',fish:'flea',bear:'fish'}
function encounter(a,t,cache){
 let [x,z,y]=cache.get(a)||wander(a,t),action='',prey=chains[a.type],near=1.75,target
 if(a.born&&t-a.born<2600){const f=clamp((t-a.born-450)/2150,0,1),lift=a.type==='bee'?.07:a.type==='fish'||a.type==='flea'||a.type==='worm'?.004:0;return [a.x+(x-a.x)*f,a.z+(z-a.z)*f,lift+(y-lift)*f,'Establishing habitat']}
 if(a.migration&&!wildlifeFrames[a.type])return [x,z,y,({bee:'Pollinating',worm:'Aerating soil',deer:'Dispersing seeds',bear:'Dispersing seeds',rabbit:'Establishing meadow',fish:'Schooling',flea:'Filtering',heron:'Foraging'})[a.type]||'Exploring']
 let nearby=residents;if(cache.grid){let cell=Math.floor(x/2)+32*Math.floor(z/2)
 nearby=cache.neighbors.get(cell)
 if(!nearby){nearby=[];cache.neighbors.set(cell,nearby);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){let group=cache.grid.get(cell+i+32*j);if(group)nearby.push(...group)}}}
 for(let other of nearby){
 if(other===a||other.wild&&S.w?.miso?.away?.[other.seed])continue
 let hunter=chains[other.type]===a.type
 if(other.type!==prey&&!hunter)continue
 let [X,Z]=cache.get(other),d=Math.hypot(x-X,z-Z)
 if(d>=near)continue
 target={X,Z,hunter};near=d
 }
 // Deer share alarm cues across their herd rather than reacting only individually.
 if(a.type==='deer'&&!target){
  for(const peer of nearby){if(peer.type!=='deer'||peer===a)continue;
   let [px,pz]=cache.get(peer)||wander(peer,t);if(Math.hypot(px-x,pz-z)>1.5)continue;
   for(const predator of nearby){if(predator.type!=='cougar')continue;
    let [X,Z]=cache.get(predator)||wander(predator,t),d=Math.hypot(px-X,pz-Z);
    if(d<1.45){target={X,Z,hunter:true};near=Math.max(.05,Math.hypot(x-X,z-Z));break}
   }if(target)break;
  }
 }
 let needs=fieldNeeds(a,t)
 if(target?.hunter)needs.fear=clamp(1-near/1.75,0,1)
 if(target&&!target.hunter&&['cat','cougar'].includes(a.type)&&needs.hunger+.4*needs.energy<.36)target=null
 if(a.type==='fish'||a.type==='deer'){
  let dx=0,dz=0,n=0
  for(let b of nearby){
   if(b===a||b.type!==a.type)continue
   let [u,v]=cache.get(b),d=Math.hypot(x-u,z-v),space=a.type==='fish'?.055:.135
   if(d>.45||d<.0001)continue
   let force=d<space?(space-d)/d*.48:a.type==='fish'?-.06:0
   dx+=(x-u)*force;dz+=(z-v)*force;n++
  }
  if(n){x+=dx/Math.sqrt(n);z+=dz/Math.sqrt(n)}
 }
 if(!a.migration&&a.type==='bear'&&!a.wild){
  for(const peer of nearby){
   if(peer===a||peer.type!=='bear'||peer.site!==a.site||peer.wild)continue
   let cub=a.ordinal%5===4
   if(cub?peer.ordinal%5===4:peer.ordinal%5!==4)continue
   let [u,v]=cache.get(peer),d=Math.hypot(u-x,v-z)
   if(d>.14){let bond=(cub?.76:.28)*(1-.14/d);x+=(u-x)*bond;z+=(v-z)*bond}
   break
  }
 }
 let phase=t*.001+a.seed*1.73,weight=.5+.5*sin(phase*1.17)
 if(target){
 let {X,Z,hunter}=target,mode=hunter?-1:1
 let step=mode*Math.min(hunter&&a.type==='deer'?.48:.21,near*.51)*(.31+.69*weight)/Math.max(.01,near)
 if(hunter)step*=.45+needs.fear*1.25
 else if(a.type==='cougar'||a.type==='cat')step*=.42+1.8*easeTravel((1.35-near)/1.1)*needs.energy
 if(a.migration){
 // Offset a migrating path only within its valid corridor, fading at both ends.
 let fade=sin(Math.PI*routeProgress(a,t))
 step*=fade*fade*.6
 if(!acceptsAnimal(a.type,x+(X-x)*step,z+(Z-z)*step,P.k,terrainTiles))step=0
 }
 x+=(X-x)*step;z+=(Z-z)*step
 action=hunter?'Evading':a.type==='heron'?'Fishing':a.type==='bear'?'Foraging':'Stalking'
 }else{
 action=({deer:'Grazing',bear:'Foraging',rabbit:'Grazing',heron:'Fishing',bee:'Pollinating',worm:'Tunneling',flea:'Filtering',bird:'Gliding',fish:'Schooling'})[a.type]||'Patrolling'
 if(!a.migration&&a.type==='deer'&&!a.moved){let cell=a.wild?Math.floor(a.seed/4):a.site,clock=t*.001+rand(cell+113)*90,u=(clock/22)%1;action=u<.30?'Grazing':u<.78?'Roaming':'Resting'}
 if(!a.migration&&(a.type==='bear'||a.type==='rabbit')){
 let rest=.5+.5*sin(trailClock(a,t).seconds*.65)
 x=a.x+(x-a.x)*(.53+.47*rest);z=a.z+(z-a.z)*(.53+.47*rest)
 if(rest>.72)action='Roaming'
 if(needs.energy<.21&&needs.hunger<.56){
  const f=easeTravel(needs.energy/.21)+easeTravel((needs.hunger-.42)/.14)
  x=a.x+(x-a.x)*Math.min(1,f);z=a.z+(z-a.z)*Math.min(1,f)
  if(f<.25)action='Resting'
 }
 }
 }
 if(a.migration)return [x,z,y,action]
 if(a.moved){
 let factor=clamp((t-a.moved)/3200,0,.72)
 x=a.x+(x-a.x)*factor;z=a.z+(z-a.z)*factor
 if(!acceptsAnimal(a.type,x,z,P.k,terrainTiles)||indexAt(x,z)!==a.site){x=a.x;z=a.z}
 }
 if(a.site!=null&&waterAnimals.includes(a.type)&&surfaceClass(x,z,P.k,terrainTiles)!=='water'){
 // Pull the path inward along the shoreline, including during a pursuit.
 let u=0,v=1
 for(let n=0;n<8;n++){
 let f=(u+v)*.5
 if(surfaceClass(a.x+(x-a.x)*f,a.z+(z-a.z)*f,P.k,terrainTiles)==='water')u=f;else v=f
 }
 x=a.x+(x-a.x)*u*.94;z=a.z+(z-a.z)*u*.94
 }
 if(a.site!=null){x=clamp(x,a.x-.402,a.x+.402);z=clamp(z,a.z-.402,a.z+.402)}
 if(!['bee','bird','heron','fish','flea'].includes(a.type)&&surfaceClass(x,z,P.k,terrainTiles)!=='land'){
 for(let n=1;n<=8;n++){
 let X=x+(a.x-x)*n/8,Z=z+(a.z-z)*n/8
 if(surfaceClass(X,Z,P.k,terrainTiles)==='land'){x=X;z=Z;break}
 }
 }
 return [x,z,y,action]
}
function pose(a,t){return encounter(a,t,new Map(residents.map(v=>[v,wander(v,t)])))}
function creature(g,type,r,phase,moving){
 if(wildlifeFrames[type]&&wildlifeSheet.naturalWidth){
 g.save();g.translate(0,type==='fish'?0:1)
 drawWildFrame(g,type,wildlifeFrames[type][0][0],1,0);g.restore();return
 }
 const oval=(x,y,w,h,c)=>disk(g,x,y,w,c,h)
 function line(c,w,...points){
 g.strokeStyle=c;g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.beginPath()
 for(let [x,y] of points)g.lineTo(x,y)
 g.stroke()
 }
 const ivory='#fff3d7',ink='#2a211a',step=sin(phase*9)*moving
 if(type==='bear'){
 for(let j of [-1,1])line(ink,.31,[j*.59,0],[j*.59+step*.17,.9])
 oval(0,0,1,.64,'#40342a');oval(.85,-.18,.5,.44,ink)
 for(let j of [-1,1])oval(.85+.26*j,-.55,.14,.15,ink)
 oval(1.16,-.09,.29,.19,'#b48963');oval(1.37,-.13,.093,.087,ink);oval(1.04,-.29,.05,.05,ivory);return
 }
 if(type==='worm'||type==='flea'){oval(0,0,.94,.27,type==='worm'?'#985950':'#d6c173');return}
 if(type==='bird'){
 let flap=sin(phase*8)*.85
 poly(g,[[-1.6,-.2],[-.7,-.14],[-1.4,-1.2*flap],[.15,-2*flap],[.56,-.26],[1.15,0],[.3,.22],[-.15,1.65*flap],[-.75,.17],[-1.6,.45],[-1,.04]],'#172e42')
 line(ivory,.11,[-.35,0],[.6,0]);return
 }
 if(type==='deer'||type==='cat'||type==='cougar'){
 let deer=type==='deer',color=deer?'#b66932':type==='cat'?'#916043':'#c29058'
 for(let j of [-1,1])for(let k of [-1,1]){
 let x=j*.69+k*.12,s=step*j*k*.34,h=deer?1:.65
 line(k<0?'#573221':'#95552d',.16,[x,-.03],[x+s*.7-j*.1,h*.6],[x+s,h])
 line(ink,.12,[x+s,h],[x+s+.09,h])
 }
 if(deer)oval(-1,-.18,.2,.29,ivory)
 else line(color,.15,[-.8,0],[-1.35,.08],[-1.52,-.27+sin(phase*4)*.19])
 let coat=g.createLinearGradient(0,-.5,0,.5);coat.addColorStop(0,'#e7b574');coat.addColorStop(.39,color);coat.addColorStop(1,'#673819')
 oval(0,0,1.08,.51,coat);oval(.12,.26,.64,.15,'#e6b87d')
 if(deer)for(let j=0;j<5;j++)oval(-.73+j*.2,-.23+.09*(j%2),.052,.047,ivory)
 let down=!moving&&deer?.9+.28*sin(phase*3):0
 g.save();g.translate(.62,-.16);g.rotate(down)
 let y=deer?-.85:-.21
 line(color,.43,[0,0],[.52,y])
 for(let j of [-1,1])poly(g,[[.43,y],[.53+j*.42,y-.67],[.76,y-.12]],color)
 oval(.65,y,.43,.33,color);oval(.89,y+.13,.29,.14,ivory)
 oval(1.16,y+.09,.09,.075,ink);oval(.77,y-.075,.065,.065,ink);oval(.79,y-.094,.019,.019,ivory)
 if(deer){line('#743c21',.046,[.64,y-.23],[.39,y-.63],[.43,y-.82]);line('#743c21',.041,[.42,y-.58],[.23,y-.69])}
 g.restore()
 }else if(type==='rabbit'){
 oval(-.82,0,.31,.27,ivory);oval(-.12,0,.76,.54,'#976348')
 for(let j of [-1,1]){line('#77503f',.23,[.46,-.45],[.46+j*.27,-1.34+.1*sin(phase*5)]);line('#f1b89f',.08,[.46,-.53],[.46+j*.27,-1.28])}
 oval(.51,-.32,.41,.36,'#be8662');oval(.64,-.4,.085,.085,ink);oval(.75,-.15,.17,.11,ivory)
 oval(-.42,.42,.45,.16,'#e0ba94');oval(.42,.42,.24,.13,ivory)
 }else if(type==='bee'){
 oval(0,0,1,.58,'#ffbd28');line(ink,.31,[-.4,-.43],[-.4,.43]);oval(.68,0,.42,.46,ink)
 oval(0,-.56,.59,.36+.32*sin(phase*40),'#fffffff2')
 }else if(type==='fish'){
 poly(g,[[-.6,0],[-1.49,-.58],[-1.49,.58]],'#286f77');oval(0,0,1,.48,'#155764');oval(.04,.17,.76,.17,'#d3b762');for(let j=-2;j<=2;j++)line('#43847c',.08,[j*.19,-.32],[j*.19-.08,.09]);oval(.51,-.1,.09,.09,ivory)
 }else{
 for(let i of [-.17,.17])line('#48442e',.09,[i,0],[i,1.17])
 line('#b2c8cf',.24,[.38,0],[.18,-.69],[.63,-1.29]);oval(0,0,1,.43,'#92aebf');oval(.68,-1.29,.32,.23,ivory)
 poly(g,[[.83,-1.41],[1.82,-1.27],[.84,-1.23]],'#df8e27')
 }
}
function herdPositions(time){
 let cache=new Map(),grid=cache.grid=new Map();cache.neighbors=new Map()
 for(let a of residents){
 if(P.mode==='surface'&&!a.migration&&a!==watching&&Math.hypot(a.x-pos[0],a.z-pos[2])>17)continue
 let point
 if(P.mode==='surface'&&a!==watching&&!a.migration&&Math.hypot(a.x-pos[0],a.z-pos[2])>5){
  // Interpolate the same time samples for every camera without a stepped gait.
  let tick=Math.floor(time/250)*250
  if(a.sampleAt!==tick){
   a.previous=a.sampleAt===tick-250?a.next:wander(a,tick)
   a.next=wander(a,tick+250);a.sampleAt=tick
  }
  let f=(time-tick)/250
  point=a.previous.map((v,i)=>v+(a.next[i]-v)*f)
 }else point=wander(a,time)
 let [x,z]=point
 cache.set(a,point)
 let cell=Math.floor(x/2)+32*Math.floor(z/2)
 if(!grid.has(cell))grid.set(cell,[]);grid.get(cell).push(a)
 }
 return cache
}
// Continuous world-space suction ahead of the authoritative destruction front.
function wildlifeGravity(x,z,time,seed){
 const a=S.w?.singularity;if(!a||a.done||a.choice==='rebirth'||a.choice==='tundra')return null
 const day=S.day+clamp((time-S.tick)/5000,0,1),e=gravityEnvelope(a,day)
 const dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz),reach=e.radius+2.8
 if(d>reach||d<.001)return null
 const t=easeTravel(clamp((reach-d)/2.8,0,1)),q=Math.atan2(dz,dx)+t*.75
 const pull=Math.min(.68,t*.53),radius=Math.max(e.horizon*.70,d*(1-pull))
 return {x:e.x+cos(q)*radius,z:e.z+sin(q)*radius,lift:t*t*.45,scale:1-t*.30,spin:t*.7,amount:t,heading:q+Math.PI*.82}
}
function fauna(g,time,map){
 let list=[],over
 if(!residents.length){
 beamAnimals=visibleAnimals=[]
 renderedAnimals=wildModels(g,list,time,map)
 return
 }
 const current=herdPositions(time),future=herdPositions(time+125)
 let nearResidents=residents.filter(a=>{let x=a.migration?.fromX??a.x,z=a.migration?.fromZ??a.z;return Math.hypot(x-(map?cx:pos[0]),z-(map?cz:pos[2]))<(map?Math.max(10,16/zoom):13)||a===watching})
 for(let a of nearResidents){
 let focus=watching&&watching.seed===a.seed&&watching.type===a.type&&time<watchUntil
 let [x,z,y,activity]=encounter(a,time,current),type=a.type,air=type==='bird'||type==='bee'
 let h=surfaceY(x,z,P.k)
 if(a.wild&&S.w?.miso?.away?.[a.seed])continue
 if(held&&held.a.type===type&&held.a.seed===a.seed&&held.a.wild===a.wild)continue
 let zone=surfaceClass(x,z,P.k,terrainTiles)
 if(!air){
 if(type==='fish'||type==='heron'||type==='flea'){
 if(zone!=='water'||!a.migration&&indexAt(x,z)!==a.site)continue
 let site=indexAt(x,z);h=terrainTiles[site]?.kind==='pool'?waterLevel(site,P.k,terrainTiles[site]):0
 }else if(zone!=='land')continue
 }
 if(!map&&type==='fish'&&Math.hypot(x-pos[0],z-pos[2])>3.6)continue
 const suction=wildlifeGravity(x,z,time,a.seed)
 if(suction){x=suction.x;z=suction.z;h=surfaceY(x,z,P.k);y+=suction.lift;activity='Caught in gravity'}

 let p=project(x,Math.max(0,h)+y,z)
 if(!p||p[0]<-Math.max(60,W*.12)||p[0]>W+Math.max(60,W*.12)||p[1]<-Math.max(100,H*.2)||p[1]>H+Math.max(160,H*.25))continue
 if(!map&&!canSee(x,Math.max(0,h)+y+.08,z))continue
 let factor=type==='worm'||type==='flea'?.017:type==='bear'?.15:type==='bee'?.048:type==='bird'?.067:type==='rabbit'?.087:type==='fish'?.059:.116
 if(a.born&&time<a.born)continue
 let birth=a.born?clamp((time-a.born)/1100,.06,1):1,birthScale=birth*birth*(3-2*birth)*animalCutScale(a,performance.now())
 if(suction)birthScale*=suction.scale
 if(type==='deer'&&familyRows(a)===fawnRows)birthScale*=.64
 if(type==='bear'&&!a.wild&&a.ordinal%5===4)birthScale*=.58
 let r=(map?clamp(scale()*factor,factor*78,factor*245):Math.min(95,W*.66*factor*.6/p[2]))*birthScale
 if(a.born&&time-a.born<2100){let f=clamp((time-a.born)/2100,0,1);g.save();g.globalAlpha=(1-f)*.8;g.strokeStyle='#d8ffb4';g.lineWidth=1.4;g.beginPath();g.ellipse(p[0],p[1],Math.max(3,r*(.7+1.4*f)),Math.max(1.5,r*(.3+.5*f)),0,0,tau);g.stroke();if(!reduce)for(let j=0;j<7;j++){let q=j*2.399+f*3,rr=(.5+f)*Math.max(5,r);disk(g,p[0]+cos(q)*rr,p[1]+sin(q)*rr*.45-r*f*.8,1.3*(1-f)+.5,j%2?'#c8ffa8':'#fff1a4')}g.restore()}
 let [nx,nz]=encounter(a,time+125,future),dx=nx-x,dz=nz-z,dir=dx*cos(map?angle:yaw)-dz*sin(map?angle:yaw)
 if(suction){dx=cos(suction.heading)*.11;dz=sin(suction.heading)*.11;dir=dx*cos(map?angle:yaw)-dz*sin(map?angle:yaw)}
 let moving=clamp(Math.hypot(dx,dz)*52,0,1)
 let X=p[0],Y=p[1]-r*(type==='rabbit'?.55:type==='fish'?0:1)
 let size=map?r/scale():animalSize[type]*birthScale
 let key=P.k+'-'+type+'-'+a.seed,old=animalTurns.get(key),heading=moving>.018?Math.atan2(dz,dx):old?.heading??a.migration?.angle??tau*rand(a.seed)
 let dt=old?clamp((time-old.time)/1000,0,.16):0
 let distance=old?Math.min(dt*1.8,Math.hypot(x-old.x,z-old.z)):0
 let stride=type==='bear'?.86:type==='deer'?1.18:type==='heron'?.68:1
 let cycles=distance/(stride*animalSize[type])
 if(wildlifeFrames[type])cycles=Math.min(cycles,dt*(type==='rabbit'?3.9:2.7))
 let gait=(old?.gait??a.seed)+tau*cycles
 let turn=0
 if(old&&dt){
 turn=Math.atan2(sin(heading-old.heading),cos(heading-old.heading))
 heading=old.heading+(moving<.018?0:turn*(1-Math.exp(-dt*(activity==='Evading'?16:8))))
 moving=old.moving+(moving-old.moving)*(1-Math.exp(-dt*12))
 }
 let slope=0,bank=air?clamp(-turn*.54,-.58,.58):0
 if(!air&&!waterAnimals.includes(type)){
 let u=animalSize[type]*cos(heading)*.63,v=animalSize[type]*sin(heading)*.63
 slope=clamp(Math.atan2(surfaceY(x+u,z+v,P.k)-surfaceY(x-u,z-v,P.k),animalSize[type]*1.26),-.54,.54)
 }
 if(old){slope=old.slope+(slope-old.slope)*(1-Math.exp(-dt*11));bank=old.bank+(bank-old.bank)*(1-Math.exp(-dt*6))}
 if(suction){heading=suction.heading;slope+=suction.spin*.42;bank+=suction.spin*.62}
 let sprite=null
 if(type==='worm'||type==='flea'){
  const stroke=Math.floor(time*(type==='worm'?.004:.011)+a.seed)%6
  const frame=microFrames[type][stroke<4?stroke:6-stroke]
  sprite={frame,row:0,facing:cos(heading+(map?angle:yaw))>=0?1:-1}
  Y=p[1]-(type==='worm'?.42*r:0)
 }
 if(type==='bird'&&Math.abs(cos(heading+(map?angle:yaw)))<.26){
  const flap=Math.floor(time*.009+a.seed)%5
  sprite={frame:swallowRows[1][flap],row:1,facing:1}
  Y=p[1]
 }
 if(wildlifeFrames[type]){
 let speed=Math.hypot(dx,dz)*8
 sprite=fieldPose(a,time,speed,activity,gait,old?.sprite,cos(heading+(map?angle:yaw)),r)
 y+=sprite.lift
 p=project(x,Math.max(0,h)+y,z)
 if(!p)continue
 X=p[0]
 let [,height,anchor]=spriteMetrics(type,sprite.frame,r,sprite.row)
 Y=p[1]-height*(anchor-.5)
 // Preserve ecological behavior for the articulated material renderer; sprite state is presentation only.
 }
 animalTurns.set(key,{x,z,time,heading,gait,moving,slope,bank,sprite})
 list.push({X,Y,foot:p[1],sprite,r,type,dir,moving,a,y:Math.max(0,h)+y+(type==='fish'?.006:0),x,z,lift:y,seed:a.seed,depth:p[2],heading,size,activity,gait,slope,bank,suction})
 }
 list.sort((a,b)=>map?a.foot-b.foot:b.depth-a.depth)
 for(let {x,z,r,lift,type,sprite} of list){
 if(!map&&(!sprite||surfaceZoo))continue
 if(['bird','fish','flea','bee'].includes(type))continue
 let q=project(x,type==='heron'?waterLevel(indexAt(x,z),P.k,terrainTiles[indexAt(x,z)]||{pond:true}):surfaceY(x,z,P.k),z)
 if(q)disk(g,q[0],q[1],r*1.21,'#241d1252',r*.38)
 }
 renderedAnimals=wildModels(g,list.filter(b=>!animalSliceProgress(b.a,performance.now())),time,map)
 beamAnimals=list.filter(b=>!b.suction||b.suction.amount<.45);if(map)visibleAnimals=beamAnimals
 if(!reduce)for(const b of list){if(!b.suction||b.suction.amount<.12)continue;const t=b.suction.amount;g.save();g.globalAlpha=t*.65;g.strokeStyle='#ffd2a0';g.lineWidth=Math.max(.6,b.r*.055);for(let j=0;j<5;j++){const q=(time*.0014+rand(b.seed+j*13))%1,dx=cos(b.heading)*b.r*q*2,dy=(rand(b.seed+j*31)-.5)*b.r;g.beginPath();g.moveTo(b.X-dx,b.Y+dy);g.lineTo(b.X-dx*1.5,b.Y+dy-b.r*.13);g.stroke()}g.restore()}
 for(let {X,Y,foot,sprite,slope,r,type,dir,moving,a,lift:y} of list){
 let cut=animalSliceProgress(a,performance.now());if(cut>0){drawAnimalHarvestSplit(g,{X,Y,foot,sprite,slope,r,type,dir,moving,a},cut,time);continue}
 if(!renderedAnimals&&sprite&&wildlifeSheet.naturalWidth){
 g.save();g.translate(X,foot);g.rotate(-slope*sprite.facing);g.scale(sprite.facing,1)
 drawWildFrame(g,type,sprite.frame,r,sprite.row);g.restore()
 }
 if(renderedAnimals||sprite&&wildlifeSheet.naturalWidth){
 if(map&&Math.hypot(pointerX-X,pointerY-Y)<r*1.6+5)over={X,Y,r,a}
 continue
 }
 g.save()
 if(type==='fish'){
 let points=poolPoints(indexAt(a.migration?((a.migration.fromX??a.x)+(a.x-(a.migration.fromX??a.x))*clamp((time-a.migration.at)/5000,0,1)):a.x,a.migration?((a.migration.fromZ??a.z)+(a.z-(a.migration.fromZ??a.z))*clamp((time-a.migration.at)/5000,0,1)):a.z))
 if(points.includes(null)){g.restore();continue}
 poly(g,points);g.clip()
 g.globalAlpha=.88
 }
 g.translate(X,Y);g.scale(dir>=0?r:-r,r)
 if(type!=='bird'&&type!=='fish')disk(g,0,(type==='rabbit'?.58:1)+y*6,1.17,'#12282847',.31)
 creature(g,type,r,time*.001+a.seed*1.73,moving);g.restore()
 if(map&&Math.hypot(pointerX-X,pointerY-Y)<r*1.6+5)over={X,Y,r,a}
 }
 if(map&&!cleanHud)for(let {X,Y,r,a,activity} of list){
 if(!(watching?.seed===a.seed&&watching?.type===a.type&&time<watchUntil)&&over?.a!==a&&(!labels||a.type==='bird'||a.type==='bee'))continue
 let label=names[a.type]+' · '+activity+(a.wild?' · wild':'')
 g.font='600 12px system-ui';g.textAlign='center'
 let width=g.measureText(label).width+18
 g.fillStyle='#103a32ec';g.beginPath();g.roundRect(X-width/2,Y-r*2-25,width,22,7);g.fill()
 g.fillStyle='white';g.fillText(label,X,Y-r*2-10)
 }
}

let visibleAnimals=[],beamAnimals=[],held=null
function pickAnimal(e){
 if(!S.w?.miso)return false
 let hit=visibleAnimals.filter(b=>Math.hypot(e.clientX-b.X,e.clientY-b.Y)<Math.max(18,b.r*1.65)).sort((a,b)=>Math.hypot(e.clientX-a.X,e.clientY-a.Y)-Math.hypot(e.clientX-b.X,e.clientY-b.Y))[0]
 if(!hit)return false
 watching=null
 held={...hit,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY}
 canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
 return true
}
function overPet(x,y){
 if(catRect&&Math.abs(x-catRect[0])<catRect[2]*.62&&Math.abs(y-catRect[1]+catRect[2]*.47)<catRect[2]*.63)return true
 return Math.hypot(x-W/2,y-135)<53
}
function drawHeld(g){
 if(!held)return
 let {x,y,r,a}=held
 let hot=overPet(x,y)
 g.save()
 if(!cleanHud){disk(g,W/2,135,46,hot?'#ddfcaa':'#133931ed')
 g.fillStyle=hot?'#193d2e':'#fff4bd';g.textAlign='center';g.font='bold 13px system-ui'
 g.fillText(hot?'Release':'Feed Yuzu',W/2,139)
 if(catRect){let [X,Y,R]=catRect;g.lineWidth=3;g.strokeStyle=hot?'#e0ff86':'#ffe195';g.beginPath();g.arc(X,Y-R*.45,R*.62,0,tau);g.stroke()}
 let target=surveyPoint(x,y)
 if(!hot&&target){let ok=acceptsAnimal(a.type,target.x,target.z,P.k,terrainTiles)
 g.strokeStyle=ok?'#cfff9a':'#ff907d';g.lineWidth=3;g.beginPath();g.ellipse(x,y,26,11,0,0,tau);g.stroke()}}
 g.translate(x,y-11);let size=clamp(r*1.7,14,35);g.scale(size,size);creature(g,a.type,size,performance.now()*.001,0);g.restore()
}
function dropAnimal(e){
 let {a,startX:X,startY:Y}=held
 held=null;canvas.style.cursor=''
 if(overPet(e.clientX,e.clientY)&&Math.hypot(e.clientX-X,e.clientY-Y)>9){
 send('feed',{v:a.type,wildId:a.wild?a.seed:null})
 }else if(Math.hypot(e.clientX-X,e.clientY-Y)>6){
 let p=surveyPoint(e.clientX,e.clientY)
 if(!p||!acceptsAnimal(a.type,p.x,p.z,P.k,terrainTiles))return tell(waterAnimals.includes(a.type)?'Release over water':'Choose open ground')
 send('relocate',{i:p.i,x:p.x,z:p.z,v:a.type,ordinal:a.ordinal,wildId:a.wild?a.seed:null})
 }else{watching=a;watchUntil=Date.now()+offset+4500}
}

function drawAnimalHarvestSplit(g,b,f,time){
 if(f>=1)return;
 let {X,Y,foot,sprite,slope,r,type,dir,moving,a}=b;
 let separation=r*.44*clamp(f*2,0,1),fade=1-Math.pow(f,1.4),edge=X;
 // Abstract plasma separation: two intact silhouettes dissolve into light, no exposed anatomy.
 for(let side of [-1,1]){
 g.save();g.globalAlpha=fade;
 g.beginPath();g.rect(side<0?edge-r*4-separation:edge+separation,Y-r*5,r*4,r*10);g.clip();
 if(sprite&&wildlifeSheet.naturalWidth){
 g.translate(X+side*separation,foot+f*r*.2);g.rotate(-slope*sprite.facing);g.scale(sprite.facing,1);drawWildFrame(g,type,sprite.frame,r,sprite.row);
 }else{g.translate(X+side*separation,Y+f*r*.2);g.scale(dir>=0?r:-r,r);creature(g,type,r,time*.001+a.seed*1.73,moving)}
 g.restore();
 }
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=fade;
 g.strokeStyle='#fff4c9';g.lineWidth=Math.max(1,r*.09);g.beginPath();g.moveTo(X,Y-r*.95);g.lineTo(X,Y+r*.85);g.stroke();
 if(!reduce)for(let j=0;j<12;j++){let side=j%2?1:-1,u=rand(j+91),xx=X+side*r*(.08+f*(.45+u)),yy=Y+(rand(j+41)-.5)*r*1.8-f*r*.25;
 g.fillStyle=j%3?'#ffac4d':'#fff5d1';let d=Math.max(.6,r*.09*(1-f));g.fillRect(xx,yy,d,d)}
 g.restore();
}
