function habitat(){return {tiles:{},life:Object.fromEntries(Object.keys(web).map(k=>[k,0])),litter:16,raids:{},soil:48,clean:62,herd:0,cats:0,bees:0,weeds:1,health:48,event:'Clear skies'}}
function player(id,key){return {id,key,coins:32,era:1,bag:{seed:34,wood:40,food:16,ore:14,water:12,power:0,sample:0,data:0,alloy:0,tech:0},pop:0,xp:0,shared:false,mode:'map',k:0,parts:[],scans:{},pos:[0,0,0],dest:1,air:100,seq:0}}
function advance(s,steps){
 for(let j=0;j<Math.min(steps,120);j++){
 s.day++
 for(let p of s.players){p.flow={...p.bag};p.alerts=[]}
 for(let [key,w] of Object.entries(s.worlds)){
 let k=+key,c={}
 stepSingularity(s,w,k)
 if(w.compression&&!w.singularity&&s.time+(j+1)*5000-w.compression.last>3000){w.compression.mass=Math.max(0,w.compression.mass-12);if(!w.compression.mass)delete w.compression}
 for(let t of Object.values(w.tiles))c[t.kind]=(c[t.kind]||0)+1
 let natural={...c};for(let t of Object.values(w.tiles))if(['grove','pool','bloom','trail','den'].includes(t.kind)&&!t.stripped&&!t.ash)natural[t.kind]=(natural[t.kind]||0)+localRating(t)*.5;for(let [i,t] of Object.entries(w.wildGrowth||{}))if(!w.tiles[i]&&!w.marks?.[i]&&strain(w,+i)<4)natural[t.kind]=(natural[t.kind]||0)+.25
 let n=new Proxy(natural,{get:(o,i)=>o[i]||0}),summer=s.day%40>=10&&s.day%40<20
 let cycle=(s.day+k*7)%72
 w.storm=cycle>=14&&cycle<17
 for(let i in w.picked){
 let patch=w.picked[i]
 if(patch.until<=s.day){delete w.picked[i];continue}
 if(patch.stress>1&&s.day>=patch.recover){
 patch.loss=Math.floor(patch.loss*(patch.stress-1)/patch.stress)
 patch.stress--;patch.recover+=5
 }
 }
 stepGuardian(s,w,k)
 galeStep(w,k,s.day,cycle)
 termiteDay(s,w,k,(s.time||Date.now())+(j+1)*5000)
 if(!Object.keys(w.tiles).length){w.event=w.storm?'Thunderstorm':'Clear skies';continue}
 let drought=!w.storm&&!n.cloud&&summer&&rand(s.day+k)<.32,blight=s.day%27===0
 w.event=w.twister&&w.twister.end==null?'Tornado':w.storm?'Thunderstorm':drought?'Drought':blight?'Invasive vines':summer?'Dry season':'Clear skies'
 w.weeds=clamp(w.weeds+(blight?5:0)-.3*n.trail-.2*n.ark,0,15)
 foodWeb(w,n,drought)
 disperseWildlife(w,k,s.day,(s.time||Date.now())+(j+1)*5000)
 // Browsing compacts a trail. Rabbits scratch out a shallow form in grass.
 if(s.day%4===0)for(let t of Object.values(w.tiles)){
  let trail=t.kind==='grove'&&w.life.deer>=1,form=t.kind==='bloom'&&w.life.rabbit>=1
  if(t.kind==='grove'||t.kind==='bloom'){
 let growth=Math.floor(clamp((t.kind==='grove'?w.life.oak:w.life.clover)/7+w.soil/80-(t.kind==='grove'?w.life.deer:w.life.rabbit)/12,0,4))
 if(growth||t.growth)t.growth=growth
 }
 if(trail||t.track)t.track=clamp((t.track||0)+(trail?1:-1),0,4)
  if(form||t.burrow)t.burrow=clamp((t.burrow||0)+(form?1:-1),0,3)
 }
 if(w.storm){
 w.clean=clamp(w.clean+(n.pool?1:-1.5)-n.mill,0,100)
 w.soil=clamp(w.soil+(n.grove?.5:-.8),0,100)
 }
 for(let p of s.players){
 let a=counts(w,p.id),b=p.bag
 for(let i in w.picked){
 let t=w.tiles[i]
 if(t?.id===p.id&&(t.stripped||strain(w,i)===4&&['grove','bloom','pool'].includes(t.kind)))a[t.kind]--
 }
 if(!a.land)continue
 if(s.day%3===0)p.coins=Math.min(500,p.coins+1+a.home)
 function add(r,v){b[r]=Math.min(500+500*Number(p.parts.includes('Cargo')),b[r]+v)}
 for(let [i,t] of Object.entries(w.tiles))if(t.id===p.id){
 if(t.stripped||strain(w,i)===4)continue
 let region=biome(+i,k)
 if(region===0&&t.kind==='grove'&&w.life.oak>=1)add('wood',1)
 if(region===1&&t.kind==='bloom'&&w.life.clover>=1)add('food',1)
 if(region===2&&t.kind==='pool')add('water',1)
 }
 add('wood',w.life.oak>=1?a.grove:0);add('seed',Number(w.life.oak>=1)*a.grove+Number(w.bees>=1)*a.bloom);add('food',a.bloom*(w.life.clover>=1?(w.bees>=1?3:1):0));add('water',a.pool*(drought?1:3));add('data',a.lab*2+Number(w.health>=45));add('power',a.sun*3)
 let [grow,study,smith]=staffing(p)
 let alert=x=>p.alerts.push(planet(k).name+' · '+x)
 if(a.home){
 if(a.bloom&&w.life.clover>=1)add('food',grow)
 if(a.lab)add('data',study)
 if(s.day%4===0&&p.pop){
 let meals=Math.ceil(p.pop/3)
 if(b.food>=meals&&b.water>=meals){b.food-=meals;b.water-=meals}
 else {alert('Rations short. Supply '+meals+' food and water.');p.pop=Math.max(0,p.pop-1)}
 }
 if(!b.food||!b.water||w.health<45)alert('Growth needs food, water and 45% health')
 }
 if(a.home&&w.health>=45&&b.food&&b.water&&p.pop<12*a.home){p.pop++;b.food--;b.water--}
 if(a.lab&&s.day%4===0)add('sample',1)
 if(a.mill&&!(b.power<12&&b.alloy>=16)){
 let batches=Math.min(a.mill+(a.home?Math.floor(smith/3):0),b.ore,b.power,Math.ceil((500+500*Number(p.parts.includes('Cargo'))-b.alloy)/2))
 if(batches>0){b.ore-=batches;b.power-=batches;add('alloy',2*batches)}
 else if(b.alloy<500)alert('Forge needs '+(!b.ore?'ore':'power'))
 }
 if(a.tower&&!b.power)alert('Spire needs power')
 if(a.tower&&b.power&&b.tech<500+500*Number(p.parts.includes('Cargo'))){b.power--;add('tech',1)}
 if(a.relay&&Object.keys(s.worlds).length>1)add('ore',2)
 }
 }
 for(let p of s.players)for(let r of resources)p.flow[r]=p.bag[r]-p.flow[r]
 }
}
function requireThat(ok,msg){if(!ok)throw Error(msg)}
// Reclamation and development share a small, persistent material reserve.
function act(s,p,a,now){
 const w=s.worlds[p.k],charge=p.beamReserve??3,oldHarvest=p.harvest?.n||0
 const cost=a.beam==='grow'&&!a.quickGuide&&['buy','build','improve','part','renew'].includes(a.op)?1:0
 if(cost)requireThat(charge>=cost,'LT · harvest fresh terrain or salvage a structure to replenish development')
 if(a.beam==='grow'&&!a.quickGuide&&a.op==='next')requireThat(p.beamHarvestEra===p.era,'LT · reclaim some material before advancing this era')
 const productive=a.op==='harvest'&&w&&validPlot(a.i)&&(!!a.animal||harvestPlan(w,a.i,p.k).stress<4||!!salvageSite(w,a.i,p.id))
 actCore(s,p,a,now)
 if(cost)p.beamReserve=charge-cost
 if(a.op==='harvest'&&(p.harvest?.n||0)!==oldHarvest){let gain=Object.values(p.harvest.yieldBag||{}).reduce((n,v)=>n+Math.max(0,v),0);p.harvestPoints=(p.harvestPoints||0)+gain;}
 if(productive&&(p.harvest?.n||0)!==oldHarvest){
 p.beamReserve=Math.min(6,charge+2);p.beamHarvestEra=p.era
 }
}
function actCore(s,p,a,now){
 let {op,i,v,r,to}=a,w=s.worlds[p.k],b=p.bag,m=p.mode,t=w?.tiles[i],c=w&&counts(w,p.id),q=s.players.find(x=>x.id===to),check=requireThat
 function pay(cost){for(let [r,n] of Object.entries(cost))check(b[r]>=n,'Need '+n+' '+r);for(let [r,n] of Object.entries(cost))b[r]-=n}
 function tile(){check(validPlot(i),'Select land');return lot(i,p.k)}
 function access(){check(t&&(t.id===p.id||s.players[t.id].shared),'Select a cooperative or owned parcel')}
 if(op==='sync')return
 if(op==='ecologyWitness'){
 let gate=ecologyGate(p,w);check(gate&&gate.label.startsWith('Observe'),'Establish the required populations first');
 p.ecologyWitness??={};p.ecologyWitness[p.era]={tier:terrestrialTier(p),day:s.day};return
 }
 if(op==='genesis'){
 check(w&&c.land>=3&&w.soil>=35&&w.life.oak>=1&&w.life.rabbit>=1&&!p.genesis,'Establish healthy soil, trees and wildlife first');
 p.genesis={day:s.day};p.pop=Math.max(2,p.pop||0);return
 }
 if(op==='singularityTundra'){
 let event=w?.singularity
 check(event&&!event.done&&(event.owner??w.unity?.owner)===p.id&&event.choice!=='rebirth','No active gravitational anomaly');
 if(event.choice==='tundra'&&event.accelerated)return
 // Only an explicit player choice accelerates the automatic or Unity collapse.
 event.choice='tundra';event.accelerated=true;event.tundraAt=now+8000;return
 }
 if(op==='completeTundra'){
 let a=w?.singularity;check(a&&a.choice==='tundra'&&now>=a.tundraAt&&(a.owner??w.unity?.owner)===p.id,'Collapse still in progress');
 if(!a.done)finishTundra(s,w,p.k);return
 }
 if(op==='singularityObserve'||op==='singularityRebirth'){
 check(w?.singularity&&!w.singularity.done&&(w.singularity.owner??w.unity?.owner)===p.id,'Only the Unity steward may choose during collapse');
 check(!w.singularity.choice,'Outcome already chosen');
 if(op==='singularityObserve'){w.singularity.choice='observe';return}
 check(s.players.length===1,'Universal reset requires a solo world');
 w.singularity.choice='rebirth';w.singularity.rebirthAt=now+16000;return
 }
 if(op==='completeRebirth'){
 check(w?.singularity?.choice==='rebirth'&&now>=w.singularity.rebirthAt&&s.players.length===1,'Rebirth is not ready');
 let fresh=player(p.id,p.key),seq=p.seq,cycles=(p.rebirths||0)+1,points=p.harvestPoints||0;
 for(let key of Object.keys(p))delete p[key];
 Object.assign(p,fresh,{seq,rebirths:cycles,harvestPoints:points,ecoOpening:true,coins:8,bag:{seed:8,wood:8,food:5,ore:0,water:4,power:0,sample:0,data:0,alloy:0,tech:0}});
 s.seed=1+((s.seed||0)+Math.floor(now%999983))%999999;s.day=1;s.time=now;valleySeed=s.seed;
 s.worlds={0:{...habitat(),soil:12,clean:35,litter:8,ecoOpening:true,bareStart:true}};return
 }
 if(op==='unityStart'){
 check(w&&['map','surface'].includes(m)&&unityAvailable(w,p),'Unity requires era 4 and 12 parcels');
 let center=unityCenter(w,p);check(center!=null,'No suitable site for the blueprint');
 w.unity={owner:p.id,center,nodes:[],mass:0};return
 }
 if(op==='unityNode'){
 let u=w?.unity;check(u&&u.owner===p.id&&!w.singularity&&['map','surface'].includes(m),'No active Unity project');
 let site=unityNext(w);check(site!=null&&i===site,'Follow the next highlighted geometry');
 let old=w.tiles[site];check(!old||old.id===p.id,'Site belongs to another steward');check(!w.houses?.[site]&&!old?.yard,'Site obstructed');
 pay(unityCost(u.nodes.length));w.tiles[site]={id:p.id,kind:'tower',unity:true,built:s.day,developmentEra:p.era};
 u.nodes.push(site);u.mass+=u.nodes.length===1?16:7;
 if(u.nodes.length===unityOffsets.length)w.singularity={duration:72,center:u.center,start:s.day,radius:0,mass:u.mass,consumed:0};
 return
 }
 if(op==='unityCancel'){check(w?.unity?.owner===p.id&&!w.singularity,'Cannot stop a formed singularity');delete w.unity;return}
 if(op==='soilStart'){
 check(w&&p.ecoOpening&&!p.ecoRestored&&['map','surface'].includes(m),'Soil already restored');
 check(c.land===0||p.era===1,'Opening already complete');
 if(!c.land){let site=a.beam==='grow'&&validPlot(i)?i:spawn[p.id];check(canEnergize(w,site,p.k,p.id),'Choose an unused dry parcel');w.tiles[site]={id:p.id,kind:'plot',developmentEra:p.era};}
 w.soil=Math.max(55,w.soil+20);w.clean=Math.max(45,w.clean);w.litter+=12;p.ecoRestored=true;
 credit(p,{wood:12,food:8,seed:10,water:4});return
 }
 if(op==='excavate'){
 check(!w?.singularity||w.singularity.done,'Collapse already in progress')
 check(w&&['map','surface'].includes(m)&&validPlot(i),'Aim within the world');
 check(now-(p.excavateAt||0)>=450,'Excavator recharging');
 check(!t||t.id==null||t.id===p.id||s.players[t.id]?.shared,'Another steward owns this parcel');
 check(!t?.yard&&!w.houses?.[i]&&(!t||['plot','grove','bloom','trail','pool','den'].includes(t.kind)),'Harvest structures before excavating');
 let q=w.tiles[i]??(w.tiles[i]={kind:'plot'});
 let x=Number.isFinite(a.x)?clamp(a.x-tx(i),0,.999):.5,z=Number.isFinite(a.z)?clamp(a.z-tz(i),0,.999):.5,j=Math.floor(x*5)+5*Math.floor(z*5);q.cuts??={}
 check((q.cuts[j]||0)<8-1e-8,'This point is fully excavated')
 // One cut stores one unit. Count each lost project and wall segment once.
 p.matter=(p.matter||0)+1+(q.kind==='plot'?0:1)
 q.cuts[j]=Math.min(8,(q.cuts[j]||0)+.08);q.kind='plot';
 for(let key of ['grade','flat','track','burrow','growth','seedCover','pond'])delete q[key];
 p.excavateAt=now;compressDematerializedMass(s,w,p,i,x+tx(i),z+tz(i),now);connectExcavations(w,p.k);return
 }
 if(op==='rematerialize'){
  check(w&&['map','surface'].includes(m)&&validPlot(i)&&t?.id===p.id,'Aim at your own parcel')
  check(!w.singularity||w.singularity.done,'Collapse already in progress')
  check((t.wall||0)<3,'Wall at full strength')
  check(p.matter>=1,'Matter reserve empty')
  check(now-(p.wallAt||0)>=450,'Rematerializer recharging')
  p.matter--;p.wallAt=now;t.wall=(t.wall||0)+1
  return
 }
 if(op==='fortify'){
  check(w&&validPlot(i)&&t?.id===p.id&&t.kind==='barracks'&&['map','surface'].includes(m),'Select your own barracks');let level=t.fort||0;check(level<3,'Barracks fully fortified');pay({wood:6+level*4,ore:4+level*3});t.fort=level+1;return
 }
 if(op==='laserUpgrade'){
  const offer=laserOffer(w,p)
  check(['map','surface'].includes(m)&&offer&&offer.remaining===0,'Meet the researchers after defending your settlement')
  check(a.level===offer.level,'Calibration already installed')
  p.laserLevel=offer.level
  return
 }
 if(op==='termiteLaser'){
  check(w&&['map','surface'].includes(m)&&a.beam==='harvest','Use harvest laser')
  const swarm=w.termites?.[a.owner]
  check(Number.isInteger(a.owner)&&swarm&&swarm.id===a.swarm&&Number.isInteger(i)&&swarm.hp[i]>0,'Termite target gone')
  check(now-(p.termiteShot||0)>=laserDelay(p),'Laser recharging')
  p.termiteShot=now
  swarm.maxHp??=swarm.hp.slice()
  swarm.hp[i]=Math.max(0,swarm.hp[i]-laserDamage(p))
  swarm.hits??={}
  swarm.hits[i]=now
  if(!swarm.hp[i])p.harvestPoints=(p.harvestPoints||0)+1
  if(!swarm.hp.some(Boolean)){
   delete w.termites[a.owner]
   w.termiteNext??={}
   w.termiteNext[a.owner]=s.day+10
   p.coins=Math.min(500,p.coins+4)
   p.swarmWins=(p.swarmWins||0)+1
   if(a.owner!==p.id){
    const host=s.players.find(q=>q.id===a.owner)
    if(host)host.swarmWins=(host.swarmWins||0)+1
   }
  }
  return
 }
 if(op==='spaceChoice'){check(w&&p.era>=5&&['accepted','later'].includes(v),'Reach the technological frontier first');if(v==='later')p.groundPromptAt=Math.min(terrestrialStages.length+1,terrestrialTier(p)+3);p.spaceChoice=v;return}
 if(w?.houses?.[i]&&['earth','land','build'].includes(op))check(false,'Remove the building plot first')
 if(op==='homestead'){
 check((m==='map'||m==='surface')&&w&&tile()&&t?.id===p.id,'Select your own parcel')
 w.houses??={}
 let h=w.houses[i]
 if(!h){
 check(t.kind==='plot','Choose an undeveloped parcel')
 check(!Object.values(w.houses).some(x=>x.owner===p.id),'One building plot per steward per planet')
 h=w.houses[i]={i,owner:p.id,base:Math.max(.06,lot(i,p.k).h),cells:{},prior:{...t}}
 t.flat=h.base;t.grade=0;t.yard=true
 }
 p.mode='surface';p.pos=[tx(i)+.5,h.base+EYE,tz(i)+.21];p.last=now;p.air=100;return
 }
 if(op==='releaseLot'){
 check(m==='map'&&w.houses?.[i]?.owner===p.id,'Select your plot')
 check(!Object.keys(w.houses[i].cells).length,'Clear the blocks first')
 w.tiles[i]=w.houses[i].prior;delete w.houses[i];return
 }
 if(['block','cabin','clear'].includes(op)){
 let h=w?.houses?.[i]
 check(m==='surface'&&h&&Number.isInteger(i)&&h.owner===p.id,'Build on your own plot')
 check(Math.hypot(p.pos[0]-tx(i)-.5,p.pos[2]-tz(i)-.5)<1.3,'Move closer to your building plot')
 if(op==='clear'){h.cells={};return}
 let bodies=s.players.filter(x=>x.k===p.k&&x.mode==='surface')
 if(op==='cabin'){
 check(!Object.keys(h.cells).length,'The cabin needs an empty plot')
 let design=cabin()
 check(!bodies.some(x=>Object.keys(design).some(n=>overlapsBody(h,+n,x.pos))),'Stand near the edge of your plot')
 let purchase=bill(p,design);pay(purchase.cost);p.offcuts=purchase.left
 h.cells=design;return
 }
 let n=a.cell
 check(Number.isInteger(n)&&n>=0&&n<1440&&Number.isInteger(v)&&v>=0&&v<=6,'Invalid block')
 if(!v){check(h.cells[n],'Block already removed');delete h.cells[n];return}
 check(!h.cells[n],'Cell occupied')
 check(!bodies.some(x=>overlapsBody(h,n,x.pos)),'Leave space for the player')
 let [x,y,z]=cellCoords(n)
 check(y===0||[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([a,b,c])=>insideCell(x+a,y+b,z+c)&&h.cells[cellIndex(x+a,y+b,z+c)]),'Attach to the ground or a block')
 let purchase=bill(p,[v]);pay(purchase.cost);p.offcuts=purchase.left
 h.cells[n]=v;return
 }
 if(['rival','raid','defend','hit'].includes(op))return combat(s,p,w,a,now)
 if(op==='share'||op==='land')check(!p.rival&&!q?.rival,'Disable rivalry first')
 if(op==='fly'||op==='ride')check(!w?.raids[p.id],'Defend the valley first')
 if(op==='share'){p.shared=!p.shared;return}
 if(op==='give'){check(q&&q!==p&&resources.includes(r),'Choose a neighbor');pay({[r]:5});q.bag[r]+=5;return}
 if(op==='ride'){check(q&&q.mode==='flight'&&q.parts.includes('Cabin')&&q.shared&&q.k===p.k&&m!=='flight','Pilot must enable sharing in orbit');p.ride=q.id;p.mode='flight';return}
 if(p.ride!=null){if(op==='leave'){p.ride=null;p.mode='surface';p.pos=[9,0,9];p.last=now;return}throw Error('Pilot has control')}
 if(op==='relocate'){
 let {x,z,ordinal,wildId}=a
 check(m==='map'&&w&&validPlot(i)&&Number.isFinite(x)&&Number.isFinite(z)&&indexAt(x,z)===i,'Drop inside the valley')
 check(acceptsAnimal(v,x,z,p.k,{...w.marks,...w.tiles}),'Choose compatible habitat')
 if(wildId!=null)check(p.k===0&&visitorType(wildId)===v&&visiting(w,wildId)&&!w.miso.away?.[wildId],'Visitor has moved')
 else check(typeof v==='string'&&Object.hasOwn(web,v)&&Number.isInteger(ordinal)&&ordinal>=0&&ordinal<animalSpawnCount(w.life[v]),'Animal unavailable')
 let key=wildId!=null?'wild'+wildId:v+ordinal
 w.moves??={};w.moves[key]={x,z,at:now}
 return
 }
 if(op==='harvest'){
 check(w&&(m==='map'||m==='surface')&&validPlot(i),'Select a patch of land')
 if(m==='surface'&&a.beam!=='harvest')check(Math.hypot(tx(i)+.5-p.pos[0],tz(i)+.5-p.pos[2])<2.6,'Walk a little closer')
 check(!t||t.id==null||t.id===p.id||s.players[t.id]?.shared,'Another steward owns this patch')
 if(a.animal){
 check(a.beam==='harvest','Use the harvest beam')
 let {type,ordinal,wildId}=a.animal,rewards={deer:4,bear:6,rabbit:2,fish:2,heron:2,cat:2,cougar:4,bird:1,bee:1,worm:1,flea:1}
 check(Object.hasOwn(rewards,type),'Unknown animal')
 if(wildId!=null){
 check(p.k===0&&visitorType(wildId)===type&&visiting(w,wildId)&&!w.miso?.away?.[wildId],'Animal is no longer available')
 w.miso??={};w.miso.away??={};w.miso.away[wildId]=s.day+12
 }else{
 let old=Math.floor(w.life[type]||0),last=animalSpawnCount(old)-1
 check(Number.isInteger(ordinal)&&ordinal>=0&&ordinal<=last,'Animal is no longer available')
 // Remove precisely this tracked animal. Compact the simulated slots without leaving its former position occupied.
 for(let table of [w.moves,w.migration?.[type]]){
 if(!table)continue
 let movement=table===w.moves,key=movement?type+ordinal:ordinal,end=movement?type+last:last
 if(key!==end&&table[end])table[key]=table[end];else delete table[key]
 delete table[end]
 }
 w.life[type]=Math.max(0,(w.life[type]||0)-1)
 w.herd=w.life.deer;w.cats=w.life.cat;w.bees=w.life.bee
 }
 let cap=500+500*Number(p.parts.includes('Cargo')),resource=['worm','flea','bee'].includes(type)?'seed':'food',n=Math.min(rewards[type],Math.max(0,cap-b[resource]))
 if(n)b[resource]+=n
 p.harvest={i,n:(p.harvest?.n||0)+1,yieldBag:n?{[resource]:n}:{},animal:type,salvage:'Wildlife harvested · '+(web[type]?.[0]||'Swallow')}
 w.litter=Math.min(60,w.litter+.1)
 return
 }
 if(a.treeSlot!=null){
 let slot=a.treeSlot,tiles={...w.wildGrowth,...w.marks,...w.tiles}
 check(Number.isInteger(slot)&&treeSlots(w,i,p.k,tiles).includes(slot),'Tree already removed')
 let n=Math.min(2,500+500*Number(p.parts.includes('Cargo'))-b.wood)
 check(n>0,'Wood inventory full')
 w.felled??={};w.felled[i]=(w.felled[i]||0)|(1<<slot)
 if(a.beam==='harvest'){let extra=treeSlots(w,i,p.k,tiles).length;let gain=Math.min(extra*2,Math.max(0,500+500*Number(p.parts.includes('Cargo'))-b.wood-n));n+=gain;clearHarvestParcel(w,i)}else if(!treeSlots(w,i,p.k,tiles).length)clearHarvestParcel(w,i)
 if(tiles[i]?.kind==='grove')w.life.oak=Math.max(Math.min(1,w.life.oak),w.life.oak-1)
 w.soil=Math.max(0,w.soil-1)
 b.wood+=n
 p.harvest={i,n:(p.harvest?.n||0)+1,yieldBag:{wood:n},treeSlot:slot}
 return
 }
 let site=salvageSite(w,i,p.id)
 if(a.salvage)check(a.salvage===site,'Structure changed. Aim again.')
 if(site){
 check(a.salvage===site,'Structure changed. Aim again to dismantle.')
 let gains={},h=w.houses?.[i]
 if(h){
 let cells=Object.keys(h.cells).map(Number).sort((a,b)=>b-a)
 p.offcuts??={}
 for(let cell of cells){
 let key=supplies[h.cells[cell]-1]
 p.offcuts[key]=(p.offcuts[key]||0)+.5
 delete h.cells[cell]
 }
 for(let key in p.offcuts){
 let amount=Math.floor(p.offcuts[key]/bundleSize)
 if(amount){gains[key]=amount;p.offcuts[key]-=amount*bundleSize}
 }
 }else{
 // Legacy partly dismantled sites have already paid out earlier stages.
 let paid=t.stripped||0
 for(let [r,n] of Object.entries(plans[site][2])){
 let q=Math.floor(n/2)-Math.floor(n*paid/6)
 if(q)gains[r]=q
 }
 t.kind='plot';delete t.rebuildKind;delete t.stripped;delete t.built
 }
 if(h){delete w.houses[i];w.tiles[i]={...h.prior,id:p.id,kind:'plot'};delete w.tiles[i].yard;delete w.tiles[i].flat;delete w.tiles[i].grade}
 let cleared=w.tiles[i];if(cleared){delete cleared.fort;delete cleared.growth;delete cleared.localLevel;delete cleared.seedCover;delete cleared.track;delete cleared.burrow;delete cleared.unity;delete cleared.mined}
 w.erased??={};w.erased[i]=1;if(w.wildGrowth)delete w.wildGrowth[i];if(w.windfall)delete w.windfall[i];
 for(let key in gains)b[key]+=gains[key]
 w.picked??={}
 w.picked[i]={day:s.day,stress:4,loss:0,until:s.day+20,recover:s.day+5,rev:(w.picked[i]?.rev||0)+1,cut:0}
 p.harvest={i,n:(p.harvest?.n||0)+1,yieldBag:gains,salvage:h?'Workshop cleared':'Site cleared'}
 return
 }
 if(t&&(t.excavation>0||Object.keys(t.cuts||{}).length)&&harvestPlan(w,i,p.k).stress>=4)check(false,'Excavate fresh material or let this parcel recover')
 gather(s,w,p,i);if(a.beam==='harvest'&&lot(i,p.k).h>0&&t?.kind!=='pool')clearHarvestParcel(w,i);return
 }
 if(op==='claim'){
 let l=tile()
 check(m==='surface'&&w&&c.land&&canExpand(w,i,p.k),'Claim an adjacent dry parcel')
 check(Math.hypot(l.x-p.pos[0],l.z-p.pos[2])<1.95,'Walk closer')
 check(['wood','food'].includes(r),'Offer wood or food')
 pay({[r]:frontierCost(i,p.k)});p.focus=i
 w.tiles[i]={...w.marks[i],kind:w.marks[i]?.kind||'plot',id:p.id,developmentEra:p.era}
 delete w.marks[i];return
 }
 if(op==='move'){
 check(m!=='map'&&Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),'Invalid position')
 let dt=clamp((now-p.last)/1000,0,4),d=Math.hypot(...v.map((x,j)=>x-p.pos[j]))
 check(d<2+dt*(m==='flight'?55:5)&&v.every(x=>Math.abs(x)<500),'Course corrected')
 if(m==='surface')check(inBounds(v[0],v[2]),'Stay in the valley')
 p.pos=v;p.last=now
 if(m==='surface'&&p.k!==0){p.air=Math.max(0,p.air-dt*(p.parts.includes('Oxygen')?.35:.7));if(!p.air){p.pos=[9,0,9];p.air=100}}
 return}
 if(m==='flight'){
 if(op==='aim'){check(Number.isInteger(i)&&i>=0&&i<32&&(i<4||p.era>=8),'Interstellar drive unlocks in era VIII');p.dest=i;return}
 if(op==='auto'){check(p.parts.includes('Navigator'),'Install Navigator at dock');pay({power:2});p.pos=target(p.dest);return}
 if(op==='land'){check(Math.hypot(...target(p.dest).map((x,j)=>x-p.pos[j]))<12,'Fly closer to the beacon');p.k=p.dest;p.mode='surface';p.pos=[9,0,9];p.last=now;p.air=100;return}
 }
 if(m==='surface'){
 if(op==='rescue'){check(!w?.raids[p.id],'Defend the valley first');p.mode='map';p.k=0;p.weapon=null;return}
 if(op==='scan'){let [x,,z]=p.pos,h=p.k+'-'+Math.floor(x)+'-'+Math.floor(z);check(!p.scans[h]&&Object.keys(p.scans).length<512,'Move to another field site');p.scans[h]=1;p.xp++;b.sample+=p.parts.includes('Laboratory')?3:1;b.data+=5;b.ore+=2;return}
 if(op==='settle'){
 check(p.scans[p.k+'-'+Math.floor(p.pos[0])+'-'+Math.floor(p.pos[2])],'Scan this site first')
 if(!w||!c.land){pay({sample:1,wood:p.parts.includes('Seed bank')?3:8});w=s.worlds[p.k]??=habitat();w.tiles[spawn[p.id]]={id:p.id,kind:'grove'}}
 p.mode='map';return}
 if(op==='return'&&(c?.land||!p.k)){p.focus=indexAt(p.pos[0],p.pos[2]);p.weapon=null;p.mode='map';return}
 }
 if(op==='fly'&&m!=='flight'){if(!p.launched&&p.k===0){let d=developedDistrict(w,p);check(p.era>=7||d.work>=48,'Complete 48 local development steps before departure');check(p.spaceChoice==='accepted','Choose to pursue the technological frontier')}check(p.parts.length===parts.length||p.launched||p.k!==0||p.era>=7&&p.parts.includes('Drive'),'Complete all 8 modules at the dock');check(p.parts.includes('Drive'),'Drive required');pay({power:p.parts.includes('Battery')?1:3});p.launched=true;p.mode='flight';p.pos=[0,0,0];p.last=now;return}
 check(m==='map'||(m==='surface'&&w&&op==='buy'&&a.beam==='grow'&&p.k===0&&!c.land&&canEnergize(w,i,p.k,p.id))||(m==='surface'&&w&&c.land&&['stock','buy','build','improve','earth','mine','swap','next','part','wish','feed','forage','policy','restore','nursery','renew'].includes(op)),'Unavailable here')
 if(a.beam==='grow'&&m==='surface'&&['buy','build','improve','mine','stock','nursery'].includes(op))check(validPlot(i),'Aim at a valid parcel')
 if(['flora','fauna'].includes(a.beam)){
 check(['surface','map'].includes(m)&&['stock','nursery'].includes(op)&&validPlot(i),'Aim at suitable habitat')
 access()
 check(Object.hasOwn(web,v)&&lifeBeamHabitat(v,t),'Aim at suitable habitat')
 check((['fungus','oak','clover','algae','worm','bee','flea'].includes(v))===(a.beam==='flora'),'Choose the appropriate organism beam')
 }
 switch(op){
 case 'renew':{
 tile();access()
 check(a.beam==='grow'&&(t.stripped||['plot','grove','bloom','pool','trail'].includes(t.kind)&&(strain(w,i)>0||w.felled?.[i])),'Aim at harvested land to regenerate it')
 if(t.stripped){pay({wood:2});t.stripped--;if(!t.stripped)delete t.stripped;if(w.picked[i]){w.picked[i].stress=Math.max(1,w.picked[i].stress-1);w.picked[i].rev=(w.picked[i].rev||0)+1}break}
 pay({seed:1})
 if(w.felled?.[i]){delete w.felled[i];if(!w.picked?.[i])break}
 let patch=w.picked[i],old=patch.stress??1,next=Math.max(0,old-2)
 if(!next)delete w.picked[i]
 else {patch.stress=next;patch.loss=Math.floor((patch.loss||0)*next/old);patch.cut=0;patch.animal=null;patch.recover=s.day+5;patch.until=s.day+next*5;patch.rev=(patch.rev||0)+1}
 w.soil=Math.min(100,w.soil+3);w.litter+=1;break
 }
 case 'policy':check([...jobs,'balanced'].includes(v),'Choose a workforce');p.policy=v;break
 case 'restore':check(c.land&&p.coins>=4,'Need land and 4 credits');p.coins-=4;w.soil=Math.min(100,w.soil+22);w.clean=Math.min(100,w.clean+22);w.weeds=Math.max(0,w.weeds-6);w.litter+=8;break
 case 'nursery':check(Object.hasOwn(web,v)&&w.life[v]>=1&&w.life[v]<3&&!missing(w,v),'Restore habitat and food first');pay({food:2});w.life[v]=6;if(a.beam==='flora'||a.beam==='fauna')releaseLife(w,p,a,v,i,0,6,now);break
 case 'feed':{
 let spirit=w.miso
 check((spirit.fed||0)<3,'Yuzu is full until the next blessing')
 if(a.wildId!=null){
 check(p.k===0&&typeof v==='string'&&visitorType(a.wildId)===v&&visiting(w,a.wildId),'Unknown visitor')
 spirit.away??={}
 check(!spirit.away[a.wildId],'That visitor is gone')
 spirit.away[a.wildId]=s.day+12
 }else{
 check(typeof v==='string'&&Object.hasOwn(web,v)&&w.life[v]>=1,'No population available')
 w.life[v]-=1
 w.herd=w.life.deer;w.bees=w.life.bee;w.cats=w.life.cat
 }
 spirit.fed=(spirit.fed||0)+1
 spirit.meal={type:v,at:now}
 break}
 case 'wish':{
 tile();check(t?.id===p.id,'Choose one of your parcels first')
 check(['rise','spring','bloom'].includes(v)&&!w.miso.request,'An offering is already queued')
 pay({food:3});w.miso.request={i,effect:v};break}
 case 'earth':{
 let l=tile();access()
 check(['raise','lower','level','pond','restore'].includes(v),'Select a terrain tool')
 check(t.kind==='plot'||t.kind==='pool'||t.kind==='grove'||t.kind==='bloom'||t.kind==='trail','Earthworks require open land or habitat')
 if(v==='restore'){delete t.flat;delete t.grade;delete t.pond;delete t.excavation;delete t.flooded;connectExcavations(w,p.k);break}
 check(!t.pond&&t.excavation==null,'Restore the bank before reshaping it')
 if(v==='pond'){
 check(t.kind==='plot'||t.kind==='pool','Dig on a vacant plot or wetland')
 pay({wood:4});t.pond=true;t.kind='pool';delete t.flat;delete t.grade;break
 }
 let g=(t.grade||0)+(v==='raise'?1:-1)
 if(v!=='level')check(Math.abs(g)<=4&&(t.flat??l.h)+g*.16>.02,'Limit reached. Dig a pond on an empty plot to go below water.')
 pay({wood:1})
 if(v==='level'){t.flat=Math.max(.12,Math.round(l.h*5)/5);t.grade=0}
 else t.grade=g
 break}
 case 'forage':check(s.day>=(p.forage||0),'Forage again in three days');p.forage=s.day+3;b.food+=3;b.wood+=3;b.seed+=3;break
 case 'stock':{
 check(c.land&&Object.hasOwn(web,v),'Charter a parcel first')
 check(!missing(w,v),missing(w,v))
 let [,hab,,cost,res]=web[v],animal=['worm','bee','flea','rabbit','deer','fish','heron','cat','cougar','bear'].includes(v),summon=['flora','fauna'].includes(a.beam),old=Math.floor(w.life[v]||0)
 check(old<1||summon&&old<5000,'Already established or population full')
 pay({[res]:cost});let batch=summon?(animal?(v==='bee'||v==='worm'||v==='flea'?10:6):8):6
 w.life[v]=Math.min(5000,old+(old<1?Math.max(6,batch):batch))
 if(summon)releaseLife(w,p,a,v,i,old,Math.floor(w.life[v]),now)

 if(hab){
 let choices=Object.keys(w.tiles).map(Number).filter(j=>w.tiles[j].kind===hab)
 if(m==='surface')choices.sort((a,b)=>Math.hypot(tx(a)+.5-p.pos[0],tz(a)+.5-p.pos[2])-Math.hypot(tx(b)+.5-p.pos[0],tz(b)+.5-p.pos[2]))
 w.releases??={};w.releases[v]=validPlot(i)&&(t?.kind===hab||summon&&lifeBeamHabitat(v,t))?i:choices[0]
 }
 if(v==='fungus')w.litter+=12
 break}
 case 'buy':{
 let l=tile();check(canEnergize(w,i,p.k,p.id)&&(i===spawn[p.id]||canExpand(w,i,p.k)||(['surface','map'].includes(m)&&a.beam==='grow')),'Water, reserved or occupied')
 check(['wood','seed','food'].includes(r),'Invalid offer')
 let price=Math.ceil(l.cost*(r==='food'?.65:r==='seed'?1.25:1))
 pay({[r]:price})
 w.tiles[i]={...w.marks[i],id:p.id,kind:w.marks[i]?.kind||'plot',developmentEra:p.era};delete w.marks[i];break}
 case 'build':{
 tile();access();if(a.guided)check(t.kind==='plot','Parcel changed. Review your plan.');let plan=Object.hasOwn(plans,v)&&plans[v];check(plan&&p.era>=plan[1]&&t.kind!==v,'Choose an unlocked project');check(t.excavation==null,'Restore excavated ground before building');pay(plan[2]);if(t.kind!=='plot')w.soil=Math.max(0,w.soil-4);if(v!=='pool')delete t.pond;delete t.stripped;delete t.rebuildKind;delete t.fort;delete t.ash;if(v==='grove'&&w.felled)delete w.felled[i];if(w.erased)delete w.erased[i];t.kind=v;t.built=s.day;t.developmentEra=p.era;delete t.localLevel;break}
 case 'improve':{
 tile();check(canImprove(w,p,i),'Aim at your intact developed parcel')
 pay(improveCost(t));t.localLevel=localRating(t)+1;t.developmentEra=p.era;p.focus=i
 if(['grove','bloom','trail','den','pool'].includes(t.kind)){t.seedCover=Math.min(8,(t.seedCover||0)+1);t.growth=Math.min(4,(t.growth||0)+1)}
 w.soil=Math.min(100,w.soil+1);break
 }
 case 'mine':{let l=tile();access();check(t.id===p.id&&!t.mined,'Select your own unmined land');t.mined=true;b.ore+=5+l.ore;w.clean=Math.max(0,w.clean-6);w.soil=Math.max(0,w.soil-5);break}
 case 'land':tile();check(q&&t?.id===p.id&&c.land>1&&!spawn.includes(i),'Keep a home parcel');t.id=q.id;break
 case 'swap':check(resources.includes(r)&&resources.includes(v)&&v!==r&&resources.indexOf(v)<Math.min(10,p.era+4),'Choose another unlocked resource');{let n=Math.max(1,Math.floor(5*quote(p,r)/quote(p,v)));pay({[r]:5});b[v]+=n}break
 case 'next':{
 let e=p.era,num=Object.values(s.worlds).filter(y=>counts(y,p.id).land).length
 let blocked=milestones(p,w,num).filter(x=>!x[1])
 check(e<10&&!blocked.length,'Still needed · '+blocked.map(x=>x[2]).join(', '))
 if(terrestrialPath(p)){
 check(regionalTarget(p),'Continue developing your living world')
 pay({data:e*3});credit(p,{wood:18,seed:12,food:10,ore:8,water:8});p.groundTier=terrestrialTier(p)+1;p.coins=Math.min(500,p.coins+10);return
 }
 if(e===5&&!p.launched)check(p.spaceChoice==='accepted','Choose whether to pursue the technological frontier')
 pay({data:e*3});credit(p,grants[e]);p.era++;break}
 case 'part':check(c.port&&p.era>=6&&parts.includes(v)&&!p.parts.includes(v),'Orbital dock required');pay(shipTask(p,v).cost)
 p.assembly??={}
 p.assembly[v]=shipWork(p,v)+1
 if(p.assembly[v]===shipSteps.length)p.parts.push(v)
 break
 case 'walk':{
 check(c.land||!p.k,'Charter a parcel first')
 let destination=[9,0,9]
 if(i!=null){
 let l=tile(),h=w.houses?.[i]
 let structure=t&&!['grove','bloom','plot','pool','trail'].includes(t.kind)
 let x=a.x??l.x,z=a.z??l.z
 check(Number.isFinite(x)&&Number.isFinite(z)&&inBounds(x,z)&&indexAt(x,z)===i,'Select a point inside the parcel')
 if(h&&Math.max(Math.abs(x-l.x),Math.abs(z-l.z))<.33){x=l.x;z=l.z-.36}
 else if(structure&&Math.abs(x-l.x)<.31&&Math.abs(z-l.z)<.32){x=l.x;z=l.z+.462}
 destination=[x,0,z]
 }
 p.mode='surface';p.pos=destination
 p.last=now;p.air=100;break}
 default:throw Error('Unknown action')
 }
}
function raidStep(s,now){
 let changed=false
 for(let w of Object.values(s.worlds))for(let [id,a] of Object.entries(w.raids)){
 let p=s.players[id]
 while(now>=a.due){
 changed=true
 let t=w.tiles[a.site]
 if(t?.id===p.id){t.kind='plot';delete t.pond}
 let next=Object.keys(w.tiles).find(i=>w.tiles[i].id===p.id&&w.tiles[i].kind!=='plot')
 p.notice='Lost a project to '+a.type+'. Land retained.'
 if(!next||!--a.waves){delete w.raids[id];break}
 a.site=+next;a.start=a.due;a.due+=20000
 }
 }
 return changed
}
function combat(s,p,w,a,now){
 let q=s.players[a.to],raid=w?.raids[p.id],ok=requireThat
 if(a.op==='rival'){
 ok(!raid&&now>=(p.cool||0)&&!p.shared,'Finish the raid or turn off shared building first')
 p.rival=!p.rival;return
 }
 if(a.op==='raid'){
 ok(p.mode==='map'&&p.rival&&q?.rival&&q!==p&&q.k===p.k&&q.mode==='map'&&now-q.seen<14000&&now>=(p.cool||0)&&!w.raids[q.id]&&['lions','insects'].includes(a.v),'Choose an active rival managing this world. Cooldown is 2 minutes.')
 let site=Object.keys(w.tiles).find(i=>w.tiles[i].id===q.id&&w.tiles[i].kind!=='plot')
 ok(site&&counts(w,p.id).land,'Both need land and a target project')
 let big=a.v==='lions',price=big?25:18
 ok(p.coins>=price,'Insufficient funds');p.coins-=price;p.cool=now+120000
 w.raids[q.id]={site:+site,k:p.k,type:a.v,from:p.id,start:now,due:now+45000,waves:big?4:3,hp:Array(big?4:7).fill(big?2:1)}
 q.notice='Incoming '+a.v;return
 }
 ok(raid,'No incoming raid')
 if(a.op==='defend'){
 ok(['map','surface'].includes(p.mode)&&['bow','spear'].includes(a.v),'Return to the valley')
 let price=a.v==='bow'?9:4
 ok(p.coins>=price,'Insufficient funds');p.coins-=price;p.weapon=a.v;p.mode='surface';p.last=now;p.air=100
 let {x,z}=lot(raid.site,p.k);z-=1.4;p.pos=[x,Math.max(0,elevation(x,z,p.k,w.tiles))+EYE,z];return
 }
 ok(p.mode==='surface'&&p.weapon&&Number.isInteger(a.i)&&raid.hp[a.i]>0&&now-(p.shot||0)>230&&Number.isFinite(a.yaw)&&Number.isFinite(a.pitch),'Aim at a live target')
 let [y,b,d]=bearing(p.pos,beast(raid,a.i,now,w.tiles)),bow=p.weapon==='bow'
 ok(d<(bow?7:1.65),'Move closer')
 ok(Math.cos(y-a.yaw)*Math.cos(b)*Math.cos(a.pitch)+Math.sin(b)*Math.sin(a.pitch)>Math.cos(.12+.18/(d+.1)),'Missed • lead the target')
 p.shot=now;raid.hp[a.i]=Math.max(0,raid.hp[a.i]-(bow?1:2))
 if(!raid.hp.some(Boolean)){delete w.raids[p.id];p.xp+=3;p.coins+=6;p.notice='Raid cleared • +6 credits';p.weapon=null}
}
function gather(s,w,p,i,r=null,cost=0){
 let {goods,animal,trees,stress,freshCut,excavatedDepth}=harvestPlan(w,i,p.k),yieldBag={},cap=500+500*Number(p.parts.includes('Cargo'))
 for(let [key,n] of Object.entries(goods)){
 let gain=Math.max(0,Math.min(n,cap-p.bag[key]))
 if(gain)yieldBag[key]=gain
 }
 if(!Object.keys(yieldBag).length){requireThat(cost>0,'Inventory full');return}
 for(let [key,n] of Object.entries(yieldBag))p.bag[key]+=n
 if(freshCut&&yieldBag.ore&&w.tiles[i])w.tiles[i].harvestDepth=excavatedDepth
 if(!yieldBag.food)animal=null
 if(animal){w.life[animal]--;if(animal==='deer')w.herd=w.life.deer}
 let loss=stress>=3?trees:yieldBag.wood?Math.min(stress?2:3,trees):0
 if(loss&&w.tiles[i]?.kind==='grove')w.life.oak=Math.max(Math.min(1,w.life.oak),w.life.oak-loss)
 if(!cost)w.soil=Math.max(0,w.soil-1-stress)
 let stage=Math.min(4,stress+1),recover=s.day+5,until=s.day+5*stage
 w.picked??={}
 w.picked[i]={until,loss:loss+(w.picked[i]?.loss||0),cut:loss,animal,day:s.day,stress:stage,recover,rev:(w.picked[i]?.rev||0)+1}
 p.harvest={i,r,cost,yieldBag,n:(p.harvest?.n||0)+1}
}

