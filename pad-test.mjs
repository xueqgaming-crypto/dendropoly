import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const target={setAttribute(){},addEventListener(){},style:{},classList:{add(){},remove(){}}}
const mock={window:target,canvas:target,buildMode:false,interiorRoom:null,cinema:false,menu:{},fieldGuide:{},frontierDialog:null,wide:0,lift:0,choosing:false,W:1200,H:800,innerWidth:1200,innerHeight:800,greetAt:()=>false,performance:{now:()=>time},S:{w:{}},P:{mode:'map'},navigator:{},document:{elementFromPoint:()=>button,createElement:()=>target,body:{append(){}},addEventListener(){},querySelectorAll:()=>[],querySelector:()=>mock.panel},panel:{contains:()=>false,querySelectorAll:()=>[button]},nav:{querySelectorAll:()=>[button,button2]},$:()=>({}),selected:133,angle:0,zoom:1,dirty:false,tab:'Land',render(){},cos:Math.cos,sin:Math.sin,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),cx:0,cz:0,yaw:0,pitch:0,sensitivity:.004,attack(){mock.hit=true},send(x){mock.scan=x}}
let button={tagName:"BUTTON",closest(){return this},classList:{add(){},remove(){}},scrollIntoView(){},dataset:{v:'Land'},click(){mock.clicked=true}},button2={dataset:{v:'Build'},click(){mock.tab='Build'}}
vm.createContext(mock)
vm.runInContext(fs.readFileSync('src/world.js','utf8'),mock)
vm.runInContext(fs.readFileSync('src/pad.js','utf8'),mock)
let time=0
function step(btn,axes=[0,0,0,0]){mock.gamepad(.05,time+=250,{buttons:Array.from({length:17},(_,i)=>({pressed:btn===i})),axes})}
step(0);assert(mock.clicked);step(5);assert.equal(mock.tab,'Build')
let hudClass
mock.document.body.classList={toggle:(name,value)=>{if(name==='clean-hud')hudClass=value}}
step(8);assert.equal(hudClass,true);assert(vm.runInContext('cleanHud',mock))
step(8);assert.equal(hudClass,true,'holding Select should not repeat')
step(-1);step(8);assert.equal(hudClass,false);assert(!vm.runInContext('cleanHud',mock))
step(-1)
mock.document.elementFromPoint=()=>mock.canvas;mock.canvas.closest=()=>null;mock.surveyPoint=()=>null
let holeClicks=0
mock.singularityClick=()=>{holeClicks++;return true}
vm.runInContext('mapPointerMode=true;mapPointer.hidden=false',mock)
step(0);assert.equal(holeClicks,1,'A on map uses black hole hit test before land selection')
step(-1);mock.document.elementFromPoint=()=>button
mock.P.mode='surface';mock.singularityAtScreen=(x,y)=>{assert.equal(x,mock.W/2);assert.equal(y,mock.H/2);holeClicks++;return true}
step(0);assert.equal(holeClicks,2,'A on the first-person reticle uses black hole hit test')
step(-1);mock.P.mode='map';delete mock.singularityAtScreen;delete mock.singularityClick
let confirmed=0,closed=0,selectedChoice=-1
const choice=(j)=>({disabled:false,click:()=>{confirmed++;selectedChoice=j},focus(){}})
const prompt={dataset:{padIndex:'0'},querySelectorAll:()=>[choice(0),choice(1)],remove:()=>closed++}
mock.document.getElementById=id=>id==='singularityPrompt'?prompt:null
step(0);assert.equal(confirmed,1);assert.equal(selectedChoice,0)
step(-1);step(13);step(-1);step(0);assert.equal(selectedChoice,1)
step(-1);step(1);assert.equal(closed,1);step(-1)
mock.document.getElementById=()=>null
console.log('Select toggles clean HUD; map and surface A target the singularity; A/B choose its dialog')
mock.document.getElementById=()=>null
mock.tell=()=>{}
const tool=()=>vm.runInContext('terrainTool',mock)
step(3);assert.equal(tool(),'excavate')
step(3);assert.equal(tool(),'excavate')
assert.equal(vm.runInContext('desktopTool',mock),'grow')
step(-1,[1,0,0,0]);assert(vm.runInContext("mapPointerX>W*.45",mock))
mock.P.mode='surface';step(2,[0,-1,1,0]);assert(vm.runInContext('padKeys.Space&&padKeys.KeyW===1',mock));assert(mock.yaw>0)
mock.P.weapon="bow";step(7);assert(mock.hit);mock.P.weapon=null;step(3);assert.equal(tool(),'harvest');assert.notEqual(mock.scan,'scan')
mock.P.mode='flight';step(-1,[1,0,0,-1]);assert(mock.pitch>0);assert(vm.runInContext('padKeys.KeyD===1',mock))
console.log('Gamepad mapping checks passed')
mock.P.mode='surface'
mock.takeOffer=()=>mock.claimed=true;mock.harvestHere=()=>mock.harvested=true
mock.fieldPanel=name=>mock.field=name
mock.tell=()=>{}
mock.localStorage={}
vm.runInContext('let trackCat=false,chosen=1',mock)
step(1);step(14);assert(mock.harvested);step(11);assert(mock.claimed)
step(12);assert.equal(mock.field,'Life')
mock.editBlock=r=>mock.remove=r
vm.runInContext('buildMode=true',mock)
step(7);assert.equal(mock.remove,false)
step(6);assert.equal(mock.remove,true)
let usb={connected:true,id:'USB test controller',index:1,buttons:Array.from({length:16},()=>({pressed:false,value:0})),axes:[0,0,0,0],mapping:'standard'}
mock.navigator.getGamepads=()=>[null,usb]
mock.gamepad(.016,5000)
assert.equal(vm.runInContext('attached.id',mock),usb.id)
mock.configurePad('remap')
for(let j=0;j<20;j++){
 mock.gamepad(.016,5010+j)
 if(j<16)usb.buttons[15-j]={value:1,pressed:true}
 else usb.axes[j-16]=1
 mock.gamepad(.016,5020+j)
 if(j<16)usb.buttons[15-j]={value:0,pressed:false}
 else usb.axes[j-16]=0
}
assert.equal(JSON.parse(mock.localStorage['layout:'+usb.id])[0].b,15)
mock.navigator.getGamepads=()=>[]
mock.gamepad(.016,5100)
assert.equal(vm.runInContext('attached',mock),null)
mock.navigator.getGamepads=()=>[usb]
mock.gamepad(.016,5200)
assert.equal(vm.runInContext('custom[0].b',mock),15)
console.log('Controller detection, disconnect, reconnect, remapping, first-person shortcuts and block triggers passed')
// A tap triggers a two-stage view change, while a hold only pauses.
Object.assign(mock,{performance:{now:()=>time},choosing:false,cinema:false,changingView:false,wide:0,lift:0,reduce:false,cx:8,cz:8,walkArgs:i=>({i}),escapeMenu:()=>mock.paused=true})
mock.P.mode='map';mock.P.k=0
vm.runInContext('buildMode=false;padDown=[];padActive=true;padWalk=false',mock)
mock.send=(op,opts)=>{mock.lastOp=op;mock.P.mode=op==='walk'?'surface':'map';mock.finishTravel(true)}
step(9);step(-1);mock.travelFrame(time+250);assert(mock.zoom>1&&mock.zoom<3.25)
time+=550;mock.travelFrame(time);assert.equal(mock.lastOp,'walk')
time+=700;mock.travelFrame(time);assert.equal(mock.lift,0)
step(9);step(-1);time+=550;mock.travelFrame(time);assert.equal(mock.lastOp,'return')
time+=700;mock.travelFrame(time);assert.equal(mock.zoom,1)
step(9);step(9);step(9);step(9);assert(mock.paused)
console.log('Start tap, interpolated view change, return zoom and hold-to-pause passed')
let launched=0
mock.$=id=>id==='begin'?{click:()=>launched++}:{}
mock.choosing=true;mock.navigator.getGamepads=()=>[]
mock.gamepad(.016,8000)
usb.buttons[6]={pressed:true,value:1} // custom Start binding
mock.navigator.getGamepads=()=>[usb]
mock.gamepad(.016,8100);mock.gamepad(.016,8200)
assert.equal(launched,1)
assert(vm.runInContext('enterAfterJoin',mock))
console.log('First detected Start launches exactly once with saved remapping')

