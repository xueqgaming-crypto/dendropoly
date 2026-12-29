// Standard browser Gamepad layout. Poll once per rendered frame.
let padSprint=false;
// Select is a persistent render-only toggle, not a camera or game-state action.
let cleanHud=false
function toggleCleanHud(){
 cleanHud=!cleanHud;document.body.classList?.toggle('clean-hud',cleanHud);dirty=true
 document.querySelectorAll('.gamefocus').forEach(el=>el.classList.remove('gamefocus'))
 if(!cleanHud)focusPad()
 return cleanHud
}
function singularityPadChoice(press){
 const dialog=document.getElementById?.('singularityPrompt');if(!dialog)return false
 const choices=[...dialog.querySelectorAll('button')];if(!choices.length)return true
 let index=Number(dialog.dataset.padIndex)||0
 if(press(1)){dialog.remove();return true}
 if(press(12)||press(14)||press(13)||press(15)){
  index=(index+((press(13)||press(15))?1:-1)+choices.length)%choices.length;dialog.dataset.padIndex=String(index);choices[index].focus()
 }else if(press(0)&&!choices[index].disabled)choices[index].click()
 return true
}
let padDown=[],padRepeat=0,padIndex=0,padArea='panel',padActive=false,padCursor=0,padLast=0,padKeys={}
let mapPointer=null,mapPointerX=0,mapPointerY=0,mapPointerMode=true,mapPointerMoved=false,mapHoveredControl=null
function pointerControl(){return document.elementFromPoint(mapPointerX,mapPointerY)?.closest('button,a,select')||null}
function updatePointerHover(){let el=mapPointerMode&&mapPointer&&!mapPointer.hidden?pointerControl():null;if(mapHoveredControl!==el){mapHoveredControl?.classList.remove('gamefocus');mapHoveredControl=el}if(el&&!el.disabled)el.classList.add('gamefocus')}
function hideMapPointer(){if(mapPointer)mapPointer.hidden=true;mapHoveredControl?.classList.remove('gamefocus');mapHoveredControl=null}
function updateMapPointer(x,z,dt){
 if(!mapPointer){
 mapPointer=document.createElement('div');mapPointer.id='controllerPointer';mapPointer.setAttribute('aria-hidden','true')
 mapPointer.style.cssText='position:fixed;z-index:2147483647;width:24px;height:24px;border:2px solid #f4f4cf;border-radius:50%;box-shadow:0 0 0 2px #173c35,0 0 12px #d8f99a;pointer-events:none;transform:translate(-50%,-50%);background:radial-gradient(circle,#e8ffb0 0 2px,transparent 3px);'
 document.body.append(mapPointer);mapPointerX=W*.45;mapPointerY=H*.45
 }
 if(x||z){mapPointerMode=true;mapPointerMoved=true;mapPointerX=clamp(mapPointerX+x*Math.abs(x)*dt*750,12,innerWidth-12);mapPointerY=clamp(mapPointerY+z*Math.abs(z)*dt*750,12,innerHeight-12)}
 mapPointer.hidden=!mapPointerMode;mapPointer.style.left=mapPointerX+'px';mapPointer.style.top=mapPointerY+'px';updatePointerHover()
 if(!wide&&mapPointerMode&&(x||z)&&document.elementFromPoint(mapPointerX,mapPointerY)===canvas){
 let edge=48,dx=mapPointerX<edge?-(edge-mapPointerX)/edge:mapPointerX>W-edge?(mapPointerX-W+edge)/edge:0,dz=mapPointerY<edge?-(edge-mapPointerY)/edge:mapPointerY>H-edge?(mapPointerY-H+edge)/edge:0
 if(dx||dz){cx=clamp(cx+(dx*cos(angle)+dz*sin(angle))*dt*8,MIN,MAX);cz=clamp(cz+(-dx*sin(angle)+dz*cos(angle))*dt*8,MIN,MAX);dirty=true}
 }
}
function clickMapPointer(){
 let el=document.elementFromPoint(mapPointerX,mapPointerY),control=pointerControl()
 if(control){if(control.disabled)return;if(control.tagName==='SELECT'){control.selectedIndex=(control.selectedIndex+1)%control.options.length;control.dispatchEvent(new Event('change',{bubbles:true}))}else control.click();return}
 if(el!==canvas)return
 if(!wide&&!interiorRoom&&typeof singularityClick==='function'&&singularityClick({clientX:mapPointerX,clientY:mapPointerY}))return
 if(wide>0){selectStar({clientX:mapPointerX,clientY:mapPointerY});return}
 if(interiorRoom&&!cabinGlass(mapPointerX,mapPointerY))return
 if(greetAt(mapPointerX,mapPointerY)||interiorRoom)return
 let p=surveyPoint(mapPointerX,mapPointerY);if(p){selectPoint(p);if(tab!=='Terrain')tab='Land';render()}
}
const dead=x=>Math.abs(x||0)<.18?0:x
function focusPad(){
 document.querySelectorAll('.gamefocus').forEach(el=>el.classList.remove('gamefocus'))
 if(!padActive||cleanHud)return
 if(P?.mode==='map'&&mapPointerMode&&mapPointer&&!mapPointer.hidden){updatePointerHover();return mapHoveredControl}
 let group=padArea==='panel'?panel:padArea==='header'?document.querySelector('header'):nav
 let els=[...group.querySelectorAll('button,select,a')]
 if(!els.length)return
 padIndex=(padIndex%els.length+els.length)%els.length
 let el=els[padIndex]
 el.classList.add('gamefocus');el.scrollIntoView({block:'nearest',inline:'nearest'})
 return el
}
// First-person stewardship beams use the existing authoritative world actions.
let stewardshipBeam=null,beamNext=0,beamNotice='',beamNoticeAt=0,beamBursts=[],rumbleAt=0,organismCycle={flora:0,fauna:0}
const beamRhythm={grow:[[100,.24,.42,245],[65,.16,.3,200]],harvest:[[60,.42,.65,140],[45,.28,.48,145],[80,.48,.7,210]],flora:[[55,.12,.35,180],[55,.18,.44,180],[105,.22,.55,350]],fauna:[[125,.38,.55,270],[70,.23,.35,370]]}
let rhythmKind='',rhythmStep=0,cutTarget=-1,cutAt=0
const CUT_MS=1200,DEMOLISH_MS=5000
let demolition=null,queuedDemolition=null
function buildingCut(i,site,now,slot){
 if(site==='tree'){
 slot??=treeSlots(S.w,i,P.k,terrainTiles)[0]
 let R=j=>rand(i*100+P.k*99+j)
 let x=tx(i)+.08+R(10+slot)*.84,z=tz(i)+.08+R(45+slot)*.84
 let ground=surfaceY(x,z,P.k),top=(.59+R(34+slot)*.78)*(.58+.42*groundCover(i,P.k,terrainTiles,S.w?.bareStart?0:1)*(1-.25*strain(S.w,i)))
 return {i,site,slot,k:P.k,x,z,ground,top,at:now,duration:3000,wholeParcel:true}
 }
 let h=S.w.houses?.[i],x=tx(i)+.5,z=tz(i)+.5
 let ground=h?.base??surfaceY(x,z,P.k),top=0
 if(h){for(let cell in h.cells)top=Math.max(top,(Math.floor(cell/144)+1)*BLOCK)}
 else for(let [pts] of lodge(site,true)){
 if(keptFace(S.w.tiles[i],pts))for(let p of pts)top=Math.max(top,p[1])
 }
 return {i,site,k:P.k,x,z,ground,y:ground+top,top,at:now,duration:DEMOLISH_MS}
}
function demolitionField(job,f){
 let limit=job.top+.025-(job.top+.085)*f
 return {...job,f,limit,y:job.ground+Math.max(0,limit)}
}
let cutPending=false,cutAnchor=null,cutGround=0,cutRadius=0,cutParticles=[],lastCutParticle=0,lastCutPaint=0,cutSerial=0
function cutProgress(now){return cutAnchor&&stewardshipBeam?.kind==='harvest'&&now-stewardshipBeam.at<150?clamp((now-cutAt)/(demolition?.duration||CUT_MS),0,1):0}
function cutField(now){
 if(queuedDemolition)return demolitionField(queuedDemolition,clamp((now-queuedDemolition.at)/queuedDemolition.duration,0,1))
 let f=cutProgress(now)
 if(demolition)return demolitionField(demolition,cutPending?1:f)
 return f>0&&cutAnchor&&!cutAnchor.animal?{...cutAnchor,f,ground:cutGround,r:cutRadius}:null}
function clearCut(){demolition=null;if(cutTarget!==-1){dirty=true;cutSerial++}cutTarget=-1;cutAt=0;cutAnchor=null;cutPending=false}
function beginCut(point,now){
 let site=!point.animal&&harvestTarget(point.i)
 demolition=site?buildingCut(point.i,site,now,point.slot):null
 cutSerial++;cutTarget=point.i;cutAt=now;cutAnchor={...point};cutGround=surfaceY(point.x,point.z,P.k);cutRadius=.45;cutPending=false;dirty=true}