function releaseLife(w,p,a,v,i,old,end,now){
 let tile=w.tiles[i],landscape={...w.wildGrowth,...w.marks,...w.tiles},x=Number.isFinite(a.x)?clamp(a.x,tx(i)+.12,tx(i)+.88):tx(i)+.5,z=Number.isFinite(a.z)?clamp(a.z,tz(i)+.12,tz(i)+.88):tz(i)+.5
 w.releases??={};w.releases[v]=i
 if(a.beam==='flora'&&tile&&['plot','grove','bloom','pool','den','trail'].includes(tile.kind)){
  tile.seedCover=Math.min(8,(tile.seedCover||0)+1)
  if(w.erased)delete w.erased[i]
  if(w.picked?.[i]){let patch=w.picked[i];patch.stress=Math.max(0,(patch.stress??1)-1);if(!patch.stress)delete w.picked[i]}
 }
 if(['fungus','oak','clover','algae'].includes(v)){
 if(v==='oak'&&w.felled)delete w.felled[i]
 if(w.erased)delete w.erased[i]
 if(tile){tile.growth=Math.min(4,(tile.growth||0)+1)}
 w.litter=Math.min(60,w.litter+(v==='fungus'?4:1));w.soil=Math.min(100,w.soil+1)
 return
 }
 if(!acceptsAnimal(v,x,z,p.k,landscape)){x=tx(i)+.5;z=tz(i)+.5}
 w.moves??={}
 // Summoning still establishes the full biomass, but makes a smaller live
 // group at the exact contact. At population cap, bring a representative
 // back to the targeted parcel rather than allocate more agents.
 const before=animalSpawnCount(old),after=animalSpawnCount(end),births=Math.max(1,after-before)
 if(!after)return
 for(let n=0;n<births;n++){
 let j=before<after?before+n:(Math.floor(old*ANIMAL_SPAWN_RATIO)+n)%after,point=null
 for(let k=0;k<15;k++){
 let angle=(n+k*.67)*2.399,r=.10+.23*Math.sqrt((n+1)/Math.max(1,end-old)),qx=clamp(x+Math.cos(angle)*r,tx(i)+.07,tx(i)+.93),qz=clamp(z+Math.sin(angle)*r,tz(i)+.07,tz(i)+.93)
 if(acceptsAnimal(v,qx,qz,p.k,landscape)){point={x:qx,z:qz};break}
 }
 if(!point&&acceptsAnimal(v,x,z,p.k,landscape))point={x,z}
 if(point)w.moves[v+j]={...point,at:now,born:now+n*85}
 }
}

