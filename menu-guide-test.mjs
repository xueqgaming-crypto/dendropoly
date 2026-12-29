import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read=f=>fs.readFileSync('src/'+f,'utf8')
const ui=read('ui.js'),progress=read('progress.js'),pause=read('menu.js')
const panel={innerHTML:'',scrollTop:0,querySelector:()=>null}
const nav={innerHTML:''},stats={textContent:''}
const mock={console,S:null,P:null,panel,nav,tab:'Land',lifeGroup:-1,showControlDetails:false,selected:133,cinema:false,labels:false,terrainTool:'harvest',reduce:false,quality:1,graphicsMode:"Auto",sensitivity:.004,from:'wood',into:'ore',
 guide:true,interiorRoom:false,buildMode:false,trackCat:false,
 localStorage:{},pos:[7,0,7],focusPad:()=>{},$:()=>stats,sector:i=>'P'+i,enterableBuilding:()=>false,guardianMenu:()=>'<h1>Yuzu</h1>',harvestButton:()=>'<button>Harvest</button>',mappingUI:()=>'<button>Remap controller</button>',metrics:()=>'',crewCards:()=>'',fieldSelect:()=>'<select>Parcel</select>',buildingMenu:()=>'',myPlot:()=>null,options:(a)=>a.join(' '),surfaceY:()=>0,
 milestones:()=>[['oak',true,'Stock willow oak'],['pool',false,'Reed wetland']],
 recommend:()=>({label:'Build Reed wetland',op:'build',opts:{i:133,v:'pool'},why:'4 wood'}),
 costText:o=>Object.entries(o).map(([k,v])=>v+" "+k).join(" · "),
 unityStep:()=>null,unityPanel:()=>'',ecologyGate:()=>null}
vm.createContext(mock)
vm.runInContext(read('world.js'),mock)
vm.runInContext(
 ui.slice(ui.indexOf('function btn('),ui.indexOf('// A local panel preference'))+
 progress.slice(0,progress.indexOf('function follow()'))+
 read('defense.js').split('function combatUpdate')[0]+
 ui.slice(ui.indexOf('let parcelOptions='),ui.indexOf('document.onchange='))+
 ';globalThis.paintUI=render;',mock)
mock.P=vm.runInContext('({id:0,era:1,k:0,mode:"map",pop:0,bag:Object.fromEntries(resources.map(r=>[r,20])),coins:12,parts:[]})',mock)
mock.S={p:mock.P,w:{tiles:{133:{id:0,kind:'plot'}},life:Object.fromEntries(vm.runInContext('Object.keys(web)',mock).map(x=>[x,0])),event:'Clear',soil:70,clean:70,health:65,litter:3,herd:0,cats:0,bees:0,weeds:0,marks:{},raids:{},miso:{},picked:{}},crew:[mock.P],day:3,colonies:[0]}
mock.paintUI()
assert.equal((nav.innerHTML.match(/data-op="tab"/g)||[]).length,5)
assert.match(nav.innerHTML,/>Develop</)
assert.match(nav.innerHTML,/>Progress</)
assert.match(nav.innerHTML,/>More</)
assert.ok(panel.innerHTML.indexOf('Next step')<panel.innerHTML.indexOf('Parcel options'))
assert.match(panel.innerHTML,/data-op="focusGuide" data-v="133"/)
assert.match(panel.innerHTML,/Build Reed wetland/)
assert.match(panel.innerHTML,/data-op="guide"/)
mock.tab='More';mock.paintUI()
for(let name of ['Yuzu','Terrain','Trade','Crew','Rivalry','Settings'])assert.ok(panel.innerHTML.includes('data-v="'+name+'"'),'More links '+name)
assert.ok(!panel.innerHTML.includes('data-v="Orbit"'))
mock.P.era=6;mock.paintUI(); assert.ok(panel.innerHTML.includes('data-v="Orbit"'))
mock.tab='Life';mock.lifeGroup=0;mock.paintUI()
assert.match(panel.innerHTML,/class="life-categories"/)
assert.match(panel.innerHTML,/fungus/)
assert.ok(!panel.innerHTML.includes('data-v="fish"'))
mock.lifeGroup=3;mock.paintUI()
assert.match(panel.innerHTML,/Freshwater/)
assert.match(panel.innerHTML,/Bluegill/)
assert.ok(!panel.innerHTML.includes('data-v="fungus"'))
mock.tab='Era';mock.paintUI()
assert.match(panel.innerHTML,/[0-9]+ of [0-9]+ goals complete/)
assert.match(panel.innerHTML,/Previous eras/)
mock.tab='Settings';mock.paintUI()
assert.match(panel.innerHTML,/Hide HUD/)
assert.match(panel.innerHTML,/Select/)
assert.ok(!panel.innerHTML.includes('data-op="bench"'))
mock.showControlDetails=true;mock.paintUI()
assert.match(panel.innerHTML,/data-op="bench"/)
mock.P.mode='surface';mock.tab='Explore';mock.paintUI()
assert.match(nav.innerHTML,/>Explore</)
mock.P.mode='flight';mock.tab='Explore';mock.paintUI()
assert.match(panel.innerHTML,/Launch|In transit/)
const slotState=[{code:'abc',era:2,day:8,k:0,players:1},null,null]
const menu={innerHTML:'',dataset:{},querySelector:()=>({textContent:'',focus(){}})}
Object.assign(mock,{slots:()=>slotState,code:'abc',menu,choosing:false,menuPage:'',pendingSlot:-1})
vm.runInContext(pause.slice(pause.indexOf('function menuButton'),pause.indexOf('menu.oncancel'))+';globalThis.pausePaint=paintMenu;',mock)
mock.pausePaint()
assert.match(menu.innerHTML,/Resume/)
assert.match(menu.innerHTML,/Saved worlds/)
assert.doesNotMatch(menu.innerHTML,/Delete world/)
mock.pausePaint('saves')
assert.match(menu.innerHTML,/Manage/)
assert.match(menu.innerHTML,/New world/)
assert.doesNotMatch(menu.innerHTML,/Delete world/)
mock.pausePaint('slot',0)
assert.match(menu.innerHTML,/Delete world/)
menu.dataset.action='reset';mock.pausePaint('confirm',0)
assert.match(menu.innerHTML,/cannot be undone/)
assert.match(menu.innerHTML,/Erase and restart/)
console.log('Simplified guide, dock, contextual Life, settings, progress and save-menu paths passed.')
