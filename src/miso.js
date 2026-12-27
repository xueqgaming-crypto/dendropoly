const catImage=new Image()
catImage.src='/miso'
// Preserve the hand-drawn strokes and transparent whiskers. Cache each
// finished pose for the journal, map and WebGL upload.
const yuzuSkins=[]
function yuzuSkin(frame){
 if(yuzuSkins[frame])return yuzuSkins[frame]
 const tile=document.createElement('canvas'),s=catImage.naturalWidth/4,n=512
 tile.width=tile.height=n
 const g=tile.getContext('2d')
 g.imageSmoothingQuality='high'
 g.drawImage(catImage,frame%4*s+1,(frame>>2)*s+1,s-2,s-2,1,1,n-2,n-2)
 const image=g.getImageData(0,0,n,n),p=image.data,src=p.slice(),row=n*4
 for(let i=3*row+12;i<p.length-3*row-12;i+=4){
  if(!src[i+3])continue
  const r=src[i],b=src[i+2],green=src[i+1]
  const l=.27*r+.63*green+.1*b
  const ink=clamp((140-l)/95,0,1)
  const orange=clamp((r-green-14)/64,0,1)
  const edge=clamp((src[i+3]-src[i-2*row-5])/255,0,1)
  const detail=clamp((green-(src[i-7]+src[i+9]+src[i-2*row+1]+src[i+2*row+1])*.25)*.46,-20,14)
  const glow=edge*(1-ink)
  p[i]=r+detail+orange*10+glow*42+ink*5
  p[i+1]=green+detail-orange*10+glow*29-ink*9
  p[i+2]=b+detail+6-orange*13+ink*10+glow*12
  // Jewel-green iris pixels, excluding cream fur and dark lashes.
  if(green>r+3&&green>b+10&&l>48){
   p[i]=r*.78;p[i+1]=green*1.12;p[i+2]=b+27
  }
 }
 g.putImageData(image,0,0)
 return yuzuSkins[frame]=tile
}
const gifts={spring:'Moon spring',rise:'Cedar ridge',bloom:'Sun meadow'}
function sector(i){return i<324?String.fromCharCode(65+tx(i))+(1+tz(i)):'['+tx(i)+', '+tz(i)+']'}
let catRect=null
function catLocation(){
 let m=S.w?.miso
 if(!m)return null
 let day=S.day+clamp((Date.now()+offset-S.tick)/5000,0,1.3),f=clamp((day-m.start)/(m.arrive-m.start),0,1)
 let a=lot(m.from,P.k),b=lot(m.to,P.k),at=guardianAt(m,P.k,day),u=at.u
 let x=at.x,z=at.z
 let dx=b.x-a.x,dz=b.z-a.z+(u>0&&u<1?.33*Math.PI*cos(u*Math.PI):0)
 const prev=guardianAt(m,P.k,day-.01),next=guardianAt(m,P.k,day+.01)
 let speed=Math.hypot(next.x-prev.x,next.z-prev.z)/.10
 let t=S.w.twister
 if(t){
  let g=chaseAt(t,Math.min(day,t.end??day)),prev=chaseAt(t,Math.min(day-.025,t.end??day)),blend=clamp((day-(t.end??day))/Math.max(.5,t.start+5-(t.end??day)),0,1)
  if(blend>0){dx=x-g.x;dz=z-g.z}else if(Math.hypot(g.x-prev.x,g.z-prev.z)>.0001){dx=g.x-prev.x;dz=g.z-prev.z}
  x=g.x+(x-g.x)*blend;z=g.z+(z-g.z)*blend;u=.5;speed=Math.max(speed,.65)
 }
 let y=Math.max(0,surfaceY(x,z,P.k))
 return {m,f,x,z,y,u,dx,dz,speed}
}
let prints=[],lastBeat=-1,printWorld=''
const pawUniforms=new Float32Array(40)
function updatePaws(time){
 let key=S.code+'-'+P.k+'-'+valleySeed
 if(key!==printWorld){prints=[];printWorld=key}
 let c=catLocation(),beat=Math.floor(time*.005/Math.PI)
 if(c&&c.u>0&&c.u<1&&beat!==lastBeat&&!S.paused){
 let a=Math.atan2(c.dz,c.dx),s=beat%2?1:-1,r=(1.02+.05*c.m.power)*.41
 let x=c.x+r*(.48*cos(a)-s*.292*sin(a)),z=c.z+r*(.48*sin(a)+s*.292*cos(a))
 let i=indexAt(x,z),t=terrainTiles[i],u=x-tx(i),v=z-tz(i)
 if(surfaceClass(x,z,P.k,terrainTiles)==='land'&&!t?.yard&&(!t||['plot','grove','bloom'].includes(t.kind))&&
 !streets(i,t).some(([a,b,c,d])=>Math.hypot(x-clamp(x,a,c),z-clamp(z,b,d))<.185)){
 prints.unshift({x,z,a,at:time})
 }
 }
 if(c&&beat!==lastBeat&&!S.paused&&(c.u>0&&c.u<1||c.f>.97))yuzuImpact(c,time);
 lastBeat=beat
 prints=prints.filter(p=>time-p.at<12500).slice(0,10)
 pawUniforms.fill(0)
 prints.forEach((p,i)=>{
 p.age=(time-p.at)/1000
 p.force=Math.min(1,(12.5-p.age)/3)
 pawUniforms.set([p.x,p.z,p.force,0],i*4)
 })
}
function pawDust(g,map){
 for(let {x,z,a,age,force} of prints){
 let y=surfaceY(x,z,P.k),p=project(x,y+.005,z)
 if(!p||!map&&(p[2]<.05||!canSee(x,y+.02,z)))continue
 let r=map?scale()*.132:W*.085/p[2]
 g.save();g.translate(p[0],p[1]);g.globalAlpha=force
 if(map){
 g.save();g.scale(1,.55);g.rotate(a+angle)
 for(let [u,v,w] of [[-.23,0,.57],[.17,-.67,.22],[.56,-.26,.245],[.56,.26,.245],[.17,.67,.22]]){
 disk(g,u*r,v*r,w*r,'#efc273b0');disk(g,(u-.05)*r,v*r,w*r*.93,'#482e20d9')
 }
 g.restore()
 }
 if(age<.72){
 let f=age/.72
 g.globalAlpha=(1-f)*.88
 for(let j=0;j<12;j++){
 let q=j*2.4,b=r*(.34+f*(.81+rand(j)))
 disk(g,cos(q)*b,sin(q)*b*.37-r*sin(Math.PI*f)*rand(j),r*(.08+f*.165),j%3?'#e3bb86ad':'#986943')
 }
 }
 g.restore()
 }
}
function guardianView(g,time,map){
 pawDust(g,map)
 drawYuzuHarvest(g,time,map);
 catRect=null
 let state=catLocation()
 if(!state)return
 let {m,f,x,z,y,u,dx,dz}=state,p=project(x,y,z)
 if(map&&!p)return
 let size=1.02+.05*m.power,r=map?clamp(scale()*(.98+.037*m.power),60,220):W*.66*size/Math.max(.1,p?.[2]||.1)
 let [X,Y]=p||[0,0]
 if(map&&(X<-r||X>W+r||Y<-r||Y>H+r))return
 let facing=dx*cos(map?angle:yaw)-dz*sin(map?angle:yaw),seconds=time*.001
 let walking=u>0&&u<1,frame=walking?Math.floor(seconds*8)%8:f<.061&&m.count?13:f<.15?10:f>.97?14:12
 let eating=m.meal&&time-m.meal.at<1900
 if(eating)frame=11
 let jump=f>.97?sin((f-.97)/.03*Math.PI)*r*.18:0
 if(!map){
  const distance=Math.hypot(x-pos[0],z-pos[2])
  if(distance>12.4)return
  if(drawGiant&&!failedGL&&drawGiant(state,frame,facing>0,size,jump/r,time))return
  // If the GPU model is temporarily unavailable, keep the same guardian
  // visible using the imported 3D preview or original art, with terrain LOS.
  if(!p||!canSee(x,y+size*.42,z))return
 }
 if(!p)return
 g.save();g.translate(X,Y)
 disk(g,0,0,r*.39,'#26361f55',r*.112)
 let light=g.createRadialGradient(0,-r*.28,0,0,-r*.28,r*.67)
 light.addColorStop(0,'#fff6a924');light.addColorStop(1,'#fff2aa00');g.fillStyle=light;g.fillRect(-r,-r,r*2,r*2)
 g.lineWidth=1.4;g.strokeStyle='#ffe897'
 for(let i=0;i<2;i++){
 let radius=r*(.39+.055*i+.022*sin(seconds*3))
 g.beginPath();g.ellipse(0,0,radius,radius*.32,0,0,tau);g.stroke()
 }
 if(f<.15&&m.count){
 let radius=r*(.55+f*8);g.strokeStyle='rgba(255,248,173,'+(1-f/.15)+')'
 g.beginPath();g.ellipse(0,0,radius,radius*.52,0,0,tau);g.stroke()
 }
 for(let j=0;j<8;j++){let a=j*2.4+seconds*.9;disk(g,cos(a)*r*.48,-((j*.31+seconds*.36)%1)*r,1.5,'#fff7a9')}
 let [mode,step]=yuzuPoseState(state,frame,time),heading=Math.atan2(dz,dx)+(map?angle:yaw),opts={speed:state.speed,light:front?.35:.8},tile=map?yuzuModelTile(mode,step,heading,mapTilt,mapRoll,time,opts):importedYuzu()?.preview(mode,heading,pitch,0,time,opts)
 if(tile){let span=map?size*scale()*1.46:r*1.46,tilt=map?mapTilt:pitch,roll=map?mapRoll:0;g.drawImage(tile,-span*(.5-.45/1.46*cos(tilt)*sin(roll)),-span*(.5+.45/1.46*cos(tilt)*cos(roll))-jump,span,span)}else if(catImage.naturalWidth){g.save();if(facing>0)g.scale(-1,1);g.drawImage(yuzuSkin(frame),-r*.5,-r*catFootLine(frame)-jump,r,r);g.restore()}
 if(map){
 let top=-r*(walking?.81:.99)-jump
 g.fillStyle='#19392fde';g.beginPath();g.roundRect(-34,top-18,68,19,9);g.fill()
 g.fillStyle='#ffec9b';g.font='bold 11px system-ui';g.textAlign='center';g.fillText(eating?'♥  +1':'✦  YUZU',0,top-5)
 catRect=[X,Y,r]
 }
 g.restore()
}
function guardianMenu(){
 let m=S.w?.miso
 if(!m)return '<h1>Yuzu</h1><p>Establish a settlement to awaken the guardian here.</p>'
 let log=m.history.map(h=>'<p>Day '+h.day+' · '+sector(h.i)+' · '+gifts[h.effect]+(h.storm?' · Storm shield':'')+'</p>').join('')
 let intent=m.mind?.intent||'rest',drives=m.mind?.needs;let intro='<small>World guardian · Power '+m.power+'</small><h1>Yuzu</h1><p>Behavior: '+intent+(drives?' · Energy '+Math.round((1-drives.fatigue)*100)+'%':'')+'</p><p>Heading to '+sector(m.to)+' to create a <b>'+gifts[m.action]+'</b> on day '+m.arrive+'.</p>'
 let visitor=residents.find(a=>a.wild&&a.type!=='bird'&&!m.away?.[a.seed])
 return intro+btn('Find Yuzu','locate','','main')+(visitor?btn('Feed a wild '+names[visitor.type].toLowerCase(),'guest',visitor.seed):'')+'<p>Drag wildlife onto Yuzu or use Life to feed a resident. Each meal adds strength to the next blessing.</p><b>Meals '+(m.fed||0)+' / 3</b><progress max="3" value="'+(m.fed||0)+'"></progress>'+'<p>One guardian roams this world. Higher eras strengthen blessings. Yuzu shapes unclaimed land and leaves buildings untouched.</p><hr><small>Offer 3 food · '+sector(selected)+'</small><p>Select your land and request the next blessing nearby. The current journey finishes first.</p>'+(m.request?'<p>Queued · '+gifts[m.request.effect]+' near '+sector(m.request.i)+'</p>':btn('Spring · purify water','wish','spring')+btn('Ridge · enrich soil','wish','rise')+btn('Meadow · clear vines','wish','bloom'))+'<hr><small>'+m.count+' blessings</small>'+log+'<p>The 16 most recent landscapes can coexist. Claim one to take over its care.</p><hr><small>Imported Maine Coon asset: <a href="https://vinish.dev/free-3d-models/cats" target="_blank" rel="noopener">vinish.dev</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · modified with Yuzu’s scarf, bell and materials.</small>'
}

