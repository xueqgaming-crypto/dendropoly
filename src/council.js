function costText(cost){return Object.entries(cost).map(([r,n])=>n+' '+r).join(' · ')}
function recommend({p,w,colonies,day,selected,projectCost,directed=false}){
 let e=p.era,b=p.bag,k=p.k,u=w?.life,c=w&&counts(w,p.id),own=Object.keys(w?.tiles||{}).map(Number).filter(i=>w.tiles[i].id===p.id)
 let step=(label,op,opts={},why='')=>({label,op,opts,why}),wait=label=>step(label,'wait')
 if(p.ride!=null)return wait('Your pilot controls the ship')
 if(p.mode==='flight'){
 let i=Array.from({length:e>=8?32:4},(_,i)=>i).find(i=>!colonies.includes(i))
 if(i==null)return wait('Choose a home to revisit')
 if(p.dest!==i)return step('Set course for '+planet(i).name,'aim',{i})
 if(Math.hypot(...target(i).map((x,j)=>x-p.pos[j]))<12)return step('Land on '+planet(i).name,'land')
 return p.parts.includes('Navigator')&&b.power>=2?step('Autopilot · 2 power','auto'):wait('Fly toward the beacon')
 }
 if(p.ecoOpening&&!p.ecoRestored&&k===0)return step('Enrich the barren soil','soilStart',{},'Restore nutrients and establish your first parcel');
 if(p.mode==='surface'&&!c?.land){
 let scanned=p.scans[k+'-'+Math.floor(p.pos[0])+'-'+Math.floor(p.pos[2])]
 return !scanned?step('Survey landing site','scan'):b.wood>=(p.parts.includes('Seed bank')?3:8)?step('Found colony','settle'):step('Return home for wood','rescue')
 }
 function relief(){return p.coins>=4?step('Restore watershed · 4 credits','restore',{},'Replenish soil and water, remove vines. Health updates next day.'):wait('Saving 4 credits for restoration')}
 function need(cost){
 for(let [r,n] of Object.entries(cost))if(b[r]<n){
 let why='Need '+n+' '+r+' · '+b[r]+' stored'
 if((p.flow?.[r]||0)>0)return wait(why+' · +'+p.flow[r]+'/day')
 if(r==='ore'){
 let i=Number.isInteger(selected)?own.find(i=>i===selected&&!w.tiles[i].mined):own.find(i=>!w.tiles[i].mined)
 if(i!=null&&w.health>=50)return step('Mine '+(5+lot(i,k).ore)+' ore','mine',{i},why+' · −6 purity, −5 soil')
 }
 if(['seed','food','wood'].includes(r)&&day>=(p.forage||0))return step('Forage for supplies','forage',{},why)
 if(resources.indexOf(r)<e+4){
 let give=['seed','wood','food','water','power','data'].filter(x=>x!==r&&b[x]>=5+(cost[x]||0)).sort((x,y)=>b[y]-b[x])[0]
 if(give)return step('Trade 5 '+give+' for '+Math.max(1,Math.floor(5*quote(p,give)/quote(p,r)))+' '+r,'swap',{r:give,v:r},why)
 }
 if(r==='alloy'&&c.mill&&!b.ore)return need({ore:1})
 if(['tech','alloy','power','sample'].includes(r)&&colonies.length===1){
 let project={tech:'tower',alloy:'mill',power:'sun',sample:'lab'}[r]
 if(!c[project]&&e>=plans[project][1])return construct(project)
 if(['tech','alloy'].includes(r)&&!c.sun)return construct('sun')
 }
 return wait(why+' · Check Economy')
 }
 }
 if(projectCost)return need(projectCost)??null
 function construct(v){
 // Favor connected sites and cluster related uses without moving existing buildings.
 let neighbors={pool:['grove'],bloom:['grove'],trail:['bloom','grove'],den:['grove','trail'],home:['trail','bloom'],lab:['home','bloom'],sun:['pool','lab'],mill:['sun'],tower:['lab','mill'],port:['mill','tower'],relay:['home','tower'],ark:['grove','lab'],cloud:['sun','pool'],nexus:['home','grove']}[v]||[]
 function fit(j){
 let score=0,links=0,nearest=4
 for(let a of own){
 let d=Math.abs(tx(a)-tx(j))+Math.abs(tz(a)-tz(j)),kind=w.tiles[a].kind
 if(d===1&&kind!=='pool')links++
 if(neighbors.includes(kind))nearest=Math.min(nearest,d)
 if((v==='mill'||v==='port')&&['den','home','grove'].includes(kind)&&d<3)score+=(3-d)*5
 }
 return score+nearest*4-(links?9+Math.min(links,3)*2:0)
 }
 let center=own.length?[own.reduce((n,i)=>n+tx(i),0)/own.length,own.reduce((n,i)=>n+tz(i),0)/own.length]:[tx(spawn[p.id]),tz(spawn[p.id])]
 let reach=i=>Math.hypot(tx(i)-center[0],tz(i)-center[1]);let scoreSite=i=>fit(i)+reach(i)*3
 let i=own.filter(i=>w.tiles[i].kind==='plot'&&!w.houses?.[i]&&!w.tiles[i].yard).sort((a,b)=>scoreSite(a)-scoreSite(b))[0]
 let name=plans[v][0],cost=plans[v][2]
 if(Number.isInteger(selected)){
 let t=w.tiles[selected]
 if(t?.id===p.id&&t.kind==='plot'&&!w.houses?.[selected]&&!t.yard)return need(cost)||step('Build '+name,'build',{i:selected,v},costText(cost))
 if(!canEnergize(w,selected,k,p.id)||!directed&&!(selected===spawn[p.id]||canExpand(w,selected,k)))return wait('Select an available dry parcel or your empty plot for '+name)
 let r=['seed','wood','food'].sort((x,y)=>b[y]-b[x])[0],price=Math.ceil(lot(selected,k).cost*({seed:1.25,wood:1,food:.65})[r])
 return need({[r]:price})||step('Claim land · −'+price+' '+r,'buy',{i:selected,r},'For '+name)
 }
 if(i!=null)return need(cost)||step('Build '+name,'build',{i,v},costText(cost))
 let home=own.find(j=>w.tiles[j].kind==='home')??own[0]??spawn[p.id],best=Infinity
 // Keep auto-guide suggestions compact instead of searching the whole world and rewarding distance.
 const nearby=new Set()
 for(let a of own.length?own:[home])for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
   let x=tx(a)+dx,z=tz(a)+dz;if(inBounds(x,z))nearby.add(indexAt(x,z))
 }
 for(let j of nearby){
 if(!validPlot(j))continue
 if(!(j===spawn[p.id]&&!w.tiles[j]&&lot(j,k).h>0||canExpand(w,j,k))||w.marks[j]&&w.marks[j].kind!==v)continue
 let score=scoreSite(j)+Math.hypot(tx(j)-tx(home),tz(j)-tz(home))*3+lot(j,k).cost-(w.marks[j]?4:0)
 if(!own.length&&j===spawn[p.id])score=-100
 if(score<best){best=score;i=j}
 }
 if(i==null)return wait('No free land · repurpose a parcel in Build')
 let r=['seed','wood','food'].sort((x,y)=>b[y]-b[x])[0],price=Math.ceil(lot(i,k).cost*({seed:1.25,wood:1,food:.65})[r])
 return need({[r]:price})||step('Claim land'+' · −'+price+' '+r,'buy',{i,r},'For '+name+(w.marks[i]?' · Yuzu planted it here':''))
 }
 function introduce(v,min=1){
 let [name,hab,deps,n,r]=web[v]
 if(hab&&!Object.values(w.tiles).some(t=>t.kind===hab))return construct(hab)
 for(let d of deps)if(u[d]<3)return introduce(d,3)
 if(missing(w,v))return relief()
 if(u[v]>=1&&u[v]<min)return need({food:2})||step('Reinforce '+name,'nursery',{v},'2 food · rebuild the food chain')
 return need({[r]:n})||step('Introduce '+name,'stock',{v},n+' '+r+' · '+web[v][5])
 }
 if(w.singularity&&!w.singularity.done)return wait('Gravitational collapse · evacuate or observe');
 // Geometric Unity is optional and never replaces the normal civilization agenda.
 if(w.aftermath&&c.land&&!c.grove)return construct('grove')
 if(!c.land)return construct('grove')
 if(e===1&&p.ecoOpening){if(u.fungus<1)return introduce('fungus');if(u.worm<1)return introduce('worm');if(!c.grove)return construct('grove');if(u.oak<1)return introduce('oak');if(!c.bloom)return construct('bloom');if(u.clover<1)return introduce('clover');if(u.rabbit<1)return introduce('rabbit');if(u.deer<1)return introduce('deer');if(!c.pool)return construct('pool');if(u.algae<1)return introduce('algae');}
 if(w.raids[p.id])return step('Defend in Rivalry','tab',{v:'Rivalry'})
 if(e>=2&&!p.genesis&&c.land>=3&&w.soil>=35&&u.oak>=1&&u.rabbit>=1)return step('Generate Creation · conscious life','genesisPrompt',{},'Choose whether to introduce the first inhabitants')
 let goals=milestones(p,w,colonies.length),todo=goals.filter(x=>!x[1]).map(x=>x[0])
 if(frontierDue(p,w,colonies.length))return step('A new frontier','next',{},'Decide the future of your civilization')
 if(!todo.length&&terrestrialPath(p)&&regionalTarget(p))return step('Advance terrestrial development','next',{},'Complete regional research and unlock the next expansion')
 if(!todo.length&&terrestrialPath(p))return step('Living world established','wait',{},'Continue freely developing and restoring your world')
 if(!todo.length)return e===10?step('Living nexus established','done'):step('Advance to era '+(e+1),'next',{},'Spend '+e*3+' data · Earn '+costText(grants[e]))
 if((w.soil<22||w.clean<25)&&p.coins>=4)return relief()
 let v=todo.includes('worlds')?'worlds':todo[0]
 if(v==='ecologyWitness'){let gate=ecologyGate(p,w);if(gate&&!gate.label.startsWith('Observe')){let a=introduce(gate.species,2);return {...a,why:gate.label+' · '+(a.why||'')}}return step('Observe and confirm wildlife','ecologyPrompt',{},gate?.label||'Review wildlife');}
 if(v==='districts'){
 let district=developedDistrict(w,p),target=regionalTarget(p,e),pool=['grove','pool','bloom','trail','den','home','lab','sun','mill','tower'].filter(k=>plans[k][1]<=e)
 let mix={grove:4,pool:3,bloom:4,trail:2,den:1,home:4,lab:2,sun:2,mill:1,tower:1}
 let project=pool.sort((a,b)=>(c[a]||0)/mix[a]-(c[b]||0)/mix[b]||plans[b][1]-plans[a][1])[0]
 const improved=Number.isInteger(selected)?(canImprove(w,p,selected)?selected:null):district.sites.filter(i=>canImprove(w,p,i)).sort((a,b)=>localRating(w.tiles[a])-localRating(w.tiles[b])||Math.hypot(tx(a)-tx(p.focus??spawn[p.id]),tz(a)-tz(p.focus??spawn[p.id]))-Math.hypot(tx(b)-tx(p.focus??spawn[p.id]),tz(b)-tz(p.focus??spawn[p.id])))[0]
 let action
 if(improved!=null){let t=w.tiles[improved],cost=improveCost(t);action=need(cost)||step('Improve '+plans[t.kind][0]+' · '+(localRating(t)+1)+'/6','improve',{i:improved},costText(cost))}
 else action=construct(project)
 return {...action,why:action.why+' · Local development '+district.work+'/'+target[0]}
 }
 if(plans[v])return construct(v)
 if(web[v])return introduce(v)
 if(v==='predator'||v==='residents'&&todo.includes('predator'))return introduce('cat')
 if(v==='residents'){
 if(w.health<45)return relief()
 return need({food:1,water:1})||wait('Moving in · '+p.pop+'/3 residents')
 }
 if(v==='Drive'||v==='worlds'&&!p.parts.includes('Navigator')){
 if(!c.port)return construct('port')
 let part=v==='Drive'?parts.find(x=>!p.parts.includes(x)):'Navigator',task=shipTask(p,part)
 return need(task.cost)||step(task.label,'part',{v:part},costText(task.cost)+' · '+shipCount(p)+'/48 stages')
 }
 if(v==='worlds')return need({power:p.parts.includes('Battery')?3:5,wood:p.parts.includes('Seed bank')?3:8})||step('Launch for colony '+(colonies.length+1),'fly',{},'Reserve power for navigation and wood for settlement')
 if(v==='health')return relief()
 return wait('Research · '+b.data+'/'+e*3+' data · +'+(p.flow?.data||1)+'/day')
}