function termiteDay(s,w,k,time){
 w.termites??={};w.termiteNext??={};
 // No attacks during old offline catch-up ticks or against absent players.
 if(time<Date.now()-15000||w.singularity&&!w.singularity.done)return;
 for(const p of s.players){
  if(p.k!==k||p.mode==='flight'||!p.seen||Math.abs(time-p.seen)>18000)continue;
  const id=p.id,sites=Object.keys(w.tiles).map(Number).filter(i=>w.tiles[i].id===id);
  if(!sites.length){delete w.termites[id];continue}
  if(w.termiteNext[id]==null)w.termiteNext[id]=s.day+7;
  let a=w.termites[id];
  if(a&&time>=a.due){
   const site=termiteTarget(w,id,a.site);
   if(site===undefined){delete w.termites[id];w.termiteNext[id]=s.day+7;continue}
   const t=w.tiles[site],def=termiteDefense(w,site,id);
   if(def){
    // Reinforced defenses intercept progressively more swarm members each attack.
    let shots=1+(def.fort||0);
    for(let j=0;j<a.hp.length&&shots;j++)if(a.hp[j]){a.hp[j]=0;shots--}
   }
   const exposed=a.hp.some(Boolean)&&(!def||(def.fort||0)<2)
   if(exposed&&t.wall){
    // A wall buys one assault per layer. Survivors regroup outside it.
    t.wall--
    if(!t.wall)delete t.wall
    w.wallHit={day:s.day,site,owner:id,hp:t.wall||0}
   }else if(exposed){
    w.lastBreach={day:s.day,site,owner:id}
    if(w.houses?.[site]&&Object.keys(w.houses[site].cells).length){
     const cells=w.houses[site].cells;for(const key of Object.keys(cells).slice(0,Math.ceil(Object.keys(cells).length/2)))delete cells[key]
    }else{
     // Keep the parcel, terrain edits and depleted mineral reserves.
     t.kind='plot'
     for(const key of ['rebuildKind','stripped','built','fort','growth','localLevel','seedCover','track','burrow'])delete t[key]
    }
    p.alerts.push('Termites consumed a project in sector '+site);
   }
   if(!a.hp.some(Boolean)||--a.waves<=0){delete w.termites[id];w.termiteNext[id]=s.day+7;continue}
   const next=termiteTarget(w,id,site)
   if(next===undefined){delete w.termites[id];w.termiteNext[id]=s.day+10;continue}
   a.site=next;a.start=time;a.due=time+25000;delete a.hits
  }
  if(!w.termites[id]&&s.day>=w.termiteNext[id]){
   const site=termiteTarget(w,id,sites[0]);
   if(site===undefined){w.termiteNext[id]=s.day+2;continue}
   w.termites[id]=termiteWave(p,site,k,s.day,time)
   w.termiteNext[id]=s.day+7;p.alerts.push('Termite invasion! Aim the harvest laser at the swarm.')
  }
 }
}

