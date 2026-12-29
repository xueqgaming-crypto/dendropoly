const records=[
 ['deer','White-tailed deer','Woodland','Grazes in oak groves. A nearby cougar puts the herd on alert.'],
 ['rabbit','Eastern cottontail','Meadow','Grazes clover in short hops and flees approaching bobcats.'],
 ['cat','Bobcat','Predator reserve','Stalks rabbits at the meadow edge. Look for a short dark-tipped tail.'],
 ['cougar','Cougar','Predator reserve','Tracks deer and helps limit heavy browsing on young oaks.'],
 ['bear','American black bear','Native grove','Establish willow oaks, then spend 5 food in Life. Bears forage for acorns, take surplus fish and return nutrients to soil.'],
 ['bee','Eastern bumblebee','Flower meadow','Visits clover and boosts seed and food yields.'],
 ['fish','Largemouth bass','Reed wetland','Follows water fleas and evades herons. It stays inside the wetland.'],
 ['heron','Grey heron','Reed wetland','Wades slowly and strikes toward fish.'],
 ['bird','Swallow','Valley sky','Circles the starting valley as a wild visitor.'],
 ['worm','Earthworm','Soil & litter','Breaks down litter with fungus. Look under the grove canopy.'],
 ['flea','Water flea','Reed wetland','Filters suspended algae and supports bass.'],
 ['lions','African lion','Rivalry','A deployed pride closes in on a rival settlement.'],
 ['insects','Locust swarm','Rivalry','Flying insects approach in waves during a raid.'],
 ['doe','White-tailed doe','Woodland','Adult females travel alongside the herd.'],
 ['fawn','Spotted fawn','Woodland','Juveniles keep closer spacing in a herd.'],
 ['cub','Bear cub','Woodland','Cubs stay near an adult in the same grove.'],
 ['worker','Worker termite','Colonies','Workers consume wood in vulnerable buildings.'],
 ['soldier','Soldier termite','Colonies','The darker, larger head distinguishes this caste.'],
 ['miso','Yuzu','World guardian','Follows a route between parcels. Meals strengthen the next blessing.']
]
const fieldGuide=document.createElement('dialog')
fieldGuide.id='fieldjournal'
fieldGuide.innerHTML='<small>Valley natural history</small><button id="closeBook">Close</button><h1>Wildlife guide</h1><select id="specimen" aria-label="Species">'+records.map((v,i)=>'<option value="'+i+'">'+v[1]+'</option>').join('')+'</select><canvas width="850" height="490" aria-label="Rotating 3D wildlife specimen"></canvas><div id="notes"></div><button id="prior">← Previous</button><button id="rotate">Stop rotation</button><button id="after">Next →</button>'
document.body.append(fieldGuide)
let bookPainter,bookIndex=new URLSearchParams(location.search).has("miso")?records.length-1:4,azimuth=-.44,altitude=.16,autorotate=true,manualTurn,bookFrame
const plate=fieldGuide.querySelector('canvas')
const portrait=document.createElement('canvas')
portrait.width=850;portrait.height=490;portrait.hidden=true
portrait.setAttribute('aria-label','Yuzu animated 3D guardian')
plate.after(portrait)
// Preview the same authored poses and gait timing as the valley.
let inspectMode='auto',lastInspectorUpdate=0,inspectorTile=null
const guardianInspector=document.createElement('div')
guardianInspector.hidden=true
guardianInspector.innerHTML='<label>Pose <select id="guardianMotion"><option value="auto">Current behavior</option><option value="idle">Idle</option><option value="walk">Walk</option><option value="dash">Dash / gallop</option><option value="rest">Rest</option><option value="sleep">Sleep</option><option value="eat">Eat</option><option value="jump">Jump</option></select></label> <button type="button" id="saveGuardianView">Save artwork</button><p id="guardianMetrics" style="font-size:12px"></p>'
fieldGuide.querySelector('#notes').after(guardianInspector)
guardianInspector.onchange=e=>{e.stopPropagation();if(e.target.id==='guardianMotion')inspectMode=e.target.value}
guardianInspector.onclick=e=>{
 e.stopPropagation()
 if(e.target.id==='saveGuardianView'&&inspectorTile)inspectorTile.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='yuzu-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')
}
function misoPortrait(t){
 const g=portrait.getContext('2d'),m=S?.w?.miso,state=m?catLocation():null,time=Date.now()+offset
 const mode=inspectMode==='auto'?(state?yuzuPoseState(state,0,time)[0]:'idle'):inspectMode
 const motion=yuzuGait(mode,time,inspectMode==='auto'&&state?state.travel:null)
 const model=companionRig?.preview(rigMotion(mode),azimuth,altitude,0,time,{inspection:true,speed:state?.speed||.45})
 const tile=yuzuSkin(motion.frame)
 inspectorTile=model||tile
 g.clearRect(0,0,850,490)
 if(model||tile){
  disk(g,425,425,174,'#26361f40',27)
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';if(model)g.drawImage(model,88,-92,674,674);else g.drawImage(tile,190,425-470*catFootLine(motion.frame)-470*motion.lift,470,470)
 }else{g.fillStyle='#e8dcc4';g.textAlign='center';g.font='16px system-ui';g.fillText('Loading Yuzu artwork…',425,245)}
 if(t-lastInspectorUpdate>450||!tile){
  lastInspectorUpdate=t
  const needs=m?.mind?.needs,percent=x=>Math.round(Math.max(0,Math.min(1,x))*100)+'%'
  guardianInspector.querySelector('#guardianMetrics').textContent=needs?'Current behavior: '+m.mind.intent+' · Energy '+percent(1-needs.fatigue)+' · Comfort '+percent(needs.comfort)+' · Curiosity '+percent(needs.curiosity)+' · Attachment '+percent(needs.attachment)+' · Hunger '+percent(needs.hunger):'Animated guardian · behavior stats appear after awakening.'
 }
}
function showSpecimen(i){
 bookIndex=(i+records.length)%records.length
 let [type,name,habitat,behavior]=records[bookIndex]
 document.getElementById('specimen').value=bookIndex
 let guardian=type==='miso'
 guardianInspector.hidden=!guardian
 inspectorTile=null
 portrait.hidden=true;plate.hidden=false
 document.getElementById('rotate').hidden=false
 portrait.setAttribute('aria-label',name)
 document.getElementById('notes').innerHTML='<small>'+habitat+' · '+(bookIndex+1)+' / '+records.length+'</small><p>'+behavior+'</p>'+(guardian?'<p>Yuzu · 3D companion. Rotate 360° or select an animation.</p>':'<p>Drag to turn the model.</p>')
 azimuth=guardian?-1.2:-.44;altitude=.16
}
function meetYuzu(){
 bookIndex=records.findIndex(r=>r[0]==='miso')
 azimuth=-1.04;altitude=.12;inspectMode='idle'
 guardianInspector.querySelector('#guardianMotion').value=inspectMode
 openFieldGuide()
}
function openFieldGuide(){
 if(!menu.open&&!choosing)escapeMenu()
 fieldGuide.showModal();showSpecimen(bookIndex)
 try{bookPainter??=animalLayer(plate)}catch{bookPainter=null}
 let last=performance.now()
 function loop(t){
 if(!fieldGuide.open)return
 if(autorotate&&!manualTurn)azimuth=(azimuth+Math.min(80,t-last)*.00037)%(Math.PI*2)
 last=t
 let type=records[bookIndex][0],activity=type==='heron'?'Fishing':type==='bear'?'Foraging':'Roaming'
 let height={miso:1,deer:1.4,bear:.98,worm:.15,rabbit:.88,bee:0,insects:0,fish:0,bird:0,heron:1.27,flea:1.06}[type]??.72
 if(type==='miso'){portrait.hidden=false;plate.hidden=true;misoPortrait(t)}
 else if(!bookPainter&&wildlifeFrames[type]&&wildlifeSheet.naturalWidth){
 portrait.hidden=false;plate.hidden=true
 let g=portrait.getContext('2d'),rows=wildlifeFrames[type],row=Math.floor(t/2300)%5
 let frames=rows[row],frame=frames[Math.floor(t/(row===0?320:154))%frames.length]
 g.clearRect(0,0,850,490);g.save()
 let [,h,anchor]=spriteMetrics(type,frame,126,row)
 g.translate(425,245+(anchor-.5)*h)
 drawWildFrame(g,type,frame,126,row);g.restore()
 }else if(!bookPainter)document.getElementById('notes').textContent='3D inspection requires WebGL.'
 else {
  const specimen={type,activity,x:0,y:-height,z:0,heading:0,size:1,seed:0,moving:.73,
   a:{type,ordinal:0},inspection:true,r:160,slope:0,gait:t*.006}
  bookPainter([specimen],t,2,azimuth,altitude)
 }
 bookFrame=requestAnimationFrame(loop)
 }
 bookFrame=requestAnimationFrame(loop)
}
fieldGuide.onclose=()=>{cancelAnimationFrame(bookFrame);manualTurn=null}
fieldGuide.onchange=e=>{e.stopPropagation();if(e.target.id==='specimen')showSpecimen(+e.target.value)}
fieldGuide.onclick=e=>{
 e.stopPropagation()
 let id=e.target.id
 if(id==='closeBook')fieldGuide.close()
 if(id==='prior'||id==='after')showSpecimen(bookIndex+(id==='after'?1:-1))
 if(id==='rotate'){autorotate=!autorotate;e.target.textContent=autorotate?'Stop rotation':'Rotate'}
}
plate.onpointerdown=e=>{manualTurn=[e.clientX,e.clientY];plate.setPointerCapture(e.pointerId)}
plate.onpointermove=e=>{if(manualTurn){azimuth+=(e.clientX-manualTurn[0])*.012;altitude=clamp(altitude+(e.clientY-manualTurn[1])*.009,-1.25,1.25);manualTurn=[e.clientX,e.clientY]}}
plate.onpointerup=plate.onpointercancel=()=>manualTurn=null

portrait.onpointerdown=e=>{manualTurn=[e.clientX,e.clientY];portrait.setPointerCapture(e.pointerId)}
portrait.onpointermove=e=>{if(manualTurn){azimuth+=(e.clientX-manualTurn[0])*.012;altitude=clamp(altitude+(e.clientY-manualTurn[1])*.009,-1.5,1.5);manualTurn=[e.clientX,e.clientY]}}
portrait.onpointerup=portrait.onpointercancel=()=>manualTurn=null
