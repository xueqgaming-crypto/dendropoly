// Each settled planet has one shared Yuzu. Time advances with the world clock.
function awaken(w,day,k){
 w.life.bear??=0
 w.marks??={}
 w.miso??={from:152,to:135,start:day,arrive:day+3,action:'spring',history:[],power:1,count:0}
}
function routeMiso(w,m,k,day,focus){
 let origin=lot(focus??m.to,k),best=-1,score=Infinity
 let built=Object.keys(w.tiles).map(Number)
 let near=focus??(built.length?built[Math.floor(rand(day+k)*built.length)]:133)
 let home=lot(near,k)
 for(let i=0;i<324;i++){
 if(w.tiles[i]||spawn.includes(i)||i===m.to||(!w.singularity?.done&&w.singularity&&w.erased?.[i]))continue
 let l=lot(i,k)
 if(l.h<.055||l.h>1.45)continue
 let weight=Math.hypot(origin.x-l.x,origin.z-l.z)*.36+Math.hypot(home.x-l.x,home.z-l.z)+rand(i*41+day+k)*3+(w.marks[i]?6:0)
 if(focus==null){const intent=m.mind?.intent;if(intent==='sleep'||intent==='rest')weight+=Math.abs(l.h-origin.h)*1.3;else if(intent==='investigate')weight-=Math.min(2,Math.abs(l.h-origin.h))*.7}
 if(weight<score){best=i;score=weight}
 }
 return best
}
// Persistent utility-based drives. One authoritative decision per world tick;
// no frame-random choices, network traffic, or changes to blessing deadlines.
function guardianNeeds(previous,observation,elapsed=1){
 const limit=x=>Math.max(0,Math.min(1,x)),d=Math.max(0,Math.min(4,elapsed)),o=observation
 const n={hunger:.25,fatigue:.18,curiosity:.66,playfulness:.54,fear:.06,comfort:.64,attachment:.40,alertness:.30,territory:.45,...previous}
 const approach=(v,t,r)=>limit(v+(t-v)*(1-Math.exp(-r*d)))
 n.hunger=limit(n.hunger+.034*d-(o.fed? .35:0))
 const movement=limit(o.movingFraction??Number(!!o.moving));n.fatigue=limit(n.fatigue+(.065*movement-.16*(1-movement))*d)
 n.fear=approach(n.fear,o.threat||0,.80)
 n.alertness=approach(n.alertness,limit(.26+.58*(o.threat||0)+.24*(o.prey||0)),.70)
 n.comfort=approach(n.comfort,limit(.80-.50*(o.threat||0)+.10*(o.shelter||0)-.28*(o.wet||0)),.40)
 n.attachment=approach(n.attachment,o.nearPerson?.85:.36,.15)
 n.curiosity=approach(n.curiosity,limit(.54+.32*(o.novelty||0)-.25*n.fatigue),.22)
 n.playfulness=approach(n.playfulness,limit(.74-.56*n.fatigue-.45*n.fear),.35)
 n.territory=approach(n.territory,o.novelty?.70:.38,.12)
 return n
}
function guardianIntent(n,o,previous,age=99){
 const scores={
  alert:n.fear*1.5+n.alertness*.22,
  sleep:n.fatigue*.98+n.comfort*.18-n.fear*.65,
  groom:n.comfort*.35+n.fatigue*.22+(o.wet||0)*.42-n.fear*.5,
  investigate:n.curiosity*.80+(o.novelty||0)*.23-n.fatigue*.40,
  watch:n.alertness*.43+(o.prey||0)*.43+n.hunger*.28,
  play:n.playfulness*.77+(o.nearPerson?.14:0)-n.fatigue*.3,
  socialize:n.attachment*.67+(o.nearPerson?.19:-.22)-n.fear*.45,
  rest:n.comfort*.45+n.fatigue*.36
 }
 if(o.threat>.66)return 'alert'
 if(o.fed)return 'groom'
 if(age<2&&Object.hasOwn(scores,previous))return previous
 const ranked=Object.keys(scores).sort((a,b)=>scores[b]-scores[a])
 return Object.hasOwn(scores,previous)&&scores[previous]+.08>=scores[ranked[0]]?previous:ranked[0]
}
function updateGuardianMind(s,w,k,m){
 const at=guardianAt(m,k,s.day),old=m.mind||{},elapsed=Math.max(0,s.day-(old.day??s.day-1))
 if(!elapsed)return
 let prey=0
 for(const type of ['rabbit','bird','fish','deer']){
  for(const p of Object.values(w.migration?.[type]||{})){
   const d=Math.hypot(p.x-at.x,p.z-at.z);if(d<2)prey=Math.max(prey,1-d/2)
  }
 }
 const nearPerson=s.players.some(p=>p.k===k&&p.mode==='surface'&&Math.hypot(p.pos[0]-at.x,p.pos[2]-at.z)<2.8)
 const a=w.singularity,gravity=a&&!a.done?Math.max(0,1-Math.hypot(at.x-(a.x??tx(a.center)+.5),at.z-(a.z??tz(a.center)+.5))/Math.max(2,(a.radius||.3)+2)):0
 const i=indexAt(at.x,at.z),kind=(w.tiles[i]||w.marks?.[i]||w.wildGrowth?.[i])?.kind
 const meal=m.meal?.at||0,fed=meal>0&&meal!==(old.meal||0)
 const movingFraction=Array.from({length:8},(_,i)=>guardianAt(m,k,s.day-elapsed+(i+.5)*elapsed/8).moving?1:0).reduce((a,b)=>a+b,0)/8
 const o={moving:at.moving,movingFraction,nearPerson,prey,threat:Math.max(gravity,w.twister&&w.twister.end==null?.76:w.storm?.35:.04),wet:w.storm?1:0,shelter:kind==='grove'?1:0,novelty:old.site!==i?.8:.15,fed}
 const needs=guardianNeeds(old.needs,o,elapsed),intent=guardianIntent(needs,o,old.intent,s.day-(old.since??-100))
 m.mind={day:s.day,needs,intent,since:intent===old.intent?old.since??s.day:s.day,site:i,meal}
}
// Accelerate and brake over the first/last 15% of the travel interval;
// near-constant velocity through the middle, same arrival time and route.
function guardianTravel(u){
 u=Math.max(0,Math.min(1,u));const r=.15,v=1/(1-r)
 if(u<r)return v*u*u/(2*r)
 if(u>1-r)return 1-v*(1-u)*(1-u)/(2*r)
 return v*(u-r/2)
}