// Shared collapse envelope: the client interpolates the same damage front
// that the server commits on its existing slow simulation clock.
function gravityEnvelope(a,day){
 const duration=a.duration||36,age=Math.max(0,(day-a.start)*36/duration)
 const radius=Math.max(a.radius||.35,.6+Math.max(0,age-2)*.55+Math.sqrt(a.consumed||0)*.16)
 return {x:a.x??tx(a.center)+.5,z:a.z??tz(a.center)+.5,radius:Math.min(80,radius),horizon:Math.max(.18,.14+.87*Math.min(1,age/36)+.014*Math.sqrt(a.consumed||0))}
}
function gravityAnimalLoss(s,w,k,a,x,z,radius){
 const inside=(X,Z)=>Number.isFinite(X)&&Number.isFinite(Z)&&Math.hypot(X-x,Z-z)<=radius
 const species=['worm','bee','flea','rabbit','deer','fish','heron','cat','cougar','bear']
 a.animalInfall=(a.animalInfall||[]).filter(b=>s.day-b.day<4)
 const emit=(type,X,Z,seed)=>{
  if(a.animalInfall.length<180)a.animalInfall.push({type,x:X,z:Z,seed,day:s.day})
  a.animalsConsumed=(a.animalsConsumed||0)+1
 }
 for(const type of species){
  const count=animalSpawnCount(w.life[type]),groups=w.migration?.[type],lost=[]
  const habitat=type==='worm'?'grove':web[type][1]
  const landscape={...w.wildGrowth,...w.marks,...w.tiles}
  const sites=Object.keys(landscape).map(Number).filter(i=>landscape[i].kind===habitat&&!w.erased?.[i])
  for(let j=0;j<count;j++){
   const m=w.moves?.[type+j],old=groups?.[j],site=sites[j%sites.length]
   const p=m&&(!old||m.at>(old.releaseAt||0))?m:old||(site!=null?{x:tx(site)+.5,z:tz(site)+.5}:null)
   if(p&&inside(p.x,p.z)){lost.push(j);emit(type,p.x,p.z,50000+species.indexOf(type)*1000+j)}
  }
  let last=count-1
  for(const j of lost.reverse()){
   for(const table of [w.moves,groups]){
    if(!table)continue
    const key=table===w.moves?type+j:j,tail=table===w.moves?type+last:last
    if(key!==tail&&table[tail])table[key]=table[tail];else delete table[key]
    delete table[tail]
   }
   last--
  }
  if(lost.length)w.life[type]=Math.max(0,w.life[type]-lost.length)
 }
 if(k===0){
  a.wildLost??={}
  const candidates=[]
  for(const i of [133,136,187,190])for(let j=0;j<4;j++)candidates.push({id:i*4+j,x:tx(i)+.5+(j%2?1:-1)*.76,z:tz(i)+.5+(j<2?-.64:.7)})
  const forest=Object.keys(w.tiles).find(i=>w.tiles[i].kind==='grove')??134
  candidates.push({id:9001,x:tx(+forest)+.5,z:tz(+forest)+.5})
  for(let j=0;j<6;j++)candidates.push({id:j,x:8.65,z:8.6})
  for(const p of candidates){
   if(a.wildLost[p.id]||!visiting(w,p.id)||w.miso?.away?.[p.id])continue
   const m=w.moves?.['wild'+p.id],X=m?.x??p.x,Z=m?.z??p.z
   if(inside(X,Z)){a.wildLost[p.id]=1;emit(visitorType(p.id),X,Z,p.id)}
  }
 }
 w.herd=w.life.deer;w.cats=w.life.cat;w.bees=w.life.bee
}
function finishTundra(s,w,k){let a=w.singularity;if(!a||a.done)return false;a.start=s.day-(a.duration||36);stepSingularity(s,w,k);return !!a.done}
function stepSingularity(s,w,k){
 let a=w.singularity
 if(a&&!a.done&&(a.choice==='rebirth'||a.choice==='tundra'&&s.day-a.start<(a.duration||36)))return
 if(a&&!a.done){
  const elapsed=s.day-a.start,stride=(a.duration||36)/36,age=elapsed/stride
  if(age<2||!Number.isInteger(age))return
  a.infall=[];a.infallDay=s.day
  const {x,z,radius}=gravityEnvelope(a,s.day);a.radius=radius
  // Record wildlife before habitats disappear, so their silhouettes can
  // continue spiralling after the authoritative population update.
  gravityAnimalLoss(s,w,k,a,x,z,radius)
  w.erased??={};w.felled??={}
  for(let Z=Math.floor(z-radius-1);Z<=Math.ceil(z+radius);Z++)for(let X=Math.floor(x-radius-1);X<=Math.ceil(x+radius);X++){
   if(!inBounds(X,Z)||Math.hypot(X+.5-x,Z+.5-z)>radius)continue
   const i=indexAt(X,Z),t=w.tiles[i],kind=t?.kind||w.wildGrowth?.[i]?.kind||w.marks?.[i]?.kind||'plot'
   if(t&&!t.ash){
    if(t.kind==='home'){const p=s.players.find(p=>p.id===t.id);if(p)p.pop=Math.max(0,p.pop-3)}
    w.tiles[i]={id:t.id,kind:'plot',ash:true,...(t.cuts?{cuts:t.cuts}:{}),...(t.excavation!=null?{excavation:t.excavation,flooded:t.flooded}:{})}
   }
   if(w.houses)delete w.houses[i];if(w.marks)delete w.marks[i];if(w.wildGrowth)delete w.wildGrowth[i];if(w.windfall)delete w.windfall[i]
   if(!w.erased[i]){
    if(a.infall.length<48)a.infall.push([i,kind])
    // Keep the original mass/size progression tied to owned parcels.
    if(t&&!t.ash){a.consumed=(a.consumed||0)+1;a.mass=(a.mass||0)+2}
    w.erased[i]=1;w.felled[i]=1023
   }
  }
  // Vegetation and microbial populations experience ecological stress;
  // individual mobile wildlife is removed only when locally captured.
  for(const type of ['fungus','oak','clover','algae'])if(w.life[type]!=null)w.life[type]*=.94
  w.soil=Math.max(8,w.soil-3);w.clean=Math.max(12,w.clean-2)
  if(age>=36){a.done=true;w.aftermath={day:s.day,fireUntil:s.day+3};w.bareStart=true;w.soil=Math.min(18,w.soil);w.clean=Math.min(32,w.clean);for(const p of s.players){if(p.k!==k)continue;p.bag.wood=Math.max(12,p.bag.wood);p.bag.seed=Math.max(8,p.bag.seed);p.bag.food=Math.max(8,p.bag.food)}}
 }
 if(w.aftermath){
 let n=s.day-w.aftermath.day;
 if(n%12===5)w.aftermath.fireUntil=s.day+3;
 if(w.aftermath.fireUntil>s.day){
 let targets=Object.entries(w.tiles).filter(([i,t])=>['grove','bloom','home','trail'].includes(t.kind));
 if(targets.length){let [i,t]=targets[Math.floor(rand(s.day+k*31)*targets.length)];if(rand(s.day*17+k)<.55){w.tiles[i]={id:t.id,kind:'plot',ash:true};if(w.houses)delete w.houses[i];w.soil=Math.max(8,w.soil-1)}}
 }
 }
}