// Yuzu: articulated, world-oriented guardian. Fur colors are sampled from
// the silver-tabby reference illustration; the geometry is not a billboard.
// Pose meshes are cached and uploaded only on demand.
const yuzuCoatPalette='fffefff7edbce5d5c9d9c2b5c7b8aec8aaa0bba69ab59f93ab9e95a591889f887da47b6e937d738b7a7288746a846c617d757177645c6f5c5461565175403c5e4b46574a475444404c4341473e3c443937372b2a000101000001000000'.match(/.{6}/g).map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255))
const yuzuCoatGrid=`000000000000840000000000000000000000000000000000
00000000ehkhb740000000000000000000000000k0000000
000009hjkknnkka480000000000000000000000mb00m0000
00000dijkjfionk84b000000000000000000000i68jk0000
0000ipsrmidagnjg9bh0000000000000000000nb6emb0000
000aheeimnibaijjiji000000000000000000km62ama6000
007754337fkidgnokmj00000000000000000kmi634ijgd00
056644446bimjinpookh000000000000000kpmg858fjib00
588874334ajnojpqqqkk000000000000000nrroc8dgfdb00
9a964333446irnqrrqpn00000000000000kpqsodbfbgda00
0754333448afprrrsrq000000000000000npmrjfdfigl680
0754433458djrrsssrp00000000000000inqkiiijokcc430
7786333348dgmrrssrn0000000000000jprrmjkqqgfka317
9a843339imigforssq000000000000000knngfgoigf84315
bd5455frrqpojkqsr0000000000000000imgb6bfii733340
a9657gssrppopmnrp0000000000000000osok8d587687430
778aeqsrmjkoqnmqr000000000000000emssloj884387300
78afkrokiikkpqnqp00000kki0000000jolllllljd333400
abbgnnmqmjiiimopn0ppqqpppnnk00kknssollllllb54400
addgknqja668bimrrpqrnmqqonprqnprogbjrllllllj6400
9adeing8768iorrrqqrnjprkgnqroorqroribjllllllb000
09bbifbd78inprrpqrqjnqnjjrqoiprmkssniailllrri000
099dddga6dfmqsponrminnkgmqpjgnrknrpsrb68jsllc200
000abge8aamsrqmonrjippjgmpoifnnipqmpo7445jllg600
0007bgbbbdqoognnpsniopjdjpmgfnkgorjkmd834csllg00
0009abddegjjjfppnrpinqmfgongdnkfmqnkik744lll8600
00097abdfffgdgrrppqjkqqjfjqidnmfgrqnjii88lll5000
000009abefffafrrrpqninrpggridomfjsropmmbglll8000
0000009aadfd9doroijjdiormikigmjimrmjkmogjllla000
000000097abaabjkmnnkgdimqifgggijorppjgkiglllc000
000000000779adfkprroogbjjgadcbdgorprpmgdailc0000
000000000009a8gkikmpqnbdba88888bknjiggia7fla0000
00000000000aafrqmjgjpof87776568bmqnkf7a878j00000
00000000000afkpqrpjgijbba989758frrrqm87900f00000
00000000000djkjjorqngc8jieb9a9aerqoqria000000000
00000000000hprniimqrf8fiiib576afjmjjjgb000000000
00000000000ikinpgcjg8digff70009giidca67000000000
00000000000jrfbijcbadgffdb00000hfqomd60000000000
00000000000foi6688digfebb000000dbfjkd60000000000
00000000000aaf85abjifeea0000000ab8bc650000000000
0000000000a558a80agffda000000000d744340000000000
0000000000a4458000fedb0000000000e733240000000000
000000000094335000edba0000000000d843240000000000
0000000000743350000da87000000000ba43230000000000
0000000000933350000da86400000000ab53130000000000
00000000009333300000a753400000000e53333300000000
00000000007333140000b955700000000f73331400000000
0000000000056550000000bd0000000000b7444900000000`.split('\n')
const yuzuFrontPalette='fbf3ecf3e3b4e3d2c3dcc5b6d0beafcfb5a4c7b2a5c3ab9dc2a58eb5a397b29787a59288ad8878a08879998276907e758b6f63807d7e7f6d657b675f7760556b5b556f534e7e3a375d4f4a593f3a5044414b3e3b413734342524000000'.match(/.{6}/g).map(s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255))
const yuzuFrontGrid=`000000000000000000000000000000000000000000000000
000000000000000000000nn0000000000000hn0000000000
000000000000000000000hfl0000000000mhbf0000000000
000000000000000000000fbfpk0000000ml9bd0000000000
000000000000000000000d93cpk0000gpp548b0000000000
00000000000000000000a6434hrmpsmpqb33368000000000
000000000000000000000b437bhprtspgb735b0000000000
000000000000000000000baachlnmsmplhbca90000000000
00000000000000000000jnheklkllpkkjkjflkc000000000
00000000000000000000mphhhcffhkgfeghffpg000000000
00000000000000000000nmkfknhbbddbknhffhg000000000
0000000000000000000ghjmmlqqd968hqohlnhee00000000
0000000000000000000clrrlhb9h414h99dlspga00000000
000000000000000000eltthknh6343338flkerth80000000
000000000000000000fnphffb6313b3136bfdfpka0000000
00000000000000000aehkpnc884338333888llhea5000000
00000000000000000cbbhhggeca87467abdfdee78a000000
0000000000000000000cf9da78acb8bcb657b6b850000000
0000000000000000000cele4448abcb87433ala800000000
00000000000000000000jpck7a355454364egph700000000
0000000000000000000cmqunnf48333345kkqohc00000000
0000000000000000000kqutqqhll5333clqqolpkc0000000
00000000000000jk00cjrstttuoolhfhnooooqnga0000000
000000000k00jmmggggpmglqooqqqqhouoonhfllc0000000`.split('\n')
const yuzuMaterial={silver:[.54,.46,.40],cream:[.89,.82,.73],dark:[.24,.20,.18],scarf:[.43,.13,.15],trim:[.23,.065,.085],gold:[.86,.58,.18],eye:[.94,.67,.22],black:[.075,.052,.047],pink:[.72,.40,.36]}
function yuzuSample(grid,palette,x,y){
 const ix=Math.round(x),iy=Math.round(y)
 const ch=grid[iy]?.[ix],idx=ch?parseInt(ch,32)-1:-1
 return idx>=0?palette[idx]:null
}
const yuzuMix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const yuzuNorm=a=>{let n=Math.hypot(...a)||1;return a.map(v=>v/n)}
const yuzuCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function yuzuFurColor(p,n,kind){
 const {silver,cream,dark}=yuzuMaterial
 let band=.5+.5*Math.sin(p[0]*35+4*Math.sin(p[1]*9)+Math.sin(p[2]*23))
 let base=yuzuMix(silver,dark,Math.pow(band,5)*.78)
 if(kind==='tail')base=yuzuMix(base,cream,.2+.55*Math.pow(.5+.5*Math.sin(p[1]*18-p[0]*10),3))
 if(kind==='chest'||kind==='paw'||kind==='muzzle')return yuzuMix(cream,silver,kind==='chest'?.14+band*.12:.12)
 if(n[1]<-.4)base=yuzuMix(base,cream,.48)
 let side=yuzuSample(yuzuCoatGrid,yuzuCoatPalette,(p[0]+.78)/1.29*47,(1.03-p[1])/1.03*47)
 if(side&&side[0]-side[1]<.21)base=yuzuMix(base,side,Math.min(.76,.32+Math.abs(n[2])*.44))
 if(kind==='head'){
  let face=yuzuSample(yuzuFrontGrid,yuzuFrontPalette,29+p[2]*66,11+( .73-p[1])*55)
  if(face&&face[0]-face[1]<.24)base=yuzuMix(base,face,Math.max(0,n[0])*.7)
 }
 return base
}
// Mesh builder: smooth connected surface strips, shaped ears, two-joint
// legs and a continuous plume tail. All coordinates are in guardian space.
// Original illustration detail: flank, forehead, ruff, plume, paw, muzzle, scarf, seam.
const yuzuSkinAtlas64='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'
const yuzuSkinStride=12
let yuzuSkinImage
function yuzuAtlasImage(){
 if(!yuzuSkinImage){yuzuSkinImage=new Image();yuzuSkinImage.src='data:image/webp;base64,'+yuzuSkinAtlas64}
 return yuzuSkinImage
}
function yuzuMaterialUV(mat,u,v){
 const id=typeof mat==='string'?({body:0,head:1,chest:2,tail:3,paw:4,muzzle:5}[mat]??0):mat===yuzuMaterial.scarf?6:mat===yuzuMaterial.trim?7:-1
 const clip=x=>Math.max(0,Math.min(1,x)),i=Math.max(0,id)
 return [(i%4*64+4+56*clip(u))/256,(Math.floor(i/4)*64+4+56*clip(v))/128,id<0?0:id>=6?.82:.76]
}
const yuzuPoseCache=new Map()
function yuzuPoseMesh(mode,step){
 const key=mode+':'+step
 if(yuzuPoseCache.has(key))return yuzuPoseCache.get(key)
 const verts=[],idx=[],M=yuzuMaterial
 const walking=mode==='walk',rest=mode==='rest',eat=mode==='eat',jump=mode==='jump'
 const phase=step/16*Math.PI*2,bob=walking?.013*Math.cos(phase*2):0
 const crouch=rest?.09:eat?.04:jump?.045:0
 const bodyY=.43+bob-crouch,headY=.69+bob-crouch-(eat?.085:0)
 function vert(p,n,mat,kind,ref=p,uv){
  const c=typeof mat==='string'?yuzuFurColor(ref,n,mat):mat
  const [u,v,weight]=yuzuMaterialUV(mat,...(uv||[.5+.5*n[2],.5-.5*n[1]]))
  const j=verts.length/yuzuSkinStride;verts.push(...p,...n,...c,weight,u,v);return j
 }
 function tri(a,b,c,mat,kind){
  let n=yuzuNorm(yuzuCross(b.map((v,i)=>v-a[i]),c.map((v,i)=>v-a[i])))
  idx.push(vert(a,n,mat,kind),vert(b,n,mat,kind),vert(c,n,mat,kind))
 }
 // Smooth oval with slightly irregular fur silhouette, oriented in XY.
 function oval(cx,cy,cz,rx,ry,rz,mat,tilt=0,detail=14,rows=9){
  const start=verts.length/yuzuSkinStride,ct=Math.cos(tilt),st=Math.sin(tilt)
  for(let j=0;j<=rows;j++)for(let i=0;i<=detail;i++){
   let a=i/detail*2*Math.PI,b=j/rows*Math.PI-Math.PI/2
   let nx=Math.cos(b)*Math.cos(a),ny=Math.sin(b),nz=Math.cos(b)*Math.sin(a)
   let f=typeof mat==='string'?1+.035*Math.sin(a*9+b*17)*Math.sin(b*11-a*5):1
   let x=nx*rx*f,y=ny*ry*f,z=nz*rz*f
   let n=yuzuNorm([nx/rx*ct-ny/ry*st,nx/rx*st+ny/ry*ct,nz/rz])
   const p=[cx+x*ct-y*st,cy+x*st+y*ct,cz+z]
   vert(p,n,mat,null,p,[.5+.5*(mat==='head'||mat==='muzzle'?nz:nx),.5-.5*ny])
  }
  for(let j=0;j<rows;j++)for(let i=0;i<detail;i++){let a=start+j*(detail+1)+i,b=a+detail+1;idx.push(a,b,a+1,a+1,b,b+1)}
 }
 // tapered capsule between joints; stable basis for any orientation.
 function bone(a,b,r0,r1,mat){
  const d=b.map((v,i)=>v-a[i]),axis=yuzuNorm(d),u=yuzuNorm(yuzuCross(axis,Math.abs(axis[1])>.95?[1,0,0]:[0,1,0])),v=yuzuCross(axis,u),start=verts.length/yuzuSkinStride
  for(let j=0;j<=5;j++)for(let i=0;i<=10;i++){
   let t=j/5,q=i/10*Math.PI*2,n=u.map((s,k)=>s*Math.cos(q)+v[k]*Math.sin(q)),r=(r0+(r1-r0)*t)*( .88+.12*Math.sin(t*Math.PI))
   const p=a.map((s,k)=>s+d[k]*t+n[k]*r)
   vert(p,n,mat,null,p,[.5+.5*Math.cos(q),t])
  }
  for(let j=0;j<5;j++)for(let i=0;i<10;i++){let k=start+j*11+i;idx.push(k,k+11,k+1,k+1,k+11,k+12)}
 }
 oval(-.065,bodyY,0,.33,.185,.171,'body',.025,20,12)
 oval(-.26,bodyY-.006,0,.15,.178,.166,'body',-.10)
 oval(.16,bodyY+.045,0,.166,.212,.154,'body',-.22)
 oval(.215,bodyY+.12,0,.132,.177,.151,'chest',-.32)
 // Long-haired ruff: taper overlapping sculpted locks into the breast.
 for(const s of [-1,1])for(let i=0;i<5;i++){
  const z=s*(.046+i*.021),y=bodyY+.15-i*.014
  bone([.245,y,z],[.23+i*.008,y-.16,z+s*.022],.043-i*.003,.004,'chest')
 }
 oval(.293,headY,0,.169,.153,.149,'head',-.03,22,14)
 for(const s of [-1,1]){
  oval(.30,headY-.045,s*.101,.091,.088,.071,'head',-.14)
  for(let i=0;i<3;i++)bone([.245,headY-.025-i*.028,s*.117],[.175-i*.01,headY-.045-i*.036,s*(.19-i*.01)],.033,.002,'head')
  oval(.405,headY-.056,s*.044,.073,.054,.056,'muzzle',-.05,14,8)
  // Broad ears with tufted tips, inner cartilage and back surfaces.
  let a=[.207,headY+.082,s*.065],b=[.335,headY+.08,s*.133],c=[.214,headY+.257,s*.136],d=[.13,headY+.071,s*.125],e=[.23,headY+.121,s*.16]
  tri(a,b,c,'head');tri(a,c,d,'head');tri(b,e,c,'head');tri(d,c,e,'head');tri(a,d,b,'head')
  tri([.222,headY+.105,s*.081],[.31,headY+.102,s*.13],[.222,headY+.228,s*.137],M.pink)
  bone([.214,headY+.236,s*.135],[.202,headY+.29,s*.148],.012,.001,M.dark)
  // Amber eyes, placed on the front-side planes, not pasted on the coat.
  oval(.398,headY+.025,s*.09,.048,.036,.026,M.black,-.17,16,9)
  oval(.411,headY+.026,s*.105,.033,.026,.018,M.eye,-.17,16,9)
  oval(.424,headY+.026,s*.119,.008,.023,.007,M.black,-.08,12,8)
  oval(.426,headY+.04,s*.123,.009,.008,.005,[1,.94,.79],0,8,5)
  for(let i=0;i<3;i++)bone([.448,headY-.049-i*.012,s*.054],[.405-i*.024,headY-.032-i*.022,s*(.20+i*.013)],.002,.0008,M.cream)
 }
 oval(.465,headY-.025,0,.024,.018,.034,M.pink,0,14,8)
 oval(.45,headY-.084,0,.023,.012,.029,M.dark,0,10,6)
 // Burgundy folded scarf and the actual reference's gold bell.
 oval(.208,bodyY+.19,0,.15,.069,.166,M.scarf,-.23,20,8)
 oval(.22,bodyY+.204,0,.147,.033,.17,M.trim,-.23,20,6)
 oval(.348,bodyY+.145,.052,.041,.039,.043,M.scarf,0,12,8)
 for(const s of [-1,1]){
  let a=[.338,bodyY+.155,.035+s*.025],b=[.326,bodyY+.075,.055+s*.05],c=[.255,bodyY-.035,.065+s*.08],d=[.292,bodyY+.15,.035+s*.065]
  tri(a,b,c,M.scarf);tri(a,c,d,M.scarf);tri(a,c,b,M.trim);tri(a,d,c,M.trim)
 }
 oval(.367,bodyY+.06,.044,.036,.038,.034,M.gold,0,16,10)
 oval(.386,bodyY+.048,.052,.014,.008,.022,M.dark,0,10,6)
 // Diagonal footfall cycle with a planted stance half and lifted return.
 for(const s of [-1,1])for(const front of [-1,1]){
  let hipX=front>0?.158:-.26,hipY=bodyY-.04,legZ=s*.105
  let q=phase+(front*s>0?0:Math.PI),stride=walking?.09*Math.cos(q):0,lift=walking?.075*Math.max(0,Math.sin(q)):0
  let footX=hipX+stride+(rest?(front>0?.1:-.02):0),footY=.037+lift+(jump?.08:0)
  let knee=[hipX+(front>0?-.045:.065)+stride*.36,hipY-.12,legZ],ankle=[footX-.012,footY+.055,legZ]
  oval(hipX,hipY-.025,legZ,front>0?.072:.113,.113,.075,'body',front>0?0:.25,14,8)
  bone([hipX,hipY,legZ],knee,.065,.043,'body')
  bone(knee,ankle,.046,.032,'body')
  oval(footX+.022,footY,legZ,.068,.037,.051,'paw',0,14,8)
 }
 // The tail is one continuous tapered tube with smooth normals and rings.
 const path=[[-.30,bodyY+.025,0],[-.43,bodyY+.13,.005],[-.55,bodyY+.28,.02],[-.62,bodyY+.43,.037],[-.59,bodyY+.53,.055],[-.51,bodyY+.57,.075],[-.44,bodyY+.55,.09]]
 let start=verts.length/yuzuSkinStride
 for(let j=0;j<path.length;j++){
  let p=path[j].slice(),t=j/(path.length-1);p[2]+=.045*Math.sin(phase*.5+t*3)*t
  let a=path[Math.max(0,j-1)],b=path[Math.min(path.length-1,j+1)],axis=yuzuNorm(b.map((v,i)=>v-a[i])),u=yuzuNorm(yuzuCross(axis,[0,0,1])),v=yuzuCross(axis,u)
  let radius=[.064,.092,.128,.143,.133,.098,.006][j]
  for(let i=0;i<=18;i++){
   let q=i/18*2*Math.PI,n=u.map((s,k)=>s*Math.cos(q)+v[k]*Math.sin(q)),r=radius*(1+.07*Math.sin(q*7+j*2))
   const point=p.map((s,k)=>s+n[k]*r)
   vert(point,n,'tail',null,point,[.5+.5*Math.cos(q),t])
  }
 }
 for(let j=0;j<path.length-1;j++)for(let i=0;i<18;i++){let k=start+j*19+i;idx.push(k,k+19,k+1,k+1,k+19,k+20)}
 let mesh={vertices:new Float32Array(verts),indices:new Uint16Array(idx)}
 yuzuPoseCache.set(key,mesh);return mesh
}
function yuzuPoseState(state,frame,time){
 const {m,f,u,speed=0}=state,walking=u>0&&u<1
 if(m?.meal&&time-m.meal.at>=0&&time-m.meal.at<1900)return ['eat',0]
 if(f>.97)return ['jump',0]
 if(walking)return [speed>.90?'run':speed>.58?'trot':'walk',Math.floor(time*.012)%16]
 const intent=m?.mind?.intent||'rest'
 const mode=({sleep:'sleep',groom:'groom',watch:'watch',investigate:'investigate',alert:'alert',play:'play',socialize:'socialize',rest:'rest'})[intent]||'idle'
 return [mode,0]
}
let drawGiant
function yuzuModelPass(gl,program){
 const pr=program(`attribute vec3 position;
 attribute vec3 normalIn,albedo;attribute float fur;attribute vec2 skinUV;
 uniform vec4 view,anchor;uniform vec4 settings;
 uniform vec2 heading;uniform float roll;
 varying mediump vec3 N,C,P;varying mediump float F,D;varying mediump vec2 UV;
 void main(){
 vec3 p=position,n=normalIn;
 p.xz=mat2(heading.x,heading.y,-heading.y,heading.x)*p.xz;
 n.xz=mat2(heading.x,heading.y,-heading.y,heading.x)*n.xz;
 vec3 v=p*anchor.w+anchor.xyz;
 v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
 n.xz=mat2(view.y,view.x,-view.x,view.y)*n.xz;
 v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
 n.yz=mat2(view.w,view.z,-view.z,view.w)*n.yz;
 N=n;C=albedo;P=position;F=fur;D=v.z;UV=skinUV;
 if(settings.w>0.5){
  vec2 xy=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*v.xy;
  gl_Position=vec4(xy.x*settings.x,xy.y*settings.y,v.z*.32,1.);
 }else gl_Position=vec4(v.x*1.32,v.y*settings.x*1.32,v.z*1.001-.012,v.z);
 }`,`varying mediump vec3 N,C,P;varying mediump float F,D;varying mediump vec2 UV;
 uniform vec4 settings;uniform sampler2D skinAtlas;uniform float skinReady;
 void main(){
 vec3 n=normalize(N);float l=dot(n,normalize(vec3(-.45,.78,-.48)));
 float band=.65+.20*smoothstep(-.25,-.07,l)+.19*smoothstep(.32,.57,l);
 float rim=pow(1.-abs(n.z),3.)*max(0.,n.y);
 float grain=sin(P.x*211.+sin(P.y*57.)*3.+P.z*92.)*sin(P.y*137.+P.z*83.);
 float detailFade=settings.w>0.5?1.:1.-smoothstep(6.,11.6,D);
 vec3 tex=texture2D(skinAtlas,UV).rgb;
 vec3 base=mix(C,tex,F*skinReady*detailFade);
 vec3 col=base*band+F*grain*.014+vec3(.10,.075,.050)*rim;
 if(F<.1)col+=vec3(.12,.09,.045)*pow(max(0.,dot(n,normalize(vec3(-.5,.6,-.65)))),14.);
 float fog=settings.w>0.5?0.:.91*(1.-exp(-(.013+settings.z*.013)*D*D));
 gl_FragColor=vec4(mix(col,vec3(.62,.70,.65),fog),1.);
 }`)
 const loc=n=>gl.getUniformLocation(pr,n),a=n=>gl.getAttribLocation(pr,n)
 const attrs=[['position',3,0],['normalIn',3,12],['albedo',3,24],['fur',1,36],['skinUV',2,40]].map(([n,size,offset])=>[a(n),size,offset])
 const u={view:loc('view'),anchor:loc('anchor'),settings:loc('settings'),heading:loc('heading'),roll:loc('roll'),skinAtlas:loc('skinAtlas'),skinReady:loc('skinReady')}
 const cache=new Map(),texture=gl.createTexture(),atlas=yuzuAtlasImage();let skinReady=false,initialized=false
 return (mode,step,options)=>{
  let key=mode+':'+step,part=cache.get(key)
  if(!part){let m=yuzuPoseMesh(mode,step);part={v:gl.createBuffer(),i:gl.createBuffer(),count:m.indices.length};gl.bindBuffer(gl.ARRAY_BUFFER,part.v);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);cache.set(key,part)}
  gl.useProgram(pr)
  const oldUnit=gl.getParameter(gl.ACTIVE_TEXTURE)
  gl.activeTexture(gl.TEXTURE5)
  const oldTexture=gl.getParameter(gl.TEXTURE_BINDING_2D)
  gl.bindTexture(gl.TEXTURE_2D,texture)
  if(!initialized){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]))
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   initialized=true
  }
  if(!skinReady&&atlas.complete&&atlas.naturalWidth===256&&atlas.naturalHeight===128){
   const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL)
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip)
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   skinReady=true
  }
  gl.uniform1i(u.skinAtlas,5);gl.uniform1f(u.skinReady,skinReady?1:0)
  gl.uniform4fv(u.view,options.view);gl.uniform4fv(u.anchor,options.anchor);gl.uniform4fv(u.settings,options.settings);gl.uniform2fv(u.heading,options.heading);gl.uniform1f(u.roll,options.roll||0)
  gl.bindBuffer(gl.ARRAY_BUFFER,part.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.i)
  for(let i=1;i<=3;i++)gl.disableVertexAttribArray(i)
  for(const [slot,size,offset] of attrs)if(slot>=0){gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,size,gl.FLOAT,false,yuzuSkinStride*4,offset)}
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true)
  gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0)
  for(const [slot] of attrs)if(slot>0)gl.disableVertexAttribArray(slot)
  gl.bindTexture(gl.TEXTURE_2D,oldTexture);gl.activeTexture(oldUnit)
 }
}
let yuzuImportedModule,yuzuImportedLoading,yuzuImportedRetry=0
function importedYuzu(){
 if(yuzuImportedModule)return yuzuImportedModule
 if(!yuzuImportedLoading&&performance.now()>=yuzuImportedRetry){
  yuzuImportedLoading=import('/yuzu-engine.js').then(m=>{yuzuImportedModule=m;m.preload()}).catch(e=>{console.warn('Yuzu loader:',e.message);yuzuImportedRetry=performance.now()+30000}).finally(()=>{yuzuImportedLoading=null})
 }
 return null
}
function giantPass(gl,program){
 return (state,frame,flip,size,jump,time)=>{
  const dx=state.x-pos[0],dz=state.z-pos[2],dy=state.y-cameraY+jump*size
  const forward=dx*sin(yaw)+dz*cos(yaw),depth=forward*cos(pitch)+(dy+size*.45)*sin(pitch)
  if(Math.hypot(dx,dz)>12.4||depth<-.8*size)return false
  const h=Math.atan2(state.dz,state.dx),[mode]=yuzuPoseState(state,frame,time)
  return !!importedYuzu()?.surface(gl,{dx,dy,dz,size,heading:h,yaw,pitch,aspect:W/H,mode,time,storm:front,speed:state.speed,lookYaw:Math.atan2(pos[2]-state.z,pos[0]-state.x)-h,light:front?.35:.8})
 }
}
// Overhead and journal use the same mesh in a lightweight orthographic
// pass, rather than painting a different cat. Limit refresh to pose/angle changes.
let yuzuPreview
function yuzuModelTile(mode,step,h,tilt,roll=0,time=Date.now()+offset,opts={}){
 const imported=importedYuzu()?.preview(mode,h,tilt,roll,time,opts)
 if(imported)return imported
 if(yuzuPreview===false)return null
 try{
  if(!yuzuPreview){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=320
   const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true})
   if(!gl){yuzuPreview=false;return null}
   const program=(v,f)=>{
    const p=gl.createProgram();for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'precision mediump float;\n'+f]]){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s)}
    gl.bindAttribLocation(p,0,'position');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
   }
   yuzuPreview={canvas,gl,draw:yuzuModelPass(gl,program),key:''}
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();yuzuPreview=null})
  }
  const {canvas,gl,draw}=yuzuPreview
  h=Math.round(h*24)/24;tilt=Math.round(tilt*24)/24;roll=Math.round(roll*24)/24
  const key=[mode,step,h,tilt,roll,yuzuAtlasImage().naturalWidth].join(':')
  if(key!==yuzuPreview.key){
   gl.viewport(0,0,320,320);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   draw(mode,step,{view:[0,1,Math.sin(tilt),Math.cos(tilt)],anchor:[0,-.45,0,1],heading:[Math.cos(h),Math.sin(h)],settings:[1.37,1.37,0,1],roll})
   yuzuPreview.key=key
  }
  return canvas
 }catch(e){console.warn('Yuzu preview unavailable',e);yuzuPreview=false;return null}
}

