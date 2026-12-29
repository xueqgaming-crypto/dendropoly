let lastMoves,lastPopulationDay=-1,lastPopulationLife='',lastPopulationMoves='';
let S,P,lastSavedDay=-1,tab='Land',lifeGroup=-1,showControlDetails=false,keys={},drag,vy=0,busy=false,timer,from='wood',into='ore',sensitivity=.004
// Original ambient woodland score: warm sustained piano chords, soft electric keys and optimistic harmony.
function woodlandScore(){
 const rate=22050,beat=60/92,n=Math.round(rate*beat*96),mix=new Float32Array(n);
 const hz=m=>440*Math.pow(2,(m-69)/12);
 function voice(note,at,len,vol,kind){
  const f=hz(note),dur=len*beat,start=Math.round(at*beat*rate),w=2*Math.PI*f/rate;
  const pad=kind==='pad',bass=kind==='bass';
  // Recursive oscillators avoid expensive per-sample trigonometry on mobile.
  const ratios=pad?[.998,1.002,2]:bass?[1,2,3]:[1,2.001,3.008,4.02];
  const gains=pad?[.46,.46,.08]:bass?[.9,.08,.02]:[.67,.22,.085,.025];
  const decay=pad?[1,1,1]:bass?[Math.exp(-.27/rate),Math.exp(-1.4/rate),Math.exp(-3/rate)]:[Math.exp(-.8/rate),Math.exp(-2.2/rate),Math.exp(-4/rate),Math.exp(-7/rate)];
  const x=ratios.map(()=>0),y=ratios.map(()=>1),cs=ratios.map(q=>Math.cos(w*q)),sn=ratios.map(q=>Math.sin(w*q));
  const amp=gains.slice(),attack=pad?1.2:bass?.12:.035,release=pad?1.8:.65;
  for(let i=0;i<Math.floor(rate*dur);i++){
   const t=i/rate,env=Math.max(0,Math.min(1,t/attack,(dur-t)/release));let v=0;
   for(let k=0;k<x.length;k++){v+=x[k]*amp[k];const xx=x[k]*cs[k]+y[k]*sn[k];y[k]=y[k]*cs[k]-x[k]*sn[k];x[k]=xx;amp[k]*=decay[k]}
   mix[(start+i)%n]+=vol*env*v;
  }
 }
 // Sixteen spacious measures of warm, mostly major harmony.
 // Chord changes carry the music; no separate lead melody or arpeggio.
 const chords=[[48,55,60,64,69],[48,55,60,64,69],[53,60,65,69,72],[53,60,64,69,72],[55,55,62,67,71],[55,57,62,67,71],[48,55,60,64,67],[48,55,62,64,67],[53,57,60,65,69],[53,57,60,64,69],[48,55,60,64,67],[48,55,60,64,69],[50,57,60,65,69],[55,57,62,67,71],[48,55,60,64,69],[48,55,60,64,67]];
 chords.forEach((c,j)=>{
  const b=j*6, accent=j%2===0;
  voice(c[0],b,7.1,.047,'bass');
  c.slice(1).forEach((m,k)=>{
   voice(m,b+k*.035,7.8,.023,'pad');
   voice(m,b+.18+k*.024,5.3,accent?.032:.024,'keys');
   // An occasional soft chord swell adds gentle forward movement.
   if(j%4===2)voice(m,b+3.7+k*.025,3.5,.014,'keys');
  });
 });
 // Diffuse, circular room tails without a conspicuous rhythmic echo.
 const dry=mix.slice(),taps=[[.037,.16],[.071,.12],[.113,.10],[.173,.09],[.241,.075],[.337,.065],[.461,.05],[.619,.035],[.811,.025]];
 for(const [delay,gain] of taps){const d=Math.round(delay*rate);for(let i=0;i<n;i++)mix[i]+=gain*dry[(i+n-d)%n]}
 const ab=new ArrayBuffer(44+n*2),d=new DataView(ab);let str=(p,s)=>{for(let j=0;j<s.length;j++)d.setUint8(p+j,s.charCodeAt(j))};
 str(0,'RIFF');d.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)d.setInt16(44+i*2,Math.round(Math.tanh(mix[i]*1.8)*32767),true);
 return ab
}
const $=x=>document.getElementById(x),panel=$('panel'),nav=$('dock'),music=new Audio()
music.loop=true;music.volume=.38
let soundEnabled=localStorage.getItem('dendropoly-sound')!=='off', rewardAudio;
function soundLabel(){ $('sound').textContent=soundEnabled?'♫ On':'♫ Off' }
// Render the long score once outside the input and painting thread.
let preparingScore=false
function prepareScore(){
 if(preparingScore||music.src)return
 preparingScore=true
 let worker,url
 function finish(buffer){
  worker?.terminate()
  if(url)URL.revokeObjectURL(url)
  preparingScore=false
  music.src=URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}))
  if(soundEnabled&&!menu.open)music.play().catch(()=>{})
 }
 try{
  const script='const wav=('+woodlandScore.toString()+')();postMessage(wav,[wav])'
  url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
  worker=new Worker(url)
  worker.onmessage=e=>finish(e.data)
  worker.onerror=()=>finish(woodlandScore())
 }catch{finish(woodlandScore())}
}
function unlockSound(){
 if(!soundEnabled||menu.open)return;
 if(!music.src)prepareScore()
 else if(music.paused)music.play().catch(()=>{});
 try{startWind();primeTorch()}catch{}
 try{rewardAudio ||= new (window.AudioContext||window.webkitAudioContext)();if(rewardAudio.state==='suspended')rewardAudio.resume().catch(()=>{})}catch{}
}
music.autoplay=soundEnabled;
soundLabel();
if(soundEnabled)prepareScore();
for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,e=>{if(!e.target?.closest?.('#sound'))unlockSound()},{capture:true,passive:true});
$('sound').onclick=()=>{soundEnabled=!soundEnabled;localStorage.setItem('dendropoly-sound',soundEnabled?'on':'off');music.autoplay=soundEnabled;if(soundEnabled)unlockSound();else {music.pause();torch(false)}weather(performance.now(),true);soundLabel()};
// A short, damped impact with a rounded attack. Cache the mono sample
// so repeated laser cycles only allocate a one-shot playback node.
let thunkBuffer
// Reuse short, gently filtered contact sounds. A step ends before the next stride.
const stepSounds=new Map()
function playFootfall(surface,beat){
 const audio=rewardAudio
 if(!soundEnabled||menu.open||document.hidden||audio?.state!=='running')return
 const water=surface==='water',wood=surface==='building'
 if(!stepSounds.has(surface)){
  const rate=audio.sampleRate,sample=audio.createBuffer(1,Math.ceil(rate*.16),rate)
  const out=sample.getChannelData(0)
  let low=0
  for(let j=0;j<out.length;j++){
   const t=j/rate
   low+=(rand(j+155)-.5-low)*(water?.46:.18)
   const tap=sin(tau*t*(wood?154:92))*Math.exp(-48*t)
   const rustle=low*Math.exp(-(water?23:34)*t)
   out[j]=(1-Math.exp(-520*t))*(.022*tap+(wood?.04:.12)*rustle)
  }
  stepSounds.set(surface,sample)
 }
 const step=audio.createBufferSource()
 step.buffer=stepSounds.get(surface)
 step.playbackRate.value=.94+.12*rand(beat)
 step.connect(audio.destination)
 step.onended=()=>step.disconnect()
 step.start()
}
function harvestThunk(a){
 if(!thunkBuffer){
 const rate=a.sampleRate
 thunkBuffer=a.createBuffer(1,Math.ceil(rate*.21),rate)
 const samples=thunkBuffer.getChannelData(0)
 let grain=0
 for(let j=0;j<samples.length;j++){
 const t=j/rate,attack=1-Math.exp(-t*850)
 grain+= (1-Math.exp(-6200/rate))*(Math.random()*2-1-grain)
 const body=.081*Math.exp(-32*t)*sin(tau*(103*t+.94*(1-Math.exp(-90*t))))
 const knock=.037*Math.exp(-58*t)*sin(tau*263*t)+.019*Math.exp(-83*t)*sin(tau*469*t)
 samples[j]=attack*(body+knock+.066*grain*Math.exp(-105*t))
 }
 }
 const hit=a.createBufferSource()
 hit.buffer=thunkBuffer
 hit.connect(a.destination)
 hit.onended=()=>hit.disconnect()
 hit.start()
}
function rewardEffect(claim,i,gains,laser=false){
 try{
 const a=rewardAudio;
 if(laser){
 if(soundEnabled&&!menu.open&&!document.hidden&&a?.state==='running')harvestThunk(a)
 }else if((claim||!torchVoice)&&soundEnabled&&a?.state==='running'){
 const notes=claim?[523.25,659.25,783.99,1046.5]:[185,280,420];
 notes.forEach((f,j)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+j*(claim?.065:.035);o.type=claim?'sine':'triangle';o.frequency.setValueAtTime(f,t);if(!claim)o.frequency.exponentialRampToValueAtTime(f*.65,t+.09);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.055,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+(claim?.28:.12));o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+(claim?.3:.14))});
 }
 if(reduce)return;
 const rect=canvas.getBoundingClientRect(), entry=P.mode==='map'&&Array.isArray(hit)?hit.find(h=>h[0]===i):null;
 let x=rect.left+rect.width*.5,y=rect.top+rect.height*.5;
 if(entry&&Array.isArray(entry[1])&&entry[1].every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]))){const pts=entry[1];x=rect.left+pts.reduce((v,p)=>v+p[0],0)/pts.length*rect.width/canvas.width;y=rect.top+pts.reduce((v,p)=>v+p[1],0)/pts.length*rect.height/canvas.height}
 const root=document.createElement('div');root.style.cssText='position:fixed;pointer-events:none;z-index:9999;left:'+x+'px;top:'+y+'px';document.body.append(root);
 const color=claim?'#e9ff9a':'#e4bd78';
 const ring=document.createElement('div');ring.style.cssText='position:absolute;width:64px;height:32px;left:-32px;top:-16px;border:2px solid '+color+';border-radius:50%;box-shadow:0 0 12px '+color;root.append(ring);ring.animate([{transform:'scale(.3)',opacity:1},{transform:'scale(2.4)',opacity:0}],{duration:claim?650:350,easing:'ease-out',fill:'forwards'});
 for(let j=0;j<(claim?16:9);j++){const p=document.createElement('i'),angle=j*2.399; p.style.cssText='position:absolute;width:5px;height:5px;background:'+color+';border-radius:'+(claim?'50%':'1px')+';box-shadow:0 0 5px '+color;root.append(p);p.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+Math.cos(angle)*55+'px,'+(Math.sin(angle)*24-38)+'px) scale(.2)',opacity:0}],{duration:claim?650:420,fill:'forwards',easing:'ease-out'})}
 const label=document.createElement('div');label.textContent=claim?'✦ Land claimed':gains||'Harvested';label.style.cssText='position:absolute;white-space:nowrap;transform:translateX(-50%);font:bold 15px system-ui;color:'+color+';text-shadow:0 2px 5px #000';root.append(label);label.animate([{transform:'translate(-50%,-12px)',opacity:1},{transform:'translate(-50%,-65px)',opacity:0}],{duration:850,fill:'forwards'});setTimeout(()=>root.remove(),900);
 }catch{}
}
const params=new URLSearchParams(location.search)
let code=params.get('world')||(!params.has('new')&&localStorage.recent)||''
function tell(x){$('feed').textContent=x;clearTimeout(timer);timer=setTimeout(()=>$('feed').textContent='',3300)}
function focusLot(){walkPoint=null;selected=P.mode==='map'&&validPlot(P.focus)?P.focus:spawn[P.id];cx=tx(selected)+.5;cz=tz(selected)+.5;dirty=true}
let frontierDialog=null
function spaceReady(){return P&&S?.w&&P.era===5&&!P.launched&&!milestones(P,S.w,S.colonies.length).some(g=>!g[1])}
function spaceInvitationDue(){return P&&S?.w&&(!S.w.singularity||S.w.singularity.done)&&frontierDue(P,S.w,S.colonies.length)}
function openSpaceDecision(){
 if(frontierDialog)return
 if(document.pointerLockElement)releasePointer();keys={};padKeys={};stewardshipBeam=null;guideQueued=0
 let d=document.createElement('dialog');frontierDialog=d
 d.style.cssText='max-width:min(440px,90vw);border:1px solid #a5be96;border-radius:18px;padding:28px;background:#17352d;color:#f5f4db;box-shadow:0 18px 90px #0008;font:15px/1.6 system-ui'
 d.innerHTML='<small style="letter-spacing:.18em;color:#bfdb9f">A NEW FRONTIER</small><h1 style="font-size:25px;line-height:1.2">Push the boundaries of technology?</h1><p>Your civilization has grown from a living valley into a regional network. Your researchers believe it is possible to reach beyond this world.</p><p>Would you like to pursue space exploration, or keep expanding your homeworld? Staying unlocks further regional development. You can reconsider later.</p><div style="display:grid;gap:10px"><button id="frontierYes" autofocus> A · Pursue space exploration</button><button id="frontierNo"> B · Stay on this world</button></div>'
 function choose(v){if(frontierDialog!==d)return;frontierDialog=null;d.close();d.remove();send('spaceChoice',{v}).then(()=>{if(v==='accepted'&&P.spaceChoice==='accepted'&&P.era===5&&spaceReady())send('next');else if(v==='later')tell('Terrestrial development continues · more regions and research await')})}
 d.querySelector('#frontierYes').addEventListener('click',()=>choose('accepted'));d.querySelector('#frontierNo').addEventListener('click',()=>choose('later'));d.addEventListener('cancel',e=>{e.preventDefault();choose('later')})
 document.body.append(d);d.showModal()
}
async function send(op='sync',opts={}){
 if((op==='next'&&spaceInvitationDue()||op==='fly'&&P&&!P.launched)&&P?.spaceChoice!=='accepted'){openSpaceDecision();return}

 if(S?.w?.singularity?.choice==='rebirth'&&!['sync','completeRebirth','join'].includes(op))return;
 if(cinema||choosing||menu.open&&!['pause','resume'].includes(op)){
 if(opts.controllerZoom)finishTravel(false)
 if(opts.wheel)changingView=false
 return
 }
 if(op==='pause'&&!menu.open||op==='resume'&&menu.open)return
 if(busy){if(opts.wheel)changingView=false;if(opts.controllerZoom)finishTravel(false);return false}
 busy=true
 let requestStart=performance.now();
 try{
 const snapshot=op==='sync'&&S?.w?S.snapshot:undefined
 let res=await fetch('/play',{method:'POST',signal:AbortSignal.timeout(10000),body:JSON.stringify({op,code,snapshot,open:params.has('open'),key:localStorage['d-'+code],seq:P?.seq,...opts})})
 let data=await res.json()
 if(!data.p)throw Error(data.error)
 const reused=!data.w&&snapshot&&data.snapshot===snapshot
 if(reused)data.w=S.w
 let firstDay=op==='join'&&!code&&data.day===1
 if(op==='join'){
 valleySeed=data.seed||0
 if(localStorage.recent&&localStorage.recent!==data.code)localStorage.previous=localStorage.recent
 code=data.code;localStorage.recent=code;localStorage['d-'+code]=data.p.key
 history.replaceState(null,'','?world='+code)
 }
 let reborn=(data.p.rebirths||0)>(P?.rebirths||0);if(reborn)valleySeed=data.seed||0;
 let changed=reborn||P?.mode!==data.p.mode||P?.k!==data.p.k,refresh=changed||S?.day!==data.day||!['move','sync'].includes(op)||JSON.stringify(S?.crew?.map(q=>[q.id,q.k,q.mode,q.shared,q.online]))!==JSON.stringify(data.crew?.map(q=>[q.id,q.k,q.mode,q.shared,q.online]))
 if(data.w?.termites?.[data.p.id]&&!S?.w?.termites?.[data.p.id])tell('Termite invasion! Use LT or aim and press G.');
 if(data.w?.raids?.[data.p.id]&&!S?.w?.raids?.[data.p.id])tell('Raid incoming! Open Rivalry to defend.')
 if(!reused&&JSON.stringify(S?.w?.houses)!==JSON.stringify(data.w?.houses)){houseRevision++;dirty=true;refresh=true}
 seasonUpdate(data)
 let landChanged=false
 if(!reused){
 landChanged=JSON.stringify(S?.w?.erased)!==JSON.stringify(data.w?.erased)||JSON.stringify(S?.w?.felled)!==JSON.stringify(data.w?.felled)||JSON.stringify(S?.w?.picked)!==JSON.stringify(data.w?.picked)||JSON.stringify(S?.w?.windfall)!==JSON.stringify(data.w?.windfall)||JSON.stringify(S?.w?.tiles)!==JSON.stringify(data.w?.tiles)
 if(reborn||landChanged||JSON.stringify(S?.w?.wildGrowth)!==JSON.stringify(data.w?.wildGrowth)||succession(S?.w)!==succession(data.w)||JSON.stringify(S?.w?.marks)!==JSON.stringify(data.w?.marks)){
 dirty=true;worldRevision++;terrainTiles={...data.w?.wildGrowth,...data.w?.marks,...data.w?.tiles}
 }
 if(JSON.stringify(S?.w?.miso)!==JSON.stringify(data.w?.miso))refresh=true
 if(S?.w?.miso&&P?.k===data.p.k&&data.w?.miso?.count>S.w.miso.count){let h=data.w.miso.history[0];tell('✦ Yuzu created '+gifts[h.effect]+' · '+sector(h.i))}
 if(landChanged||JSON.stringify(S?.w?.life)!==JSON.stringify(data.w?.life))refresh=true
 }
 let before=S?.now
 if(P&&terrestrialTier(data.p)>terrestrialTier(P))tell('✦ Terrestrial milestone '+terrestrialTier(data.p)+' · Regional development supplies awarded');
 if(P&&P.era<data.p.era)tell(data.p.era===6?'✦ Discovery · Rocket engineering! Open Orbit to plan your first ship.':'✦ '+eras[data.p.era-1]+' · Awarded '+costText(grants[P.era]))
 const rewardClaim=['claim','buy'].includes(op),rewardHarvest=['harvest','gather','forage','mine'].includes(op);
 const rewardGains=rewardHarvest&&P?Object.keys(data.p.bag||{}).map(k=>[k,(data.p.bag[k]||0)-(P.bag[k]||0)]).filter(a=>a[1]>0).map(a=>'+'+a[1]+' '+a[0]).join(' · '):'';
 const laser=op==='harvest'&&opts.beam==='harvest'
 const completed=(data.p.harvest?.n||0)>(P?.harvest?.n||0)
 if(!S?.w?.singularity&&data.w?.singularity)tell('Gravitational instability detected');
 let collapsing=data.w?.singularity?.choice==='tundra'&&!data.w.singularity.done
 let forming=data.w?.singularity?.automatic&&!data.w.singularity.done&&!S?.w?.singularity
 if(collapsing||forming){
  desktopStop();stopBeam();rtQueue=guideQueued=0
  for(let id of ['progressPrompt','terrainOffer','fieldChat','interiorOffer'])$(id)?.remove()
  if(frontierDialog){frontierDialog.close();frontierDialog.remove();frontierDialog=null}
 }
 if(!S?.w?.aftermath&&data.w?.aftermath){desktopTool='grow';terrainTool='harvest';refresh=true;dirty=true;worldRevision++;tell('Age of Ash and Ice · Rebuild from the remains')}
 let newlyCleared=op==='harvest'&&!data.error&&data.w?.erased?.[opts.i]&&!S?.w?.erased?.[opts.i];
 if(JSON.stringify(S?.w?.unity)!==JSON.stringify(data.w?.unity)||!!S?.w?.singularity!==!!data.w?.singularity)refresh=true
 S=data;P=data.p
 if(op==='unityCancel'&&!data.error){setUnityCollapsed(true);tell('Blueprint abandoned · Available in Build')}
 if(op==='unityStart'&&!data.error){setUnityCollapsed(false);panel.scrollTop=0}
 if(op==='unityNode'&&!data.error){
  selected=opts.i;dirty=true;panel.scrollTop=0
  beginFormation(opts.i,'build')
  tell('Geometric Unity · '+data.w.unity.nodes.length+'/13')
 }
 if(['unityNode','unityStart','unityCancel'].includes(op)&&data.error){
  const reasons=['No suitable site for the blueprint','Site belongs to another steward','Site obstructed','State refreshed']
  unityNotice={key:unityKey(),message:reasons.includes(data.error)?data.error:'Project changed. Review the current node and supplies.'}
 }
 if(newlyCleared&&data.w.tiles?.[opts.i]?.id===P.id)offerTerrainTool(opts.i);
 if(reborn){zoom=.89;wide=lift=0;stopBeam();tell('A new world · Cycle '+P.rebirths)}
 updateCompressionWarning();updateSingularityPrompt()
 if(!data.error&&opts.beam)beamSuccess(opts.beam,opts.i,opts.v,op,opts.impact)
 if(!data.error&&(rewardClaim||rewardHarvest)&&(!laser||completed))rewardEffect(rewardClaim,opts.i,rewardGains,laser)
 if(op==='join'||S.day!==lastSavedDay||op==='pause'||op==='resume'){rememberWorld(data,op==='join');lastSavedDay=S.day}
 if(menu.open&&menuPage==='home'&&op==='pause')paintMenu()
 if(op==='join'&&params.has('wildlife'))requestAnimationFrame(openFieldGuide)
 let skew=data.now-Date.now()+Math.min(1000,(performance.now()-requestStart)/2)
 offset=before?offset+.12*(skew-offset):skew
 if(JSON.stringify([S.w?.moves,S.w?.migration])!==lastMoves){lastMoves=JSON.stringify([S.w?.moves,S.w?.migration]);refresh=true}
 if(refresh&&(landChanged||changed||S.day!==lastPopulationDay||JSON.stringify(data.w?.life)!==lastPopulationLife||JSON.stringify(data.w?.moves)!==lastPopulationMoves)){populate();lastPopulationDay=S.day;lastPopulationLife=JSON.stringify(data.w?.life);lastPopulationMoves=JSON.stringify(data.w?.moves)}
 if(op==='relocate'&&!data.error)tell(names[opts.v]+' moved to '+sector(opts.i))
 $('live').textContent='● Live'
 if(['claim','buy'].includes(op)&&!data.error&&validPlot(opts.i))selected=opts.i
 if(op==='claim'&&!data.error)tell('Claimed '+sector(opts.i)+' • '+regions[biome(opts.i,P.k)][0])
 if(op==='feed'&&!data.error){watching=null;tell('♥ Yuzu ate '+(names[opts.v]||web[opts.v]?.[0])+' • +1 blessing strength')}
 if(op==='earth'&&!data.error)tell('Terrain saved • '+opts.v)
 if(op==='defend'&&!data.error){pos=P.pos.slice();yaw=pitch=0;tab='Rivalry'}
 if(data.error){if(op==='walk')releasePointer();tell(data.error)}
 if(changed||P.ride!=null||op==='auto'||data.error||Math.hypot(...pos.map((v,j)=>v-P.pos[j]))>12)pos=P.pos.slice()
 if(changed){wide=lift=desiredLift=0;padWalk=false;padIndex=0;resetFeet();buildMode=false;keys={};yaw=0;pitch=0;vy=0;focusLot();tab=P.mode==='map'?'Land':'Explore';document.body.className=P.mode==='map'?'':'fp';document.body.classList.toggle('clean-hud',cleanHud);music.playbackRate=1;if(op!=='walk'||P.mode!=='surface')releasePointer()}

 document.body.classList.toggle('collapsing',!!collapsing)
 if(forming&&S.w.singularity.owner===P.id&&op==='excavate'){
  focusBlackHole()
  tell('Black hole formed · Watch the valley collapse')
 }
 if(changed&&opts.wheel){
 zoom=3.0;lift=P.mode==='surface'?.22:0;desiredLift=0;wheelLockUntil=performance.now()+650
 if(P.mode==="surface"){yaw=angle+Math.PI;pitch=-.085}
 for(let el of [canvas,cache,valley])if(!reduce)el.animate([{scale:P.mode==='surface'?'.93':'1.12',opacity:.65},{scale:'1',opacity:1}],{duration:320,easing:'ease-out'})
 }
 if(changed&&op==='walk'&&validPlot(opts.i)){
 let l=lot(opts.i,P.k)
 if(stations.includes(terrainTiles[opts.i]?.kind)&&terrainTiles[opts.i].kind!=='trail'){
 yaw=Math.atan2(l.x-pos[0],l.z-pos[2]);pitch=.23
 }else if(!S.w.houses?.[opts.i]){yaw=angle+Math.PI;pitch=-.065}
 }
 if(changed&&P.mode==='surface'&&pos[1]===0)pos[1]=Math.max(0,surfaceY(pos[0],pos[2],P.k))+EYE
 if(!data.error&&op==='homestead'){buildMode=true;tab='Explore';pos=P.pos.slice();resetFeet();yaw=0;pitch=-.37;updateBelt()}
 if(changed&&P.mode==='surface'){selected=indexAt(pos[0],pos[2]);if(S.w?.miso)trackCat=true}
 if(!data.error&&op==='stock'&&P.mode==='surface'&&!opts.beam){
 if(names[opts.v])findResident(opts.v);else tell(web[opts.v][0]+' established')
 }
 if(!data.error&&op==='cabin'){pitch=.16;tell('Cottage built • walk through the center door')}
 if(!data.error&&op==='defend')tab='Rivalry'
 if(!opts.guided&&!data.error&&op==='buy'){tab='Build';padIndex=0}
 if(op==='scan'&&!data.error)tell(planet(P.k).species+' catalogued • +5 data')
 if(buildMode&&refresh)updateBelt()
 if(refresh)render()
 if(!collapsing&&spaceInvitationDue()&&!unityStep()&&!frontierDialog&&!menu.open&&!cinema&&!choosing)openSpaceDecision()
 if(firstDay){welcomeMiso();if(enterAfterJoin){enterAfterJoin=false;requestAnimationFrame(startView)}}
 if(opts.controllerZoom)finishTravel(changed&&!data.error)
 }catch(e){if(opts.controllerZoom)finishTravel(false);if(op==='walk')releasePointer();$('live').textContent='Reconnecting';tell(e.message);if(!P)panel.innerHTML='<h1>World unavailable</h1><p id="error"></p><a href="?new">Start a new world</a>';if($('error'))$('error').textContent=e.message}
 finally{busy=false;flushUnity();if(pendingInterior){let target=pendingInterior;pendingInterior=null;if(P?.k===target.k&&performance.now()-target.at<10000)queueMicrotask(()=>openInterior(target.i));}if(opts.wheel){changingView=false;desiredLift=0;wheelLockUntil=performance.now()+450;}drainHarvest()}
}
function btn(label,op,v='',cls=''){return '<button class="'+cls+'" data-op="'+op+'" data-v="'+v+'">'+label+'</button>'}
function options(arr,sel){return arr.map(r=>'<option '+(r===sel?'selected':'')+'>'+r+'</option>').join('')}
// A local panel preference never changes the shared blueprint or progression.
const unityHidden=new Map()
let pendingUnity=null,unityNotice=null
function unityKey(){return ['unity',code,P.id,P.k,P.rebirths||0].join(':')}
function unityCollapsed(){
 let key=unityKey()
 if(!unityHidden.has(key)){
  try{unityHidden.set(key,localStorage.getItem(key)==='hidden')}catch{return false}
 }
 return unityHidden.get(key)
}
function setUnityCollapsed(hidden){
 let key=unityKey()
 unityHidden.set(key,hidden)
 try{if(hidden)localStorage.setItem(key,'hidden');else localStorage.removeItem(key)}catch{}
 unityNotice=null
}
function unityStep(){
 const w=S?.w,u=w?.unity
 if(!w||w.singularity||!['map','surface'].includes(P.mode)||
    (u?u.owner!==P.id:!unityAvailable(w,P))||unityCollapsed())return null
 if(!u)return {op:'unityPlan',label:'Geometric Unity · Plan the array'}
 const i=unityNext(w),n=u.nodes.length,cost=unityCost(n)
 const supply=recommend({...S,p:P,selected:undefined,projectCost:cost})
 if(supply)return {...supply,supply:true}
 return {op:n===12?'unityFinish':'unityNode',label:'Geometric Unity · Assemble node '+(n+1)+'/13',opts:{i}}
}
function unityChoice(final){
 if(frontierDialog)return
 const key=unityKey(),index=final?unityNext(S.w):null
 if(document.pointerLockElement)releasePointer()
 stopBeam();keys={};padKeys={};guideQueued=rtQueue=0
 const d=document.createElement('dialog');frontierDialog=d
 d.style.cssText='max-width:min(440px,90vw);border:1px solid #86cec1;border-radius:18px;padding:26px;background:#143730;color:#f6f4de;font:15px/1.55 system-ui'
 d.innerHTML='<small>Civilization project</small><h2>Geometric Unity</h2><p>'+
  (final?'Twelve nodes are in place. Completing node 13 forms a black hole. The collapse will consume nearby parcels and cannot be undone.':
  'Form a 13-node array. Each development tap gathers supplies or assembles the next node. Nodes can replace existing buildings. The last node requires your confirmation.')+
  '</p><button id="frontierYes">A · '+(final?'Complete array and trigger collapse':'Plan array')+'</button><button id="frontierNo">B · '+(final?'Keep the array unfinished':'Continue ordinary development')+'</button>'
 function choose(yes){
  if(frontierDialog!==d)return
  frontierDialog=null;d.close();d.remove()
  if(key!==unityKey()||S.w?.singularity)return
  if(!yes){setUnityCollapsed(true);render();return}
  if(final){
   if(S.w.unity?.nodes.length===12&&unityNext(S.w)===index)requestUnity('unityNode',index)
  }else if(unityAvailable(S.w,P))requestUnity('unityStart')
 }
 d.querySelector('#frontierYes').onclick=()=>choose(true)
 d.querySelector('#frontierNo').onclick=()=>choose(false)
 d.oncancel=e=>{e.preventDefault();choose(false)}
 document.body.append(d);d.showModal()
}
function advanceUnity(){
 const step=unityStep()
 if(!step)return false
 if(unityNotice?.key===unityKey()){
  tell(unityNotice.message);unityNotice=null
  tab=P.mode==='map'?'Build':'Explore';panel.scrollTop=0;render();return true
 }
 if(step.supply){
  if(step.op==='wait')tell(step.label)
  else send(step.op,{...step.opts,guided:true})
 }else if(step.op==='unityNode')requestUnity('unityNode',step.opts.i)
 else unityChoice(step.op==='unityFinish')
 return true
}
function unityPanel(w){
 if(w.singularity||!['map','surface'].includes(P.mode))return ''
 let u=w.unity
 if(u?u.owner!==P.id:!unityAvailable(w,P))return ''
 if(unityCollapsed())return tab==='Build'||u?btn(u?'Resume Geometric Unity · '+u.nodes.length+'/13':'Review Geometric Unity','unityShow'):''
 let n=u?.nodes.length||0,next=u?unityNext(w):null,cost=unityCost(n)
 let missing=Object.entries(cost).filter(([r,q])=>P.bag[r]<q).map(([r,q])=>(q-P.bag[r])+' '+r)
 let body='<h2>Geometric Unity'+(u?' · '+n+'/13':'')+'</h2>'
 if(!u){
  body+='<p>Civilization project · The 13 nodes can replace buildings. Completing the array triggers an irreversible collapse.</p><p>First node · '+costText(cost)+'</p>'
  body+=btn('Plan array','unityStart','','main')+btn('Not now','unityHide')
 }else{
  body+='<progress max="13" value="'+n+'"></progress><p>Next · '+sector(next)+' · '+costText(cost)+'</p>'
  if(missing.length){
   let supply=unityStep()
   if(supply?.supply&&supply.op!=='wait')body+=btn(supply.label,'unitySupply','','main')
   body+='<p role="status">Still needed · '+missing.join(' · ')+'</p>'+btn('Open economy','tab','Trade')
  }else body+=btn(n===12?'Build final node and trigger collapse':'Assemble node '+(n+1),'unityNode',next,'main')
  body+=btn('Hide blueprint','unityHide')+btn('Abandon blueprint','unityCancel')
 }
 if(unityNotice?.key===unityKey())body+='<p role="status">'+unityNotice.message+'</p>'
 return '<div class="agenda" id="unityPanel">'+body+'</div>'
}
function requestUnity(op,i){
 if(busy){
  // Preserve a single click across background sync. Never apply it to a
  // different save, planet or newly advanced node.
  pendingUnity??={op,i,key:unityKey(),center:S.w.unity?.center,count:S.w.unity?.nodes.length,at:performance.now()}
  return
 }
 unityNotice=null
 return send(op,op==='unityNode'?{i}:{})
}
function flushUnity(){
 let job=pendingUnity
 pendingUnity=null
 if(!job||!P||!S?.w||job.key!==unityKey()||menu.open||unityCollapsed()||
    S.w.singularity||job.center!==S.w.unity?.center||job.count!==S.w.unity?.nodes.length||
    performance.now()-job.at>10000)return
 requestUnity(job.op,job.i)
}
function render(){
 if(cinema)return watchUI()
 let {bag:b,era:e,k,mode:m,id}=P,w=S.w,t=w?.tiles[selected],l=lot(selected,k),c=w&&counts(w,id),world=planet(k),map=m==='map'
 $('stats').textContent=world.name+(w?.twister&&w.twister.end==null?' ◉ Tornado':w?.storm?' ⛈ Storm':'')+'   ·   Day '+S.day+'   ·   '+['Spring','Summer','Autumn','Winter'][Math.floor(S.day/10)%4]+'     |     '+(w?w.health+'% health    ·    ':'')+b.seed+' seeds   ·   '+b.wood+' wood   ·   '+b.data+' data · '+(P.harvestPoints||0)+' harvest pts'
 // Keep the dock limited to the essential activities. The More page groups
 // every secondary panel without removing its existing action or keyboard shortcut.
 let field=m==='surface'&&w&&c.land
 let tabs=map?['Land','Build','Life','Era','More']:field?['Explore','Land','Build','Life','Era','More']:['Explore','More']
 let secondary=map||field?['Yuzu','Terrain','Trade',...(e>=6?['Orbit']:[]),'Crew','Rivalry','Settings']:['Crew','Rivalry','Settings']
 if(e<6&&tab==='Orbit')tab=map?'Land':'Explore'
 let dockNames={Land:'Develop',Era:'Progress',More:'More'}
 nav.innerHTML=tabs.map(x=>btn(dockNames[x]||x,'tab',x,(tab===x||x==='More'&&secondary.includes(tab))?'active':'')).join('')
  let title=(a,x)=>'<small>'+a+'</small><h1>'+x+'</h1>',body='',bag='<hr><small>Inventory</small><p>'+resources.map(r=>r+' <b>'+b[r]+'</b>').join(' · ')+'</p>'
 if(tab==='More'){
 let features={Yuzu:['Yuzu','Find the guardian and request a blessing'],Terrain:['Terrain tools','Shape ground and create wetlands'],Trade:['Economy','Resources, trades and workforce'],Orbit:['Fleet & orbit','Build and manage spacecraft'],Crew:['Multiplayer','Invite or cooperate with other stewards'],Rivalry:['Rivalry','Optional raids and defense'],Settings:['Settings & controls','Gamepad, graphics and help']}
 body=title('World tools','More')+'<div class="more-list">'+secondary.map(x=>btn(features[x][0]+'<span>'+features[x][1]+'</span>','tab',x)).join('')+'</div>'
 }else if(tab==='Yuzu'){body=guardianMenu()}else if(tab==='Terrain'){
 let y=surfaceY(l.x,l.z,k),can=t&&(t.id===id||S.crew[t.id]?.shared)
 body=title('Earthworks  /  '+sector(selected),'Shape the land')+'<p>Elevation '+(y*10).toFixed(1)+' m · '+b.wood+' wood</p>'
 if(!can)body+='<p>Choose a parcel you own or a teammate has shared.</p>'+btn('Land exchange','tab','Land','main')
 else body+='<p>Each change is saved for everyone. Work on open land, groves, meadows, wetlands or corridors.</p>'+btn('Raise hill · 1 wood','earth','raise','main')+btn('Lower ground · 1 wood','earth','lower')+btn('Level center · 1 wood','earth','level')+btn('Dig wetland pond · 4 wood','earth','pond')+btn('Restore natural elevation','earth','restore')+'<p>Digging a pond requires an empty parcel or wetland. Restoring elevation keeps the habitat.</p>'
 body+=btn('Back to land','tab','Land')
 }else if(tab==='Life'){
 let established=Object.values(w.life).filter(x=>x>=1).length
 let suggested=recommend({...S,selected:undefined})?.opts?.v
 let suggestedGroup=lines.findIndex(([, ...arr])=>arr.includes(suggested))
 let group=lifeGroup<0?Math.max(0,suggestedGroup):clamp(lifeGroup,0,lines.length-1)
 body=title('Ecology · '+established+' of '+Object.keys(web).length+' species','Life')+'<p>Choose a habitat to introduce, observe or feed its species.</p><div class="life-categories">'+lines.map(([name],j)=>btn(name,'lifeGroup',j,j===group?'active':'')).join('')+'</div>'
 let [groupName,...arr]=lines[group]
 body+='<h2>'+groupName+'</h2>'
 for(let v of arr){
 let [name,,,cost,res,desc]=web[v],x=w.life[v],need=missing(w,v)
 body+='<div class="species-card">'
 body+=x>=1?'<h2>'+name+' · '+Math.floor(x)+'</h2><progress max="45" value="'+x+'"></progress><p>'+desc+(need?' · Declining: '+need:'')+'</p>':need?'<p><b>'+name+'</b><br>'+need+'</p>':btn('Introduce '+name+'<span>'+cost+' '+res+' · '+desc+'</span>','stock',v,'main')
 if(field&&x>=1&&names[v])body+=btn('Observe '+name,'observe',v,'quiet')
 if(x>=1)body+=btn('Feed Yuzu · 1 '+name,'feed',v,'quiet')
 body+='</div>'
 }
 body+='<div class="panel-tools">'+btn('3D wildlife guide','guidebook')+btn('Find wildlife','find')+btn(labels?'Hide labels':'Show labels','wild')+'</div><p>Soil '+~~w.soil+'% · Water '+~~w.clean+'% · Litter '+~~w.litter+'</p>'+bag
  }else if(tab==='Rivalry'){
 let raid=w?.raids[id]
 body=title(P.coins+' credits','Rivalry')+'<p>Both players must opt in. Raids can destroy up to four projects. Your land stays yours. Earn credits every three days on owned land.</p>'+btn(P.rival?'Disable rivalry':'Enable rivalry','rival')+'<p>'+(P.notice||'')+'</p>'
 if(raid){
 body+='<p>Click the view to aim, then click or press F to attack. Esc releases. Spears hit harder at close range.</p>'+btn('Deploy with spear · 4','defend','spear')+btn('Deploy with bow · 9','defend','bow','main')
 if(m==='surface')body+=btn('Face nearest threat','track')
 }
 if(P.rival&&map)for(let q of S.crew)if(q.id!==id)body+='<h2>Steward '+(q.id+1)+'</h2>'+(q.rival&&q.online&&q.k===k&&q.mode==='map'?btn('Lion pride · 25','raid',q.id+'lions')+btn('Insect swarm · 18','raid',q.id+'insects'):'<p>Unavailable or peaceful</p>')
 }else if(tab==='Land'){
 body=title('Sector '+sector(selected)+'  /  '+(t?'Steward '+(t.id+1):'Open survey'),t?plans[t.kind]?.[0]||'Chartered land':l.h<0?'River basin':w.bareStart&&succession(w)<.3?'Dry scrubland':l.scar?'Degraded upland':l.wet>62?'Riparian woods':'Highland meadow')
 body+='<p><b>'+regions[biome(selected,k)][0]+'</b> · '+regions[biome(selected,k)][1]+'</p><p>Soil '+l.soil+'%　 Water '+l.wet+'%　 Ore '+l.ore+'/5</p>'
 if(!t&&w.marks[selected])body+='<p>✦ Yuzu’s '+plans[w.marks[selected].kind][0]+' · Included with this parcel</p>'

 if(!t&&!core(l.x,l.z)&&!canExpand(w,selected,k))body+='<p>Expand from an adjacent parcel on dry land.</p>';else if(!t)body+=l.h<0?'<p>Choose dry land.</p>':'<hr><small>Land exchange</small><p>'+(c.land?'Expand your territory.':'Settle your first parcel. Choose a payment below.')+'</p>'+['wood','seed','food'].map((r,i)=>btn('Claim land · −'+Math.ceil(l.cost*[1,1.25,.65][i])+' '+r+'<b>→</b>','buy',r,i?'':'main')).join('')
 else if(w.houses?.[selected])body+='<p>Building plot · '+Object.keys(w.houses[selected].cells).length+' blocks</p>'+(t.id===id?btn('Enter workshop','homestead','','main')+btn('Release empty plot','releaseLot'):'')
 else body+=(t.id===id&&t.kind==='plot'?btn('Build a house','homestead','','main'):'')+btn('Choose a project →','tab','Build','main')+btn('Shape terrain ↗','tab','Terrain')+(t.mined?'':btn('Mine ore · −6 water quality','mine'))
 if(t?.track||t?.burrow)body+='<p>'+[t.track?'Deer trail · '+t.track+'/4':'',t.burrow?'Rabbit hollow · '+t.burrow+'/3':''].join(' ')+'</p>'
 body+=(field?btn('Resume exploring','tab','Explore'):c.land||!P.k?btn('Walk here · '+sector(selected),'walk','', 'main'):'')+btn('Restore soil & species →','tab','Life','quiet')+'<hr><small>Watershed  /  '+w.event+'</small><progress max="100" value="'+w.health+'"></progress><p>Soil '+~~w.soil+'% · Purity '+~~w.clean+'%<br>'+~~w.herd+' resident deer · '+~~w.cats+' bobcats · '+~~w.bees+' pollinators · '+~~w.weeds+' vines</p>'
 }else if(tab==='Build'){
 body=title('Construction · Era '+e,'Build')+(t?.id===id&&t.kind==='plot'?btn('Build a house','homestead','','main'):'')+'<p>'+(t?'Building here replaces the current use.':'Select and charter a parcel in Land.')+'</p>'+Object.entries(plans).filter(([,a])=>a[1]<=e).map(([v,[name,,cost,desc]])=>btn(name+'<span>'+Object.entries(cost).map(([r,n])=>n+' '+r).join(' · ')+' / '+desc+'</span>','build',v,t?.kind===v?'active':'')).join('')+bag
 }else if(tab==='Trade'){
 body=title('Economy','Trade resources')+'<p>Scarce goods earn more. Rates change with your stores.</p>Give 5 <select id="from">'+options(resources,from)+'</select><p>Receive '+Math.max(1,Math.floor(5*quote(P,from)/quote(P,into)))+' <select id="into">'+options(resources.slice(0,e+4),into)+'</select></p>'+btn('Confirm trade','swap','','main')+btn('Forage · +3 food, wood, seed','forage')+'<hr>'+economy()
 }else if(tab==='Era'){
 body=techTree()
 }else if(tab==='Orbit'){
 body=(P.era>=5&&!P.launched&&P.spaceChoice!=='accepted'?btn('Consider the next frontier','spaceDecision','','main'):'')+(!c?.port?'<p>Build an orbital dock on an owned parcel to assemble your rocket.</p>':'')+title('Fleet  /  '+P.parts.length+' of 8','Shipyard')+'<p>'+shipCount(P)+' / 48 stages · Complete all eight modules for your first flight.</p>'+btn('Launch spacecraft','fly','','main')+parts.map(x=>{if(P.parts.includes(x))return '<p>✓ '+x+'</p>';let task=shipTask(P,x);return btn(task.label+' · '+costText(task.cost),'part',x)}).join('')+bag
 }else if(tab==='Crew'){
 body=title('Private world  /  '+S.crew.length+' of 4','Stewards')+btn('Copy invitation','copy','','main')+btn('Shared building & boarding · '+(P.shared?'On':'Off'),'share')+'<p>Sharing lets others replace projects on your land. Seats are saved in this browser.</p>'
 for(let q of S.crew)body+='<h2>Steward '+(q.id+1)+(id===q.id?' · You':'')+'</h2><p>'+planet(q.k).name+' · '+q.mode+'</p>'+(id===q.id?'':btn('Send 5 '+from,'give',q.id)+(map?btn('Give selected land','land',q.id):'')+(q.mode==='flight'?btn('Board ship','ride',q.id):''))
 body+='<p>Choose the gift resource in Economy.</p><a href="?new" target="_blank">Start another world</a>'+(localStorage.previous&&/^[a-f0-9-]{36}$/.test(localStorage.previous)?'<p><a href="?world='+localStorage.previous+'">Previous world</a></p>':'')
 body+=crewCards()
 }else if(tab==='Settings'){
 body=title('Game preferences','Settings')+btn(guide?'Hide next-step guide':'Show next-step guide','toggleGuide')+btn('Reduced weather effects · '+(reduce?'On':'Off'),'reduce')+btn('Graphics · '+graphicsMode,'quality')+btn('Look speed · '+(sensitivity*1000),'speed')+'<hr>'+mappingUI()+'<h2>How to play</h2><div class="controls-grid"><b>Develop</b><span>Left click / RT</span><b>Harvest</b><span>Right click / LT</span><b>Life</b><span>Q / LB · E / RB</span><b>Tools</b><span>V / Y</span><b>Move</b><span>WASD / Left stick</span><b>Look</b><span>Mouse / Right stick</span><b>Sprint</b><span>Shift / L3</span><b>Jump</b><span>Space / X</span><b>Hide HUD</b><span>H / Select</span><b>Menu</b><span>Esc / Hold Start</span></div>'+btn(showControlDetails?'Hide detailed controls':'Detailed controls & performance','controlDetails','','quiet')
 if(showControlDetails)body+='<p>Hold left click or RT for the development beam; hold right click or LT to harvest. Q/LB introduces foundational life, E/RB wildlife. V or Y switches tools. Middle-drag pans; Alt+left-drag rotates/tilts. Shift-click selects land; Alt-right-click sets a waypoint and Shift-right-click clears it. Scroll in to walk and out to see the valley and planets; Shift+wheel zooms only the valley.</p><p>Move mouse to look; Esc releases. Arrow keys steer. Controller: D-pad menu focus, A confirm, B back, Start changes map / walking view; L3 toggles map cursor or sprint; RS rotates/zooms or aims, hold R3 to tilt.</p>'+btn('Preview storm · 18 s','storm')+'<p id="meter">'+metrics()+'</p>'+btn('Test browser baseline · 3 s','bench')+'<p>Pauses drawing for three seconds; the world keeps running.</p>'
  }else if(m==='flight'){
 body=title('Cockpit  /  '+b.power+' power','In transit')+(P.ride!=null?btn('Exit to surface','leave'):'<select id="dest">'+Array.from({length:e>=8?32:4},(_,j)=>'<option value="'+j+'" '+(P.dest===j?'selected':'')+'>'+planet(j).name+(S.colonies.includes(j)?' • Home':'')+'</option>').join('')+'</select><p>Move mouse to steer. W thrusts toward the crosshair. Esc releases.</p>'+btn('Assisted approach · 2 power','auto')+btn('Land within 12 km','land','','main'))
 }else{
 if(buildMode)body=buildingMenu();else body=title(P.k?'Surface  /  O₂ '+~~P.air+'%':'Surface  /  '+regions[biome(indexAt(pos[0],pos[2]),k)][0],world.name)+'<p>'+world.g.toFixed(2)+' g · '+world.species+' · '+b.sample+' samples<br>Move mouse to look · Scroll out for valley and planets · WASD to move · Hold right-click to harvest · Left-click develop · Q plants · E wildlife · V excavate · M to track Yuzu · Esc releases</p>'+ (field?btn('Manage in first person · Tab','field','Land','main')+btn('Introduce life · L','field','Life'):'')+btn('Scan & collect','scan')+(w?btn('Harvest · G','gatherHere'):'')+(field?btn('Expand territory','claimHere'):'')+(myPlot()?btn('Build mode · B','builder'):'')+(w?.miso?btn(trackCat?'Stop tracking Yuzu':'Track Yuzu · M','trackCat'):'')+(c?.land||!P.k?btn('Return to map','return'):btn('Found colony · scan first','settle'))+(e>=6?btn('Return to orbit','fly'):'')+(P.k&&!S.w?.raids[id]?btn('Emergency return home','rescue'):'')
 }
 if(field&&['Land','Terrain','Life','Build','Yuzu'].includes(tab))body=fieldSelect()+body
 if(((map||field)&&['Land','Build','Life','Orbit'].includes(tab)||m==='surface'&&tab==='Explore'&&!buildMode&&!P.weapon)&&guide)body=agenda()+body
 if(w&&tab==='Land'&&t?.id===id&&t.kind==='barracks'){let f=t.fort||0;body+='<hr><h2>Barracks fortification · '+f+'/3</h2><p>Protection radius: '+(2+f)+' parcels. Intercepts '+(1+f)+' termites per attack.'+(f>=2?' Blocks project damage within range.':'')+'</p>'+(f<3?btn('Fortify · '+(6+f*4)+' wood · '+(4+f*3)+' ore','fortify','','main'):'<p>Fully fortified</p>')}
 if(w&&Object.values(w.termites||{}).some(a=>a.hp.some(Boolean)))body='<p><b>Termite invasion!</b> Aim LT at insects, or click a termite in map view / aim and press G in first person.</p>'+body;
 if(w&&['Land','Build','Era','Explore'].includes(tab)){

 if(w.singularity&&!w.singularity.done){
  let event=w.singularity,duration=event.duration||36,age=clamp(S.day-event.start,0,duration)
  body='<div class="agenda"><h2>Black hole · '+sector(event.center)+'</h2><progress max="'+duration+'" value="'+age+'"></progress><p>Day '+age+' of '+duration+' · '+event.consumed+' parcels consumed</p>'+btn('Locate black hole','focusBlackHole')+((event.owner??w.unity?.owner)===id&&!['tundra','rebirth'].includes(event.choice)?btn('Choose outcome · A','showSingularity'):'')+'</div>'+body
 }
 if(w.aftermath)body='<div class="agenda"><h2>Age of Ash and Ice</h2><p>Rebuild your civilization on the frozen remains. '+(w.aftermath.fireUntil>S.day?'Firestorm active — shelter your settlements.':'Firestorms recur across the tundra.')+'</p></div>'+body;
 }
 if(w&&c?.land>=3&&w.soil>=35&&w.life.oak>=1&&w.life.rabbit>=1&&!P.genesis&&['Land','Era','Explore'].includes(tab)&&(!guide||tab==='Era'||P.era<2))body+='<h2>Genesis · Conscious life</h2><p>The ecosystem can sustain its first conscious inhabitants.</p>'+btn('Generate Creation','genesis','','main');
 if(!interiorRoom&&['Land','Build','Explore'].includes(tab)&&enterableBuilding(selected))body+=btn('Enter '+(plans[t.kind]?.[0]||'building'),'enterInterior',selected,'main');
 let gate=ecologyGate(P,w);if(gate&&(!guide||tab==='Era')&&['Land','Build','Era','Explore','Life'].includes(tab)){body='<div class="agenda"><h2>Life before civilization</h2><p>'+gate.label+'. Civilization advancement is paused until the ecosystem is ready.</p>'+btn('Open wildlife & summoning','tab','Life','main')+(gate.label.startsWith('Observe')?btn('Observe '+web[gate.species][0],'observe',gate.species)+btn('I have observed the wildlife','ecologyWitness'):'')+'</div>'+body;}
 if(w&&c?.land&&['Land','Terrain'].includes(tab))body+='<div class="tool-choice"><small>Equipped tool</small><p>'+(terrainTool==='excavate'?'Terrain dematerializer':'Harvest laser')+'</p>'+btn(terrainTool==='excavate'?'Switch to harvest laser':'Equip terrain dematerializer','terrainTool',terrainTool==='excavate'?'harvest':'excavate')+'</div>';
 if(w&&!buildMode&&!interiorRoom&&['Land','Build','Era','Explore','Life','Orbit'].includes(tab)){
  let project=unityPanel(w)
  if(project)body=unityStep()?project+body:body+project
 }
 if(tab==='Land')body+=harvestButton(selected)
 if(secondary.includes(tab))body=btn('← More','tab','More','quiet')+body
 let scroll=panel.scrollTop;if(!panel.querySelector('select:focus')){panel.innerHTML=body;panel.scrollTop=scroll;focusPad()}
}
document.onchange=e=>{let el=e.target;el.blur();if(el.id==='parcel'){walkPoint=null;selected=+el.value;render();return}if(el.id==='dest')send('aim',{i:+el.value});else{if(el.id==='from')from=el.value;else into=el.value;render()}}
document.onclick=e=>{
 let el=e.target.closest('button');if(!el||!P)return
 let {op,v,turn,zoom:z}=el.dataset
 if(turn){angle+=turn*Math.PI/4;dirty=true}
 if(z){zoom=clamp(zoom*z,.5,2.5);dirty=true}
 if(!op)return
 if(op==='terrainTool'){document.getElementById('terrainOffer')?.remove();return equipTerrainTool(v)}
 if(op==='dismissTerrain'){document.getElementById('terrainOffer')?.remove();return}
 if(op==='talkCrew')return talkCivilian(+v)
 if(op==='enterInterior')return openInterior(+v)
 if(op==='lookCabin'){angle+=Number(v);dirty=true;return}
 if(op==='exitInterior')return closeInterior()
 if(op==='recenterInterior')return recenterInterior()
 if(op==='closeProgressPrompt'){document.getElementById('progressPrompt')?.remove();return}
 if(op==='ecologyWitness'){document.getElementById('progressPrompt')?.remove();return send(op)}
 if(op==='genesis'){document.getElementById('progressPrompt')?.remove();return send('genesis')}
 if(op==='menu')return escapeMenu()
 if(op==='meetYuzu')return meetYuzu()
 if(op==='guidebook')return openFieldGuide()
 if(op==='walk'&&e.isTrusted&&canvas.requestPointerLock){
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 if(cinema)return watchAction(op,v)
 if(op==='guide')return follow()
 if(op==='focusBlackHole')return focusBlackHole()
 if(op==='showSingularity')return updateSingularityPrompt(true)
 if(op==='closeSingularity'){document.getElementById('singularityPrompt')?.remove();return}
 if(op==='unitySupply')return advanceUnity()
 if(op==='unityNode'&&S.w.unity?.nodes.length===12)return unityChoice(true)
 if(op==='unityHide'||op==='unityShow'){
  pendingUnity=null
  setUnityCollapsed(op==='unityHide')
  render()
  if(op==='unityHide'){panel.scrollTop=0;tell('Geometric Unity hidden · Resume in Build')}
  else $('unityPanel')?.scrollIntoView({block:'nearest'})
  return
 }
 if(['unityStart','unityNode','unityCancel'].includes(op))return requestUnity(op,+v)
 if(['singularityObserve','singularityRebirth','singularityTundra'].includes(op))return send(op,{})
 if(op==='spaceDecision')return openSpaceDecision()
 if(op==='toggleGuide'){guide=!guide;render();return}
 if(op==='toggleJournal'){showJournalHistory=!showJournalHistory;render();return}
 if(op==='lifeGroup'){lifeGroup=clamp(Number(v),0,lines.length-1);render();return}
 if(op==='controlDetails'){showControlDetails=!showControlDetails;render();return}
 if(op==='build'&&S.w.tiles[selected]&&S.w.tiles[selected].kind!=='plot'){
 let key=[P.k,selected,S.w.tiles[selected].kind,v].join()
 if(replaceKey!==key||Date.now()>replaceUntil){replaceKey=key;replaceUntil=Date.now()+5000;tell('Replace '+plans[S.w.tiles[selected].kind][0]+'? Press again within 5 seconds.');return}
 replaceKey=''
 }
 if(['remap','skipPad','resetPad','cancelPad'].includes(op))return configurePad(op)
 if(op==='homeMap'){wide=0;zoom=.89;walkPoint=null;selected=spawn[P.id];cx=tx(selected)+.5;cz=tz(selected)+.5;dirty=true;tab='Land';render();return}
 if(op==='harvest')return enqueueHarvest(selected)
 if(op==='gatherHere')return harvestHere()
 if(op==='claimHere'){takeOffer();return}
 if(op==='field'){fieldPanel(v);return}
 if(op==='observe'){findResident(v);return}
 if(op==='tab'){if(v==='Life'&&tab!=='Life')lifeGroup=-1;if(!['Orbit','Settings','More'].includes(v))wide=0;if(P.mode==='surface'&&tab==='Explore'&&['Life','Build','Land'].includes(v))selected=parcelInSight();tab=v;panel.scrollTop=0;render();return}
 if(op==='locate'){let a=catLocation();if(a){if(P.mode==='surface'){trackCat=true;facePoint(a.x,a.y+.38,a.z)}else{cx=a.x;cz=a.z;zoom=1.28;dirty=true}}return}
 if(op==='guest')return send('feed',{v:visitorType(+v),wildId:+v})
 if(op==='wild'){labels=!labels;render();return}
 if(op==='find'){wide=0;
 let show=visibleAnimals.map(b=>b.a).filter(a=>a.type!=='bee'&&a.type!=='bird');if(!show.length)show=residents.filter(a=>a.type!=='bee'&&a.type!=='bird'&&!(a.wild&&S.w?.miso?.away?.[a.seed]))
 if(!show.length)return tell('Establish wildlife in Life first.')
 let pool=show.some(a=>!a.wild)?show.filter(a=>!a.wild):show
 lookAt=pool[(pool.indexOf(lookAt)+1)%pool.length]
 watchTime=Date.now()+offset;watchUntil=watchTime+20000;watching=lookAt
 ;[cx,cz]=pose(lookAt,watchTime);zoom=1.65
 let size=scale(),Y=surfaceY(cx,cz,P.k),dz=(Y*.835+.1)/.55
 cx-=dz*sin(angle);cz-=dz*cos(angle)
 dirty=true;tell(names[lookAt.type]+' • Drag to Yuzu or the feeding circle');return
 }
 if(op==='trackCat'){trackCat=!trackCat;let a=catLocation();if(trackCat&&a)facePoint(a.x,a.y+.38,a.z);render();return}
 if(op==='builder')return toggleBuild()
 if(op==='cabin'||op==='clear'){
 if(op==='clear'&&Date.now()>confirmClear){confirmClear=Date.now()+4000;tell('Press Clear again within 4 seconds to erase your entire build');return}
 confirmClear=0;return send(op,{i:myPlot().i})
 }
 if(op==='raid')return send('raid',{to:+v[0],v:v.slice(1)})
 if(op==='track'){let a=S.w.raids[P.id];if(a)[yaw,pitch]=a.hp.map((h,i)=>h?bearing(pos,beast(a,i,Date.now()+offset,S.w?.tiles)):null).filter(Boolean).sort((x,y)=>x[2]-y[2])[0];return}
 if(op==='copy')return copy()
 if(op==='bench'){benchmark=0;benchmarkStart=performance.now();tell('Measuring browser without drawing…');return}
 if(op==='storm'){previewEnd=performance.now()+18000;weather(performance.now(),true);tell('Storm preview • no ecosystem effects');return}
 if(op==='reduce'){reduce=!reduce;weather(performance.now(),true);render();return}
 if(op==='quality'){cycleGraphics();render();return}
 if(op==='speed'){sensitivity=sensitivity===.004?.002:.004;render();return}
 send(op,{...(op==='walk'?walkArgs(selected):{i:selected}),v:op==='swap'?into:v,r:op==='buy'?v:from,to:+v})
}
async function copy(){try{await navigator.clipboard.writeText(location.href);tell('Private invitation copied')}catch{prompt('Copy invitation',location.href)}}
$('invite').onclick=()=>{if(cinema){location.href='/';return}if(P){tab='Crew';render();copy()}}
$('center').onclick=()=>{walkPoint=null;selected=spawn[P.id];cx=tx(selected)+.5;cz=tz(selected)+.5;dirty=true;tab='Land';render()}
$('soil').onclick=()=>{overlay=!overlay;dirty=true;tell(overlay?'Soil fertility • green is richer':'Natural colors')}
canvas.onwheel=changeView
let rotateDrag=null;
canvas.onpointerdown=e=>{if(!P)return;if(P.mode==='map'&&(wide>0||e.altKey&&e.button===0)){rotateDrag={x:e.clientX,y:e.clientY,id:e.pointerId,wide:wide>0,moved:false};canvas.setPointerCapture(e.pointerId);e.preventDefault();return}if(e.button===2)return plotCourse(e);if(P.mode!=='map'){enterLook(e);return}if(!cinema&&pickAnimal(e))return;drag=[e.clientX,e.clientY,cx,cz];canvas.setPointerCapture(e.pointerId)}
function pick(x,y){for(let j=hit.length-1;j>=0;j--){let [i,b]=hit[j];poly(ctx,b);if(ctx.isPointInPath(x*canvas.width/W,y*canvas.height/H))return i}return -1}
canvas.onpointermove=e=>{
 if(!P)return
 if(rotateDrag&&rotateDrag.id===e.pointerId){let dx=e.clientX-rotateDrag.x,dy=e.clientY-rotateDrag.y;rotateDrag.x=e.clientX;rotateDrag.y=e.clientY;rotateDrag.moved ||= Math.abs(dx)+Math.abs(dy)>1;if(rotateDrag.wide){orbitYaw+=dx*.008;orbitTilt=clamp(orbitTilt+dy*.008,-Math.PI/2,Math.PI/2)}else{angle+=dx*.008;mapTilt=clamp(mapTilt+dy*.006,.22,Math.PI/2)}dirty=true;return}
 if(P.mode!=='map')return
 if(held){held.x=e.clientX;held.y=e.clientY;return}
 if(!drag){pointerX=e.clientX;pointerY=e.clientY;hover=pick(e.clientX,e.clientY);return}
 let U=(e.clientX-drag[0])/scale(),V=(e.clientY-drag[1])/scale(),dx=U*cos(mapRoll)+V*sin(mapRoll),dz=(-U*sin(mapRoll)+V*cos(mapRoll))/sin(mapTilt)
 if(P.mode==='map'){
 let transform='translate3d('+clamp(e.clientX-drag[0],-W,W)+'px,'+clamp(e.clientY-drag[1],-H,H)+'px,0)'
 canvas.style.transform=cache.style.transform=transform
 }
}
document.onmousemove=turnMouse
canvas.onpointercancel=()=>{rotateDrag=null;lookDrag=null;held=null;canvas.style.cursor='';canvas.style.transform=cache.style.transform='';drag=null}
canvas.onpointerup=e=>{lookDrag=null;
 if(rotateDrag){let r=rotateDrag;rotateDrag=null;if(r.wide&&!r.moved)selectStar(e);return}
 if(held){dropAnimal(e);return}
 canvas.style.transform=cache.style.transform=''
 if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>=6){
 let U=(e.clientX-drag[0])/scale(),V=(e.clientY-drag[1])/scale(),dx=U*cos(mapRoll)+V*sin(mapRoll),dz=(-U*sin(mapRoll)+V*cos(mapRoll))/sin(mapTilt)
 cx=clamp(drag[2]-dx*cos(angle)-dz*sin(angle),MIN,MAX);cz=clamp(drag[3]+dx*sin(angle)-dz*cos(angle),MIN,MAX);dirty=true
 let target=surveyPoint(cleanHud?W*.5:W>740?(W-245)*.5:W*.5,cleanHud?H*.5:H*(W>740?.5:.37));if(target){selectPoint(target);if(tab==='Land')render()}
 }
 if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){let pest=termiteHit(e.clientX,e.clientY);if(pest&&!cinema){drag=null;fireTermite(pest);return}if(catRect&&Math.abs(e.clientX-catRect[0])<catRect[2]*.43&&e.clientY<catRect[1]&&e.clientY>catRect[1]-catRect[2]){tab='Yuzu';render();drag=null;return}
 let point=surveyPoint(e.clientX,e.clientY);if(point){selectPoint(point);if(tab!=='Terrain')tab='Land';panel.scrollTop=0;render()}}drag=null}
