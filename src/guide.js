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
portrait.setAttribute('aria-label','Yuzu, the illustrated valley guardian')
plate.after(portrait)
function misoPortrait(t){
 let g=portrait.getContext('2d'),beat=t%6000,mode=beat<3000?'walk':beat<4700?'idle':beat<5600?'rest':'idle',step=mode==='walk'?Math.floor(t*.012)%16:0
 g.clearRect(0,0,850,490)
 disk(g,425,425,190,'#26361f55',35)
 g.strokeStyle='#ffe897';g.lineWidth=4
 for(let j=0;j<2;j++){
 g.beginPath();g.ellipse(425,425,207+j*21+6*sin(t*.003),47+j*7,0,0,tau);g.stroke()
 }
 let tile=yuzuModelTile(mode,step,azimuth,clamp(altitude,-.65,.85))
 if(tile)g.drawImage(tile,198,12,454,454)
 else if(catImage.naturalWidth)g.drawImage(yuzuSkin(12),198,12,454,454)
}
function showSpecimen(i){
 bookIndex=(i+records.length)%records.length
 let [type,name,habitat,behavior]=records[bookIndex]
 document.getElementById('specimen').value=bookIndex
 let guardian=type==='miso'
 portrait.hidden=true;plate.hidden=false
 document.getElementById('rotate').hidden=false
 portrait.setAttribute('aria-label',name)
 document.getElementById('notes').innerHTML='<small>'+habitat+' · '+(bookIndex+1)+' / '+records.length+'</small><p>'+behavior+'</p>'+ '<p>Drag to turn the model.</p>'
 azimuth=-.44;altitude=.16
}
function openFieldGuide(){
 if(!menu.open)escapeMenu()
 fieldGuide.showModal();showSpecimen(bookIndex)
 try{bookPainter??=animalLayer(plate)}catch{bookPainter=null}
 let last=performance.now()
 function loop(t){
 if(!fieldGuide.open)return
 if(autorotate&&!manualTurn)azimuth+=Math.min(80,t-last)*.00037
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
fieldGuide.onchange=e=>{e.stopPropagation();showSpecimen(+e.target.value)}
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
portrait.onpointermove=e=>{if(manualTurn){azimuth+=(e.clientX-manualTurn[0])*.012;altitude=clamp(altitude+(e.clientY-manualTurn[1])*.009,-.65,.85);manualTurn=[e.clientX,e.clientY]}}
portrait.onpointerup=portrait.onpointercancel=()=>manualTurn=null
