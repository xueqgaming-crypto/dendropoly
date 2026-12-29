const N=18,spawn=[133,136,187,190],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rand=n=>{let x=Math.sin(n*42.345+2)*43875;return x-Math.floor(x)}
const eras=['Land Stewardship','Ecological Restoration','Biophilic Settlements','Eco-Technological Society','Symbiotic Civilization','Orbital Civilization','Interplanetary Society','Interstellar Expansion','Galactic Civilization','Cosmic Symbiosis']
const resources=['seed','wood','food','ore','water','power','sample','data','alloy','tech']
const plans={
 grove:['Native grove',1,{seed:4},'Stock willow oak for wood and seeds'],
 pool:['Reed wetland',1,{wood:4},'Water & filtration'],
 bloom:['Flower meadow',1,{seed:3},'Stock clover and bumblebees'],
 trail:['Wildlife corridor',2,{wood:5},'Holds invasive vines in check'],
 den:['Predator reserve',2,{food:4},'Habitat for bobcats and cougars'],
 home:['Canopy homes',3,{wood:9},'Population growth'],
 lab:['Field lab',3,{wood:8,ore:3},'Research & samples'],
 sun:['Algae reactor',4,{ore:5,water:4},'Power & clean water'],
 mill:['Solar forge',4,{wood:8,ore:5},'Alloy from ore'],
 tower:['Neural spire',5,{alloy:4,power:3},'Advanced technology'],
 port:['Orbital dock',6,{alloy:6,tech:2},'Build a vessel'],
 relay:['Trade relay',7,{tech:3},'Exports to your fleet'],
 ark:['Gene vault',8,{sample:3},'Protects native species'],
 cloud:['Climate sail',9,{tech:5},'Prevents drought'],
 nexus:['Living nexus',10,{sample:5,tech:6},'Regenerates all soil'],
 barracks:['Defense barracks',1,{wood:10,ore:5},'Protect nearby parcels from termites; fortify in Land']
}
const parts=['Drive','Battery','Cargo','Navigator','Laboratory','Cabin','Oxygen','Seed bank']
const shipSteps=[['Cut frame',{alloy:1}],['Fit casing',{alloy:1}],['Wire controls',{tech:1}],['Seal joints',{alloy:1}],['Run diagnostics',{data:2}],['Commission',{power:1}]]
function shipWork(p,v){return p.parts.includes(v)?shipSteps.length:p.assembly?.[v]||0}
function shipCount(p){return parts.reduce((n,v)=>n+shipWork(p,v),0)}
function shipTask(p,v){
 let j=shipWork(p,v),[name,cost]=shipSteps[j]
 return {label:v+' · '+name+' '+(j+1)+'/6',cost}
}
function planet(k){return {name:['Verdant Reach','Mira','Solis','Iona','Aster','Oris','Vela','Tethys'][k%8]+(k>7?' '+(k>>3):''),g:.5+rand(k+1),rain:rand(k+9),species:['Crown fern','Glass reed','Copper lichen','Veil kelp'][k%4],star:k>>2}}
// Seed zero preserves all legacy worlds. Each server turn sets this before synchronous simulation.
let valleySeed=0
function height(x,z,k){
 if(valleySeed&&k===0){
 let phase=valleySeed*.001
 let river=x-3.6-1.55*Math.sin(z*.47+phase)-.42*Math.cos(z+phase)
 let lake=Math.hypot(x-14.5-Math.sin(phase),z-9-5*Math.cos(phase))
 let hills=Math.max(0,Math.hypot(x-9,z-9)-5)
 return .32+.13*Math.sin(x*1.12+z*.65+phase)+.09*Math.cos(z*1.36-phase)-.71*Math.exp(-river*river)-.78*Math.exp(-lake*lake/4)+Math.min(2,hills*.38)*(.54+.38*Math.sin(x*.66+phase)*Math.cos(z*.44))
 }
 let a=x-4.2-1.05*Math.sin(z*.54+k),d=Math.hypot(x-13.5,z-5)
 return .29+.12*Math.sin(x*1.24+z*.4+k)+.09*Math.cos(z*1.29)-.66*Math.exp(-a*a)-.64*Math.exp(-d*d/4)+Math.pow(Math.max(0,3.2*Math.sin(Math.max(0,Math.hypot(x-9,z-9)-6)/3.2)),1.42)*(x+z>18?.23:1)*(.2+.12*Math.sin(x*2+z+k))
}
function lot(i,k){
 let x=tx(i)+.5,z=tz(i)+.5,h=height(x,z,k),soil=Math.floor(42+48*rand(i+k*341+(k?0:valleySeed))),wet=Math.floor(20+60*planet(k).rain+18*Math.cos(x)),ore=1+Math.floor(rand(i+37+k)*5)+(biome(i,k)===3?3:0),scar=rand(i*33+k)<.2
 return {x,z,h,soil,wet,ore,scar,cost:Math.max(3,Math.round((soil+wet)/29+ore+rand(i)*3-h-(scar?3:0)))}
}
function target(k){return [Math.sin(k*2)*45,Math.cos(k)*14,60+rand(k)*70]}
function counts(w,id){let c={land:0};for(let t of Object.values(w.tiles))if(t.id===id){c.land++;c[t.kind]=(c[t.kind]||0)+1}return new Proxy(c,{get:(o,k)=>o[k]||0})}
function quote(p,r){return Math.max(1,Math.round((2+resources.indexOf(r)*.5)*30/(20+p.bag[r])))}
function beast(a,j,time,tiles){
 let l=lot(a.site,a.k),f=clamp((time-a.start)/(a.due-a.start),0,1),angle=j*2.4+a.site,dist=(1-f)*2.6+.29+.12*sinWave(j,time)
 let x=l.x+Math.cos(angle)*dist,z=l.z+Math.sin(angle)*dist
 return [x,Math.max(0,elevation(x,z,a.k,tiles))+(a.type==='lions'?.13:.24+.06*sinWave(j,time)),z]
}
function sinWave(j,t){return Math.sin(t/560+j*3)}
function bearing(pos,v){
 let [x,y,z]=v.map((a,j)=>a-pos[j]),d=Math.hypot(x,y,z)
 return [Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z)),d]
}
// Biomass indices for foundation species, colony equivalents for animals.
const web={
 fungus:['Turkey tail fungus',null,[],3,'wood','Breaks dead wood into humus'],
 worm:['Earthworm',null,['fungus'],2,'food','Turns litter into fertile soil'],
 oak:['Willow oak','grove',['worm'],3,'seed','Leaves, seedlings and acorns'],
 deer:['White-tailed deer','grove',['oak'],2,'food','Browses oak seedlings'],
 cougar:['Cougar','den',['deer'],4,'food','Limits heavy browsing'],
 bear:['American black bear','grove',['oak'],5,'food','Forages for acorns, scatters seeds and takes fish when plentiful'],
 clover:['White clover','bloom',['worm'],2,'seed','Fixes nitrogen and feeds bees'],
 bee:['Common eastern bumblebee','bloom',['clover'],2,'food','Boosts seed production'],
 rabbit:['Eastern cottontail','bloom',['clover'],2,'food','Grazes the meadow'],
 cat:['Bobcat','den',['rabbit'],3,'food','Hunts cottontails'],
 algae:['Green algae','pool',['worm'],2,'water','Grows in nutrient-rich water'],
 flea:['Water flea','pool',['algae'],2,'water','Filters suspended algae'],
 fish:['Bluegill','pool',['flea'],2,'food','Feeds on zooplankton'],
 heron:['Great blue heron','pool',['fish'],3,'food','Hunts fish in shallow water']
}
const lines=[['Soil & litter','fungus','worm'],['Woodland','oak','deer','cougar','bear'],['Meadow','clover','bee','rabbit','cat'],['Freshwater','algae','flea','fish','heron']]
function missing(w,k){
 let [,hab,deps]=web[k]
 if(!Object.keys(w.tiles).length)return 'Charter land'
 if(hab&&!Object.values(w.tiles).some(t=>t.kind===hab))return 'Build '+plans[hab][0]
 for(let d of deps)if((w.life[d]||0)<3)return 'Need 3 '+web[d][0]
 if(['algae','fish','flea','heron'].includes(k)&&w.clean<25)return 'Restore water quality'
 return ''
}