function attack(){if(P?.mode==='surface'&&P.weapon&&aim>=0&&!busy){flash=performance.now()+180;send('hit',{i:aim,yaw,pitch})}}
onkeydown=e=>{
 if(interiorRoom&&e.code==='Escape'){closeInterior();return}
 if(menu.open||fieldGuide.open)return
 if(document.getElementById('singularityPrompt')){if(e.code==='Escape'){e.preventDefault();document.getElementById('singularityPrompt')?.remove()}return}
 if(e.code==='KeyH'&&!e.repeat&&!choosing&&!e.target?.matches?.('input,textarea,select,[contenteditable]')){e.preventDefault();toggleCleanHud();return}
 if(e.code==='KeyI'&&enterableBuilding(selected)){openInterior(selected);return}
 if(e.code==='KeyF'&&P?.mode==='surface'&&civilianHits.length){let hit=civilianHits.find(p=>Math.hypot(p.x-W/2,p.y-H/2)<p.r+25);if(hit){talkCivilian(hit.j);return}}
 if(padActive){padWalk=false;padActive=false;padKeys={};$('pad').hidden=true;focusPad()}
 if(P?.mode==='surface'&&!e.repeat){
 if(e.code==='KeyG'&&!P.weapon){let pest=termiteHit(W/2,H/2);if(pest){e.preventDefault();fireTermite(pest);return}}
 if(e.code==='Tab'&&e.target.tagName!=='SELECT'){
 e.preventDefault()
 if(!document.pointerLockElement&&tab!=='Explore'){
 tab='Explore';render();canvas.requestPointerLock?.()?.catch(()=>tell('Drag to look'))
 }else fieldPanel('Land')
 return
 }
 if(e.code==='KeyL')fieldPanel('Life')
 if(e.code==='KeyG'&&!e.repeat&&S.w)harvestHere()
 if(e.code==='KeyB')toggleBuild()
 if(e.code==='KeyM'){trackCat=!trackCat;render()}
 if(buildMode&&/^Digit[1-6]$/.test(e.code))selectMaterial(+e.code.at(-1))
 if(buildMode&&['KeyQ','KeyR'].includes(e.code))editBlock(e.code==='KeyQ')
 if(e.code==='Space'){e.preventDefault();jumpBuffer=.16}
 }
 if(e.code==='KeyG'&&P?.mode==='map'&&!choosing&&!cinema&&!e.repeat)harvestHere()
 if(e.code==='KeyF')attack();if(!e.repeat&&e.code==='KeyT'&&P?.mode==='surface')send('scan');if(e.target.tagName!=='SELECT')keys[e.code]=1};onkeyup=e=>keys[e.code]=0;onblur=()=>{keys={};edgeTurn=0}
