// Standard browser Gamepad layout. Poll once per rendered frame.
let padDown=[],padRepeat=0,padIndex=0,padArea='panel',padActive=false,padCursor=0,padLast=0,padKeys={}
let mapPointer=null,mapPointerX=0,mapPointerY=0,mapPointerMode=true,mapPointerMoved=false
function hideMapPointer(){if(mapPointer)mapPointer.hidden=true}
function updateMapPointer(x,z,dt){
 if(!mapPointer){
 mapPointer=document.createElement('div');mapPointer.setAttribute('aria-hidden','true')
 mapPointer.style.cssText='position:fixed;z-index:2147483647;width:24px;height:24px;border:2px solid #f4f4cf;border-radius:50%;box-shadow:0 0 0 2px #173c35,0 0 12px #d8f99a;pointer-events:none;transform:translate(-50%,-50%);background:radial-gradient(circle,#e8ffb0 0 2px,transparent 3px);'
 document.body.append(mapPointer);mapPointerX=W*.45;mapPointerY=H*.45
 }
 if(x||z){mapPointerMode=true;mapPointerMoved=true;mapPointerX=clamp(mapPointerX+x*Math.abs(x)*dt*750,12,innerWidth-12);mapPointerY=clamp(mapPointerY+z*Math.abs(z)*dt*750,12,innerHeight-12)}
 mapPointer.hidden=!mapPointerMode;mapPointer.style.left=mapPointerX+'px';mapPointer.style.top=mapPointerY+'px'
 if(!wide&&mapPointerMode&&(x||z)&&document.elementFromPoint(mapPointerX,mapPointerY)===canvas){
 let edge=48,dx=mapPointerX<edge?-(edge-mapPointerX)/edge:mapPointerX>W-edge?(mapPointerX-W+edge)/edge:0,dz=mapPointerY<edge?-(edge-mapPointerY)/edge:mapPointerY>H-edge?(mapPointerY-H+edge)/edge:0
 if(dx||dz){cx=clamp(cx+(dx*cos(angle)+dz*sin(angle))*dt*8,MIN,MAX);cz=clamp(cz+(-dx*sin(angle)+dz*cos(angle))*dt*8,MIN,MAX);dirty=true}
 }
}
function clickMapPointer(){
 let el=document.elementFromPoint(mapPointerX,mapPointerY),control=el?.closest('button,a,select')
 if(control){if(control.tagName==='SELECT'){control.selectedIndex=(control.selectedIndex+1)%control.options.length;control.dispatchEvent(new Event('change',{bubbles:true}))}else control.click();return}
 if(el!==canvas)return
 if(wide>0){selectStar({clientX:mapPointerX,clientY:mapPointerY});return}
 let p=surveyPoint(mapPointerX,mapPointerY);if(p){selectPoint(p);if(tab!=='Terrain')tab='Land';render()}
}
const dead=x=>Math.abs(x||0)<.18?0:x
function focusPad(){
 document.querySelectorAll('.gamefocus').forEach(el=>el.classList.remove('gamefocus'))
 if(!padActive)return
 let group=padArea==='panel'?panel:padArea==='header'?document.querySelector('header'):nav
 let els=[...group.querySelectorAll('button,select,a')]
 if(!els.length)return
 padIndex=(padIndex%els.length+els.length)%els.length
 let el=els[padIndex]
 el.classList.add('gamefocus');el.scrollIntoView({block:'nearest',inline:'nearest'})
 return el
}
function gamepad(dt,now,device){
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
 hideMapPointer();
 if(padActive){padActive=false;focusPad();$('pad').hidden=true}
 padDown=[];padKeys={};return
 }
 let buttons=pad.buttons.map(x=>x.pressed||x.value>.55),press=i=>buttons[i]&&!padDown[i]
 let [x=0,z=0,u=0,v=0]=pad.axes.map(dead),map=P.mode==='map'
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
 if(P.mode!=='surface')padWalk=false
 if(P.mode==='surface'&&press(1)){
 padWalk=!padWalk
 if(!padWalk)padMenu('Explore')
 padDown=buttons;return
 }
 if(padWalk&&(press(4)||press(5)||press(8)))padWalk=false
 if(padWalk){
 if(press(12))padMenu('Life')
 if(press(13))padMenu('Land')
 if(press(14)&&S.w)harvestHere()
 if(press(15))trackCat=!trackCat
 if(press(0))padMenu('Explore')
 }else{
 if(press(8)){mapPointerMode=false;hideMapPointer();padArea=padArea==='header'?'panel':'header';padIndex=0;focusPad()}
 if(press(4)||press(5)){
 mapPointerMode=false;hideMapPointer();
 let tabs=[...nav.querySelectorAll('button')],j=tabs.findIndex(a=>a.dataset.v===tab)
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
 if(press(0)&&map&&mapPointerMode&&mapPointerMoved){clickMapPointer()}else if(press(0)){let el=focusPad();if(el?.tagName==='SELECT'){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change',{bubbles:true}))}else{padIndex=0;el?.click()}focusPad()}
 if(press(1)){tab=map?'Land':'Explore';padIndex=0;padArea='panel';render()}
 }
 if(map){
 if(press(10)){mapPointerMode=!mapPointerMode;if(!mapPointerMode)hideMapPointer();else{mapPointerMoved=true;updateMapPointer(0,0,dt)}}
 if(u&&!wide){angle+=u*dt*1.8;dirty=true}
 if(v){if(wide>0||zoom<=.501&&v>0){if(!wide)focusWorld=P.k;wide=clamp(wide+v*dt*.72,0,1);dirty=true}else{zoom=clamp(zoom-v*dt,.5,2.5);dirty=true}}
 if(press(2)){tab='Build';padIndex=0;render()}
 if(press(3)){tab='Life';padIndex=0;render()}
 if(press(7)){overlay=!overlay;dirty=true}
 }else{
 yaw+=u*dt*2.3*sensitivity/.004;pitch=clamp(pitch-v*dt*1.7*sensitivity/.004,-1.566,1.566)
 padKeys={KeyW:Math.max(0,-z),KeyS:Math.max(0,z),KeyA:Math.max(0,-x),KeyD:Math.max(0,x),ShiftLeft:buttons[10]||buttons[6],Space:buttons[2]}
 if(typeof buildMode!=='undefined'&&buildMode){
 if(press(7))editBlock(false)
 if(press(6))editBlock(true)
 if(press(11))selectMaterial(chosen+1)
 }else{
 if(press(7))attack()
 if(press(11)&&P.mode==='surface')takeOffer()
 }
 if(press(3)&&P.mode==='surface')send('scan')
 if(press(6)&&P.weapon)panel.querySelector('[data-op=track]')?.click()
 }
 let hint=padWalk?'Start zoom out · ↑ Life  ↓ Land  ← Harvest  → Yuzu  B menus':P.mode==='surface'?'Start zoom out · B full view    LS move    RS aim    X jump    LB / RB tabs':map?'LS cursor · A click · RS rotate / zoom · D-pad menus · L3 toggle cursor · Start walk':'LS move    RS look    X jump    RT attack    A select    ☰ help'
 if($('pad').textContent!==hint)$('pad').textContent=hint
 padDown=buttons
}
document.addEventListener('pointerdown',()=>{hideMapPointer();mapPointerMoved=false;padActive=false;padWalk=false;padKeys={};$('pad').hidden=true;focusPad()})

// Raw mapping is local to the browser and the controller's reported model.
let attached=null,padError='',custom=null,learning=-1,neutral=[],released=false,bindings=[],padWalk=false
const actions=['Confirm / A','Back / B','Jump / X','Scan / Y','Previous tab / LB','Next tab / RB','Remove / LT','Place / RT','View','Menu','Left stick press','Right stick press','D-pad up','D-pad down','D-pad left','D-pad right','Left stick right','Left stick down','Right stick right','Right stick down']
function connection(pad){
 if(pad===attached||pad&&attached&&pad.index===attached.index&&pad.id===attached.id)return
 if(attached&&!pad)tell('Controller disconnected • keyboard and mouse active')
 startAt=null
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