// Taper each edit at parcel boundaries so adjacent owners keep their contours.
function elevation(x,z,k,tiles){
 let y=height(x,z,k)
 if(!tiles||!inBounds(x,z))return y
 let u=Math.floor(x),v=Math.floor(z),i=indexAt(u,v),t=tiles[i]
 // Excavated parcels share their boundary heights, allowing connected channels.
 if(t?.cuts){let a=x-u,b=z-v,d=0;for(let key in t.cuts){let j=+key,dx=a-(j%5+.5)/5,dz=b-(Math.floor(j/5)+.5)/5;let f=clamp(1-Math.hypot(dx,dz)/.19,0,1);d=Math.max(d,t.cuts[key]*f*f*(3-2*f))}return y-d}
 if(t?.excavation!=null||[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].some(([dx,dz])=>tiles[indexAt(u+dx,v+dz)]?.excavation!=null)){
 let ax=Math.floor(x-.5),az=Math.floor(z-.5),fx=x-ax-.5,fz=z-az-.5;
 function delta(X,Z){if(!inBounds(X,Z))return 0;let q=tiles[indexAt(X,Z)];if(q?.excavation==null)return 0;let base=height(X+.5,Z+.5,k),floor=base-q.excavation;return floor-base}
 let d=delta(ax,az)*(1-fx)*(1-fz)+delta(ax+1,az)*fx*(1-fz)+delta(ax,az+1)*(1-fx)*fz+delta(ax+1,az+1)*fx*fz;
 if(!t||t.excavation!=null)return y+d;
 }
 if(!t)return y
 if(t.yard&&Math.max(Math.abs(x-u-.5),Math.abs(z-v-.5))<=.34)return t.flat
 if(t.kind==="pool")return bankHeight(i,x,z,k,t)
 let a=x-u-.5,b=z-v-.5
 let edge=clamp((.5-Math.max(Math.abs(a),Math.abs(b)))*5,0,1)
 let value=t.flat??y
 if(t.pond)value=-.16
 else value+=(t.grade||0)*.16*(1-1.6*(a*a+b*b))
 if(t.track)value-=t.track*.014*Math.exp(-((b-.1*Math.sin(6*a))**2)*100)
 if(t.burrow)value-=t.burrow*.026*Math.exp(-((a-.15)**2+(b+.15)**2)*90)
 return y+(value-y)*edge*edge*(3-2*edge)
}
// One live animal stands for roughly five biomass units in the food web.
// Keep the ecosystem's indices, unlocks and rare species intact while reducing
// both authoritative migration agents and rendered animal spawns by about 80%.
const ANIMAL_SPAWN_RATIO=.2,ANIMAL_PREVIOUS_CAP=72
function animalSpawnCount(population){
 const n=Math.max(0,Math.min(ANIMAL_PREVIOUS_CAP,Math.floor(Number(population)||0)))
 return n?Math.max(1,Math.floor(n*ANIMAL_SPAWN_RATIO)):0
}
// Retain one nearby visitor of each type; the old valley seeded 23 visitors.
function wildVisitorEnabled(id){return id===0||id===spawn[0]*4||id===spawn[0]*4+2||id===9001}
function visitorType(id){
 if(!Number.isInteger(id))return null
 if(id===9001)return 'bear'
 if(id>=0&&id<6)return 'bird'
 if(!spawn.includes(Math.floor(id/4)))return null
 return id%4<2?'deer':'rabbit'
}