let choosing=(params.has('new')||!code&&!params.has('open'))&&!params.has('world')
if(params.has('watch')){let u=new URL(location.href);u.searchParams.delete('watch');history.replaceState(null,'',u)}
if(choosing){previewValley();if(params.has('wildlife'))requestAnimationFrame(openFieldGuide)}else send('join')
let lastIdleSync=0;
setInterval(()=>{if(!menu.open&&!cinema&&P&&!document.hidden&&!busy){let moving=P.mode!=='map'&&P.ride==null&&pos.some((x,i)=>Math.abs(x-P.pos[i])>.015);let now=performance.now();if(moving||now-lastIdleSync>=1950){lastIdleSync=now;send(moving?'move':'sync',moving?{v:pos.slice()}:{})}}},650)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&P)send('sync')})
canvas.onpointerleave=()=>{edgeTurn=0;pointerX=pointerY=hover=-1}

function previewValley(){
 valleySeed=1+Math.floor(Math.random()*999999)
 let w={...habitat(),bareStart:true};awaken(w,1,0)
 P=player(0,'');S={p:P,w,crew:[P],day:1,tick:Date.now(),colonies:[]}
 terrainTiles={};focusLot();populate()
 document.body.className='choosing'
 $('stats').textContent='Verdant Reach  ·  New valley '+valleySeed
 $('live').textContent='Preview'
 panel.innerHTML=`
  <small>Verdant Reach &nbsp; / &nbsp; Day 1</small>
  <h1>A new valley</h1>
  <p>Start with the highlighted parcel. Choose <b>Enrich the barren soil</b> to prepare it for your first grove.</p>
  <div class="startingStock"><span>8 seeds</span><span>8 wood</span><span>Map ${valleySeed}</span></div>
  <button class="main" id="begin">Begin civilization →</button>
  <button id="meetYuzu">Meet Yuzu in 3D</button>
  <button id="reroll">Generate another map</button>
  ${localStorage.recent?'<p><a href="/">Return to saved world</a></p>':''}
  <details id="launchControls"><summary>Controls</summary>
   <p>Use the next-step button or tap RT to develop. On touch screens, tap the guide.</p>
   <p>WASD to move · Scroll to zoom · V to switch tools · Hold right click to harvest · Q / E for life · Esc for menu</p>
   ${controllerPlate()}
  </details>`
 $('meetYuzu').onclick=meetYuzu
 $('reroll').onclick=previewValley
 $('begin').onclick=()=>{
 if(!slots().includes(null)){enterAfterJoin=false;tell('All three slots are full. Open the menu to free one.');escapeMenu();return}
 choosing=false;P=S=null;document.body.className='';panel.textContent='Opening your valley…'
 send('join',{seed:valleySeed})
 }
}

