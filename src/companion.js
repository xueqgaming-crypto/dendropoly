// One shared rig serves the valley, overhead camera and field guide.
let companionRig=null
import('/yuzu-engine.js?v=proportions17').then(module=>{
 companionRig=module
 module.preload()
}).catch(error=>console.warn('Yuzu rig unavailable',error.message))

function rigMotion(mode){
 return mode==='dash'?'run':mode==='wait'?'alert':mode
}
function rigDetail(){
 return graphicsMode==='Auto'?(canvasResolution<.8?'low':'medium'):graphicsMode.toLowerCase()
}
function companionHeading(state){
 return Math.atan2(state.dz,state.dx)
}
function companionGround(state,size,heading,lateral=1){
 const c=cos(heading),s=sin(heading)
 return (forward,side)=>{
  side*=lateral
  const x=state.x+size*(c*forward+s*side)
  const z=state.z+size*(s*forward-c*side)
  return clamp((Math.max(0,surfaceY(x,z,P.k))-state.y)/size,-.105,.105)
 }
}
function surfaceCompanion(gl,state,size,time){
 if(!companionRig)return false
 const heading=companionHeading(state)
 const mode=rigMotion(yuzuPoseState(state,0,time)[0])
 return companionRig.surface(gl,{
  dx:state.x-pos[0],dy:state.y-cameraY-.016*size,dz:state.z-pos[2],
  size,heading,mode,time,speed:state.speed,yaw,pitch,aspect:W/H,
  storm:front,detail:rigDetail(),ground:companionGround(state,size,heading)
 })
}

// Mask the overhead rig with the same canopy alpha and cut height as the terrain.
let companionMask
function overheadCompanion(g,state,r,time,mode,X,Y){
 if(!companionRig)return false
 const heading=companionHeading(state)
 // A positive map Z projects down. Three rotates local +X toward -Z.
 const theta=heading+angle,tilt=mapTilt
 const model=companionRig.preview(rigMotion(mode),-theta,tilt,mapRoll,time,
  {pixels:r,speed:state.speed,detail:rigDetail(),ground:companionGround(state,r/scale(),heading,-1)})
 if(!model)return false
 const span=2*r/(1.37*.72),offset=.45*r*cos(tilt)
 // Undo the inspection camera's framing offset in rolled screen space.
 const u=-.056*r*cos(theta),v=-offset-.056*r*sin(theta)*sin(tilt)
 const left=u*cos(mapRoll)-v*sin(mapRoll)-span/2
 const top=u*sin(mapRoll)+v*cos(mapRoll)-span/2
 let source=model
 for(const treeHit of treeHits){
  const {A,B,Ht,id,loss}=treeHit
  if(id==null||loss>=1||A+Ht*.35<X+left||A-Ht*.35>X+left+span||B<Y+top||B-Ht>Y+top+span)continue
  if((treeHit.X-state.x)*sin(angle)+(treeHit.Z-state.z)*cos(angle)<=0)continue
  if(source===model){
   companionMask??=document.createElement('canvas')
   if(companionMask.width!==model.width)companionMask.width=companionMask.height=model.width
   const m=companionMask.getContext('2d')
   m.clearRect(0,0,model.width,model.width);m.drawImage(model,0,0)
   source=companionMask
  }
  const m=source.getContext('2d')
  m.save();m.scale(model.width/span,model.height/span);m.translate(-X-left,-Y-top)
  m.globalCompositeOperation='destination-out'
  if(loss){m.beginPath();m.rect(A-Ht,B-Ht*(1-loss),Ht*2,Ht*(1-loss)+2);m.clip()}
  tree(m,A,B,Ht,id)
  m.restore()
 }
 g.drawImage(source,left,top,span,span)
 return true
}