function waterLevel(i,k,t){
 return t.pond?0:Math.max(0,t.flat??height(tx(i)+.5,tz(i)+.5,k))
}
function surfaceClass(x,z,k,tiles){
 if(!inBounds(x,z))return 'edge'
 let t=tiles[indexAt(x,z)]
 if(t?.kind==="pool")return basinDistance(indexAt(x,z),x,z)<=0?"water":"land"
 if(elevation(x,z,k,tiles)<=0)return "water"
 if(t?.yard)return 'building'
 if(t&&!['plot','trail','grove','bloom','den'].includes(t.kind))return 'building'
 return 'land'
}

// One world unit spans 20 metres. A construction cell is one metre.
const EYE=.081,BLOCK=.05,SIDE=12,LEVELS=10
const materials=['Cedar','Limestone','Slate','Clay','Moss','Amber']
const palette=[[.68,.39,.19],[.86,.8,.65],[.19,.29,.35],[.74,.29,.16],[.32,.58,.25],[1,.77,.32]]
const cellIndex=(x,y,z)=>x+SIDE*(z+SIDE*y)
const insideCell=(x,y,z)=>x>=0&&z>=0&&y>=0&&x<SIDE&&z<SIDE&&y<LEVELS
function cellCoords(n){return [n%12,Math.floor(n/144),Math.floor(n/12)%12]}
function originOf(h){return [tx(h.i)+.2,h.base,tz(h.i)+.2]}
function cabin(){
 let cells={}
 for(let x=1;x<11;x++)for(let z=2;z<=10;z++){
 let end=z===2||z===10,wall=x===1||x===10
 cells[cellIndex(x,0,z)]=2
 for(let y=1;y<=4;y++){
 if(!wall&&!end)continue
 if(z===2&&(x===5||x===6)&&y<4)continue
 if((y===2||y===3)&&((wall&&[5,6,7].includes(z))||(end&&[3,8].includes(x))))continue
 cells[cellIndex(x,y,z)]=wall&&end?3:y===4?1:2
 }
 }
 for(let z=1;z<=11;z++)for(let x=0;x<12;x++){
 let h=5+Math.floor(Math.min(x,11-x)/2)
 cells[cellIndex(x,h,z)]=5
 if(z===2||z===10)for(let y=5;y<h;y++)cells[cellIndex(x,y,z)]=y===5&&[5,6].includes(x)?6:1
 }
 return cells
}
function blockAt(h,x,y,z){
 if(!h)return 0
 let a=(x-(tx(h.i)+.2))*20,b=(y-h.base)*20,c=(z-(tz(h.i)+.2))*20
 return insideCell(a,b,c)?h.cells[cellIndex(Math.floor(a),Math.floor(b),Math.floor(c))]||0:0
}
function homeAt(w,x,z){return w?.houses?.[indexAt(x,z)]}
function overlapsBody(h,n,pos){
 let o=originOf(h),b=cellCoords(n).map((a,j)=>o[j]+a*BLOCK)
 return Math.abs(pos[0]-b[0]-.025)<.04&&Math.abs(pos[2]-b[2]-.025)<.04&&pos[1]+.008>b[1]&&pos[1]-EYE<b[1]+.049
}