function fireTermite(pest){
 if(busy||menu.open||choosing)return;
 const at=performance.now();stewardshipBeam={kind:'harvest',point:pest,at};beamNext=at+500;send('termiteLaser',{i:pest.j,owner:pest.owner,swarm:pest.swarm,beam:'harvest'})
}

function focusBlackHole(){
 let event=S.w?.singularity
 if(!event||event.done)return
 let x=event.x??tx(event.center)+.5,z=event.z??tz(event.center)+.5
 if(P.mode==='map'){
  wide=0;cx=x;cz=z;dirty=true
 }else if(P.mode==='surface'){
  trackCat=false;facePoint(x,blackHoleHeight(event,x,z),z)
 }
}
function updateSingularityPrompt(force=false){
 let a=S?.w?.singularity,existing=document.getElementById('singularityPrompt');
 if(!a||a.done||['rebirth','tundra'].includes(a.choice)||(a.owner??S.w.unity?.owner)!==P.id){existing?.remove();return false}
 if(existing||!force)return !!existing;
 releasePointer();keys={};padKeys={};stopBeam()
 let modal=document.createElement('div');modal.id='singularityPrompt';modal.setAttribute('role','dialog');modal.setAttribute('aria-label','Black hole outcome');modal.style.cssText='position:fixed;z-index:9998;left:50%;top:12%;transform:translateX(-50%);width:min(420px,90vw);background:#10151aee;color:#fff1d4;border:1px solid #a68e65;padding:20px;border-radius:12px;box-shadow:0 8px 40px #0008';
 modal.innerHTML='<h2>Black hole · Choose your pace</h2><p style="color:#e4dcc9">Advance through the remaining collapse to the Age of Ash and Ice, keeping existing technology and inventory. Or stay and watch the world slowly collapse.</p><div style="display:grid;gap:8px">'+btn('A · Advance to Age of Ash','singularityTundra','','main')+btn('B · Keep watching','closeSingularity')+(!a.automatic&&!a.choice&&S.crew.length===1?btn('Fast-forward to rebirth','singularityRebirth'):'')+'</div>';
 document.body.append(modal);modal.dataset.padIndex='0';modal.querySelector('button')?.focus();return true;
}