function guideMiso(){
 let c=catLocation()
 if(!c||!trackCat)return ''
 let dx=c.x-pos[0],dz=c.z-pos[2],delta=Math.atan2(dx,dz)-yaw
 return '   ✦ Yuzu '+Math.round(Math.hypot(dx,dz)*20)+' m '+(cos(delta)>.97?'↑':sin(delta)>0?'→':'←')
}

// A greeting belongs to the creation of a save, never to a reconnect.
function welcomeMiso(){
 const card=document.createElement('section')
 card.id='welcomeMiso';card.setAttribute('aria-label','Meet Yuzu')
 card.innerHTML='<div class="sittingCat"></div><div><small>Valley guardian</small><h2>Hi, I’m Yuzu.</h2><p>I grow groves and bring springs to dry ground. Claim a parcel and plant your first grove. Feed me to strengthen my next blessing.</p></div><button aria-label="Dismiss greeting">×</button>'
 document.body.append(card)
 const icon=yuzuModelTile('idle',0,-.65,.12)
 if(icon){const canvas=document.createElement('canvas');canvas.className='sittingCat';canvas.width=canvas.height=160;canvas.style.background='none';canvas.getContext('2d').drawImage(icon,0,0,160,160);card.querySelector('.sittingCat').replaceWith(canvas)}
 const dismiss=()=>card.remove()
 card.querySelector('button').onclick=dismiss
 setTimeout(dismiss,13000)
}