// Keep the original valley IDs so existing worlds and invitations still work.
const MIN=-18,MAX=36
const core=(x,z)=>x>=0&&x<18&&z>=0&&z<18
const inBounds=(x,z)=>x>=MIN&&x<MAX&&z>=MIN&&z<MAX
function indexAt(x,z){
 x=Math.floor(x);z=Math.floor(z)
 return core(x,z)?x+18*z:1000+x+18+64*(z+18)
}
function tx(i){return i<324?i%18:(i-1000)%64-18}
function tz(i){return i<324?Math.floor(i/18):Math.floor((i-1000)/64)-18}
function validPlot(i){return Number.isInteger(i)&&inBounds(tx(i),tz(i))&&indexAt(tx(i),tz(i))===i}
const regions=[
 ['Fernwood','Oak groves yield extra wood',94,[.51,.72,.26],.43],
 ['Amber steppe','Meadows yield extra food',49,[.88,.68,.29],.86],
 ['Mist marsh','Reed beds yield extra water',160,[.27,.63,.49],.69],
 ['Silver highlands','Mines contain extra ore',207,[.46,.63,.66],.68]
]
function biome(i,k){
 let x=tx(i),z=tz(i)
 if(x>=7&&x<=10&&z>=7&&z<=10)return 0
 if(valleySeed&&!k)return (Math.floor((x+18+valleySeed%5)/4)+Math.floor((z+18)/3)+valleySeed)%4
 return ((Math.floor((x-3)/4)+2*Math.floor((z-3)/4)+k)%4+4)%4
}
// Recompute connectivity only after edits; existing rivers and lakes act as sources.
function connectExcavations(w,k){
 const cells=Object.keys(w.tiles).map(Number).filter(i=>w.tiles[i].excavation!=null);
 const low=new Set(cells.filter(i=>height(tx(i)+.5,tz(i)+.5,k)-w.tiles[i].excavation<-.015));
 const neighbors=i=>[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>[tx(i)+dx,tz(i)+dz]).filter(([x,z])=>inBounds(x,z)).map(([x,z])=>indexAt(x,z));
 const queue=[],wet=new Set();
 for(let i of low){if(neighbors(i).some(j=>!low.has(j)&&w.tiles[j]?.excavation==null&&height(tx(j)+.5,tz(j)+.5,k)<0)){wet.add(i);queue.push(i)}}
 for(let n=0;n<queue.length;n++)for(let j of neighbors(queue[n]))if(low.has(j)&&!wet.has(j)){wet.add(j);queue.push(j)}
 for(let i of cells)w.tiles[i].flooded=wet.has(i)
}
function canExpand(w,i,k){
 if(!validPlot(i)||w.tiles[i]||spawn.includes(i)||lot(i,k).h<=0)return false
 let x=tx(i),z=tz(i)
 return core(x,z)||[[1,0],[0,1],[-1,0],[0,-1]].some(([a,b])=>core(x+a,z+b)||w.tiles[indexAt(x+a,z+b)])
}
// A directed energy pulse may charter the exact dry parcel it hits, without a remote fallback.
function canEnergize(w,i,k,id){
 return validPlot(i)&&!w.tiles[i]&&lot(i,k).h>0&&!spawn.some((x,j)=>x===i&&j!==id)
}
function frontierCost(i,k){return [3,2,3,4][biome(i,k)]}