let interiorRoom=null,pendingInterior=null;
function enterableBuilding(i){let t=S?.w?.tiles?.[i];return !!(t&&!t.ash&&!t.stripped&&!['plot','grove','bloom','pool','trail','den'].includes(t.kind)&&plans[t.kind])}
function offerInterior(i){
 if(!enterableBuilding(i)||interiorRoom)return;
 let el=document.getElementById('interiorOffer');if(!el){el=document.createElement('div');el.id='interiorOffer';el.style.cssText='position:fixed;z-index:900;left:50%;bottom:15%;transform:translateX(-50%);background:#34291eeb;color:#fff0ce;padding:10px;border-radius:8px';document.body.append(el)}
 el.innerHTML=btn('Enter '+plans[S.w.tiles[i].kind][0]+' · I','enterInterior',i,'main');selected=i;clearTimeout(el.timer);el.timer=setTimeout(()=>el.remove(),3500)
}
async function openInterior(i){
 if(!enterableBuilding(i)){tell('This building is no longer available');return}
 if(interiorRoom){interiorRoom.i=i;interiorRoom.kind=S.w.tiles[i].kind;recenterInterior();return}
 let k=P.k,kind=S.w.tiles[i].kind;
 if(busy&&P.mode==='surface'){pendingInterior={i,k,at:performance.now()};tell('Opening observation station…');return}
 releasePointer();stopBeam();keys={};
 if(P.mode==='surface'){await send('return');if(P.mode!=='map'||P.k!==k||!enterableBuilding(i)){tell('Unable to enter building — select it again');return}}
 if(P.mode!=='map'){tell('Return to the planet before entering a building');return}
 interiorRoom={i,k,kind,previous:{cx,cz,zoom,angle,mapTilt,mapRoll},station:true};
 selected=i;cx=tx(i)+.5;cz=tz(i)+.5;wide=lift=desiredLift=0;zoom=2;dirty=true;tab='Land';document.body.classList.add('inCabin');
 document.getElementById('interiorOffer')?.remove();document.getElementById('interiorExit')?.remove();
 let el=document.createElement('div');el.id='interiorExit';el.style.cssText='position:fixed;z-index:9999;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom));display:flex;gap:5px;background:#30251df5;padding:7px;border-radius:12px;white-space:nowrap';
 el.innerHTML=btn('↶','lookCabin',-.4)+btn('Recenter','recenterInterior')+btn('↷','lookCabin',.4)+btn('Exit · Esc','exitInterior','','main');document.body.append(el);tell('Entered '+plans[kind][0]);render();
}
function closeInterior(){
 pendingInterior=null
 if(!interiorRoom)return
 let {previous,k}=interiorRoom
 interiorRoom=null;document.body.classList.remove('inCabin')
 document.getElementById('interiorExit')?.remove()
 if(P.mode==='map'&&P.k===k){({cx,cz,zoom,angle,mapTilt,mapRoll}=previous);render()}
 dirty=true
}
function recenterInterior(){
 if(!interiorRoom)return
 let i=interiorRoom.i;cx=tx(i)+.5;cz=tz(i)+.5;zoom=2;angle=.68;mapRoll=0;mapTilt=Math.asin(.55);wide=0;dirty=true
}
function cabinWindow(){return [W*.075,H*.205,W*.85,H*.515]}
function cabinGlass(x,y){
 let [l,t,w,h]=cabinWindow()
 return x>l&&x<l+w&&y>t&&y<t+h
}