function beamRumble(now,impact=false){
 let kind=stewardshipBeam?.kind||rhythmKind||'grow'
 if(kind!==rhythmKind){rhythmKind=kind;rhythmStep=0;rumbleAt=0}
 if(!impact&&now<rumbleAt)return
 let pattern=beamRhythm[kind]||beamRhythm.grow,[duration,strong,weak,interval]=pattern[rhythmStep++%pattern.length]
 if(impact){duration=85;strong=.55;weak=.72;interval=210}
 rumbleAt=now+interval
 try{let raw=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.index===attached?.index)||attached,a=raw?.vibrationActuator||raw?.hapticActuators?.[0];if(!a)return;let result=a.playEffect?a.playEffect('dual-rumble',{startDelay:0,duration,strongMagnitude:strong,weakMagnitude:weak}):a.pulse?.(strong,duration);result?.catch?.(()=>{})}catch{}
}
function stopBeam(){stewardshipBeam=null;rhythmKind='';rhythmStep=0;rumbleAt=0;clearCut()}
function mapBeamPoint(){
 if(wide||!mapPointerMode||!mapPointer||mapPointer.hidden||document.elementFromPoint(mapPointerX,mapPointerY)!==canvas)return null
 let p=surveyPoint(mapPointerX,mapPointerY)
 // Preserve the ray intersection height: projecting this point must return the cursor, not the ground underneath a roof.
 return p?{...p}:null
}
function beamRay(longRange=false,hitTrees=!longRange){
 const eye=pos[1]+bob,dx=sin(yaw)*cos(pitch),dy=sin(pitch),dz=cos(yaw)*cos(pitch)
 const limit=longRange?Math.hypot(MAX-MIN,MAX-MIN):2.1,treeCache=new Map()
 for(let d=.065;d<=limit;d+=longRange&&d>3?.08:.025){
 let x=pos[0]+dx*d,z=pos[2]+dz*d,y=eye+dy*d
 if(!inBounds(x,z))break
 let i=indexAt(x,z),ground=Math.max(0,surfaceY(x,z,P.k)),t=S.w?.tiles[i]
 let center=Math.hypot(x-tx(i)-.5,z-tz(i)-.5)
 let built=t?.yard||t&&t.kind!=='plot'&&t.kind!=='pool'&&t.kind!=='trail'&&t.kind!=='bloom'
 let slot,height=built&&center<.29?(t.yard?(Object.keys(S.w.houses?.[i]?.cells||{}).length ? .5 : 0):.25):0
 if(hitTrees){let R=j=>rand(i*100+P.k*99+j);if(!treeCache.has(i))treeCache.set(i,treeSlots(S.w,i,P.k,terrainTiles));for(let j of treeCache.get(i)){let X=tx(i)+.08+R(10+j)*.84,Z=tz(i)+.08+R(j+45)*.84,Ht=.59+R(j+34)*.78,base=surfaceY(X,Z,P.k);if(y>=base&&y<base+Ht&&Math.hypot(x-X,z-Z)<.09+.13*clamp((y-base)/Ht,0,1)){height=Math.max(height,y-ground+.001);slot=j;break}}}
 if(y<=ground+height&&(longRange||Math.hypot(tx(i)+.5-pos[0],tz(i)+.5-pos[2])<2.55))return {i,x,y:Math.max(y,ground+.015),z,slot}
 }
 return null
}
// Harvest uses the entire local world, starting at the camera rather than
// skipping the near field. Keep other stewardship tools' ray behavior unchanged.
function harvestSurfaceRay(){
 const eye=pos[1]+bob+lift*lift*2.45
 const dx=sin(yaw)*cos(pitch),dy=sin(pitch),dz=cos(yaw)*cos(pitch)
 const limit=Math.hypot(MAX-MIN,MAX-MIN)+Math.abs(eye)+8,cache=new Map()
 function parcel(i){
  if(cache.has(i))return cache.get(i)
  const t=terrainTiles[i],h=S.w.houses?.[i],kind=t?.kind,trees=[],R=j=>rand(i*100+P.k*99+j)
  let bounds=null
  if(!h&&kind&&!['plot','grove','bloom','pool'].includes(kind)){
   const X=tx(i)+.5,Z=tz(i)+.5,Y=surfaceY(X,Z,P.k)
   for(const [face] of lodge(kind,true)){
    if(!keptFace(t,face))continue
    for(const [u,v,w] of face){
     const a=X+u,b=Y+v,c=Z+w
     if(!bounds)bounds=[a,b,c,a,b,c]
     else {bounds[0]=Math.min(bounds[0],a);bounds[1]=Math.min(bounds[1],b);bounds[2]=Math.min(bounds[2],c);bounds[3]=Math.max(bounds[3],a);bounds[4]=Math.max(bounds[4],b);bounds[5]=Math.max(bounds[5],c)}
    }
   }
  }
  const cover=groundCover(i,P.k,terrainTiles,S.w?.bareStart?0:1),stress=strain(S.w,i)
  for(const slot of treeSlots(S.w,i,P.k,terrainTiles)){
   const x=tx(i)+.08+R(10+slot)*.84,z=tz(i)+.08+R(45+slot)*.84,y=surfaceY(x,z,P.k)
   if(y<.025)continue
   const height=(.59+R(slot+34)*.78)*(.58+.42*cover)*(1-.25*stress)*canopyProfile(t,slot,stress,R).factor
   trees.push({x,y,z,height,slot})
  }
  const data={bounds,h,trees};cache.set(i,data);return data
 }
 for(let d=.002;d<=limit;){
  const x=pos[0]+dx*d,y=eye+dy*d,z=pos[2]+dz*d
  if(!inBounds(x,z))break
  const i=indexAt(x,z),q=parcel(i),ground=Math.max(0,surfaceY(x,z,P.k)),b=q.bounds
  if(q.h&&blockAt(q.h,x,y,z)||b&&x>=b[0]&&x<=b[3]&&y>=b[1]&&y<=b[4]&&z>=b[2]&&z<=b[5])return {i,x,y,z,depth:d}
  for(const t of q.trees){
   const f=(y-t.y)/Math.max(.001,t.height)
   if(f>=0&&f<=1&&Math.hypot(x-t.x,z-t.z)<=Math.max(.035,t.height*.25*Math.sin(Math.PI*f)))return {i,x,y,z,slot:t.slot,depth:d}
  }
  if(y<=ground)return {i,x,y:ground+.008,z,depth:d}
  // Fine samples at arm's length and around structures/vegetation; coarser
  // steps only in open terrain, so long-range aiming remains inexpensive.
  d+=d<.35?.008:q.h?.cells||q.bounds||q.trees.length?.02:.065
 }
 return null
}
function beamHint(msg,now){if(msg!==beamNotice||now-beamNoticeAt>2500){beamNotice=msg;beamNoticeAt=now;tell(msg)}}
// The same campaign council drives the map and first-person objective.
let objectiveCache=null,objectiveKey='',objectiveAt=0
function beamObjective(now){
 if(!S?.w||!P)return null
 let key=[P.seq,S.day,P.k,P.era,P.beamReserve,P.beamHarvestEra,P.mode,Math.floor((P.mode==='map'?cx:pos[0])*2),Math.floor((P.mode==='map'?cz:pos[2])*2),P.spaceChoice,P.groundTier,P.groundPromptAt].join(':')
 if(objectiveCache&&objectiveKey===key&&now-objectiveAt<900)return objectiveCache
 objectiveAt=now;objectiveKey=key
 let w=S.w,first=P.k===0&&!counts(w,P.id).land,state={...S,p:first?{...P,mode:'map'}:P}
 let a=unityStep()||recommend({...state,selected:undefined}),reserve=P.beamReserve??3
 let own=Object.keys(w.tiles).map(Number).filter(i=>w.tiles[i].id===P.id||S.crew[w.tiles[i].id]?.shared)
 let origin=P.mode==='map'?[cx,cz]:[pos[0],pos[2]],dist=i=>Math.hypot(tx(i)+.5-origin[0],tz(i)+.5-origin[1])
 let nearest=arr=>arr.sort((a,b)=>dist(a)-dist(b))[0]
 function harvest(reason,resource){
 let sites=[]
 for(let x=Math.floor(origin[0])-5;x<=Math.floor(origin[0])+5;x++)for(let z=Math.floor(origin[1])-5;z<=Math.floor(origin[1])+5;z++){
 if(!inBounds(x,z))continue
 let i=indexAt(x,z),t=w.tiles[i]
 if(t?.id!=null&&!own.includes(i)||salvageSite(w,i,P.id))continue
 let plan=harvestPlan(w,i,P.k)
 if(plan.stress>=4)continue
 if(resource&&!plan.goods[resource])continue
 let score=dist(i)+strain(w,i)*1.8+(t&&t.kind!=='plot'?4:0)-(resource?(plan.goods[resource]||0)*.35:0)
 sites.push({i,score})
 }
 sites.sort((a,b)=>a.score-b.score)
 if(!sites.length&&resource)return harvest(reason)
 return {kind:'harvest',button:'LT',label:resource?'Collect '+resource:'Reclaim materials',detail:reason,i:sites[0]?.i}
 }
 if(!a)return null
 if(['ecologyPrompt','genesisPrompt'].includes(a.op))return objectiveCache={kind:'prompt',button:'RT',label:a.label,detail:a.why,action:a};
 if((['buy','build','improve','part'].includes(a.op)&&!reserve)||(a.op==='next'&&P.beamHarvestEra!==P.era))return objectiveCache=harvest('Supply your next development')
 let resource=(a.why||a.label).match(/Need \d+ (seed|wood|food|ore|water)\b/)?.[1]
 if(resource&&['wait','forage','swap','mine'].includes(a.op)&&!(P.flow?.[resource]>0))return objectiveCache=harvest(a.why||a.label,resource)
 if(['stock','nursery'].includes(a.op)){
 let v=a.opts.v,hab=web[v][1],sites=own.filter(i=>!hab||w.tiles[i].kind===hab)
 let kind=['fungus','oak','clover','algae','worm','bee','flea'].includes(v)?'flora':'fauna'
 return objectiveCache={kind,button:kind==='flora'?'LB':'RB',label:a.label,detail:a.why,i:nearest(sites),action:a}
 }
 if(a.op==='wait'){
 // Keep gathering optional during natural research and population growth.
 return objectiveCache={kind:'wait',button:'',label:a.label,detail:'World developing · explore or harvest while you wait',action:a}
 }
 if(['fly','rescue','settle','return','walk','tab'].includes(a.op))return objectiveCache={kind:'travel',button:'START',label:a.label,detail:'Use the normal travel or map controls',action:a}
 if(a.op==='done')return objectiveCache={kind:'wait',button:'',label:a.label,detail:'Explore your world',action:a}
 return objectiveCache={kind:'grow',button:'RT',label:a.label,detail:a.why,i:a.opts?.i,action:a}
}
// A short RT tap follows the original council agenda. Holding RT remains a directed beam.
let rtPressedAt=null,rtQueue=0,rtPulse=null,rtGuideBusy=false
let rtQueuedAt=0,rtTarget=null;
function aimedDevelopmentPoint(){
 if(!P||!S?.w)return null
 if(P.mode==='surface')return beamRay(true,false)
 if(desktopOwn&&desktopPoint&&document.elementFromPoint(...desktopPoint)===canvas)return surveyPoint(...desktopPoint)
 return mapBeamPoint()
}
// Keep one short-lived tap while a sync or previous action is in flight.
let rtController=false
function queueRT(now,point=aimedDevelopmentPoint(),controller=false){
 rtQueue=1;rtQueuedAt=now;rtTarget=point;rtController=controller
 drainRT(now)
}
function drainRT(now){
 if(rtQueue&&now-rtQueuedAt>750)rtQueue=0;
 if(!rtQueue||busy||rtGuideBusy||now<beamNext||!S?.w||cinema||choosing||travel||menu.open||frontierDialog||wide||buildMode||P.weapon||!['map','surface'].includes(P.mode))return
 let point=rtTarget;rtTarget=null
 const w=S.w
 if(rtController){
  const opening=P.ecoOpening&&!P.ecoRestored&&P.k===0
  if(!validPlot(point?.i)||opening&&!canEnergize(w,point.i,P.k,P.id)){
   const i=opening?spawn[P.id]:selected
   if(validPlot(i)){
    const x=tx(i)+.5,z=tz(i)+.5
    point={i,x,z,y:Math.max(0,surfaceY(x,z,P.k))}
   }
  }
 }
 let target=point?.i
 let state={...S,p:P.k===0&&!counts(w,P.id).land?{...P,mode:'map'}:P}
 let unity=typeof unityStep==='function'?unityStep():null
 if(unity){
  if(!rtController&&unity.op==='unityNode'&&target!==unity.opts.i){rtQueue=0;beamHint('Aim at the next highlighted Unity node',now);return}
  if(typeof advanceUnity==='function'&&advanceUnity()){rtQueue=0;beamNext=now+300;return}
 }
 let a=recommend({...state,selected:validPlot(target)?target:undefined,directed:true})
 // Taps may use the council's nearby site when the last plot is occupied.
 // Direct mouse placement and sustained beams never redirect.
 if(rtController&&validPlot(target)){
  const local=i=>Math.hypot(tx(i)-tx(target),tz(i)-tz(target))<=2.25
  let site=target
  if(a?.op==='wait'&&w.tiles[target]?.id===P.id){
   const next=recommend(state)
   if(['buy','build','improve','mine'].includes(next?.op)&&validPlot(next.opts.i)&&local(next.opts.i)){
    a=next;site=next.opts.i
   }
  }
  if(['stock','nursery'].includes(a?.op)){
   const habitat=i=>w.tiles[i]?.id===P.id&&lifeBeamHabitat(a.opts.v,w.tiles[i])
   if(!habitat(target))site=Object.keys(w.tiles).map(Number).filter(local).find(habitat)??target
  }
  if(site!==target){
   const x=tx(site)+.5,z=tz(site)+.5
   point={i:site,x,z,y:Math.max(0,surfaceY(x,z,P.k))}
   target=site
  }
 }
 rtQueue--
 if(!a||['wait','done'].includes(a.op)){rtQueue=0;beamHint(a?.label||'World growing',now);return}
 if(['ecologyPrompt','genesisPrompt'].includes(a.op)){rtQueue=0;openProgressPrompt(a.op);return}
 if(a.op==='next'&&frontierDue(P,w,S.colonies.length)){rtQueue=0;openSpaceDecision();return}
 if(['fly','rescue','settle','return','walk','tab'].includes(a.op)){rtQueue=0;beamHint(a.label,now);return}
 let opts={...a.opts,guided:true},kind='grow',t=w.tiles[target]
 const isSpatial=['buy','build','improve','mine','stock','nursery','renew','soilStart'].includes(a.op)
 if(isSpatial&&!validPlot(target)){beamHint('Aim at a parcel · '+a.label,now);return}
 if(['buy','build','improve','mine'].includes(a.op)&&opts.i!==target){beamHint('Aim at a suitable parcel · '+a.label,now);return}
 if(['stock','nursery'].includes(a.op)){
  let v=opts.v
  if(!t||!(t.id===P.id||S.crew[t.id]?.shared)||!lifeBeamHabitat(v,t)){beamHint('Aim at suitable habitat · '+a.label,now);return}
  kind=['fungus','worm','oak','clover','bee','algae','flea'].includes(v)?'flora':'fauna'
 }
 opts={...opts,beam:kind,quickGuide:true}
 if(validPlot(target)){let {x,z,y}=point;opts={...opts,i:target,x,z,impact:{x,y,z}};selected=target;dirty=true;watching=null;rtPulse={kind,point:{i:target,x,y,z},at:now}}
 rtGuideBusy=true;beamNext=now+380
 Promise.resolve(send(a.op,opts)).finally(()=>{rtGuideBusy=false})
}
function introduceAtBeam(kind,now){
 if(!S.w||!['surface','map'].includes(P.mode)||wide||buildMode||P.weapon||travel||choosing||menu.open||frontierDialog||lift>.05)return
 let point=P.mode==='map'?mapBeamPoint():beamRay(true,false);stewardshipBeam={kind,point,at:now}
 if(busy||now<beamNext)return
 beamNext=now+500
 if(!point){beamHint('Aim at suitable habitat',now);return}
 let i=point.i,t=S.w.tiles[i]
 if(!t||!(t.id===P.id||S.crew[t.id]?.shared)){beamHint('Aim at owned or shared habitat',now);return}
 let species=kind==='flora'?['fungus','worm','oak','clover','bee','algae','flea']:['rabbit','deer','fish','heron','cat','cougar','bear']
 let local=species.filter(v=>lifeBeamHabitat(v,t))
 let goal=beamObjective(now)
 if(goal?.kind===kind&&goal.action?.opts?.v&&local.includes(goal.action.opts.v)){
 let v=goal.action.opts.v;if(missing(S.w,v)){beamHint(missing(S.w,v),now);return}
 send(goal.action.op,{i,v,x:point.x,z:point.z,beam:kind,impact:{x:point.x,y:point.y,z:point.z}});return
 }
 let eligible=local.filter(v=>(S.w.life[v]||0)<1&&!missing(S.w,v))
 let v=eligible.find(v=>P.bag[web[v][4]]>=web[v][3])
 if(!v){let repeat=local.filter(v=>(S.w.life[v]||0)>=1&&S.w.life[v]<5000&&!missing(S.w,v)&&P.bag[web[v][4]]>=web[v][3]);if(repeat.length)v=repeat[organismCycle[kind]++%repeat.length]}
 if(!v){
 let reinforce=local.find(v=>S.w.life[v]>=1&&S.w.life[v]<3&&!missing(S.w,v)&&P.bag.food>=2)
 if(reinforce){send('nursery',{i,v:reinforce,x:point.x,z:point.z,beam:kind,impact:{x:point.x,y:point.y,z:point.z}});return}
 let next=eligible[0]||local.find(v=>(S.w.life[v]||0)<1)
 beamHint(next?(missing(S.w,next)||'Need '+web[next][3]+' '+web[next][4]+' for '+web[next][0]):'All available '+(kind==='flora'?'foundation':'wildlife')+' species established or at capacity here',now);return
 }
 send('stock',{i,v,x:point.x,z:point.z,beam:kind,impact:{x:point.x,y:point.y,z:point.z}})
}
// Development never moves the camera, cursor or player off the aimed parcel.
function clearExpansionAssist(){}
function claimOffer(i){
 if(!S?.w||!canEnergize(S.w,i,P.k,P.id))return null
 if(!counts(S.w,P.id).land&&P.k!==0)return null
 let cost=lot(i,P.k).cost,prices={wood:1,seed:1.25,food:.65}
 return Object.keys(prices).map(r=>({r,cost:Math.ceil(cost*prices[r])})).filter(a=>P.bag[a.r]>=a.cost).sort((a,b)=>(P.bag[b.r]-b.cost)-(P.bag[a.r]-a.cost))[0]||null
}
// The visible animal under the crosshair/cursor is the actual harvest target.
function animalBeamPoint(ground){
 if(P.mode==='map'&&(!mapPointerMode||!mapPointer||mapPointer.hidden||document.elementFromPoint(mapPointerX,mapPointerY)!==canvas))return null
 let X=P.mode==='map'?mapPointerX:W/2,Y=P.mode==='map'?mapPointerY:H/2
 let hit=null,best=Infinity
 for(let b of beamAnimals){
 let a=b.a;if(!a||!validPlot(indexAt(b.x,b.z))||!a.wild&&(!Number.isInteger(a.ordinal)||a.ordinal>=Math.floor(S.w.life[a.type]||0)))continue
 let key=a.wild?'wild'+a.seed:a.type+':'+a.ordinal,original=b.r/Math.max(.035,animalCutScale(a,performance.now())),centerY=b.Y-(original-b.r)*.45
 let d=Math.min(Math.hypot(X-b.X,Y-b.Y),key===cutAnchor?.animalKey?Math.hypot(X-b.X,Y-centerY):Infinity),radius=Math.max(4,original*.85)
 if(d>radius)continue
 if(P.mode==='surface'&&ground?.depth!=null&&b.depth>ground.depth+Math.max(.08,b.size||0))continue
 let score=P.mode==='surface'?b.depth+Math.min(1,d/radius)*.025:d
 if(score>=best)continue
 hit=b;best=score
 }
 if(!hit)return null
 let a=hit.a,i=indexAt(hit.x,hit.z)
 return {i,x:hit.x,y:hit.y+Math.max(.01,hit.size*.5),z:hit.z,animal:{type:a.type,ordinal:a.ordinal,wildId:a.wild?a.seed:undefined},animalKey:a.wild?'wild'+a.seed:a.type+':'+a.ordinal}
}
function animalCutScale(a,now){
 let key=a.wild?'wild'+a.seed:a.type+':'+a.ordinal
 return 1
}
function operateBeam(kind,now){
 if(kind==='harvest'&&terrainTool==='rematerialize'){
  wallBeam(P.mode==='map'?mapBeamPoint():beamRay(true,false),now);return
 }
 if(kind==='harvest'&&terrainTool==='excavate'){operateTerrainBeam(now);return}
 if(!S.w||!['surface','map'].includes(P.mode)||buildMode||P.weapon||travel||choosing||menu.open||frontierDialog||lift>.05){stopBeam();return}
 let point=P.mode==='map'?mapBeamPoint():kind==='harvest'?harvestSurfaceRay():beamRay(true,false)
 if(kind==='harvest'){
  let target=P.mode==='map'?(mapPointerMode&&mapPointer&&!mapPointer.hidden&&document.elementFromPoint(mapPointerX,mapPointerY)===canvas?termiteHit(mapPointerX,mapPointerY):null):termiteHit(W/2,H/2);
  if(target){fireTermite(target,now);return}
  if(now<combatGrace){clearCut();return}
 }
 if(queuedDemolition)return
 if(kind==='harvest'&&P.mode==='map'&&mapPointerMode&&mapPointer&&!mapPointer.hidden&&document.elementFromPoint(mapPointerX,mapPointerY)===canvas){
 let tree=treeHits.findLast(t=>Math.abs(mapPointerX-t.A)<t.Ht*.24&&mapPointerY<=t.B&&mapPointerY>=t.B-t.Ht)
 if(tree){let y=surfaceY(tree.X,tree.Z,P.k)+(tree.B-mapPointerY)/Math.max(.001,scale()*cos(mapTilt));point={i:tree.i,slot:tree.slot,x:tree.X,y,z:tree.Z}}
 }
 if(kind==='harvest'&&!(demolition&&point?.i===demolition.i))point=animalBeamPoint(point)||point
 stewardshipBeam={kind,point,at:now}
 if(kind==='harvest'){
 if(cutPending)return
 if(!point){clearCut();return}
 if(!cutAnchor||cutAnchor.animalKey!==point.animalKey||!point.animal&&(cutTarget!==point.i||(point.slot!=null&&demolition?.site==='tree'&&demolition.slot!==point.slot)))beginCut(point,now)
 if(point.animal&&!cutPending)cutTarget=point.i
 let t=S.w.tiles[point.i];if(t?.id!=null&&t.id!==P.id&&!S.crew[t.id]?.shared){clearCut();return}
 if(demolition?.site==='tree'&&P.bag.wood>=500+500*Number(P.parts.includes('Cargo'))){
 beamHint('Wood inventory full',now);clearCut();return
 }
 if(!cutPending){cutAnchor={...point};cutGround=surfaceY(point.x,point.z,P.k)}
 if((P.mode==='map'||failedGL)&&now-lastCutPaint>85){lastCutPaint=now;dirty=true}
 if(demolition){
 if(harvestTarget(point.i)!==demolition.site){clearCut();return}
 let front=demolitionField(demolition,cutProgress(now))
 // Keep beam endpoint on the actual aim; the destruction front is independent.
 }
 if(cutPending||now-cutAt<(demolition?.duration||CUT_MS))return
 }else clearCut()
 if(now<beamNext||busy)return
 beamNext=now+(kind==='grow'?520:CUT_MS)
 if(!point){beamHint(P.mode==='map'?'Move the cursor over a land parcel':'Aim at visible land',now);return}
 const i=point.i,t=S.w.tiles[i],reserve=P.beamReserve??3,owned=t&&(t.id===P.id||S.crew[t.id]?.shared)
 if(kind==='harvest'){
 if(t?.id!=null&&!owned){beamHint('Another steward owns this parcel',now);return}
 let plan=harvestPlan(S.w,i,P.k),salvage=salvageSite(S.w,i,P.id)
 if(!point.animal&&plan.stress>=4&&!salvage&&!demolition){clearCut();return}
 let serial=cutSerial,impact={x:cutAnchor.x,y:cutAnchor.y,z:cutAnchor.z};cutPending=true;Promise.resolve(send('harvest',{i,salvage,beam:kind,impact,treeSlot:demolition?.slot,animal:cutAnchor.animal})).finally(()=>{if(cutSerial===serial){clearCut();dirty=true}});return
 }
 let firstHome=P.k===0&&!counts(S.w,P.id).land
 let state={...S,p:firstHome?{...P,mode:'map'}:P}
 // Get the campaign's next milestone independently of the currently aimed parcel.
 let goal=beamObjective(now),a=recommend({...state,selected:undefined})
 if(['ecologyPrompt','genesisPrompt'].includes(a?.op)){openProgressPrompt(a.op);return}
 if(a?.op==='next'&&frontierDue(P,S.w,S.colonies.length)){openSpaceDecision();return}
 // A manually aimed RT is always a land-claim action on eligible open ground.
 if(!t){
 let offer=reserve?claimOffer(i):null
 if(offer){selected=i;dirty=true;watching=null;send('buy',{i,r:offer.r,guided:true,beam:'grow'});return}
 }
 if(owned&&reserve>0&&(t.stripped||(S.w.felled?.[i]||strain(S.w,i)>0)&&['plot','grove','bloom','pool','trail'].includes(t.kind))){
 if(t.stripped?P.bag.wood>=2:P.bag.seed>=1){send('renew',{i,beam:'grow'});return}
 }
 if(goal&&['harvest','flora','fauna'].includes(goal.kind)){beamHint(goal.button+' · '+goal.label,now);return}
 if(!a){beamHint('Aim at an available parcel',now);return}
 let spatial=['buy','build','improve','mine'].includes(a.op)
 if(a.op==='improve'&&owned){let local=recommend({...state,selected:i,directed:true});if(local.op==='improve'&&local.opts.i===i)a=local}
 if(a.op==='buy'||a.op==='build'){
 if(!reserve){beamHint('LT harvest fresh terrain or salvage to refill development',now);return}
 if(!t&&canEnergize(S.w,i,P.k,P.id)){
 let prices={wood:1,seed:1.25,food:.65},offer=Object.keys(prices).map(r=>({r,cost:Math.ceil(lot(i,P.k).cost*prices[r])})).filter(a=>P.bag[a.r]>=a.cost).sort((a,b)=>P.bag[b.r]-b.cost-(P.bag[a.r]-a.cost))[0]
 if(offer){selected=i;dirty=true;watching=null;send('buy',{i,r:offer.r,guided:true,beam:'grow'});return}
 beamHint('LT collect materials to claim land',now);return
 }
 // A previously claimed plot can build the next recommended project even if the council preferred another plot.
 if(owned&&t.kind==='plot'&&!S.w.houses?.[i]&&!t.yard){
 let local=recommend({...state,selected:i,directed:true})
 if(local.op==='build'&&local.opts.i===i){a=local;spatial=true}
 else if(a.op==='buy'){beamHint('Aim at open dry land for the next claim',now);return}
 }
 }
 if(a.op==='mine'&&owned&&!t.mined){a={...a,opts:{...a.opts,i}}}
 if(a.op==='wait'||a.op==='done'||a.op==='tab'){beamHint(a.label+(a.op==='wait'?' · LT gather supplies if needed':''),now);return}
 if(spatial&&a.opts.i!==i){beamHint(a.label+' · aim at the marked parcel',now);return}
 if(['stock','nursery'].includes(a.op)){
 const hab=web[a.opts.v]?.[1]
 if(hab&&t?.kind!==hab){beamHint('Aim at '+(plans[hab]?.[0]||hab)+' to '+a.label.toLowerCase(),now);return}
 }
 if(['part','build','improve'].includes(a.op)&&!reserve){beamHint('LT harvest to refill development',now);return}
 if(a.op==='next'&&P.beamHarvestEra!==P.era){beamHint('LT reclaim material, then RT advance the era',now);return}
 if(['fly','rescue','settle','return','walk'].includes(a.op)){beamHint(a.label+' · use the normal travel controls',now);return}
 selected=i;dirty=true;watching=null
 send(a.op,{...a.opts,i,guided:true,beam:kind})
}
// Server-confirmed materialization: no preview can create resources or permanent geometry.
const FORM_MS=1250
let formation=null,formationPaint=0
function formationField(now){
 if(!formation||formation.k!==P.k)return null
 let f=clamp((now-formation.at)/FORM_MS,0,1)
 if(f>=1){formation=null;dirty=true;return null}
 if((P.mode==='map'||failedGL)&&now-formationPaint>85){formationPaint=now;dirty=true}
 return {...formation,f}
}
function beginFormation(i,op,impact){
 if(!validPlot(i)||!['buy','claim','build','improve','renew','restore'].includes(op))return
 let point=impact?{...impact,i}:stewardshipBeam?.point,x=point?.i===i?point.x:tx(i)+.5,z=point?.i===i?point.z:tz(i)+.5
 formation={i,k:P.k,x,z,y:Math.max(0,surfaceY(x,z,P.k)),ground:Math.max(0,surfaceY(tx(i)+.5,tz(i)+.5,P.k)),op,at:performance.now()}
 beamNext=Math.max(beamNext,formation.at+FORM_MS);dirty=true
}
function drawFormation(g,now){
 let a=formationField(now);if(!a)return
 let f=a.f,edge=.055+.72*f
 g.save();g.lineWidth=1.2;g.strokeStyle='#d6ffb1';g.globalAlpha=.75*Math.sin(Math.PI*f)
 let last=null
 const ringSteps=fxCount(48)
 for(let j=0;j<=ringSteps;j++){let t=j*tau/ringSteps,x=a.x+cos(t)*edge,z=a.z+sin(t)*edge;if(!inBounds(x,z)||indexAt(x,z)!==a.i){last=null;continue}let p=project(x,Math.max(0,surfaceY(x,z,P.k))+.018,z);if(p&&last){g.beginPath();g.moveTo(last[0],last[1]);g.lineTo(p[0],p[1]);g.stroke()}last=p}
 if(!reduce)for(let j=0;j<fxCount(40);j++){
 let u=(now*.001+j*.071)%1,theta=j*2.399,r=(.05+.48*rand(a.i+j*9))*(1-u),x=a.x+cos(theta)*r,z=a.z+sin(theta)*r
 if(!inBounds(x,z)||indexAt(x,z)!==a.i)continue
 let y=Math.max(0,surfaceY(x,z,P.k))+.025+.32*u,p=project(x,y,z);if(!p)continue
 let size=clamp((P.mode==='map'?scale():W*.66/p[2])*.013,1,7)
 g.globalAlpha=Math.sin(Math.PI*u)*Math.sin(Math.PI*f)*.85;g.fillStyle=j%3?'#a9eb91':'#fff2aa';g.save();g.translate(p[0],p[1]);g.rotate(theta+u*2);g.fillRect(-size/2,-size/2,size,size);g.restore()
 }
 g.restore()
}
function beamSuccess(kind,i,species,op,impact){
 if(!validPlot(i))return
 if(kind==='grow'||kind==='flora'&&!names[species])beginFormation(i,kind==='flora'?'renew':op,impact)
 beamRumble(performance.now(),true)
 if(kind==='harvest'&&!reduce){let p=impact&&indexAt(impact.x,impact.z)===i?impact:{x:tx(i)+.5,z:tz(i)+.5,y:Math.max(0,surfaceY(tx(i)+.5,tz(i)+.5,P.k))+.08};emitBurnBits(p,performance.now(),18)}
 if(species&&web[species]&&kind==='flora'){
  const t=S.w.tiles[i];if(t?.seedCover&&!reduce){let plants=seededPlants(i,P.k,t);for(let p of plants.slice(-fxCount(3))){let y=Math.max(0,surfaceY(p.x,p.z,P.k));seedGrowthFX.push({x:p.x,z:p.z,y,k:P.k,at:performance.now(),seed:p.seed})}seedGrowthFX=seedGrowthFX.slice(-fxCount(36))}
 }
 const point=impact&&indexAt(impact.x,impact.z)===i?{...impact,i}:stewardshipBeam?.point
 beamBursts.push({kind,i,k:P.k,x:point?.i===i?point.x:tx(i)+.5,z:point?.i===i?point.z:tz(i)+.5,at:performance.now()})
 if(beamBursts.length>fxCount(20))beamBursts.shift()
}
// One continuous, low-profile sense meter. The strongest signal is the next campaign action.
const senseChannels=[
 ['harvest','LT','HARVEST','#ffc27b'],['grow','RT','BUILD','#9bffaf'],
 ['flora','LB','SEED','#b8ed73'],['fauna','RB','WILDLIFE','#92dfff']
]
let senseLevels=[0,0,0,0],senseLast=0
function balanceSignal(goal){
 let reserve=P.beamReserve??3,w=S.w,life=w?.life||{},b=P.bag||{},kind=goal?.kind
 let scores=[.10+(6-reserve)/6*.24,.10+reserve/6*.23,.12,.12]
 if(!w)return scores
 let available=v=>!missing(w,v)&&(b[web[v][4]]||0)>=web[v][3]&&(life[v]||0)<1
 if(counts(w,P.id).land){
 scores[2]+=.16*Number(['fungus','worm','oak','clover','bee','algae','flea'].some(available))
 scores[3]+=.16*Number(['rabbit','deer','fish','heron','cat','cougar','bear'].some(available))
 }
 // Secondary signals indicate opportunities, not competing mandatory quests.
 if(kind==='wait'||kind==='travel'||!kind)scores=scores.map(x=>x*.58)
 else if(kind==='harvest'||kind==='grow'||kind==='flora'||kind==='fauna'){
 let j=senseChannels.findIndex(c=>c[0]===kind);scores[j]=1
 }
 return scores
}
function drawBalanceSense(g,now){
 let o=beamObjective(now),levels=balanceSignal(o),dt=senseLast?clamp((now-senseLast)/1000,0,.1):.016;senseLast=now
 for(let j=0;j<4;j++)senseLevels[j]+=(levels[j]-senseLevels[j])*(1-Math.exp(-dt*9))
 let width=Math.min(344,W-28),gap=6,cell=(width-gap*3)/4,left=(W-width)/2,yy=H*.84
 if(P.mode==='map')left=Math.max(14,((W>740?W-245:W)-width)/2)
 let xx=left+width/2,main=senseChannels.findIndex(c=>c[0]===o?.kind)
 g.save();g.globalAlpha=1;g.textAlign='center';g.lineWidth=1
 g.fillStyle='#0b211c80';g.beginPath();g.roundRect(left-8,yy-23,width+16,53,12);g.fill()
 for(let j=0;j<4;j++){
 let [kind,button,label,color]=senseChannels[j],x=left+j*(cell+gap),v=senseLevels[j],focus=j===main,pulse=reduce?1:.83+.17*sin(now*.006)
 g.fillStyle='#ecf4dc24';g.beginPath();g.roundRect(x,yy,cell,7,3.5);g.fill()
 if(focus){g.shadowColor=color;g.shadowBlur=reduce?0:12*pulse}
 g.fillStyle=color;g.globalAlpha=focus?pulse:.42;g.beginPath();g.roundRect(x,yy,Math.max(3,cell*v),7,3.5);g.fill();g.shadowBlur=0;g.globalAlpha=1
 g.font=(focus?'bold ':'600 ')+'12px system-ui';g.fillStyle=focus?color:'#a2b3a7';g.fillText(button,x+cell/2,yy-7)
 g.font='9px system-ui';g.fillStyle=focus?'#eff8e5':'#9eafa4';g.fillText(label,x+cell/2,yy+20,cell)
 if(focus){g.strokeStyle=color;g.globalAlpha=.38*pulse;g.beginPath();g.roundRect(x-3,yy-19,cell+6,43,7);g.stroke();g.globalAlpha=1}
 }
 // A tiny in-world glimmer retains aim guidance without a quest box or text.
 if(main>=0&&o?.i!=null&&validPlot(o.i)){
 let x=tx(o.i)+.5,z=tz(o.i)+.5,p=project(x,Math.max(0,surfaceY(x,z,P.k))+.05,z),color=senseChannels[main][3]
 if(p&&p[0]>20&&p[0]<W-20&&p[1]>45&&p[1]<H*.79){
 let r=reduce?5:6+2*sin(now*.004);g.strokeStyle=color;g.globalAlpha=.55;g.beginPath();g.arc(p[0],p[1],r,0,tau);g.stroke()
 }else if(P.mode==='surface'){let a=Math.atan2(x-pos[0],z-pos[2])-yaw,side=Math.sign(sin(a))||1;g.fillStyle=color;g.globalAlpha=.8;g.beginPath();let X=xx+side*(width/2+8);g.moveTo(X+side*5,yy+3);g.lineTo(X-side*2,yy-2);g.lineTo(X-side*2,yy+8);g.fill()}
 }
 g.globalAlpha=1
 if(main<0){g.font='10px system-ui';g.fillStyle='#a9c3b1';g.fillText(o?.kind==='travel'?'START · Explore':'World growing',xx,yy-30)}
 g.restore()
}
// Thermal fragments are transient world-space billboards, not persistent physics objects.
function emitBurnBits(p,now,count=7){
 for(let j=0;j<fxCount(count);j++){
 let a=Math.random()*tau,r=Math.random()*(demolition?.top ? .29:.15),slot=2*j+Math.floor(now/65),type=slot%7===0?'smoke':slot%3===0?'spark':'cinder',v=.08+Math.random()*.38;
 cutParticles.push({x:p.x+cos(a)*r,y:p.y+Math.random()*.07,z:p.z+sin(a)*r,vx:cos(a)*v,vz:sin(a)*v,vy:.18+Math.random()*.55,at:now,life:type==='smoke'?650+Math.random()*450:280+Math.random()*650,type,k:P.k,size:.006+Math.random()*.022,spin:Math.random()*tau});
 }
 if(cutParticles.length>fxCount(144))cutParticles.splice(0,cutParticles.length-fxCount(144))
}
function drawCutDebris(g,now,X,Y,bright,color){
 let f=cutProgress(now),p=demolition?demolitionField(demolition,f):cutAnchor;if(!p)return;
 if(!reduce&&now-lastCutParticle>45){lastCutParticle=now;emitBurnBits(p,now)}
 g.save();g.globalCompositeOperation='screen';
 let projection=project(p.x,p.y,p.z),visual=clamp((P.mode==='map'?scale():W*.66/Math.max(.15,projection?.[2]||1))/85,.35,2.8);
 let radius=(14+f*15)*visual,flare=g.createRadialGradient(X,Y,0,X,Y,radius);
 flare.addColorStop(0,'#ffffff');flare.addColorStop(.12,'#fffacb');flare.addColorStop(.32,'#ffbd48cc');flare.addColorStop(.62,'#f34e1266');flare.addColorStop(1,'#ff330000');
 g.globalAlpha=.9;g.fillStyle=flare;g.fillRect(X-radius,Y-radius,radius*2,radius*2);
 if(!reduce)for(let j=0;j<fxCount(7);j++){
 let a=j*2.399+now*.004,rr=(5+rand(j+Math.floor(now/85))*13)*visual;
 let xx=X+cos(a)*rr,yy=Y+sin(a)*rr*.43;
 g.globalAlpha=.45+.35*rand(j+77);g.strokeStyle=j%2?'#ff952d':'#fff4ba';g.lineWidth=1+rand(j)*1.5;
 g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx+sin(now*.008+j)*5,yy-6*visual,xx+cos(a)*4*visual,yy-(12+rand(j+9)*11)*visual);g.stroke();
 }
 g.globalCompositeOperation='source-over';g.globalAlpha=.72;g.strokeStyle='#ffd794';g.lineWidth=1.3;g.beginPath();g.arc(X,Y,Math.max(5,9*visual),-Math.PI/2,-Math.PI/2+tau*f);g.stroke();g.restore();
 if(!cleanHud&&cutAnchor&&f>0){g.save();let percent=Math.min(100,Math.floor(f*100)),yy=Y-Math.max(24,radius+12);g.font='600 11px system-ui';g.textAlign='center';g.fillStyle='#17130c75';g.fillRect(X-48,yy-15,96,25);g.fillStyle='#fff2d2';g.fillText(percent+'%',X,yy-3);g.fillStyle='#784025';g.fillRect(X-39,yy+2,78,3);g.fillStyle='#ffbc56';g.fillRect(X-39,yy+2,78*f,3);g.restore()}
}
function drawCutParticles(g,now){
 cutParticles=cutParticles.filter(p=>p.k===P.k&&now-p.at<p.life);if(reduce)return;
 g.save();
 for(let p of cutParticles){
 let t=(now-p.at)/1000,u=(now-p.at)/p.life,smoke=p.type==='smoke',spark=p.type==='spark';
 let y=p.y+p.vy*t-(smoke?0:.35)*t*t,q=project(p.x+p.vx*t,y,p.z+p.vz*t);if(!q)continue;
 let r=clamp((P.mode==='map'?scale():W*.66/q[2])*p.size,.65,9),d=Math.max(.35,r*(1-u*.82));
 if(smoke){g.globalCompositeOperation='source-over';g.globalAlpha=.18*Math.sin(Math.PI*u);g.fillStyle='#51443b';g.beginPath();g.ellipse(q[0],q[1],r*(1+u*3),r*(.7+u*2),0,0,tau);g.fill();continue}
 let heat=u<.14?'#fffdf0':u<.32?'#ffe181':u<.55?'#ff9a2f':u<.76?'#e44616':'#4b3029';
 g.globalCompositeOperation=u<.7?'screen':'source-over';g.globalAlpha=Math.min(1,(1-u)*1.4);
 if(spark){let tail=Math.min(.055,t),v=project(p.x+p.vx*(t-tail),p.y+p.vy*(t-tail)-.35*(t-tail)**2,p.z+p.vz*(t-tail));if(v){g.strokeStyle=heat;g.lineWidth=Math.max(.6,d*.72);g.beginPath();g.moveTo(v[0],v[1]);g.lineTo(q[0],q[1]);g.stroke()}}
 else{g.save();g.translate(q[0],q[1]);g.rotate(p.spin+t*6);g.fillStyle=heat;g.beginPath();g.moveTo(-d,-d*.35);g.lineTo(d*.75,-d);g.lineTo(d,d*.45);g.lineTo(-d*.4,d);g.closePath();g.fill();if(u<.48){g.strokeStyle='#fff2b2';g.lineWidth=.7;g.stroke()}g.restore()}
 }
 g.restore()
}
// A compact, turbulent plasma cloud is the emitter, not a second impact site.
let plasmaMotes=[],plasmaNext=0,plasmaOrigin=null
function drawPlasmaCloud(g,now,sx,sy,X,Y,color,bright,kind){
 let a=now*.001,dx=X-sx,dy=Y-sy,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len
 let radius=P.mode==='map'?clamp(scale()*.29,14,23):22
 if(!plasmaOrigin||plasmaOrigin.kind!==kind||Math.hypot(plasmaOrigin.x-sx,plasmaOrigin.y-sy)>100){plasmaMotes=[];plasmaNext=now;plasmaOrigin={x:sx,y:sy,kind}}
 let shiftX=sx-plasmaOrigin.x,shiftY=sy-plasmaOrigin.y
 for(let m of plasmaMotes){m.x+=shiftX;m.y+=shiftY}
 plasmaOrigin={x:sx,y:sy,kind}
 g.save();g.globalCompositeOperation='source-over'
 // Overlapping irregular billows give the emitter a softly shaded cloud silhouette.
 for(let j=0;j<fxCount(12);j++){
 let phase=j*2.399+(reduce?0:a*(.55+j%3*.13)),r=radius*(.35+.2*rand(j+29)),size=radius*(.45+.27*rand(j+81))
 let x=sx+cos(phase)*r,y=sy+sin(phase)*r*.64
 let puff=g.createRadialGradient(x-size*.18,y-size*.24,size*.08,x,y,size)
 puff.addColorStop(0,'#d9e9dfbc');puff.addColorStop(.38,'#6b8e838c');puff.addColorStop(.77,'#263e3b78');puff.addColorStop(1,'transparent')
 g.fillStyle=puff;g.globalAlpha=.88;g.fillRect(x-size,y-size,size*2,size*2)
 }
 g.globalCompositeOperation='screen'
 let core=g.createRadialGradient(sx,sy,0,sx,sy,radius*1.65);core.addColorStop(0,bright);core.addColorStop(.16,color);core.addColorStop(.43,color+'44');core.addColorStop(1,'transparent');g.globalAlpha=.64;g.fillStyle=core;g.fillRect(sx-radius*1.65,sy-radius*1.65,radius*3.3,radius*3.3)
 if(!reduce){
 if(now>=plasmaNext){
 plasmaNext=now+35+Math.random()*125
 for(let j=0,n=fxCount(1+Math.floor(Math.random()*4));j<n;j++){
 let theta=Math.random()*tau,velocity=26+Math.random()*83,life=260+Math.random()*570
 plasmaMotes.push({x:sx+cos(theta)*radius*.46,y:sy+sin(theta)*radius*.46,vx:cos(theta)*velocity+ux*13,vy:sin(theta)*velocity+uy*13,at:now,life,size:1.1+Math.random()*2.8,seed:Math.random()*tau})
 }
 }
 plasmaMotes=plasmaMotes.filter(m=>now-m.at<m.life).slice(-fxCount(48))
 for(let m of plasmaMotes){
 let t=(now-m.at)/1000,f=(now-m.at)/m.life,x=m.x+m.vx*t,y=m.y+m.vy*t+14*t*t
 let tail=Math.min(.075,t),tx=x-m.vx*tail,ty=y-m.vy*tail
 g.globalAlpha=(1-f)*.72;g.strokeStyle=color;g.lineWidth=m.size*2;g.beginPath();g.moveTo(tx,ty);g.lineTo(x,y);g.stroke()
 g.globalAlpha=(1-f)*.95;g.strokeStyle=bright;g.lineWidth=Math.max(.65,m.size*.55);g.beginPath();g.moveTo(tx,ty);g.lineTo(x,y);g.stroke()
 disk(g,x,y,m.size*(1-f*.65),bright)
 }
 // Small, irregular electrical filaments remain near the cloud's surface.
 for(let j=0;j<fxCount(5);j++){let seed=Math.floor(now/(75+j*17))+j*97,theta=rand(seed)*tau;if(rand(seed+17)<.35)continue;g.globalAlpha=.35+rand(seed+71)*.4;g.strokeStyle=j%2?color:bright;g.lineWidth=.8+rand(seed+3)*.75;g.beginPath();for(let k=0;k<5;k++){let q=theta+k*.27,r=radius*(.46+.47*rand(seed+k*13)),x=sx+cos(q)*r,y=sy+sin(q)*r*.8;if(k)g.lineTo(x,y);else g.moveTo(x,y)}g.stroke()}
 }else plasmaMotes=[]
 g.restore()
}
// Traveling plasma waves are presentation only: the endpoints stay fixed to
// the emitter and the real hit location, regardless of the waveform phase.
function beamWavePoint(sx,sy,X,Y,f,now,kind,strand=0,quiet=false){
 const dx=X-sx,dy=Y-sy,len=Math.max(1,Math.hypot(dx,dy)),nx=-dy/len,ny=dx/len
 if(quiet||f<=0||f>=1)return [sx+dx*f,sy+dy*f]
 const style=({grow:[3.4,1],harvest:[2.6,1.35],excavate:[3.1,1.7],flora:[3.8,.85],fauna:[3.5,1.15]})[kind]||[3,1]
 const envelope=Math.min(1,f*10,(1-f)*10),spread=Math.min(style[0],len*.035)
 const lane=strand===0?0:((strand%2?1:-1)*Math.ceil(strand/2))/4
 const phase=now*.008*style[1],u=f*Math.min(24,Math.max(7,len/22))-phase+strand*1.71
 const jitter=(Math.sin(u)*.64+Math.sin(u*2.7+strand)*.36)*Math.min(1.35,spread*.42)
 const off=envelope*(lane*spread+jitter)
 return [sx+dx*f+nx*off,sy+dy*f+ny*off]
}
// Short, asynchronous plasma packets rather than a single continuous ribbon.
function beamStreamSegments(length,now,kind,quiet=false){
 const speed=({grow:.0016,harvest:.0022,excavate:.0028,flora:.0013,fauna:.0019})[kind]||.0018
 const count=quiet?3:Math.max(5,Math.min(13,Math.ceil(length/43)))
 // Preserve the original outer lanes and fragmented look; half the packet
 // budget, rather than halving beam range or changing contact timing.
 const lanes=quiet?[0,2]:[0,1,2,7,8],segments=[]
 for(const lane of lanes){
  const offset=(lane*.61803398875)%1
  const laneCount=lane===lanes.at(-1)?fxCount(count):count
  for(let n=0;n<laneCount;n++){
   const head=((quiet?0:now*speed*(.84+(lane%4)*.085))+(n+((n*11+lane*7)%17)*.026)/laneCount+offset)%1
   const span=Math.min(.085,(.14+((n*7+lane*11)%13)/42)/count)
   const tail=head-span
   if(tail<0)segments.push({lane,a:tail+1,b:1})
   if(head>0)segments.push({lane,a:Math.max(0,tail),b:head})
  }
 }
 return segments
}
// Stray plasma carries visual energy into neighboring ground, never a second
// harvest or excavation action. Keep the particle budget independent of FPS.
let beamScatter=[],beamScatterAt=0,beamScatterWorld=null
function scatterArc(sx,sy,ex,ey,f,bend){
 const dx=ex-sx,dy=ey-sy,len=Math.max(1,Math.hypot(dx,dy)),t=4*f*(1-f)
 return [sx+dx*f-dy/len*bend*t,sy+dy*f+dx/len*bend*t]
}
function scatterTarget(point,random=Math.random){
 if(!validPlot(point.i))return null
 const i=point.i,candidates=[]
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
  if(!dx&&!dz||dx*dx+dz*dz>5)continue
  const x=tx(i)+dx,z=tz(i)+dz
  if(inBounds(x+.5,z+.5))candidates.push([x,z])
 }
 if(!candidates.length)return null
 const [x,z]=candidates[Math.min(candidates.length-1,Math.floor(random()*candidates.length))]
 return {x:x+.18+random()*.64,z:z+.18+random()*.64}
}
function emitBeamScatter(now,b,sx,sy,X,Y,color,bright){
 if(reduce||now<beamScatterAt)return
 beamScatterAt=now+170+Math.random()*350
 if(beamScatter.length>=fxCount(14))return
 const n=Math.random()<.24?2:1
 for(let j=0;j<n&&beamScatter.length<fxCount(14);j++){
  const target=scatterTarget(b.point);if(!target)continue
  const y=Math.max(0,surfaceY(target.x,target.z,P.k))+.012
  const p=project(target.x,y,target.z);if(!p)continue
  const f=.25+Math.random()*.66,origin=beamWavePoint(sx,sy,X,Y,f,now,b.kind,Math.floor(Math.random()*9))
  const d=Math.hypot(p[0]-origin[0],p[1]-origin[1])
  if(d<9||d>Math.max(W,H)*.85)continue
  beamScatter.push({x:target.x,z:target.z,sx:origin[0],sy:origin[1],at:now,flight:110+Math.random()*220,bend:(Math.random()-.5)*Math.min(64,d*.48),color,bright,seed:Math.random()*1000})
 }
}
function drawBeamScatter(g,now){
 if(reduce){beamScatter=[];return}
 beamScatter=beamScatter.filter(a=>now-a.at<a.flight+240)
 if(!beamScatter.length)return
 g.save();g.globalCompositeOperation='screen'
 for(const a of beamScatter){
  const p=project(a.x,Math.max(0,surfaceY(a.x,a.z,P.k))+.012,a.z)
  if(!p)continue
  const [X,Y]=p,f=(now-a.at)/a.flight
  if(f<1){
   const head=Math.max(0,f),tail=Math.max(0,head-.24)
   function trace(){g.beginPath();for(let j=0;j<=5;j++){const q=scatterArc(a.sx,a.sy,X,Y,tail+(head-tail)*j/5,a.bend);if(j)g.lineTo(...q);else g.moveTo(...q)}g.stroke()}
   g.strokeStyle=a.color;g.globalAlpha=.25;g.lineWidth=3.5;trace()
   g.strokeStyle=a.bright;g.globalAlpha=.87;g.lineWidth=.85;trace()
  }else{
   const age=clamp((now-a.at-a.flight)/240,0,1),alpha=1-age
   g.globalAlpha=alpha*.85;disk(g,X,Y,1.5+3*alpha,a.bright)
   g.strokeStyle=a.color;g.globalAlpha=alpha*.55;g.lineWidth=.8;g.beginPath();g.ellipse(X,Y,2+age*12,1+age*5,0,0,tau);g.stroke()
   for(let j=0;j<fxCount(5);j++){
    const angle=j*2.399+a.seed,r=(3+age*15)*(.5+rand(a.seed+j)*.5)
    g.globalAlpha=alpha*.8;g.strokeStyle=j%2?a.color:a.bright;g.lineWidth=.75
    g.beginPath();g.moveTo(X+cos(angle)*r*.6,Y+sin(angle)*r*.4);g.lineTo(X+cos(angle)*r,Y+sin(angle)*r*.65-age*4);g.stroke()
   }
  }
 }
 g.restore()
}
let seedGrowthFX=[]
function drawSeedGrowth(g,now){
 seedGrowthFX=seedGrowthFX.filter(a=>a.k===P.k&&now-a.at<1100)
 if(reduce)return
 g.save();g.lineCap='round'
 for(const a of seedGrowthFX){
  const f=clamp((now-a.at)/800,0,1),fade=1-clamp((now-a.at-650)/450,0,1)
  const p=project(a.x,a.y+.014,a.z),q=project(a.x,a.y+.13*f,a.z);if(!p||!q)continue
  const r=clamp((P.mode==='map'?scale():W*.66/p[2])*.045,2,20)*(.35+.65*f)
  g.globalAlpha=fade*.9;g.strokeStyle='#9fe27d';g.lineWidth=Math.max(1,r*.14);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()
  for(let j=0;j<fxCount(5);j++){const theta=j*2.4+a.seed*6,xx=q[0]+cos(theta)*r,yy=q[1]+sin(theta)*r*.45;g.fillStyle=j%2?'#79ba47':'#d0f59c';g.beginPath();g.moveTo(q[0],q[1]);g.quadraticCurveTo(xx,q[1]-r*.65,xx,yy);g.quadraticCurveTo(q[0],yy+r*.25,q[0],q[1]);g.fill()}
 }
 g.restore()
}
function drawStewardshipBeam(g,now){
 if(!['surface','map'].includes(P.mode)||wide||buildMode||P.weapon||travel||choosing||menu.open||frontierDialog||lift>.05)return
 const worldKey=String(code)+':'+P.k+':'+P.mode
 if(beamScatterWorld!==worldKey){beamScatterWorld=worldKey;beamScatter=[];beamScatterAt=0}
 const pulse=typeof wallPulse!=='undefined'&&wallPulse&&wallPulse.k===P.k&&now-wallPulse.at<350?wallPulse:null
 const b=stewardshipBeam||pulse||(rtPulse&&now-rtPulse.at<450?rtPulse:null),active=b&&now-b.at<(b===rtPulse||b===pulse?450:150)
 g.save();g.lineCap='round';g.lineJoin='round'
 drawCutParticles(g,now)
 drawFormation(g,now)
 if(!cleanHud&&padActive&&stewardshipBeam?.kind!=='harvest')drawBalanceSense(g,now)

 if(!active||!b.point){plasmaMotes=[];plasmaOrigin=null}
 if(active&&b.point){
 let grow=b.kind!=='harvest'&&b.kind!=='excavate',color=({rematerialize:'#83ffeb',excavate:'#65d7ff',grow:'#9bffaf',harvest:'#ffc27b',flora:'#a5ef61',fauna:'#92dfff'})[b.kind],bright=b.kind==='excavate'?'#dbfaff':grow?'#e5ffe0':'#fff0cd'
 let p=b.point?project(b.point.x,b.point.y,b.point.z):null,X=p?.[0]??W/2,Y=p?.[1]??H/2
 if(b.point.swarm){color=P.laserLevel?'#5eeaff':'#ff9a4d';bright='#f4ffff'}
 else if(!grow){X=P.mode==='map'?mapPointerX:W/2;Y=P.mode==='map'?mapPointerY:H/2}
 // In map view the beam descends from an elevated origin; the pointed end is always the surveyed contact.
 let sx=P.mode==='map'?X:W*(grow?.72:.28),sy=P.mode==='map'?Math.max(28,Y-Math.max(85,Math.min(180,scale()*1.4))):H*.88,phase=now*.008
 g.globalCompositeOperation='screen'
 const length=Math.max(1,Math.hypot(X-sx,Y-sy))
 const streams=beamStreamSegments(length,now,b.kind,reduce)
 // Batch the short packets into three strokes; gaps and independent lanes
 // remain visible instead of being filled by an opaque central beam.
 function packetPath(lanes){
  g.beginPath()
  for(const q of streams){
   if(lanes&&!lanes(q.lane))continue
   const steps=reduce?1:Math.max(1,Math.min(5,Math.ceil((q.b-q.a)*length/12)))
   for(let n=0;n<=steps;n++){
    const f=q.a+(q.b-q.a)*n/steps,p=beamWavePoint(sx,sy,X,Y,f,now,b.kind,q.lane,reduce)
    if(n)g.lineTo(...p);else g.moveTo(...p)
   }
  }
 }
 g.strokeStyle=color;g.globalAlpha=.095;g.lineWidth=3.6;packetPath();g.stroke()
 // The current path survives stroke(); reuse its coordinates for the core.
 g.globalAlpha=.58;g.lineWidth=1.3;g.stroke()
 g.strokeStyle=bright;g.globalAlpha=.84;g.lineWidth=.72;packetPath(lane=>lane%3!==2);g.stroke()
 if(!reduce){
  g.globalAlpha=.62
  for(let j=0,n=fxCount(7);j<n;j++){
   const f=(now*.0023+j/n)%1,p=beamWavePoint(sx,sy,X,Y,f,now,b.kind,(j*5)%9)
   disk(g,p[0],p[1],.65+(j%3)*.28,bright)
  }
 }
 emitBeamScatter(now,b,sx,sy,X,Y,color,bright)
 drawPlasmaCloud(g,now,sx,sy,X,Y,color,bright,b.kind)
 if(b.point&&!grow&&b.kind!=='excavate')drawCutDebris(g,now,X,Y,bright,color)
 if(b.kind==='excavate')drawTerrainImpact(g,now,X,Y,b.point)

 if(b.point&&grow){
 g.globalAlpha=.76;g.strokeStyle=color;g.lineWidth=2;g.beginPath();g.arc(X,Y,12+3*sin(phase),phase,phase+4.7);g.stroke();g.beginPath();g.arc(X,Y,19+3*cos(phase),-phase,-phase+3.8);g.stroke();let flare=g.createRadialGradient(X,Y,0,X,Y,24);flare.addColorStop(0,bright);flare.addColorStop(.2,color);flare.addColorStop(1,'transparent');g.fillStyle=flare;g.fillRect(X-24,Y-24,48,48)
 if(!reduce)for(let j=0,n=fxCount(18);j<n;j++){let f=(now*.0014+j/n)%1,flow=grow?1-f:f,px=X+(sx-X)*flow,py=Y+(sy-Y)*flow;g.globalAlpha=(1-flow)*.7+.2;disk(g,px+sin(j*5+phase)*5,py+cos(j*3+phase)*5,1.5+(j%3)*.55,color)}
 }
 }
 drawBeamScatter(g,now)
 drawSeedGrowth(g,now)
 beamBursts=beamBursts.filter(a=>now-a.at<850&&a.k===P.k)
 if(!reduce)for(let a of beamBursts){
 let f=clamp((now-a.at)/850,0,1),color=({grow:'#baff8e',harvest:'#eac18a',flora:'#a5ef61',fauna:'#92dfff'})[a.kind],x=a.x,z=a.z
 g.globalAlpha=(1-f)*.85;g.strokeStyle=color;g.lineWidth=2
 let prev=null,ringSteps=fxCount(40);for(let j=0;j<=ringSteps;j++){let angle=j*tau/ringSteps,r=.07+.55*f,xx=x+cos(angle)*r,zz=z+sin(angle)*r;if(!inBounds(xx,zz)||indexAt(xx,zz)!==a.i){prev=null;continue}let p=project(xx,Math.max(0,surfaceY(xx,zz,P.k))+.018,zz);if(p&&prev){g.beginPath();g.moveTo(prev[0],prev[1]);g.lineTo(p[0],p[1]);g.stroke()}prev=p}
 for(let j=0;j<fxCount(16);j++){let angle=j*2.399,r=.06+f*.35,xx=x+cos(angle)*r,zz=z+sin(angle)*r;if(!inBounds(xx,zz))continue;if(!inBounds(xx,zz)||indexAt(xx,zz)!==a.i)continue;let p=project(xx,Math.max(0,surfaceY(xx,zz,P.k))+.015+sin(f*Math.PI)*(.12+(j%5)*.045),zz);if(p)disk(g,p[0],p[1],clamp(2.2/p[2],1,5)*(1-f),color)}
 }
 g.restore()
}

 // Desktop stewardship shares the controller's targeting, cut timer and guided queue.
 let desktopButton=null,desktopAt=0,desktopLife=null,desktopPoint=null,desktopOwn=false;
 function desktopEligible(){return !!(P&&S?.w&&!cinema&&!choosing&&!travel&&!menu.open&&!fieldGuide.open&&!frontierDialog&&!wide&&!buildMode&&!P.weapon&&lift<=.05&&['map','surface'].includes(P.mode))}
 function desktopAim(e){desktopPoint=[e.clientX,e.clientY]}
 function desktopStop(){desktopButton=null;desktopLife=null;if(desktopOwn){stopBeam();hideMapPointer();desktopOwn=false}}
 function desktopFrame(dt,now){
 if(!desktopEligible()){desktopStop();return false}
 if(!desktopOwn&&!desktopButton&&!desktopLife&&!rtQueue)return false;
 if(!desktopOwn)return false;
 if(P.mode==='map'&&(desktopButton||desktopLife)&&desktopPoint){
 mapPointerMode=true;updateMapPointer(0,0,dt);mapPointerX=desktopPoint[0];mapPointerY=desktopPoint[1];updateMapPointer(0,0,dt)
 }
 if(desktopButton==='harvest')operateBeam('harvest',now)
 else if(desktopLife==='excavate'){operateTerrainBeam(now)}
 else if(desktopLife)introduceAtBeam(desktopLife,now)
 else if(desktopButton==='grow'&&now-desktopAt>=280)operateBeam('grow',now)
 else if(!desktopButton){if(stewardshipBeam)stopBeam();drainRT(now);if(!rtQueue&&!rtGuideBusy&&(!rtPulse||now-rtPulse.at>=450)){desktopOwn=false;hideMapPointer();return false}}
 return true
 }
 document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')desktopAim(e)},true)
 canvas.addEventListener('pointerdown',e=>{
 if(interiorRoom&&e.button===0&&!e.altKey){if(cabinGlass(e.clientX,e.clientY))greetAt(e.clientX,e.clientY);e.preventDefault();e.stopImmediatePropagation();return}
 if(e.button===0&&!e.altKey&&desktopEligible()&&terrainTool==='rematerialize'&&!e.shiftKey){
  const point=P.mode==='map'?surveyPoint(e.clientX,e.clientY):beamRay(true,false)
  wallBeam(point,performance.now())
  if(e.pointerType==='touch'){e.preventDefault();e.stopImmediatePropagation();return}
 }else if(e.pointerType==='touch'&&terrainTool==='excavate'&&desktopEligible()){
  operateTerrainBeam(performance.now(),P.mode==='map'?surveyPoint(e.clientX,e.clientY):beamRay(true,false))
  e.preventDefault();e.stopImmediatePropagation();return
 }else if(lockTermite(e)){e.preventDefault();e.stopImmediatePropagation();return}
 if(e.button===0&&typeof singularityClick==='function'&&singularityClick(e)){e.preventDefault();e.stopImmediatePropagation();return}
 if(e.button===0&&!e.altKey&&!buildMode&&!P?.weapon&&(e.shiftKey||desktopTool==="grow"||e.pointerType==="touch")&&greetAt(document.pointerLockElement?W/2:e.clientX,document.pointerLockElement?H/2:e.clientY)){e.preventDefault();e.stopImmediatePropagation();return}
 if(e.pointerType!=='mouse'||!desktopEligible()||![0,2].includes(e.button)||e.shiftKey||e.altKey)return;
 e.preventDefault();e.stopImmediatePropagation();desktopAim(e);desktopOwn=true;padActive=false;padWalk=false;padKeys={};$('pad').hidden=true;
 desktopMouseButton=e.button;desktopButton=e.button===0?desktopTool:'harvest';desktopAt=performance.now();
 if(P.mode==='surface'&&document.pointerLockElement!==canvas&&canvas.requestPointerLock){try{canvas.requestPointerLock()?.catch(()=>{})}catch{}}
 },true)
 window.addEventListener('pointerup',e=>{
 if(!desktopButton||e.pointerType!=='mouse'||e.button!==desktopMouseButton)return;
 e.preventDefault();e.stopImmediatePropagation();let now=performance.now(),tap=desktopButton==='grow'&&now-desktopAt<280&&desktopEligible();
 let point=tap?aimedDevelopmentPoint():null;desktopButton=null;stopBeam();hideMapPointer();if(tap)queueRT(now,point);
 },true)
 window.addEventListener('keydown',e=>{
 if(!desktopEligible()||!['KeyQ','KeyE','KeyV','Digit1','Digit2','Digit3','Digit4','Numpad4','Numpad1','Numpad2','Numpad3'].includes(e.code)||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;
 e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(/^(Digit|Numpad)[1234]$/.test(e.code)){let n=+e.code.slice(-1);equipTerrainTool(n===1?'develop':n===2?'harvest':n===3?'excavate':'rematerialize');return}if(e.code==='KeyV'){equipTerrainTool(terrainTool==='harvest'?'excavate':'harvest');return}desktopOwn=true;desktopLife=e.code==='KeyQ'?'flora':'fauna';padActive=false;padWalk=false;padKeys={};$('pad').hidden=true;
 },true)
 window.addEventListener('keyup',e=>{if((e.code==='KeyQ'&&desktopLife==='flora')||(e.code==='KeyE'&&desktopLife==='fauna')||(e.code==='KeyV'&&desktopLife==='excavate')){desktopLife=null;stopBeam();hideMapPointer()}},true)
 window.addEventListener('blur',()=>{desktopStop();rtQueue=0})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){desktopStop();rtQueue=0}})
 canvas.addEventListener('pointercancel',desktopStop)