// Shared by the council, simulation and server. Each row describes one era's exit.
const roadmap=[[],['grove','pool','oak','algae'],['bloom','trail','bee','rabbit'],['home','lab','residents','predator'],['sun','mill'],['tower'],['port','Drive'],['relay','worlds'],['ark','worlds'],['cloud','worlds'],['nexus']]
const grants=[{}, {wood:8,food:5},{ore:6,wood:12},{ore:12,water:8},{alloy:4},{alloy:8,tech:2},{power:8,wood:16},{sample:3,wood:12},{tech:5,wood:12},{sample:5,tech:6}]
const jobs=['growers','scholars','smiths']
function staffing(p){
 let a=[0,0,0],j=jobs.indexOf(p.policy)
 for(let i=0;i<p.pop;i++)a[j>=0&&i%2===0?j:i%3]++
 return a
}
const expansionTargets={2:[8,4],3:[15,7],4:[24,10],5:[36,14],6:[48,18]}
// Remaining on the homeworld opens a separate, repeatable terrestrial research path.
const terrestrialStages=[[60,18],[88,22],[120,26],[160,30],[210,34],[270,38],[340,42],[420,46],[510,48],[620,48],[750,48],[900,48],[1050,48],[1200,48]]
function terrestrialPath(p,e=p.era){return e===5&&p.k===0&&!p.launched&&p.spaceChoice==='later'}
function terrestrialTier(p){return Math.max(0,Math.floor(p.groundTier||0))}
function regionalTarget(p,e=p.era){return terrestrialPath(p,e)?terrestrialStages[terrestrialTier(p)]||null:expansionTargets[e]}
function frontierDue(p,w,num){
 if(!w||p.era!==5||p.k!==0||p.launched||p.spaceChoice==='accepted')return false
 if(terrestrialPath(p))return terrestrialTier(p)>=(p.groundPromptAt??3)
 return !milestones(p,w,num).some(g=>!g[1])
}
function localRating(t){return clamp(Math.floor(t?.localLevel||0),0,6)}
function canImprove(w,p,i){const t=w.tiles[i];return t?.id===p.id&&Object.hasOwn(plans,t.kind)&&!t.stripped&&!t.ash&&!t.yard&&!w.houses?.[i]&&t.excavation==null&&localRating(t)<6}
function improveCost(t){return ['grove','bloom','trail','den'].includes(t.kind)?{seed:2}:{wood:2}}
function developedDistrict(w,p){
 let sites=Object.entries(w.tiles).filter(([,t])=>t.id===p.id&&t.kind!=='plot'&&!t.stripped&&!t.ash).map(([i])=>+i)
 let xs=sites.map(tx),zs=sites.map(tz),span=sites.length?Math.max(Math.max(...xs)-Math.min(...xs)+1,Math.max(...zs)-Math.min(...zs)+1):0
 return {sites,count:sites.length,work:sites.reduce((n,i)=>n+1+localRating(w.tiles[i]),0),span}
}
function milestones(p,w,num,e=p.era){
 let c=counts(w,p.id),b=p.bag,u=w.life
 let tests={residents:[p.pop>=3,'3 residents'],predator:[Math.max(u.cat,u.heron,u.cougar)>=1,'Bobcat, heron or cougar'],Drive:[p.parts.length===parts.length,'Spacecraft · '+shipCount(p)+'/48 stages'],worlds:[num>=e-5,(e-5)+' settled worlds']}
 let result=roadmap[e].map(v=>[v,...(tests[v]|| (plans[v]?[!!c[v],plans[v][0]]:[u[v]>=1,web[v][0]]))])
 if(p.k===0&&!p.launched&&regionalTarget(p,e)){
 let [n]=regionalTarget(p,e),district=developedDistrict(w,p),goal=['districts',district.work>=n,(terrestrialPath(p,e)?'Terrestrial development '+(terrestrialTier(p)+1)+' · ':'Local development · ')+district.work+'/'+n+' development steps']
 if(e===6)result.unshift(goal);else result.push(goal)
 }
 if(e===1&&p.ecoOpening)result.unshift(['soilStart',!!p.ecoRestored,'Enrich depleted soil'],['fungus',u.fungus>=1,'Establish decomposers'],['worm',u.worm>=1,'Introduce earthworms']);
 if(e<10){let gate=ecologyGate(p,w,e);if(gate)result.unshift(['ecologyWitness',false,gate.label]);}
 if(e<10)result.push(['health',w.health>=45,'45% health'],['data',b.data>=e*3,e*3+' data'])
 return result
}
function credit(p,cost){
 for(let [key,n] of Object.entries(cost))p.bag[key]=Math.min(500+500*Number(p.parts.includes('Cargo')),p.bag[key]+n)
}