function singularityAtScreen(x,y){
 let a=S?.w?.singularity;if(!a||a.done||wide||P.mode==='flight'||!singularityHit)return false
 if(Math.hypot(x-singularityHit.x,y-singularityHit.y)>singularityHit.r)return false
 if((a.owner??S.w.unity?.owner)!==P.id){tell('Only the black hole’s initiator can advance the collapse');return true}
 if(!['tundra','rebirth'].includes(a.choice))updateSingularityPrompt(true)
 return true
}
function singularityClick(e){let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;if(document.pointerLockElement===canvas){x=W/2;y=H/2}return singularityAtScreen(x,y)}

// Leave the middle transparent so terrain, people and pointer coordinates stay live.
function drawCabinStation(g){
 let [x,y,w,h]=cabinWindow(),floor=y+h
 g.save()
 let wood=g.createLinearGradient(0,0,0,H)
 wood.addColorStop(0,'#36241f');wood.addColorStop(.45,'#a06541');wood.addColorStop(1,'#412820')
 g.fillStyle=wood;g.beginPath();g.rect(0,0,W,H);g.rect(x,y,w,h);g.fill('evenodd')
 for(let i=0;i<18;i++){
 let z=i*H/18
 g.fillStyle='#28150f66';g.fillRect(0,z,x,2);g.fillRect(W-x,z,x,2)
 }
 g.strokeStyle='#341f17';g.lineWidth=14;g.strokeRect(x-5,y-5,w+10,h+10)
 g.strokeStyle='#d59961';g.lineWidth=3;g.strokeRect(x,y,w,h)
 for(let u of [.21,.79]){
 g.fillStyle='#573324';g.fillRect(x+w*u-4,y,8,h)
 g.fillStyle='#dfa96f';g.fillRect(x+w*u-4,y,1,h)
 }
 poly(g,[[x,floor],[W-x,floor],[W,floor+H*.08],[0,floor+H*.08]],'#bf8859')
 g.fillStyle='#513324';g.fillRect(0,floor+H*.08,W,9)
 for(let i=0;i<5;i++){
 let ht=H*(.05+.022*sin(i*3.7))
 g.fillStyle=['#253f36','#804132','#d5a04f'][i%3];g.fillRect(x+i*W*.023,floor+15-ht,W*.022,ht)
 g.fillStyle='#ffe8ad';g.fillRect(x+i*W*.023,floor+6,W*.021,2)
 }
 if(!cleanHud){g.fillStyle='#f9edcb';g.textAlign='center';g.font='bold 18px Georgia';g.fillText(plans[interiorRoom.kind][0]+' · Observation cabin',W/2,y-18)
 g.font='14px system-ui';g.fillText('Look around · Zoom · Tap a researcher',W/2,H*.84)}
 g.restore()
}