function clearHarvestParcel(w,i){
 w.erased??={};w.erased[i]=1;w.felled??={};w.felled[i]=1023;
 for(let table of [w.wildGrowth,w.marks,w.windfall])if(table)delete table[i];
 let t=w.tiles[i];if(t)delete t.seedCover;if(t&&['grove','bloom'].includes(t.kind)){t.kind='plot';delete t.growth;delete t.track;delete t.burrow}
}

const DEMATERIALIZER_OVERHEAT=50,DEMATERIALIZER_WARNING_MS=3000
function compressDematerializedMass(s,w,p,i,x,z,now){
 if(w.singularity)return;
 let a=w.compression;
 if(!a||a.owner!==p.id||Math.hypot(x-a.x,z-a.z)>.65||now-a.last>3000)a=w.compression={owner:p.id,center:i,x,z,mass:0,last:now};
 a.last=now;a.mass=Math.min(100,a.mass+10);
 // Require sustained overheating before allowing a singularity.
 if(a.mass>=DEMATERIALIZER_OVERHEAT)a.overheatAt??=now;
 else delete a.overheatAt;
 if(a.mass>=60&&a.overheatAt!=null){
 let radius=.45+(a.mass-60)*.02;
 for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
 let X=tx(a.center)+dx,Z=tz(a.center)+dz;if(!inBounds(X,Z)||Math.hypot(X+.5-a.x,Z+.5-a.z)>radius)continue;
 let j=indexAt(X,Z),t=w.tiles[j];if(t?.id!=null&&t.id!==p.id&&!s.players[t.id]?.shared)continue;
 if(t?.kind==='home'){let owner=s.players[t.id];if(owner)owner.pop=Math.max(0,owner.pop-3)}
 const blocks=Object.keys(w.houses?.[j]?.cells||{}).length
 p.matter=(p.matter||0)+localTrees(w,j,p.k)+(t?.wall||0)+(t&&t.kind!=='plot'?1:0)+blocks
 if(t)w.tiles[j]={id:t.id,kind:'plot',ash:true,...(t.cuts?{cuts:t.cuts}:{})};
 if(w.houses)delete w.houses[j];clearHarvestParcel(w,j);
 }
 }
 if(a.mass>=100&&a.overheatAt!=null&&now-a.overheatAt>=DEMATERIALIZER_WARNING_MS){w.singularity={duration:72,owner:p.id,source:'dematerializer',automatic:true,choice:'observe',x:a.x,z:a.z,center:a.center,start:s.day,radius:.35,mass:100,consumed:0};delete w.compression}
}