// Legacy worlds retain their established canopy. Bare valleys recover through living populations.
function succession(w){
 if(!w?.bareStart)return 1
 let life=w.life
 return Math.round(20*(.05*clamp(life.fungus/5,0,1)+.07*clamp(life.worm/5,0,1)+.38*clamp(life.oak/25,0,1)+.27*clamp(life.clover/19,0,1)+.13*clamp(life.algae/17,0,1)+.10*clamp(life.bee/6,0,1)))/20
}
function lifeBeamHabitat(v,t){return !!t&&(!web[v][1]||web[v][1]===t.kind||t.kind==='plot'&&(t.seedCover||0)>0&&['rabbit','deer'].includes(v))}
function seededPlants(i,k,t){
 const n=Math.min(24,Math.max(0,(t?.seedCover||0)*3)),points=[]
 for(let j=0;j<n;j++){const seed=i*193+k*997+j*53;points.push({x:tx(i)+.09+.82*rand(seed+1),z:tz(i)+.09+.82*rand(seed+2),seed:rand(seed+3),kind:t.kind==='pool'?'pad':j%3===0?'bush':'fern'})}
 return points
}
function groundCover(i,k,tiles,growth){
 if(growth>=1)return 1
 let t=tiles[i],x=tx(i),z=tz(i)
 if(t?.kind==='grove'||t?.kind==='bloom'||t?.kind==='pool')return 1
 // growth below one denotes a bare-start map. Only this parcel's own actions can add cover.
 return clamp(.115*(t?.seedCover||0)+.12*(t?.growth||0),0,1)
}
function canopyCount(i,k,t,cover,random){
 if(t?.excavation!=null)return 0
 if(t?.kind==='grove')return 4+(t.growth||0)
 if(t||random<=regions[biome(i,k)][4])return 0
 if(cover===1)return 7
 if(rand(i*37+valleySeed+9)>.085+.915*cover)return 0
 return 1+Math.floor(6*cover)
}
function visiting(w,id){
 if(!wildVisitorEnabled(id))return false
 if(!w?.bareStart)return true
 let b=w.life
 if(id===9001)return b.oak>=12
 if(id<6)return id===0||id<1+Math.floor(succession(w)*5)
 let j=spawn.indexOf(Math.floor(id/4))*2+id%2
 return id%4<2?j===0||b.oak>=j*3:b.clover>=1+j*2
}

// One inventory unit is a bundle. Keep unspent pieces across plots and saves.
const supplies=['wood','ore','ore','ore','seed','ore'],bundleSize=24
function bill(p,cells){
 let need={},cost={},left={...p.offcuts}
 for(let v of Object.values(cells)){let r=supplies[v-1];need[r]=(need[r]||0)+1}
 for(let [r,n] of Object.entries(need)){
 let used=n-(left[r]||0),packs=Math.max(0,Math.ceil(used/bundleSize))
 if(packs)cost[r]=packs
 left[r]=packs*bundleSize-used
 }
 return {left,cost}
}
function pieces(p,r){return p.bag[r]*bundleSize+Math.floor(p.offcuts?.[r]||0)}

function strain(w,i){return w?.picked?.[i]?.stress??(w?.picked?.[i]?1:0)}
// Persistent bits identify trunks by their original procedural slot. Never
// renumber neighbors when a tree is harvested, even across a save/rejoin.
function standingSlots(w,i,count){
 if(w?.erased?.[i]||strain(w,i)>=4)return []
 let mask=w?.felled?.[i]||0,slots=[]
 for(let j=0;j<count;j++)if(!(mask&(1<<j)))slots.push(j)
 slots.length=Math.max(0,slots.length-(w?.windfall?.[i]?.loss||0)-(w?.picked?.[i]?.loss||0))
 return slots
}
function treeSlots(w,i,k,tiles){
 let cover=groundCover(i,k,tiles,w?.bareStart?0:1)
 return standingSlots(w,i,canopyCount(i,k,tiles[i],cover,rand(i*100+k*99+3)))
}
function remainingTrees(w,i,count){
 if(w?.erased?.[i])return 0
 if(w?.felled?.[i])return standingSlots(w,i,count).length
 if(strain(w,i)>=4)return 0
 return Math.max(0,count-(w?.windfall?.[i]?.loss||0)-(w?.picked?.[i]?.loss||0))
}
function localTrees(w,i,k){
 let tiles={...w.wildGrowth,...w.marks,...w.tiles},cover=groundCover(i,k,tiles,w?.bareStart?0:1)
 return remainingTrees(w,i,canopyCount(i,k,tiles[i],cover,rand(i*100+k*99+3)))
}
function harvestPlan(w,i,k){
 let t=w.tiles[i]||w.marks[i]||w.wildGrowth?.[i],l=lot(i,k),water=t?.kind==='pool'||(!t&&l.h<=0)
 let trees=water?0:localTrees(w,i,k)
 let animal=({grove:'deer',bloom:'rabbit',pool:'fish'})[t?.kind]
 if(!animal||w.life[animal]<2)animal=null
 let goods=water?{water:4}:t?.kind==='bloom'?{seed:4,food:2}:{wood:trees?5:2,seed:1+Number(l.wet>65),ore:1+Number(l.ore>=4)}
 let stress=strain(w,i)
 // Excavation exposes minerals independently of depleted surface vegetation.
 const excavatedDepth=Math.max(0,t?.excavation||0)+Object.values(t?.cuts||{}).reduce((sum,d)=>sum+Math.max(0,d),0)
 const freshCut=excavatedDepth>(t?.harvestDepth||0)+.00001
 if(excavatedDepth>0){
  const exposed=excavatedDepth-(t?.harvestDepth||0)
  goods={ore:freshCut?Math.max(1,Math.min(4,Math.ceil(exposed*2))):1};animal=null;trees=0
  if(t?.flooded||water)goods.water=1
  if(freshCut)stress=Math.min(stress,3)
  return {goods,animal,trees,stress,freshCut,excavatedDepth}
 }
 if(stress){
 for(let key in goods)goods[key]=Math.max(1,Math.floor(goods[key]*(1-stress*.225)))
 if(stress>=2&&!water)goods=trees?{wood:2}:{ore:1}
 if(stress>=3){animal=null;goods=water?{water:1}:trees?{wood:1}:{ore:1}}
 }
 if(animal)goods.food=(goods.food||0)+(animal==='deer'?4:2)
 return {goods,animal,trees,stress}
}
const waterAnimals=['fish','heron','flea']
function acceptsAnimal(type,x,z,k,tiles){
 let zone=surfaceClass(x,z,k,tiles)
 return zone!=='edge'&&(type==='bee'||type==='bird'||zone===(waterAnimals.includes(type)?'water':'land'))
}