function gamepad(dt,now,device){
 if(!device&&desktopFrame(dt,now))return;
 let pad=device
 if(!device){
 try{
 let pads=Array.from(navigator.getGamepads?.()||[]).filter(t=>t?.connected)
 pad=pads.find(t=>t.buttons.some(b=>b.pressed))||pads.find(t=>t.index===attached?.index)||pads[0]||null
 }catch{padError='Gamepad unavailable in this browser. Open the direct game URL.';pad=null}
 let fresh=pad&&(!attached||attached.id!==pad.id||attached.index!==pad.index)
 connection(pad)
 if(fresh){padDown=normalizedPad(pad).buttons.map(b=>b.pressed||b.value>.55);if(padDown[9]){padActive=true;if(typeof choosing!=='undefined'&&choosing)startView();else startAt=now}return}
 if(pad&&learning>=0){padKeys={};readBinding(pad);return}
 if(pad)pad=normalizedPad(pad)
 }
 if(!pad){
 padSprint=false;
 rtPressedAt=null;rtQueue=0;rtPulse=null;stewardshipBeam=null;clearExpansionAssist();hideMapPointer();
 if(padActive){padActive=false;focusPad();$('pad').hidden=true}
 padDown=[];padKeys={};return
 }
 let buttons=pad.buttons.map(x=>x.pressed||x.value>.55),press=i=>buttons[i]&&!padDown[i]
 let [x=0,z=0,u=0,v=0]=pad.axes.map(dead),map=P.mode==='map'
 if(press(8)&&!choosing){toggleCleanHud();padDown=buttons;return}
 // A paused menu owns input instead of the world behind it.
 if(menu.open){
  padDown=buttons;padKeys={};rtQueue=0;rtTarget=null;stopBeam();hideMapPointer()
  if(fieldGuide.open){if(press(1)||press(9))fieldGuide.close();return}
  if(press(1)||press(9)){escapeMenu();return}
  let items=[...menu.querySelectorAll('button:not(:disabled)')],j=items.indexOf(document.activeElement)
  if(!items.length)return
  if(press(12)||press(14)||press(13)||press(15)){j=(j<0?0:(j+(press(13)||press(15)?1:-1)+items.length)%items.length);items[j].focus()}
  else if(press(0))items[Math.max(0,j)]?.click()
  return
 }
 const chat=document.getElementById?.('fieldChat')
 if(chat){
  if(press(1))chat.remove()
  else if(press(0))(chat.querySelector('[data-op=laserUpgrade]')||chat.querySelector('button')).click()
  padDown=buttons;padKeys={};stopBeam();return
 }
 if(typeof document.getElementById==='function'&&singularityPadChoice(press)){padDown=buttons;padKeys={};stopBeam();return}
 // A targets the actual rendered horizon when aiming in first person, before
 // falling back to the ordinary menu action. A second press confirms the choice.
 if(press(0)&&!map&&!travel&&!choosing&&!menu.open&&!frontierDialog&&typeof singularityAtScreen==='function'&&singularityAtScreen(W/2,H/2)){padDown=buttons;padKeys={};stopBeam();return}
 if(interiorRoom){if(press(1))closeInterior();else if(press(3))recenterInterior();else{updateMapPointer(x,z,dt);if(press(0))clickMapPointer();if(u){angle+=u*dt;dirty=true}}padDown=buttons;stopBeam();return}
 let rtOnly=buttons[7]&&!buttons[6]&&!buttons[4]&&!buttons[5],manual=!!(x||z||u||v||buttons[9]||buttons[10]||buttons[2]);if(!rtOnly||manual)clearExpansionAssist()
 let quickEligible=['surface','map'].includes(P.mode)&&!buildMode&&!P.weapon&&!wide&&!travel&&!choosing&&!menu.open&&!frontierDialog
 if(quickEligible&&rtOnly&&rtPressedAt===null)rtPressedAt=now
 if(!rtOnly&&rtPressedAt!==null){if(quickEligible&&!buttons[6]&&!buttons[4]&&!buttons[5]&&now-rtPressedAt<280)queueRT(now,aimedDevelopmentPoint(),true);rtPressedAt=null}
 if(!quickEligible){rtPressedAt=null;rtQueue=0;rtPulse=null}
 let rtHeld=rtOnly&&rtPressedAt!==null&&now-rtPressedAt>=280
 if(quickEligible&&!rtOnly)drainRT(now)
 if(frontierDialog){if(press(0))frontierDialog.querySelector('#frontierYes')?.click();else if(press(1))frontierDialog.querySelector('#frontierNo')?.click();padDown=buttons;padKeys={};stopBeam();return}
 let moved=buttons.some(Boolean)||x||z||u||v
 if(!padActive&&moved){if(document.pointerLockElement)releasePointer();padActive=true;$('pad').hidden=false;focusPad()}
 if(!padActive)return
 if(moved&&typeof unlockSound==='function')unlockSound();
 if(!map||choosing||travel)hideMapPointer();else updateMapPointer(x,z,dt);
 if(press(9))startAt=now
 if(startAt!=null&&typeof choosing!=='undefined'&&choosing){startAt=null;padDown=buttons;startView();return}
 if(startAt!=null){
 padDown=buttons
 if(buttons[9]&&now-startAt>=660){startAt=null;escapeMenu()}
 else if(!buttons[9]){startAt=null;startView()}
 return
 }
 if(typeof choosing!=='undefined'&&(choosing||travel)){padDown=buttons;return}
 if(P.mode!=='surface'){padWalk=false;padSprint=false}
 if(P.mode==='surface'&&press(1)){
 padWalk=!padWalk
 if(!padWalk)padMenu('Explore')
 padDown=buttons;return
 }
 let lifeShoulders=(P.mode==='surface'||map&&!wide&&!!mapBeamPoint())&&!buildMode&&!P.weapon
 if(padWalk&&!lifeShoulders&&(press(4)||press(5)))padWalk=false
 if(padWalk){
 if(press(12))padMenu('Life')
 if(press(13))padMenu('Land')
 if(press(14)&&S.w)harvestHere()
 if(press(15))trackCat=!trackCat
 if(press(0))padMenu('Explore')
 }else{
 if(!lifeShoulders&&(press(4)||press(5))){
 mapPointerMode=false;hideMapPointer();
 let tabs=[...nav.querySelectorAll('button')],j=tabs.findIndex(a=>a.dataset.v===tab);if(j<0)j=tabs.findIndex(a=>a.dataset.v==='More')
 padIndex=0;padArea='panel';tabs[(j+(press(5)?1:-1)+tabs.length)%tabs.length].click();focusPad()
 }
 let dx=(+!!buttons[15])-(+!!buttons[14]),dy=(+!!buttons[13])-(+!!buttons[12])
 if((dx||dy)&&(now>padRepeat||[12,13,14,15].some(press))){
 mapPointerMode=false;hideMapPointer();padRepeat=now+220
 let el=focusPad()
 if(dx&&el?.tagName==='SELECT'){
 el.selectedIndex=clamp(el.selectedIndex+dx,0,el.options.length-1)
 el.dispatchEvent(new Event('change',{bubbles:true}))
 }else{padIndex+=dy||dx;focusPad()}
 }
 if(press(0)&&map&&mapPointerMode&&mapPointer&&!mapPointer.hidden){clickMapPointer()}else if(press(0)){let el=focusPad();if(el?.tagName==='SELECT'){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change',{bubbles:true}))}else{padIndex=0;el?.click()}focusPad()}
 if(press(1)){tab=map?'Land':'Explore';padIndex=0;padArea='panel';render()}
 }
 if(quickEligible&&press(3)){
  equipTerrainTool(terrainTool==='harvest'?'excavate':'harvest',true)
 }
 if(map){
 if(press(10)){mapPointerMode=!mapPointerMode;if(!mapPointerMode)hideMapPointer();else{mapPointerMoved=true;updateMapPointer(0,0,dt)}}
 let overPanel=mapPointerMode&&mapPointer&&!mapPointer.hidden&&panel.contains(document.elementFromPoint(mapPointerX,mapPointerY))
 if(overPanel&&v){panel.scrollTop+=v*dt*620;updatePointerHover()}
 if(u&&!overPanel){if(wide)orbitYaw+=u*dt*1.8;else angle+=u*dt*1.8;dirty=true}
 if(v&&!overPanel&&buttons[11]){if(wide)orbitTilt=clamp(orbitTilt+v*dt,-Math.PI/2,Math.PI/2);else mapTilt=clamp(mapTilt+v*dt,.22,Math.PI/2);dirty=true}
 if(v&&!overPanel&&!buttons[11]){if(wide>0||zoom<=.501&&v>0){if(!wide)focusWorld=P.k;wide=clamp(wide+v*dt*.72,0,1);dirty=true}else{zoom=clamp(zoom-v*dt,.5,2.5);dirty=true}}
 if(press(2)){tab='Build';padIndex=0;render()}
 if((buttons[6]||rtHeld)&&!wide){if(!mapPointerMode){mapPointerMode=true;updateMapPointer(0,0,dt)}operateBeam(buttons[6]?'harvest':'grow',now);if(stewardshipBeam)beamRumble(now)}else if(lifeShoulders&&(buttons[4]||buttons[5])){introduceAtBeam(buttons[4]?'flora':'fauna',now);if(stewardshipBeam)beamRumble(now)}else stopBeam()
 }else{
 yaw+=u*dt*2.3*sensitivity/.004;pitch=clamp(pitch-v*dt*1.7*sensitivity/.004,-1.566,1.566)
 if(P.mode==='surface'&&!buildMode&&press(10))padSprint=!padSprint;
 padKeys={KeyW:Math.max(0,-z),KeyS:Math.max(0,z),KeyA:Math.max(0,-x),KeyD:Math.max(0,x),ShiftLeft:(P.mode==='surface'?padSprint:buttons[10])||((P.mode!=='surface'||P.weapon)&&buttons[6]),Space:buttons[2]}
 if(typeof buildMode!=='undefined'&&buildMode){
 if(press(7))editBlock(false)
 if(press(6))editBlock(true)
 if(press(11))selectMaterial(chosen+1)
 }else{
 if(P.mode==='surface'&&!P.weapon){if(buttons[6]||rtHeld){operateBeam(buttons[6]?'harvest':'grow',now)}else if(buttons[4]||buttons[5])introduceAtBeam(buttons[4]?'flora':'fauna',now);else stopBeam();if(stewardshipBeam)beamRumble(now)}else if(press(7))attack()
 if(press(11)&&P.mode==="surface"&&!greetAt(W/2,H/2))takeOffer()
 }
 if(press(3)&&P.mode==='surface'&&P.weapon)send('scan')
 if(press(6)&&P.weapon)panel.querySelector('[data-op=track]')?.click()
 }
 const toolHint=terrainTool==='rematerialize'?'LT wall · Y harvest':terrainTool==='excavate'?'LT dig · Y harvest':'LT harvest'
 let hint=map||P.mode==='surface'&&!P.weapon?
  (S.w?.termites?.[P.id]?'Aim at termites · Hold LT':'RT next step · '+toolHint)+(map?' · A select · Start walk':' · L3 sprint · Start map'):
  'LS move · RS look · X jump · RT attack · A select'
 if($('pad').textContent!==hint)$('pad').textContent=hint
 padDown=buttons
}
document.addEventListener('pointerdown',()=>{padSprint=false;hideMapPointer();mapPointerMoved=false;padActive=false;padWalk=false;padKeys={};$('pad').hidden=true;focusPad()})

// Raw mapping is local to the browser and the controller's reported model.
let attached=null,padError='',custom=null,learning=-1,neutral=[],released=false,bindings=[],padWalk=false
const actions=['Confirm / A','Back / B','Jump / X','Harvest ↔ Dematerialize / Y','Previous tab / LB','Next tab / RB','Remove / LT','Place / RT','Select / Toggle HUD','Menu','Left stick press','Right stick press','D-pad up','D-pad down','D-pad left','D-pad right','Left stick right','Left stick down','Right stick right','Right stick down']
function connection(pad){
 if(pad===attached||pad&&attached&&pad.index===attached.index&&pad.id===attached.id)return
 if(attached&&!pad)tell('Controller disconnected • keyboard and mouse active')
 startAt=null;padSprint=false
 if(!pad)$('pad').hidden=true;attached=pad;custom=null;padWalk=false;learning=-1;padDown=[];padKeys={};padActive=false
 if(pad){
 try{custom=JSON.parse(localStorage['layout:'+pad.id]||'null')}catch{}
 $('pad').hidden=false;$('pad').textContent='Press Start to zoom '+(P.mode==='map'?'in':'out')+' · Hold Start to pause'
 tell('Controller connected · Press Start')
 }
 if($('padReady'))$('padReady').textContent=pad?'Controller connected':'Connect a controller and tap Start'
 let status=$('controller')
 status.textContent=pad?'◉ Pad':'○ Pad';status.title=pad?pad.id:'Connect a gamepad and press a button'
 if(tab==='Settings')render()
}
function mappingUI(){
 let text=padError||(!attached?'Connect a USB controller and press any button.':(custom?'Custom layout':attached.mapping==='standard'?'Standard layout ready':'Generic controller · configure layout')+' · '+attached.buttons.length+' buttons')
 return '<small>Controller</small><p>'+text+'</p>'+(attached?(learning<0?btn('Remap controller','remap')+(custom?btn('Reset layout','resetPad'):''):'<b>Input '+(learning+1)+' / 20</b><p>Release controls, then use '+actions[learning]+'.</p>'+btn('Skip this input','skipPad')+btn('Cancel setup','cancelPad')):'')+'<hr>'
}
function configurePad(op){
 if(!attached)return
 if(op==='resetPad'){custom=null;delete localStorage['layout:'+attached.id]}
 if(op==='cancelPad')learning=-1
 if(op==='remap'){learning=0;bindings=[];neutral=Array.from(attached.axes);released=false}
 if(op==='skipPad')nextBinding(null)
 render()
}
function nextBinding(entry){
 bindings.push(entry);learning++;released=false
 if(learning===actions.length){
 custom=bindings;learning=-1
 try{localStorage['layout:'+attached.id]=JSON.stringify(custom)}catch{}
 tell('Controller layout applied')
 }
 render()
}
function readBinding(raw){
 let b=raw.buttons.findIndex(t=>t.pressed||t.value>.6)
 let a=raw.axes.findIndex((v,j)=>Math.abs(v-neutral[j])>.64)
 if(b<0&&a<0){released=true;return}
 if(!released)return
 if(learning<16&&b>=0)nextBinding({b})
 else if(a>=0)nextBinding({a,base:neutral[a],sign:Math.sign(raw.axes[a]-neutral[a])})
}
function normalizedPad(raw){
 if(!custom)return raw
 let values=custom.map(t=>!t?0:t.b!=null?(raw.buttons[t.b]?.value||0):((raw.axes[t.a]??t.base)-t.base)*t.sign)
 return {buttons:values.slice(0,16).map(value=>({value})),axes:values.slice(16).map(v=>clamp(v,-1,1))}
}
function padMenu(name){
 padWalk=false;padArea='panel';padIndex=0
 if(P.mode==='surface'&&name!=='Explore'&&S.w)fieldPanel(name)
 else{tab=name;render()}
}

let startAt=null,travel=null,returnZoom=.89,enterAfterJoin=false
function startView(){
 if(cinema||changingView||travel)return
 padSprint=false
 if(choosing){enterAfterJoin=true;$('begin')?.click();return}
 if(P.mode==='flight'){padMenu('Settings');return}
 if(P.ride!=null)return tell('Pilot controls the view')
 if(!S.w||P.k!==0&&!counts(S.w,P.id).land)return tell('Found a colony to open its map')
 let inward=P.mode==='map'
 if(inward){wide=0;returnZoom=zoom;hideMapPointer()}
 travel={inward,start:performance.now(),level:inward?zoom:lift,x:cx,z:cz,target:walkArgs(selected)}
 padKeys={}
}
function travelFrame(now){
 let t=travel
 if(!t||t.pending)return
 let f=reduce?1:clamp((now-t.start)/(t.second?650:470),0,1),v=f*f*(3-2*f)
 if(P.mode==='map'){
 let x=t.target.x??tx(t.target.i)+.5,z=t.target.z??tz(t.target.i)+.5
 zoom=t.inward?t.level+(3.25-t.level)*v:3.25+(returnZoom-3.25)*v
 cx=t.x+(x-t.x)*v;cz=t.z+(z-t.z)*v;dirty=true
 }else lift=t.inward?1-v:t.level+(1-t.level)*v
 if(f<1)return
 if(t.second){travel=null;return}
 t.pending=true
 send(t.inward?'walk':'return',t.inward?{...t.target,controllerZoom:true}:{controllerZoom:true})
}
function finishTravel(ok){
 if(!travel)return
 if(!ok){travel=null;lift=0;return}
 let inward=P.mode==='surface'
 if(inward){lift=1;padWalk=true}
 else zoom=3.25
 travel={inward,second:true,start:performance.now(),target:{i:selected},x:cx,z:cz}
 tell(inward?'Press Start to zoom out':'Press Start to walk here')
}
function pausePad(){
 let raw=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)
 if(!raw)return
 let b=normalizedPad(raw).buttons.map(t=>t.pressed||t.value>.55)
 if((b[9]&&!padDown[9])||(b[1]&&!padDown[1]))escapeMenu()
 padDown=b
}

// The launch illustration is visible even before the first physical input,
// when browsers may still hide the gamepad from the page.
function controllerPlate(){
 return `<div class="launchGuide">
 <svg viewBox="0 0 260 140" role="img" aria-label="The small Menu button to the right of center is Start. Left stick moves and right stick looks around.">
 <defs>
 <linearGradient id="shell" x2="0" y2="1"><stop stop-color="#fff9df"/><stop offset="1" stop-color="#bfb99e"/></linearGradient>
 <radialGradient id="thumb"><stop stop-color="#416159"/><stop offset=".77" stop-color="#273e38"/><stop offset=".88" stop-color="#496255"/><stop offset="1" stop-color="#112923"/></radialGradient>
 <pattern id="gridPad" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 13V0H13" stroke="#ebe8bc" stroke-opacity=".09" fill="none"/></pattern>
 <g id="stickBase"><circle r="15" fill="#364c42" stroke="#fff9df" stroke-width="1.6"/><circle r="12" fill="#172e2c"/></g>
 <g id="stickCap"><circle r="10.7" fill="url(#thumb)"/><circle r="7" stroke="#a5ba97" stroke-opacity=".44" stroke-width=".6" fill="none"/></g>
 </defs>
 <path fill="url(#gridPad)" d="M0 0H260V140H0z"/>
 <g stroke="#d6c998" fill="none" opacity=".32"><ellipse cx="130" cy="78" rx="113" ry="52"/><path d="M13 78h234M130 31v95" stroke-dasharray="3 4"/></g>
 <g transform="translate(0,2)">
 <path id="padShell" d="M89 34C66 29 55 44 49 67C35 119 43 130 57 125Q64 124 85 97Q97 102 110 93H150Q163 102 175 97Q196 124 203 125C217 130 225 119 211 67C205 44 194 29 171 34Q130 37 89 34Z" fill="#132721" stroke="#101f1c" stroke-width="4"/>
 <use href="#padShell" transform="translate(0,-4)" style="fill:url(#shell)"/>
 <path d="M89 30C66 25 55 40 49 63C35 115 43 126 57 121Q64 120 85 93Q97 98 110 89H150Q163 98 175 93Q196 120 203 121C217 126 225 115 211 63C205 40 194 25 171 30Q130 33 89 30Z" fill="url(#shell)" stroke="#fefbe9"/>
 <g transform="translate(77 56)"><use href="#stickBase"/><use class="driveDemo" href="#stickCap"/></g>
 <g transform="translate(155 78)"><use href="#stickBase"/><use class="lookDemo" href="#stickCap"/></g>
 <path d="M98 65h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#283e36" stroke="#17241e"/>
 <circle cx="130" cy="43" r="8" fill="#274a3b"/><path d="M126 48Q123 39 135 38Q136 46 127 47L133 40Z" fill="#c1d891"/>
 <rect x="103" y="48" width="13" height="8" rx="4" fill="#4c5648"/>
 <g fill="#213831" stroke="#183026">${[[183,40,'#d4a343'],[196,53,'#c3694a'],[183,66,'#8caf64'],[170,53,'#6498a2']].map(([x,y,c])=>'<circle cx="'+x+'" cy="'+y+'" r="6.4"/><circle cx="'+x+'" cy="'+y+'" r="4.8" fill="'+c+'"/>').join('')}</g>
 <g transform="translate(150 52)"><circle class="startEcho" r="8" fill="none" stroke="#fff592" stroke-width="2"/><circle class="pressCap" r="8" fill="#e79734" stroke="#854610"/><path d="M-4 -3h8M-4 0h8M-4 3h8" stroke="#412914" stroke-width="1.5"/></g>
 </g>
 <path d="M150 45V20h16" stroke="#f4c65b" stroke-width="1.6" fill="none"/>
 <rect x="166" y="10" width="56" height="19" rx="5" fill="#ffcf69"/>
 <text x="194" y="23.5" text-anchor="middle" fill="#29352b" font-family="system-ui" font-size="11" font-weight="800" letter-spacing="1">START</text>
 </svg>
 <div>Press <kbd>Start</kbd> to launch</div>
 <span id="padReady">${attached?'Controller connected':'Connect a controller and tap Start'}</span>
 <footer>Left stick · Move　 Right stick · Look</footer>
 </div>`
}

function animalSliceProgress(a,now){let key=a.wild?'wild'+a.seed:a.type+':'+a.ordinal;return cutAnchor?.animalKey===key?(cutPending?1:cutProgress(now)):0}

let terrainTool='harvest',desktopTool='grow',desktopMouseButton=-1,wallPulse=null
function wallBeam(point,now){
 if(!desktopEligible()||interiorRoom||!point||busy||now<beamNext)return
 const t=S.w.tiles[point.i]
 if(t?.id!==P.id)return beamHint('Aim at your own parcel',now)
 if(t.wall>=3)return beamHint('Wall at full strength',now)
 if(!P.matter)return beamHint('Matter reserve empty',now)
 clearCut()
 stewardshipBeam=wallPulse={kind:'rematerialize',point,at:now,k:P.k}
 beamNext=now+650
 send('rematerialize',{i:point.i})
}
function operateTerrainBeam(now,aim){
 if(!S?.w||S.w.singularity&&!S.w.singularity.done||!['surface','map'].includes(P.mode)||wide||buildMode||P.weapon||travel||choosing||menu.open||frontierDialog||lift>.05){stopBeam();return}
 let point=aim||(P.mode==='map'?mapBeamPoint():beamRay(true,false));
 clearCut();stewardshipBeam={kind:'excavate',point,at:now};
 if(!point||busy||now<beamNext)return;
 let t=S.w.tiles[point.i];if(t&&(t.id!=null&&t.id!==P.id&&!S.crew[t.id]?.shared||t.yard||S.w.houses?.[point.i]||!['plot','grove','bloom','trail','pool','den'].includes(t.kind)||(t.excavation||0)>=8)){beamHint('Aim at open terrain',now);return}
 beamNext=now+650;send('excavate',{i:point.i,x:point.x,z:point.z,precise:true});
}
function equipTerrainTool(tool,controller=false){
 if(tool==='rematerialize'&&!P.matter){tell('Matter reserve empty');return}
 terrainTool=tool==='rematerialize'?tool:tool==='excavate'?'excavate':'harvest';if(!controller||desktopTool!=='grow')desktopTool=tool==='develop'?'grow':'harvest';desktopStop();stopBeam();rtQueue=0;beamNext=performance.now()
 if(tool==='rematerialize'){
  tell('Aim at your land · One matter per wall layer')
  render();return
 }
 if(controller){
  tell(terrainTool==='excavate'?'LT · Dematerializer equipped':'LT · Harvest laser equipped')
  render();return
 }
 tell(tool==='develop'?'1 · Development equipped · Click to progress':terrainTool==='excavate'?'3 · Terrain dematerializer equipped · Hold mouse or LT':'2 · Harvest laser equipped · Hold mouse or LT');render()
}

function drawTerrainImpact(g,now,X,Y,p){
 let t=now*.008,r=clamp((P.mode==='map'?scale():W*.66/Math.max(.15,project(p.x,p.y,p.z)?.[2]||1))*.09,5,21);
 g.save();g.globalCompositeOperation='screen';let glow=g.createRadialGradient(X,Y,0,X,Y,r);glow.addColorStop(0,'#f1ffff');glow.addColorStop(.25,'#7fe5ffb0');glow.addColorStop(1,'#2bc4ff00');g.fillStyle=glow;g.fillRect(X-r,Y-r,r*2,r*2);
 if(!reduce){if(now-lastCutParticle>65){lastCutParticle=now;emitBurnBits(p,now,5)}for(let j=0;j<fxCount(9);j++){let a=j*2.4+t,rad=r*(.2+.65*rand(j+Math.floor(t)));g.fillStyle=j%2?'#a6f5ff':'#e4fbff';let xx=X+cos(a)*rad,yy=Y+sin(a)*rad*.5-r*rand(j+12)*.4;g.fillRect(xx,yy,2,2)}}
 g.strokeStyle='#a5edff';g.lineWidth=1.4;g.beginPath();g.ellipse(X,Y,r*.75,r*.35,0,t,t+Math.PI*1.65);g.stroke();g.restore();
}