function stepGuardian(s,w,k){
 let day=s.day,m=w.miso
 if(!m)return
 updateGuardianMind(s,w,k,m)
 guardianHarvest(s,w,k,day);
 for(let id of Object.keys(m.away||{}))if(m.away[id]<=day)delete m.away[id]
 m.power=Math.max(1,...s.players.filter(p=>counts(w,p.id).land).map(p=>p.era))
 if(day<m.arrive)return
 let i=m.to,success=!w.tiles[i]&&!spawn.includes(i)&&i>=0
 if(success){
 let effect=m.action,strength=1+Math.floor(m.power/3)+(m.fed||0)
 m.fed=0
 m.order??=[]
 m.order=m.order.filter(j=>j!==i&&w.marks[j]);m.order.push(i)
 w.marks[i]=effect==='spring'?{kind:'pool',pond:true}:effect==='rise'?{kind:'grove',grade:2+strength}:{kind:'bloom',flat:.16}
 if(effect==='spring')w.clean=clamp(w.clean+5*strength,0,100)
 if(effect==='rise')w.soil=clamp(w.soil+4*strength,0,100)
 if(effect==='bloom'){w.weeds=Math.max(0,w.weeds-3*strength);w.litter=Math.min(60,w.litter+5*strength)}
 if(w.storm){w.clean=Math.min(100,w.clean+6);w.soil=Math.min(100,w.soil+3)}
 if(m.power>=5)for(let p of s.players)if(counts(w,p.id).land)p.bag.data=Math.min(500,p.bag.data+strength)
 m.count++
 m.history.unshift({day,i,effect,storm:!!w.storm,strength});m.history.length=Math.min(5,m.history.length)
 if(Object.keys(w.marks).length>16){
 delete w.marks[m.order.shift()]
 }
 }
 m.from=i;m.start=day
 let next=routeMiso(w,m,k,day,m.request?.i)
 m.to=next<0?i:next
 m.action=m.request?.effect??(w.storm?'rise':w.weeds>5?'bloom':w.clean<38?'spring':['spring','rise','bloom'][m.count%3])
 m.arrive=day+(m.power>=7?3:4)
 delete m.request
}