// Shore distances share the same world seed in the renderer and simulation.
function basinRadius(i,a){
 let seed=i*1.318+valleySeed*.007
 return .425+.021*Math.sin(3*a+seed)+.013*Math.cos(5*a-seed)+.007*Math.sin(9*a+seed*3)
}
function basinDistance(i,x,z){
 let u=x-tx(i)-.5,v=z-tz(i)-.5
 return Math.hypot(u,v)-basinRadius(i,Math.atan2(v,u))
}
function bankHeight(i,x,z,k,t){
 let d=basinDistance(i,x,z),level=waterLevel(i,k,t)
 if(d<=0)return level
 let a=x-tx(i)-.5,b=z-tz(i)-.5
 let edge=.5-Math.max(Math.abs(a),Math.abs(b))
 let f=clamp(d/(d+Math.max(0,edge)),0,1)
 return level+(height(x,z,k)-level)*f*f*(3-2*f)+.026*Math.sin(f*Math.PI)
}
function salvageSite(w,i,id){
 let t=w.tiles[i],h=w.houses?.[i]
 if(!t||t.id!==id)return ''
 if(h&&Object.keys(h.cells).length)return 'workshop'
 return !['plot','bloom','grove','pool'].includes(t.kind)?t.kind:''
}
function keptFace(t,points){
 if(!t?.stripped)return true
 let limit=t.stripped===1?.245:.078
 return points.every(p=>p[1]<limit)
}

const arrival=[0,3,1,2,4,5,6,7], workplaces=new Set(['home','lab','sun','mill','tower','port','relay','ark','cloud','nexus','barracks'])
function intact(t,p){return t.id===p.id&&!t.stripped&&!t.ash}
function residentCount(w,p){
 if(!w||!p)return 0
 return Math.min(8,2*Object.values(w.tiles).filter(t=>intact(t,p)&&workplaces.has(t.kind)).length)
}

