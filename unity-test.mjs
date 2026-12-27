import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=name=>fs.readFileSync('src/'+name+'.js','utf8')
const ui=source('ui')
const helpers=ui.slice(ui.indexOf('function btn('),ui.indexOf('function render(){'))
new Function('assert',['world','ecology','guardian','sim','council'].map(source).join('\n')+'\n'+helpers+`
const P=player(0,'host'),w=habitat(),S={w},s={day:1,players:[P],worlds:{0:w}}
let code='first',tab='Land',busy=false,menu={open:false}
const saved=new Map(),sector=String
const localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)}
function send(op,opts){act(s,P,{op,...opts},1000)}
P.era=4
for(let i=122;i<=133;i++)w.tiles[i]={id:0,kind:'plot'}
assert.match(unityPanel(w),/unityHide/)
assert.equal(unityStep().op,'unityPlan')
setUnityCollapsed(true)
unityHidden.clear()
assert.equal(unityPanel(w),'')
assert.equal(unityStep(),null)
code='second'
assert.match(unityPanel(w),/unityStart/)
code='first';tab='Build'
assert.match(unityPanel(w),/unityShow/)
setUnityCollapsed(false)
busy=true;requestUnity('unityStart')
assert(!w.unity)
busy=false;flushUnity()
P.bag.ore=0;P.bag.data=0
assert(unityStep().supply)
assert.match(unityPanel(w),/Still needed · 8 ore · 4 data/)
assert.doesNotMatch(unityPanel(w),/data-op="unityNode"/)
assert.throws(()=>send('unityNode',{i:unityNext(w)}),/Need 8 ore/)
send('unityCancel')
assert(!w.unity)
send('unityStart')
Object.assign(P.bag,{ore:32,data:4,wood:24})
busy=true;requestUnity('unityNode',unityNext(w))
send('unityNode',{i:unityNext(w)})
busy=false;flushUnity()
assert.equal(w.unity.nodes.length,1)
setUnityCollapsed(true)
assert.match(unityPanel(w),/Resume Geometric Unity · 1/)
setUnityCollapsed(false)
for(let i=1;i<13;i++){
 if(i===12)assert.match(unityPanel(w),/trigger collapse/)
 if(i<12){
  assert.equal(unityStep().op,'unityNode')
  assert(advanceUnity())
  assert.equal(w.unity.nodes.length,i+1)
 }else{
  assert.equal(unityStep().op,'unityFinish')
  assert(!w.singularity)
  requestUnity('unityNode',unityNext(w))
 }
}
assert.equal(w.unity.nodes.length,13)
assert(w.singularity)
assert.equal(unityPanel(w),'')
`)(assert)
console.log('Unity dismissal, shortages, sync, cancellation, resumption and all 13 nodes passed')