// Both renderers and the server follow the same clock and curved route.
function funnelAt(t,day){
 let f=clamp((day-t.start)/4,0,1),d=(f-.5)*5.6,b=.32*Math.sin(f*6.283)
 return {x:t.x+t.u*d-t.v*b,z:t.z+t.v*d+t.u*b,f}
}
// The guardian travels in several quick, continuous bursts with real pauses.
// This is shared by the authoritative world and every client; the destination,
// arrival day and blessing cadence remain unchanged. No frame-random teleport.
function guardianDashProgress(t,bursts,active){
 t=Math.max(0,Math.min(1,t))
 if(t>=1)return {u:1,moving:false,phase:1}
 const q=t*bursts,part=Math.floor(q),phase=Math.max(0,Math.min(1,(q-part-.045)/active))
 const eased=phase*phase*(3-2*phase)
 return {u:(part+eased)/bursts,moving:phase>0&&phase<1,phase}
}
function guardianAt(m,k,day){
 const a=lot(m.from,k),b=lot(m.to,k),dx=b.x-a.x,dz=b.z-a.z,distance=Math.hypot(dx,dz)
 const duration=Math.max(.001,m.arrive-m.start),t=Math.max(0,Math.min(1,((day-m.start)/duration-.08)/.84))
 // Short hops use narrower bursts; long journeys move for more of each slot.
 const bursts=Math.max(2,Math.min(4,Math.ceil(distance/1.2)))
 const active=Math.max(.22,Math.min(.56,distance/(duration*5)*2.25))
 const dash=guardianDashProgress(t,bursts,active),u=dash.u
 const bend=distance>.01?Math.min(.33,distance*.20):0
 const speed=dash.moving?distance*(6*dash.phase*(1-dash.phase))/(active*.84*duration*5):0
 const travel=distance*u+Math.abs(bend)*Math.sin(u*Math.PI)*.12
 return {x:a.x+dx*u,z:a.z+dz*u+bend*Math.sin(u*Math.PI),u,
  moving:dash.moving&&distance>.001,speed:distance>.001?speed:0,travel,dx,dz:dz+bend*Math.PI*Math.cos(u*Math.PI)}
}
function chaseAt(t,day){
 let {x,z}=funnelAt(t,day),dx=x-t.mx,dz=z-t.mz
 let u=clamp((day-t.start)*t.speed/Math.max(.01,Math.hypot(dx,dz)),0,1)
 return {x:t.mx+dx*u,z:t.mz+dz*u,dx,dz,u}
}
function galeStep(w,k,day,cycle){
 for(let i in w.windfall)if(w.windfall[i].until<=day)delete w.windfall[i]
 let m=w.miso,t=w.twister
 if(t&&day>=t.start+5){delete w.twister;t=null}
 if(!t&&cycle===14&&rand(valleySeed+day*71+k*17)<.28){
 let sites=Object.keys({...w.marks,...w.tiles}).map(Number).filter(i=>(w.tiles[i]||w.marks[i]).kind==='grove')
 if(!sites.length)sites=Object.keys(w.tiles).map(Number)
 if(!sites.length)return
 let n=day+valleySeed+k,i=sites[Math.floor(rand(n+2)*sites.length)],a=rand(n+17)*6.283
 let g=guardianAt(m,k,day)
 t=w.twister={start:day,x:clamp(tx(i)+.5,MIN+3,MAX-3),z:clamp(tz(i)+.5,MIN+3,MAX-3),u:Math.cos(a),v:Math.sin(a),mx:g.x,mz:g.z,speed:1.04+.08*m.power+.23*(m.fed||0),lost:0}
 }
 if(!t||t.end!=null)return
 for(let j=0;j<=12;j++){
 let when=Math.max(t.start,day-1+j/12),p=funnelAt(t,when),g=chaseAt(t,when)
 if(Math.hypot(g.x-p.x,g.z-p.z)<.43){t.saved=true;t.end=when;break}
 let i=indexAt(p.x,p.z),a=w.tiles[i]||w.marks[i]
 if(w.picked?.[i]||w.windfall?.[i]||t.lost>=6||Math.hypot(tx(i)+.5-p.x,tz(i)+.5-p.z)>.61)continue
 let cover=groundCover(i,k,{...w.marks,...w.tiles},succession(w))
 let count=remainingTrees(w,i,canopyCount(i,k,a,cover,rand(i*100+k*99+3)))
 if(!count||elevation(tx(i)+.5,tz(i)+.5,k,w.tiles)<=0)continue
 let loss=Math.min(count,2,6-t.lost)
 w.windfall??={};w.windfall[i]={loss,until:day+14}
 t.lost+=loss
 if(a?.kind==='grove'){w.life.oak=Math.max(Math.min(1,w.life.oak),w.life.oak-loss);w.litter=Math.min(60,w.litter+loss)}
 }
 if(day>=t.start+4&&t.end==null)t.end=t.start+4
}

 // Shared authoritative paw contacts. Only natural material is reclaimed; settlements remain safe.