// NEREA calibrations unlock through settlement and successful defenses.
function laserOffer(w,p){
 const level=p.laserLevel||0
 if(level>=3||!residentCount(w,p))return null
 const required=[0,2,5][level]
 return {level:level+1,remaining:Math.max(0,required-(p.swarmWins||0))}
}
function laserDamage(p){return 1+(p.laserLevel||0)}
function laserDelay(p){return 350-35*(p.laserLevel||0)}
function wallHeight(layers){return .071+.042*layers}
function wallFloor(w,x,z){
 const i=indexAt(x,z),layers=w?.tiles[i]?.wall
 if(!layers)return 0
 const dx=Math.abs(x-tx(i)-.5),dz=Math.abs(z-tz(i)-.5)
 // Four central gaps remain traversable even on a fully reinforced parcel.
 return Math.abs(Math.max(dx,dz)-.465)<.029&&Math.min(dx,dz)>.087?wallHeight(layers):0
}
function termiteWave(p,site,k,day,time){
 const rank=Math.min(10,Math.floor((p.era-1)/2)+(p.swarmWins||0))
 const count=Math.min(14,5+rank)
 const hp=Array.from({length:count},(_,j)=>2+Math.floor(rank/2)+(j%4===0?2:0))
 return {id:day+'-'+p.id,k,site,rank,start:time,due:time+30000+rank*2000,
  hp,maxHp:hp.slice(),waves:3}
}
function termiteTarget(w,id,origin){
 return Object.keys(w.tiles).map(Number).filter(i=>w.tiles[i].id===id&&(w.tiles[i].kind!=='plot'||Object.keys(w.houses?.[i]?.cells||{}).length)).sort((a,b)=>Math.hypot(tx(a)-tx(origin),tz(a)-tz(origin))-Math.hypot(tx(b)-tx(origin),tz(b)-tz(origin))||a-b)[0]
}
function termiteDefense(w,i,id){
 return Object.entries(w.tiles).filter(([j,t])=>t.id===id&&t.kind==='barracks'&&Math.hypot(tx(+j)-tx(i),tz(+j)-tz(i))<=2+(t.fort||0)).sort((a,b)=>(b[1].fort||0)-(a[1].fort||0))[0]?.[1]
}
function termitePosition(a,j,time,w){
 const f=clamp((time-a.start)/Math.max(1,a.due-a.start),0,1)
 const soldier=j%4===0,phase=(time-a.start)*.001
 // Stagger lanes and ease the approach. A hit drives the insect back along its lane.
 const hit=clamp((time-(a.hits?.[j]??-Infinity))/450,0,1)
 const recoil=Math.sin(hit*Math.PI)*(1-hit)*(soldier?.26:.42)
 const theta=j*2.399+a.site+.32*Math.sin(phase*.74+j)*(1-f)+.38*f
 const rim=w.tiles[a.site]?.wall ? .56/Math.max(Math.abs(Math.cos(theta)),Math.abs(Math.sin(theta))):0
 const radius=Math.max(rim,.22+.12*(j%3))+(1-f)*(2.2+.28*Math.cos(j)+.11*Math.sin(phase*2+j))+recoil
 const x=clamp(tx(a.site)+.5+Math.cos(theta)*radius,MIN+.02,MAX-.02)
 const z=clamp(tz(a.site)+.5+Math.sin(theta)*radius,MIN+.02,MAX-.02)
 return [x,Math.max(0,elevation(x,z,a.k,w.tiles))+.07+.16*recoil,z]
}

 // Unity is a fictional gravitational engineering project, not a real-world mass model.
 const unityOffsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2]];
 function unitySites(center){return unityOffsets.map(([x,z])=>indexAt(tx(center)+x,tz(center)+z))}
 function unityAvailable(w,p){return p.era>=4&&counts(w,p.id).land>=12&&!w.unity&&!w.singularity}
 function unityCenter(w,p){let own=Object.keys(w.tiles).map(Number).filter(i=>w.tiles[i].id===p.id),home=own[0]??spawn[p.id],best=null,score=Infinity;
 for(let z=MIN+2;z<MAX-2;z++)for(let x=MIN+2;x<MAX-2;x++){let i=indexAt(x,z),sites=unitySites(i);if(!sites.every(j=>validPlot(j)&&lot(j,p.k).h>.08&&!w.houses?.[j]&&!w.tiles[j]?.yard&&(!w.tiles[j]||w.tiles[j].id===p.id)&&!spawn.includes(j)))continue;
 let d=Math.hypot(x-tx(home),z-tz(home))+sites.filter(j=>w.tiles[j]?.kind&&w.tiles[j].kind!=='plot').length*3;
 if(d<score){score=d;best=i}}
 return best}
 function unityCost(n){return n===0?{ore:8,data:4}:{ore:2,wood:2}}
 function unityNext(w){let u=w.unity;if(!u)return null;return unitySites(u.center).find(j=>!u.nodes.includes(j))}

function ecologyGate(p,w,e=p.era){
 if(!w||p.k!==0||p.launched&&e>=7)return null;
 let witness=p.ecologyWitness?.[e];if(witness&&witness.tier===terrestrialTier(p))return null;
 let required=e===1?['oak','rabbit']:e===2?['clover','deer','fish']:e===3?['bee','heron']:e===4?['oak','rabbit','fish']:['deer','fish','bee'];
 let missingSpecies=required.find(v=>(w.life[v]||0)<2);
 if(missingSpecies)return {species:missingSpecies,label:'Establish visible '+web[missingSpecies][0]+' populations'};
 return {species:required.find(v=>['rabbit','deer','fish','heron','bee'].includes(v)),label:'Observe and confirm living habitats before advancing'};
 return null
}