let yuzuPulseAt=0,yuzuPulseStrength=0,yuzuLastHarvest=0,yuzuHarvestWorld='',yuzuEffects=[];
let lastYuzuBuzz=-Infinity,lastYuzuArrival=null
function yuzuImpact(c,time){
 let x=P.mode==='map'?cx:pos[0],z=P.mode==='map'?cz:pos[2],distance=Math.hypot(x-c.x,z-c.z),strength=clamp(1-distance/7,0,1);
 if(c.f>.97)strength=Math.min(1,strength*1.35);
 yuzuPulseAt=performance.now();yuzuPulseStrength=strength;
 // Keep visual footsteps independent. Only a nearby arrival can tap
 // the active controller, and never interrupt the player's tool feedback.
 if(reduce||c.f<=.97||distance>2.5||!padActive||!attached?.connected||
    stewardshipBeam||yuzuPulseAt-lastYuzuBuzz<4000)return
 const arrival=printWorld+'-'+c.m.arrive
 if(lastYuzuArrival===arrival)return
 lastYuzuArrival=arrival
 lastYuzuBuzz=yuzuPulseAt
 try{
  attached.vibrationActuator?.playEffect('dual-rumble',{
   duration:32,strongMagnitude:strength*.06,weakMagnitude:strength*.10
  })?.catch(()=>{})
 }catch{}
}
function yuzuCameraPulse(now){
 if(reduce)return 0;
 let t=(now-yuzuPulseAt)/1000;
 return t<.45?yuzuPulseStrength*Math.exp(-t*10)*Math.sin(t*42):0;
}
function drawYuzuHarvest(g,time,map){
 let key=S.code+'-'+P.k+'-'+valleySeed,m=S.w?.miso;
 if(key!==yuzuHarvestWorld){yuzuHarvestWorld=key;yuzuLastHarvest=Math.max(0,(m?.pawSerial||0)-1);yuzuEffects=[]}
 for(let e of m?.pawHarvest||[])if(e.n>yuzuLastHarvest){yuzuEffects.push({...e,at:time});yuzuLastHarvest=e.n}
 yuzuEffects=yuzuEffects.filter(e=>time-e.at<1250).slice(-12);
 for(let e of yuzuEffects){
 let u=clamp((time-e.at)/1250,0,1),p=project(e.x,Math.max(0,surfaceY(e.x,e.z,P.k))+.025,e.z);if(!p)continue;
 let r=clamp((map?scale():W*.66/Math.max(.15,p[2]))*.18,4,60);
 g.save();g.globalAlpha=1-u;g.strokeStyle='#ffc16d';g.lineWidth=1.5;g.beginPath();g.ellipse(p[0],p[1],r*(.4+u*1.6),r*(.2+u*.7),0,0,tau);g.stroke();
 if(!reduce)for(let j=0;j<9;j++){let a=j*2.399,rr=r*u*(.6+rand(j)),x=p[0]+cos(a)*rr,y=p[1]+sin(a)*rr*.4-r*Math.sin(u*Math.PI)*rand(j+19);g.fillStyle=u<.4?'#fff0a5':u<.75?'#ff8e38':'#a04928';g.fillRect(x,y,Math.max(1,r*.09*(1-u)),Math.max(1,r*.09*(1-u)))}
 if(e.owner===P.id){g.textAlign='center';g.font='bold 12px system-ui';g.fillStyle='#ffe2a0';g.fillText('+'+e.gain+' '+e.resource,p[0],p[1]-r*(.8+u))}
 g.restore()
 }
}

const catFootCache=new Map();
function catFootLine(frame){
 if(catFootCache.has(frame))return catFootCache.get(frame);
 if(!catImage.naturalWidth)return .91;
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),sw=catImage.naturalWidth/4;
 g.drawImage(catImage,frame%4*sw,Math.floor(frame/4)*sw,sw,sw,0,0,128,128);
 let data=g.getImageData(0,0,128,128).data,foot=.91;
 for(let y=127;y>50;y--){let solid=0;for(let x=25;x<104;x++)if(data[(y*128+x)*4+3]>190)solid++;if(solid>=5){foot=(y+.5)/128;break}}
 catFootCache.set(frame,foot);return foot
}