function guardianHarvest(s,w,k,day){
 let m=w.miso;if(!m||w.singularity&&!w.singularity.done)return;
 let players=s.players.filter(p=>p.k===k&&p.mode!=='flight'&&counts(w,p.id).land>0);
 if(!players.length)return;
 let landscape={...w.wildGrowth,...w.marks,...w.tiles};
 let contacts=0
 for(let j=0;j<12&&contacts<6;j++){
 let t=day-1+(j+1)/12,at=guardianAt(m,k,t),before=guardianAt(m,k,t-.045);
 if(w.twister&&w.twister.end==null){at={...chaseAt(w.twister,t),u:.5};before=chaseAt(w.twister,t-.045)}
 let travel=Math.hypot(at.x-before.x,at.z-before.z);
 if(travel<.002)continue;
 let heading=Math.atan2(at.z-before.z,at.x-before.x),side=j%2?1:-1,r=(1.02+.05*m.power)*.41;
 let x=at.x+r*(.48*Math.cos(heading)-side*.292*Math.sin(heading)),z=at.z+r*(.48*Math.sin(heading)+side*.292*Math.cos(heading));
 if(!inBounds(x,z)||elevation(x,z,k,landscape)<=.025)continue;
 let i=indexAt(x,z),tile=w.tiles[i],natural=landscape[i];
 // Story guardians guide restoration rather than destroying completed quest
 // habitats. Unclaimed land can still provide materials as usual.
 if(tile&&s.story&&players.some(p=>p.id===tile.id&&p.story&&!p.story.finished))continue;
 if(spawn.includes(i)||tile?.yard||w.houses?.[i]||tile&&!['plot','grove','bloom'].includes(tile.kind)||natural?.kind==='pool'||w.erased?.[i])continue;
 let slots=treeSlots(w,i,k,landscape);
 if(!slots.length&&(!natural||!['grove','bloom'].includes(natural.kind)))continue;
 let p=tile?players.find(p=>p.id===tile.id):players[j%players.length];if(!p)continue;
 let resource=slots.length?'wood':'seed',gain=Math.max(0,Math.min(slots.length?2:1,500+500*Number(p.parts.includes('Cargo'))-(p.bag[resource]||0)));
 if(!gain)continue;contacts++
 if(slots.length){w.felled??={};w.felled[i]=(w.felled[i]||0)|(1<<slots[0])}
 if(!treeSlots(w,i,k,landscape).length){w.erased??={};w.erased[i]=1;if(w.wildGrowth)delete w.wildGrowth[i];if(w.marks)delete w.marks[i];if(tile&&['grove','bloom'].includes(tile.kind)){tile.kind='plot';delete tile.growth;delete tile.track;delete tile.burrow}}
 p.bag[resource]+=gain;p.harvestPoints=(p.harvestPoints||0)+gain;p.yuzuHarvest=(p.yuzuHarvest||0)+gain;
 m.pawHarvest??=[];m.pawHarvest.push({i,x,z,day,resource,gain,owner:p.id,n:(m.pawSerial||0)+1});m.pawSerial=(m.pawSerial||0)+1;m.pawHarvest=m.pawHarvest.slice(-12);
 }
}
