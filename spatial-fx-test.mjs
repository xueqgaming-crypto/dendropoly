import assert from 'node:assert/strict'
import fs from 'node:fs'

const read=name=>fs.readFileSync('src/'+name+'.js','utf8')
const render=read('render'),pad=read('pad')
const scaleSource=render.slice(render.indexOf('const SPATIAL_FX_SCALE='),render.indexOf('let canvasResolution='))
const beamSource=pad.slice(pad.indexOf('function emitBurnBits('),pad.indexOf('// Desktop stewardship shares'))
const impactSource=pad.slice(pad.indexOf('function drawTerrainImpact('))
const gravitySource=render.slice(render.indexOf('function drawInfall('),render.indexOf('function drawUnityEvent('))
const distortionSource=render.slice(render.indexOf('let horizonStrength='),render.indexOf('function singularityProximity('))

// Exercise actual rendering functions instead of relying only on reduced
// literals. The Canvas stand-in counts draw calls and verifies the math stays
// finite on a deterministic world. Only terrain and gameplay services are mocked.
new Function('assert',scaleSource+`
const sin=Math.sin,cos=Math.cos,tau=2*Math.PI,W=1280,H=720
let reduce=false,wide=0,buildMode=false,travel=false,choosing=false,frontierDialog=false,lift=0,
  failedGL=false,cleanHud=true,padActive=false,mapPointerX=640,mapPointerY=420,code='fx-test',
  P={k:0,mode:'map'},menu={open:false},rtPulse=null,stewardshipBeam=null,
  demolition=null,cutAnchor={x:2,y:0,z:2},lastCutParticle=0,cutParticles=[],beamBursts=[],
  quality=1,canvasResolution=1,mapRoll=.23,mapTilt=.58,pitch=.4,singularityHit={x:640,y:360,r:90}
const counts={},contexts=[],gradient={addColorStop(){}}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const rand=x=>(Math.sin(x*12.9898)*43758.5453%1+1)%1
const scale=()=>100,surfaceY=()=>0,project=(x,y,z)=>[640+x*4,420-y*5+z*4,1]
const validPlot=()=>false,inBounds=()=>true,indexAt=()=>0,tx=()=>0,tz=()=>0
const drawFormation=()=>{},drawBalanceSense=()=>{},cutProgress=()=>.5
function createContext(){
 const count={}
 const g=new Proxy({count},{get(t,k){
  if(k in t)return t[k]
  if(k==='createRadialGradient'||k==='createLinearGradient')return (...args)=>{assert(args.every(Number.isFinite));count[k]=(count[k]||0)+1;return gradient}
  return (...args)=>{count[k]=(count[k]||0)+1;for(const x of args)if(typeof x==='number')assert(Number.isFinite(x),String(k)+' has non-finite coordinate')}
 }})
 contexts.push(g)
 return g
}
const disk=(g,x,y,r)=>{g.beginPath();g.ellipse(x,y,r,r,0,0,tau);g.fill()}
let canvas={},cache={},valley={},copy
const document={createElement(){copy={width:0,height:0,getContext:()=>createContext()};return copy}}
`+beamSource+impactSource+gravitySource+distortionSource+`
assert.equal(SPATIAL_FX_SCALE,.5)
for(const original of [2,12,18,40,48,72,144])assert.equal(fxCount(original),original/2)
for(const kind of ['grow','harvest','excavate','flora','fauna']){
 for(const length of [85,260,500,1400])for(let frame=1;frame<70;frame++){
  const segments=beamStreamSegments(length,frame*37,kind)
  const oldPackets=9*Math.max(5,Math.min(13,Math.ceil(length/43)))
  // Wrapped packets split in two, but count only each packet's moving head.
  const packets=segments.filter(q=>q.b<1)
  assert(packets.length<=oldPackets*.5&&packets.length>=oldPackets*.44)
  assert(segments.every(q=>q.a>=0&&q.b<=1&&q.a<q.b))
  assert(segments.some(q=>q.lane===0)&&segments.some(q=>q.lane===7||q.lane===8))
  const endpoints=[beamWavePoint(0,0,100,50,0,frame*37,kind),beamWavePoint(0,0,100,50,1,frame*37,kind)]
  assert.deepEqual(endpoints,[[0,0],[100,50]])
 }
 for(const mode of ['map','surface'])for(const quiet of [false,true]){
  P.mode=mode;reduce=quiet;cutParticles=[];plasmaMotes=[];plasmaOrigin=null;beamScatter=[]
  const now=1000
  stewardshipBeam={kind,point:{x:2,y:0,z:2,i:0},at:now}
  const g=createContext()
  drawStewardshipBeam(g,now)
  assert(g.count.stroke>=3,kind+' core beam must render')
  assert(g.count.createRadialGradient>=7,kind+' plasma emitter and glow must render')
  assert(g.count.fillRect>=7,kind+' spatial feedback must render')
 }
}
reduce=false;cutParticles=[]
emitBurnBits({x:0,y:0,z:0},100,18)
assert.equal(cutParticles.length,9)
for(let i=0;i<20;i++)emitBurnBits({x:0,y:0,z:0},i*65,18)
assert.equal(cutParticles.length,72)
assert(new Set(cutParticles.map(p=>p.type)).size===3)
P.mode='map';canvasResolution=1
let g=createContext()
drawInfall(g,640,360,90,0,15,{start:1,infallDay:1,infall:[]},1)
assert.equal(g.count.stroke,43,'high-detail black-hole streamlines are down from 86 to 43')
assert.equal(g.count.createRadialGradient,2,'black-hole halo stays visible')
g=createContext();canvasResolution=.7
drawInfall(g,640,360,90,0,15,{start:1,infallDay:1,infall:[]},1)
assert.equal(g.count.stroke,21,'low-detail streamlines are down from 42 to 21')
g=createContext();canvasResolution=1
drawHorizonDistortion(g,1000,1,false);drawHorizonDistortion(g,1150,1,false)
assert(copy&&Math.abs(copy.width*copy.height/(W*H*.25)-.5)<.01,'horizon copy uses half the former pixel area')
assert(g.count.drawImage>=14&&g.count.drawImage<28,'distortion remains visible with half the former bands')
`)(assert)
console.log('Five beam types, both camera modes, reduced motion, particle buffers, black-hole streamlines and distortion budgets passed')