function offerTerrainTool(i){
 if(terrainTool==='excavate'||document.getElementById('terrainOffer'))return;
 let el=document.createElement('div');el.id='terrainOffer';el.style.cssText='position:fixed;z-index:9500;left:50%;bottom:12%;transform:translateX(-50%);width:min(360px,90vw);padding:14px;background:#142b35ef;color:#d9f6ff;border:1px solid #69c8e0;border-radius:10px';
 el.innerHTML='<h2>Terrain fully harvested</h2><p>Switch to the terrain dematerializer to carve canals, pits and foundations. Hold right mouse or LT to dig.</p>'+btn('Equip terrain dematerializer','terrainTool','excavate','main')+btn('Keep harvesting','dismissTerrain');
 document.body.append(el);
}

function openProgressPrompt(kind){
 let el=document.getElementById('progressPrompt');if(el)return;
 releasePointer();stopBeam();
 el=document.createElement('div');el.id='progressPrompt';el.style.cssText='position:fixed;z-index:9600;left:50%;top:18%;transform:translateX(-50%);width:min(420px,90vw);padding:18px;border:1px solid #9bb58c;border-radius:10px;background:#1c3027f5;color:#f2f6dd';
 if(kind==='genesisPrompt')el.innerHTML='<h2>Genesis · Conscious life</h2><p>Your ecosystem is ready for its first inhabitants.</p>'+btn('Generate Creation','genesis','','main');
 else {let gate=ecologyGate(P,S.w);if(!gate)return;el.innerHTML='<h2>Life before civilization</h2><p>Observe the living world before continuing civilization development.</p>'+btn('Observe '+web[gate.species][0],'observe',gate.species)+btn('Confirm and continue','ecologyWitness','','main')}
 el.innerHTML+=btn('Not yet','closeProgressPrompt');document.body.append(el);
}

let compressionTimer;
function updateCompressionWarning(){
 let a=S?.w?.compression,el=document.getElementById('compressionWarning');
 clearTimeout(compressionTimer)
 if(!a||a.mass<DEMATERIALIZER_OVERHEAT||a.overheatAt==null||S.w.singularity||Date.now()+offset-a.last>3000){el?.remove();return}
 if(!el){el=document.createElement('div');el.id='compressionWarning';el.style.cssText='position:fixed;z-index:9501;top:12%;left:50%;transform:translateX(-50%);width:min(420px,90vw);padding:13px;background:#301c20ef;color:#ffe2bd;border:1px solid #ec8058;border-radius:9px;pointer-events:none';document.body.append(el)}
 compressionTimer=setTimeout(()=>el.remove(),Math.max(0,a.last+3000-Date.now()-offset))
 el.innerHTML='<strong>Dematerializer overheating</strong><p>Mass reaching critical weight · '+Math.round(a.mass)+'% critical mass. Stop for 3 seconds to cool down. Keep firing here to trigger a black hole and the Age of Ash and Ice.</p><progress max="100" value="'+a.mass+'" style="width:100%"></progress>';
}