// Yuzu's normal steps never rumble. Repeated frames at the same destination
// cannot retrigger an arrival, even when the cooldown has expired.
const guardian=fs.readFileSync('src/miso.js','utf8')
const pulses=[]
mock.recordPulse=(_,pulse)=>pulses.push(pulse)
vm.runInContext(guardian.slice(guardian.indexOf('let yuzuPulseAt'),guardian.indexOf('function yuzuCameraPulse'))+`
 const reduce=false,printWorld='test',pos=[0,0,0]
 padActive=true;attached={connected:true,vibrationActuator:{playEffect:recordPulse}}
 P.mode='surface';stewardshipBeam=null
`,mock)
const impact=(f,arrive,x=0)=>{time+=1000;vm.runInContext('yuzuImpact('+JSON.stringify({m:{arrive},x,z:0,f})+',0)',mock)}
for(let i=0;i<12;i++)impact(.5,1)
impact(1,1,5)
assert.equal(pulses.length,0)
impact(1,1)
impact(1,2)
for(let i=0;i<6;i++)impact(1,1)
assert.equal(pulses.length,1)
assert.equal(pulses[0].duration,32)
assert(pulses[0].strongMagnitude<=.06&&pulses[0].weakMagnitude<=.1)
console.log('Quiet guardian steps, proximity and arrival cooldown passed')
