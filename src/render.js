const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),cache=document.createElement('canvas'),base=cache.getContext('2d')
canvas.before(cache);cache.style.pointerEvents='none'
let angle=.68,mapTilt=Math.asin(.55),mapRoll=0,zoom=.89,cx=8.2,cz=8.3,dirty=true,hit=[],yaw=0,pitch=0,pos=[0,0,0],W,H,quality=1,overlay=false,hover=-1,selected=133
const sin=Math.sin,cos=Math.cos,tau=2*Math.PI
// Rendering only: keep world geometry, input, hit tests and server timers intact.
const graphicsModes={Auto:1,Low:.62,Medium:.8,High:1,Ultra:1.15}
let graphicsMode=localStorage.getItem('dendropoly-graphics')
if(!Object.hasOwn(graphicsModes,graphicsMode))graphicsMode='Auto'
quality=graphicsModes[graphicsMode]
function cycleGraphics(){
 const names=Object.keys(graphicsModes)
 graphicsMode=names[(names.indexOf(graphicsMode)+1)%names.length]
 localStorage.setItem('dendropoly-graphics',graphicsMode)
 quality=graphicsModes[graphicsMode]
 canvasSamples=canvasElapsed=canvasLast=0
 canvasResolution=1
 resize()
}
const SPATIAL_FX_SCALE=.5
function fxCount(n){return n>0?Math.max(1,Math.floor(n*SPATIAL_FX_SCALE*Math.min(1,quality))):0}
let canvasResolution=1,canvasSamples=0,canvasElapsed=0,canvasLast=0,canvasAdjustAt=0
function resize(){let d=Math.min(devicePixelRatio,1.5,1920/Math.max(1,innerWidth))*quality*canvasResolution;W=innerWidth;H=innerHeight;for(let g of [ctx,base]){g.canvas.width=W*d;g.canvas.height=H*d;g.scale(d,d)}dirty=true}
onresize=resize;resize()
function terrainScale(ratio){
 if(terrainRatio===ratio&&cache.width===Math.floor(canvas.width*ratio))return
 terrainRatio=ratio
 cache.width=Math.floor(canvas.width*ratio);cache.height=Math.floor(canvas.height*ratio)
 base.setTransform(cache.width/W,0,0,cache.height/H,0,0)
}
function poly(g,pts,color,line,width=1){
 if(pts.includes(null))return
 g.beginPath();for(let p of pts)g.lineTo(p[0],p[1]);g.closePath()
 if(color){g.fillStyle=color;g.fill()}
 if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke()}
}
function disk(g,x,y,r,c,h=r){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,0,0,tau);g.fill()}
function scale(){return Math.min(W/12,H/8)*zoom}
function project(x,y,z){
 let s=scale()
 if(P.mode==='map'){
 x-=cx;z-=cz
 const clear=typeof cleanHud!=='undefined'&&cleanHud
 let u=x*cos(angle)-z*sin(angle),v=(z*cos(angle)+x*sin(angle))*sin(mapTilt)-y*cos(mapTilt);
 return [(interiorRoom||clear?W*.5:W>740?(W-245)*.5:W*.5)+(u*cos(mapRoll)-v*sin(mapRoll))*s,H*(interiorRoom?.49:clear?.5:W>740?.5:.37)+(u*sin(mapRoll)+v*cos(mapRoll))*s,1]
 }
 x-=pos[0];y-=P.mode==='surface'?cameraY:pos[1];z-=pos[2]
 let f=z*cos(yaw)+x*sin(yaw),d=f*cos(pitch)+y*sin(pitch)
 if(d<=.035)return null
 return [W/2+(x*cos(yaw)-z*sin(yaw))*W*.66/d,H/2-(y*cos(pitch)-f*sin(pitch))*W*.66/d,d]
}
const owners=['#ffe297','#84eeff','#ff9991','#d2a5ff']
let terrainTiles={}
function surfaceY(x,z,k){return elevation(x,z,k,terrainTiles)}
function poolPoints(i){
 let t=terrainTiles[i]
 if(t?.kind!=='pool')return rim(i)
 return shoreRings(i,P.k,t)[0].map(p=>project(...p))
}
function rim(i){if(terrainTiles[i]?.kind==='pool')return poolPoints(i);let x=tx(i),z=tz(i);return [[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>project(x+u,Math.max(0,surfaceY(x+u,z+v,P.k))+.014,z+v))}
let treeHits=[]
function ground(g){
 treeHits=[]
 let start=performance.now()
 terrainScale(motion&&groundMs>0?(P.mode==='map'?.8:.7):1)
 let map=P.mode==='map',s=scale(),list=[],k=P.k,growth=S.w?.bareStart?0:1,cut=cutField(performance.now()),form=formationField(performance.now())
 let sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,map?'#96b6b0':'#629bb8');sky.addColorStop(.51,'#eee5ce');sky.addColorStop(1,'#59765d');g.fillStyle=sky;g.fillRect(0,0,W,H)
 if(!map)skyline(g)
 let centerX=Math.floor(map?cx:pos[0]),centerZ=Math.floor(map?cz:pos[2]),radius=map?Math.ceil(13/zoom):10
 for(let z=centerZ-radius;z<=centerZ+radius;z++)for(let x=centerX-radius;x<=centerX+radius;x++){
 if(!inBounds(x,z))continue
 let i=indexAt(x,z),inside=true,h=surfaceY(x+.5,z+.5,k),p=project(x+.5,h,z+.5)
 if(!map){
 let dx=x+.5-pos[0],dz=z+.5-pos[2],f=dx*sin(yaw)+dz*cos(yaw)
 if(Math.hypot(dx,dz)>(motion?6.5:9)||Math.abs(pitch)<.6&&(f<-.9||Math.abs(dx*cos(yaw)-dz*sin(yaw))>f*1.2+2.5))continue
 }
 if(map&&(p[0]<-2*s||p[0]>W+2*s||p[1]<-4*s||p[1]>H+3*s))continue
 list.push({x,z,i,h,inside,d:map?z*cos(angle)+x*sin(angle):-Math.hypot(x+.5-pos[0],z+.5-pos[2])})
 }
 list.sort((a,b)=>a.d-b.d);hit=[]
 for(let {x,z,i,h,inside,d} of list){
 let t=inside&&terrainTiles[i],kind=t?.kind,R=j=>rand(i*100+k*99+j),water=h<0||kind==='pool',cover=groundCover(i,k,terrainTiles,growth),trees=remainingTrees(S.w,i,canopyCount(i,k,t,cover,R(3))),forest=trees>0,a=motion?(map||-d>3?1:2):map?(Math.abs(h)<.52&&zoom>.68?4:2):Math.hypot(x-pos[0],z-pos[2])<2?4:2
 let stress=strain(S.w,i);cover*=1-.25*stress
 let cutting=cut?.i===i?cut:null,forming=form?.i===i?form:null
 if(S.w?.erased?.[i])cover=0;else if(cutting)cover*=1-cutting.f
 if(t&&(t.grade||t.flat!=null||t.pond||t.track||t.burrow))a=8
 if(t?.cuts)a=10
 let wetland=kind==='pool'&&map
 let groundY=wetland?height:surfaceY
 if(wetland)cover=growth*(1-stress*.25)
 {
 let shore=Math.abs(h)<.78
 if(shore&&map)a=Math.max(a,motion?2:5)
 let meadow=.55*sin(x*1.71+z*.83+valleySeed)+.45*cos(z*1.91-x*.72)
 let hue=[96,53,112,151][biome(i,k)]+(k%4)*6+meadow*13,L=40+sin(x*.81+z*.48)*5+R(1)*5+meadow*4
 // Adjacent faces share elevation and projection samples within this parcel.
 const stride=a+1,grid=[],screen=[]
 for(let u=0;u<=a;u++)for(let v=0;v<=a;v++){
  const X=x+u/a,Z=z+v/a,Y=groundY(X,Z,k)
  grid.push([X,Y,Z])
  screen.push(project(X,Math.max(0,Y),Z))
 }
 for(let u=0;u<a;u++)for(let v=0;v<a;v++){
 let j=u*stride+v
 let corners=[grid[j],grid[j+stride],grid[j+stride+1],grid[j+1]]
 let points=[screen[j],screen[j+stride],screen[j+stride+1],screen[j+1]]
 let y=groundY(x+(u+.5)/a,z+(v+.5)/a,k),shade=R(u*5+v)*4+sin(x+u/a+z+v/a)*4+clamp((groundY(x+u/a+.12,z+v/a+.12,k)-y)*42,-10,9)
 let col=y<0?'hsl('+(177-y*53)+' 61% '+(48+shade*.3+y*51)+'%)':y>2.5?(y>4?'#ebece0':'#858e80'):overlay&&inside?'hsl('+lot(i,k).soil+' 60% 50%)':'hsl('+(hue+(forest?14:0))+' 43% '+(L+shade-(forest?14:0))+'%)'
 if(cover<1&&!overlay&&y>=0&&y<2.5){
 let X=x+u/a,Z=z+v/a
 let band=sin(X*1.09+Z*.53+valleySeed)+.6*cos(Z*1.35+.22*X)+.36*sin(3*Z-X)
 let dryHue=29+5*band,dryLight=46+band*5+shade+clamp(y*8,0,6)
 let local=cover
 if((!forest&&!t?.kind||wetland)&&!S.w?.picked?.[i]&&!S.w?.erased?.[i]&&!cutting){
 local=growth
 for(let [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
 let near=terrainTiles[indexAt(x+u,z+v)]?.kind
 if(['pool','grove','bloom'].includes(near))local+=.34*clamp(1.14-Math.hypot(X-x-u-.5,Z-z-v-.5),0,1)
 }
 local=clamp(local,0,1)
 }
 let green=local*(1.25-.25*local)
 col='hsl('+(dryHue+(hue+(forest?14:0)-dryHue)*green)+' '+(k||stress||t?31+green*12:48-green*5)+'% '+(dryLight+(L+shade-(forest?14:0)-dryLight)*green)+'%)'
 if(map&&!k&&!stress&&!t&&!green&&!S.w?.erased?.[i]&&points.every(Boolean)){
  // Shared altitude samples keep damp banks continuous across parcel edges.
  const wet=corners.map(([x,y,z])=>valleyMoisture(x,z,y))
  const i=Math.abs(wet[0]-wet[2])>Math.abs(wet[1]-wet[3])?0:1
  const light=band*5+shade*1.25
  const tone=w=>'rgb('+(218-137*w+light)+' '+(177-50*w+light)+' '+(108-33*w+light)+')'
  if(Math.abs(wet[i]-wet[i+2])<.025)col=tone(wet[i])
  else{
   col=g.createLinearGradient(points[i][0],points[i][1],points[i+2][0],points[i+2][1])
   col.addColorStop(0,tone(wet[i]));col.addColorStop(1,tone(wet[i+2]))
  }
 }
 }
 if(t&&!overlay&&!water){
 let a1=(u+.5)/a-.5,b1=(v+.5)/a-.5
 if(t.grade||t.flat!=null)col='hsl('+(t.grade<0?59:86)+' 36% '+clamp(54+shade-(t.grade||0)*(a1+b1)*10,24,82)+'%)'
 if(t.track&&Math.abs(b1-.1*sin(6*a1))<.05+t.track*.012)col='#c3a478'
 if(t.burrow&&Math.hypot(a1-.15,b1+.15)<.15)col='#936d49'
 }
 if(S.w?.aftermath&&y>=0)col='hsl(206 19% '+clamp(76+shade,48,94)+'%)';
 if(corners.some(p=>p[1]<0)&&corners.some(p=>p[1]>=0)){
 for(let v of [[0,1,2],[0,2,3]])for(let wet of [false,true]){
 let cut=shoreCut(v.map(j=>corners[j]),wet)
 if(cut.length<3)continue
 // Keep the exposed bank in the surrounding soil palette, with a narrow foam line.
 let fill=wet?'#46bdb2':y>=0?col:S.w?.aftermath?'#b4c1c6':cover>.5?'#8e9e61':'#b48d60'
 poly(g,cut.map(p=>project(...p)),fill,fill,.75)
 if(wet){let ends=cut.filter(p=>corners.every(q=>q[0]!==p[0]||q[2]!==p[2]))
 if(ends.length===2){
  const edge=ends.map(p=>project(...p))
  poly(g,edge,null,'#f1cd8b99',map?clamp(s*.06,2,8):3)
  poly(g,edge,null,'#f4ffdfbb',1.3)
 }}
 }
 }else {
 poly(g,points,col,col,.7);
 // Stable world-space flecks, only on the cached terrain and at useful zoom.
 if(!motion&&!overlay&&!S.w?.aftermath&&y>.045&&y<2.5&&!water&&a>=2&&(!map||zoom>.85)&&canvasResolution>.68){
 let seed=u*41+v*79+180,amount=canvasResolution*quality<.85?1:2;
 for(let j=0;j<amount;j++){
 let X=x+(u+.16+.68*R(seed+j*7))/a,Z=z+(v+.16+.68*R(seed+j*7+1))/a;
 let q=project(X,groundY(X,Z,k)+.003,Z);if(!q)continue;
 let green=R(seed+j*7+2)<cover,r=Math.max(.45,Math.min(2.1,(map?s:W*.66/q[2])*.012));
 g.fillStyle=green?(j%2?'#a7b66c80':'#354d2980'):(j%2?'#c3a08090':'#5e432b80');
 g.fillRect(q[0],q[1],r*(green?.65:1.5),r*(green?1.8:.7));
 }
 }
 }
 }
 }
 if(wetland)basinMap(g,i,k,t,s)
 if(forming&&!water){let p=project(forming.x,Math.max(0,surfaceY(forming.x,forming.z,k))+.012,forming.z);if(p){let rr=(map?s:W*.66/p[2])*.62;disk(g,p[0],p[1],rr,'rgba(107,68,46,'+(.48*(1-forming.f))+')',rr*.46)}}
 if(cutting&&!water){let p=project(cutting.x,Math.max(0,surfaceY(cutting.x,cutting.z,k))+.012,cutting.z);if(p){let rr=(map?s:W*.66/p[2])*(.06+.34*cutting.f);disk(g,p[0],p[1],rr,'#6b442e66',rr*.46)}}
 if(t?.burrow){
 let X=x+.65,Z=z+.35,p=project(X,surfaceY(X,Z,k),Z)
 if(p){let r=(map?s:W*.66/p[2])*.085;disk(g,p[0],p[1],r,'#513d28',r*.48)}
 }
 if(inside&&map){let b=rim(i);hit.push([i,b]);if(!cleanHud&&overlay)poly(g,b,t?(owners[t.id]||'#ffe88c')+'20':null,t?(owners[t.id]||'#ffe88c'):'#faffec38',1);else if(!cleanHud&&t&&Number.isInteger(t.id)){let p=project(x+.5,h+.02,z+.5);disk(g,p[0],p[1],2.4,owners[t.id])}}
 if(map)trailPath(g,i,t,s)
 let details=!motion&&(map?zoom>.7:Math.hypot(x-pos[0],z-pos[2])<5)
 let n=water?7:forest?trees:kind==='bloom'?12+7*(t.growth||0):Math.ceil((details?74:6)*(.085+.915*cover))
 if(!water&&!forest)n=Math.floor(n*(1-.25*stress))
 if(S.w?.erased?.[i]&&!water)n=0
 if(map&&stress&&!water){
 let [A,B]=project(x+.5,h,z+.5)
 // Keep the scar visible with a fixed draw cost even on fully cleared land.
 let radius=s*(.136+.024*stress)
 for(let j=0;j<5;j++)disk(g,A+(R(j+100)-.5)*s*.51,B+(R(j+111)-.5)*s*.27,radius,['','#603c1829','#603c1838','#603c1845','#603c1850'][stress],radius*.444)
 }
 if(map&&!S.w?.erased?.[i]&&!S.w?.picked?.[i]&&!water&&cover<.65&&R(66)>.72&&h<2){
 for(let j=0;j<3;j++){
 let X=x+.24+R(76)*.42+R(82+j)*.19,Z=z+.3+R(77)*.4+R(86+j)*.12,Y=surfaceY(X,Z,k)
 if(Y<.045)continue
 let [A,B]=project(X,Y,Z),r=s*(.019+.048*R(91+j))
 disk(g,A+r*.5,B,r*1.32,'#43291650',r*.44)
 poly(g,[[A-r,B],[A-r*.45,B-r*.75],[A+r*.47,B-r*.65],[A+r,B],[A,B+r*.16]],'#766452')
 poly(g,[[A-r,B],[A-r*.45,B-r*.75],[A+r*.47,B-r*.65],[A+r*.12,B-r*.26]],'#c1a481')
 }}

 let slots=forest&&S.w?.felled?.[i]?treeSlots(S.w,i,k,terrainTiles):null
 for(let ordinal=0;ordinal<n;ordinal++){
 let j=slots?slots[ordinal]:ordinal
 let X=x+.08+R(10+j)*.84,Z=z+.08+R(j+45)*.84,Y=surfaceY(X,Z,k),p=project(X,Math.max(Y,0)+.012,Z)
 if(!p||p[0]<-90||p[0]>W+90||p[1]<0||!map&&p[1]>H+W*.98/p[2])continue
 let r=map?s:Math.min(W*.66/p[2],W),[A,B]=p
 if(Y<0||water){if(surfaceClass(X,Z,k,terrainTiles)!=='water')continue;disk(g,A,B,r*.056,'#c9fff965',r*.006);continue}
 if(Y>3)continue
 if(forest){
 let profile=canopyProfile(t,j,strain(S.w,i),R),Ht=r*(.46+R(j+34)*.64)*(.58+.42*cover)*profile.factor,w=Ht*.215
 if(!map&&(p[2]<.24||B-Ht>H))continue
 let progress=cutting?.site==='tree'?clamp(cutting.f*1.3-R(j+902)*.3,0,1):0
 if(progress>=1)continue
 if(map&&!motion){
 g.save();g.globalAlpha*=1-progress;g.translate(A,B);g.rotate(.26)
 disk(g,w*1.14,0,w*2.1,'#1b1a0d60',w*.66)
 disk(g,w*.46,0,w*.91,'#0b2b3342',w*.4);g.restore()
 }
 let loss=cutting?.site?progress:cutting?clamp((cutting.f*.65-Math.hypot(X-cutting.x,Z-cutting.z))/.28,0,.97):forming?1-clamp(forming.f*1.6-Math.hypot(X-forming.x,Z-forming.z)*.45,0,1):0
 if(map)treeHits.push({A,B,Ht,X,Z,i,slot:j,id:profile.id,loss})
 if(loss>0){g.save();g.beginPath();g.rect(A-Ht,B-Ht*(1-loss),Ht*2,Ht*(1-loss)+2);g.clip()}
 tree(g,A,B,Ht,profile.id)
 if(loss>0){
 if(progress){let line=B-Ht*(1-loss);let burn=g.createLinearGradient(0,line,0,line+Math.max(3,Ht*.18));burn.addColorStop(0,'#fff3bb');burn.addColorStop(.13,'#f88d26aa');burn.addColorStop(.45,'#502015aa');burn.addColorStop(1,'#24120a00');g.fillStyle=burn;g.fillRect(A-w,line,w*2,Ht*.18);g.strokeStyle='#ffe4b3';g.lineWidth=1;g.beginPath();g.moveTo(A-w*.8,line);g.lineTo(A+w*.8,line);g.stroke()}
 g.restore()
 }
 }else {
 let color=cover<.3?(j%2?'#957043':'#dfc484'):kind==='bloom'?['#fff9ca','#ffac70','#faf6ff'][j%3]:R(j)>.91?'#ffda7e':j%3?'#35461999':'#c9bc578c'
 if(cutting&&R(j+931)<cutting.f||forming&&forming.f<.14+.62*R(j+109))continue
 let d=r*(.009+R(j)*.024)
 poly(g,[[A,B],[A-d*.48,B-d],[A+d*.22,B-d*.24],[A+d*.62,B-d*.88],[A+d*.42,B]],color)
 }
 }
 if(t?.seedCover&&!S.w?.erased?.[i]&&(!cutting||cutting.f<.8)){
  for(const plant of seededPlants(i,k,t)){
   const y=surfaceY(plant.x,plant.z,k);if(plant.kind==='pad'&&basinDistance(i,plant.x,plant.z)>0||plant.kind!=='pad'&&y<=.025)continue
   const q=project(plant.x,Math.max(0,y)+.012,plant.z);if(!q)continue
   const r=(map?s:Math.min(W*.66/q[2],W))*(.038+.024*plant.seed),[A,B]=q
   if(r<.7)continue
   if(plant.kind==='pad'){disk(g,A,B,r,'#67954a',r*.44);continue}
   for(let j=0;j<5;j++){let theta=j*2.399+plant.seed*6,xx=A+cos(theta)*r,yy=B+sin(theta)*r*.4-r*.65;poly(g,[[A,B],[xx-r*.23,yy],[xx,yy-r*.4],[xx+r*.23,yy]],j%2?'#4c8032':'#91b95b')}
   if(plant.seed>.46)disk(g,A,B-r*.8,r*.19,plant.seed>.73?'#ffe9a5':'#f0c2db')
  }
 }
 if(t&&!['plot','grove','pool','bloom'].includes(kind)){
 let p=project(x+.5,h,z+.5);if(!p)continue
 let [A,B]=p,r=map?s:Math.min(W*.66/p[2],W),floors=1+Object.keys(plans).indexOf(kind)%4
 if(map){
 if(forming){g.save();g.beginPath();let rise=Math.max(.03,1.7*forming.f);g.rect(A-r*1.5,B-r*rise,r*3,r*(rise+.4));g.clip()}
 surveyHouse(g,x+.5,h,z+.5,kind,r,cutting?.site?cutting:null)
 if(forming)g.restore()
 if(!cleanHud&&(i===selected||i===hover)){g.font='bold 12px system-ui';g.textAlign='center';g.fillStyle='#fff6d9';g.lineWidth=3;g.strokeStyle='#392913';g.strokeText(plans[kind][0],A,B-r*.77-10);g.fillText(plans[kind][0],A,B-r*.77-10)}
 continue
 }
 if(cutting?.site){
 g.save();g.beginPath()
 let line=B-r*(floors*.16+.38)*(1-cutting.f)
 g.rect(A-1.5*r,line,3*r,Math.max(0,B+.3*r-line));g.clip()
 g.globalAlpha=1-cutting.f**5
 }
 if(forming){g.save();g.beginPath();g.rect(A-r*1.5,B-r*1.7*forming.f,r*3,r*(1.7*forming.f+.4));g.clip()}
 disk(g,A,B,r*.39,'#28454077',r*.2)
 for(let j=0;j<floors;j++){
 let y=B-j*r*.16,b=r*(.29-.023*j)
 g.fillStyle='#28585a';g.fillRect(A-b,y-r*.15,b*2,r*.15)
 disk(g,A,y,b,'#386760',b*.35);disk(g,A,y-r*.13,b*1.13,'#fff7d7',b*.47);disk(g,A,y-r*.15,b*.83,kind==='port'?'#30464d':'#80a659',b*.31)
 }
 roofDetail(g,A,B,r,kind,floors,t);if(forming)g.restore();if(cutting?.site)g.restore();if(!cleanHud&&map&&(i===selected||i===hover)){g.font='bold 11px system-ui';g.textAlign='center';g.fillStyle='#102b25';g.fillText(plans[kind][0],A,B-r*(floors*.16+.38)-6)}
 }
 }
 drawHouses(g,map,cut);if(map&&!motion)speckle(g);sunWash(g,map);groundMs=performance.now()-start
}
function space(g){
 g.fillStyle='#081329';g.fillRect(0,0,W,H)
 for(let i=0;i<fxCount(950);i++){let a=rand(i)*tau,b=rand(i+123)*3-1.5,p=project(pos[0]+sin(a)*cos(b),pos[1]+sin(b),pos[2]+cos(a)*cos(b));if(p)disk(g,p[0],p[1],rand(i+2)*1.3,'#c5ebff')}
 let T=target(P.dest),p=project(...T),d=Math.hypot(...T.map((x,j)=>x-pos[j]))
 if(p)globe(g,p[0],p[1],Math.min(W,W*5/p[2]),P.dest,true)
 for(let side of [0,W])poly(g,[[side,H],[side,H*.38],[W*.5,H*1.1]],'#132834','#89aca9',3)
 if(!cleanHud){g.fillStyle='#affff4';g.font='14px monospace';g.textAlign='center';g.fillText(planet(P.dest).name+'   '+d.toFixed(1)+' km   '+(p?'':sin(Math.atan2(T[0]-pos[0],T[2]-pos[2])-yaw)>0?'TURN RIGHT':'TURN LEFT'),W/2,H*.66)}
}
let terrainRatio=1,previous='',groundMs=0,drawMs=0,overlayState='',motion=false,lastMotion=0,paintSeq=0,benchmark=0,benchmarkStart=0,baseline=0
let last=performance.now(),frames=0,period=last,fps=0
function draw(now){

 requestAnimationFrame(draw);if(document.hidden){last=now;canvasLast=0;torch(false);return}if(!P||fieldGuide.open){torch(false);return}
 if(menu.open){torch(false);pausePad();return}
 if(benchmarkStart){
 benchmark++
 if(now-benchmarkStart>=3000){baseline=Math.round(1000*benchmark/(now-benchmarkStart));benchmarkStart=0;tell('Browser baseline without drawing: '+baseline+' FPS');render()}
 return
 }
 let sampled=performance.now()
 let frameGap=now-canvasLast;canvasLast=now;
 if(graphicsMode==="Auto"&&frameGap>0&&frameGap<2500){canvasElapsed+=Math.min(80,frameGap);canvasSamples++}
 if(canvasSamples>=90&&now-canvasAdjustAt>3000){let mean=canvasElapsed/canvasSamples,next=clamp(canvasResolution+(mean>26?-.12:mean<18?.06:0),.58,1);canvasSamples=canvasElapsed=0;canvasAdjustAt=now;if(Math.abs(next-canvasResolution)>.01){canvasResolution=next;resize()}}
 let dt=Math.min(.1,(now-last)/1000);last=now;if(now-period>1000){fps=Math.round(1000*frames/(now-period));frames=0;period=now;let meter=document.getElementById('meter');if(meter)meter.textContent=metrics()}
 let map=P.mode==='map'
 if(interiorRoom&&(P.mode!=='map'||P.k!==interiorRoom.k||!enterableBuilding(interiorRoom.i)))closeInterior();
 if(P.mode==='surface')lift+=(desiredLift-lift)*(1-Math.exp(-dt*12));
 if(!cinema)gamepad(dt,now);travelFrame(now);if(!travel&&!choosing&&!frontierDialog)move(dt);weather(now)
 torch(!!(P&&!travel&&!wide&&!buildMode&&!P.weapon&&!choosing&&!frontierDialog&&lift<=.05&&stewardshipBeam?.kind==="harvest"&&stewardshipBeam.point&&now-stewardshipBeam.at<150))
 if(drawTundraTransition(now)||drawRebirth(now))return;
 let gravity=singularityProximity();singularityRumble(now,gravity);
 let interval=gravity>.25&&canvasResolution*quality<.8?32:0;
 if(interval&&now-lastGravityPaint<interval)return;lastGravityPaint=now;frames++;
 let surface=P.mode==='surface'
 if(map&&wide>.3){
 ctx.clearRect(0,0,W,H);systemView(ctx,now);return
 }
 let originalPitch=pitch
 if(surface&&lift){pitch=pitch*(1-lift)-1.13*lift;dirty=true}
 if(surface){
 cameraY=pos[1]+bob+lift*lift*2.45
 let compass=document.getElementById('compass'),deg=(Math.round(yaw*180/Math.PI)%360+360)%360
 let label=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]+'   ·   '+deg+'°    /    '+sector(indexAt(pos[0],pos[2]))+guideMiso()
 if(compass.textContent!==label)compass.textContent=label
 }
 updateFrontier(surface)
 if(map||surface)updatePaws(Date.now()+offset)
 formationField(now)
 let gpu=surface&&perspective(now)
 if(valley.hidden===gpu)valley.hidden=!gpu
 if(cache.hidden!==gpu)cache.hidden=gpu
 document.body.classList.toggle('walking',surface)
 document.body.classList.toggle('construct',surface&&buildMode)
 document.body.classList.toggle('immersive',surface&&(!!document.pointerLockElement||padWalk))
 
 if(map){
 if(dirty){
 motion=lastMotion>0&&now-lastMotion<140
 lastMotion=now
 ground(base);dirty=false;paintSeq++
 }else if(motion&&now-lastMotion>150){motion=false;ground(base);paintSeq++}
 ctx.clearRect(0,0,W,H)
 if(!cleanHud)for(let i of [hover,selected])if(i>=0&&terrainTiles[i]?.kind!=='pool')poly(ctx,rim(i),i===selected?'#fff4a54d':'#ffffff33','#fffbd5',i===selected?3:1)
 if(!cleanHud&&walkPoint?.i===selected){
 let {x,z}=walkPoint,[u,v]=project(x,Math.max(0,surfaceY(x,z,P.k)),z)
 disk(ctx,u,v,7,'#172925');disk(ctx,u,v,5,'#ffda84');disk(ctx,u,v,2,'#614526')
 }
 }else if(P.mode==='flight')space(ctx)
 else if(gpu){ctx.clearRect(0,0,W,H);dirty=false}
 else {
 let view=[...pos,yaw,pitch].join()

 if(dirty||view!==previous){motion=view!==previous&&lastMotion>0;lastMotion=now;ground(base);previous=view;dirty=false}
 else if(motion&&now-lastMotion>150){motion=false;ground(base)}
 ctx.clearRect(0,0,W,H)
 }
 if(P.mode!=='flight'){
 for(let q of S.crew)if(!cleanHud&&q.id!==P.id&&q.k===P.k&&q.mode==='surface'){let b=project(...q.pos);if(b)disk(ctx,b[0],b[1],7,owners[q.id])}
 }
 if(P.mode!=='flight'){village(ctx,map,now);fauna(ctx,Date.now()+offset,map);fieldEffects(ctx,map,now);guardianView(ctx,Date.now()+offset,map);invaders(ctx);drawTermites(ctx);if(map)drawHeld(ctx)}
 if(surface){
 if(!cleanHud){highlightParcel();gridOverlay(ctx)}
 if(breeze>.05){
 for(let j=0;j<fxCount(canvasResolution*quality<.8?6:15);j++){
 let u=(now*.00055+rand(j))%1,X=W*(cos(breezeAngle)>0?u:1-u),Y=H*(.12+.82*rand(95+j))+.045*H*sin(u*5+j)
 ctx.strokeStyle='rgba(255,255,234,'+breeze*.48*sin(u*Math.PI)+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(X,Y);ctx.quadraticCurveTo(X+25,Y-4,X+57,Y+3);ctx.stroke()
 }}
 }
 if(surface||map)drawStewardshipBeam(ctx,now)
 drawUnityEvent(ctx,now)
 drawHorizonDistortion(ctx,now,gravity,gpu)
 if(!cleanHud&&!map){ctx.fillStyle='#fff';ctx.fillRect(W/2-8,H/2,16,1);ctx.fillRect(W/2,H/2-8,1,16)}
 if(cinema)voyage(ctx,now)
 if(!cleanHud)directions(ctx)
 pitch=originalPitch
 if(map&&wide>0)systemView(ctx,now)
 if(interiorRoom)drawCabinStation(ctx);
 drawMs=performance.now()-sampled
}
requestAnimationFrame(draw)
let aim=-1,flash=0,offset=0
function invaders(g){
 let raid=S.w?.raids[P.id],map=P.mode==='map',best=Infinity;aim=-1
 if(!raid)return
 const time=Date.now()+offset
 for(let j=0;j<raid.hp.length;j++){
 if(!raid.hp[j])continue
 let v=beast(raid,j,time,S.w?.tiles),p=project(...v)
 if(!p)continue
 let [x,y]=p,r=map?scale()*.105:Math.min(95,W*.067/p[2])
 let score=Math.hypot(x-W/2,y-H/2)
 if(score<best&&score<r*1.9+36){best=score;aim=j}
 if(renderedAnimals){if(!cleanHud)disk(g,x,y-r*1.65,5,'#ff6543');continue}
 g.save();g.translate(x,y);g.scale(r,r)
 if(raid.type==='lions'){
 for(let l of [-1,-.6,.6,1]){g.fillStyle='#a06430';g.fillRect(l,-.1,.22,1+.16*sin(time*.01+l*3))}
 disk(g,0,0,1.35,'#e2a54e',.56);disk(g,.98,-.52,.8,'#82401e');disk(g,1.11,-.49,.54,'#f1bc63');disk(g,1.15,-.28,.27,'#ffe3aa',.17)
 for(let i of [.88,1.34])disk(g,i,-.63,.065,'#31221e')
 }else for(let l=0;l<9;l++){
 let a=sin(time*.004+l)*.88,b=cos(time*.006+l*3)*.63
 disk(g,a,b,.24,'#361d2b',.13);disk(g,a+.12,b-.12,.14,'#fff7bdcc',.18);disk(g,a-.11,b,.07,'#ff9a41')
 }
 g.restore();if(!cleanHud)disk(g,x,y-r*1.65,5,'#ff6543')
 }
 if(!cleanHud){g.textAlign='center';g.font='bold 14px system-ui';g.fillStyle='#692d1d';g.fillRect(W*.5-147,87,294,32);g.fillStyle='white';g.fillText(raid.type.toUpperCase()+'   /   '+raid.hp.filter(Boolean).length+' left   /   Damage in '+Math.max(0,Math.ceil((raid.due-time)/1000))+'s',W/2,108)}
 if(!map&&P.weapon){
 let x=W*.61,y=H*(performance.now()<flash?.53:.69)
 if(P.weapon==='bow'){g.strokeStyle='#bc7944';g.lineWidth=8;g.beginPath();g.arc(x,y,110,-1.4,1.4);g.stroke();g.lineWidth=1;g.strokeStyle='white';g.closePath();g.stroke()}
 else{poly(g,[[x,y],[x+11,y],[W*.82,H],[W*.79,H]],'#985d32');poly(g,[[x-24,y-40],[x+14,y],[x-5,y+9]],'#dee5e0')}
 }
}
function metrics(){
 return (P.mode==='surface'?(failedGL?'Canvas · ':'WebGL · '):'')+fps+' FPS · terrain '+groundMs.toFixed(1)+' ms · last draw '+drawMs.toFixed(2)+' ms · resolution '+Math.round(canvasResolution*100)+'%'+(baseline?' · browser only '+baseline+' FPS':'')
}

function termiteHit(X,Y){
 let best=null,distance=Infinity;
 for(const [owner,a] of Object.entries(S.w?.termites||{}))for(let j=0;j<a.hp.length;j++)if(a.hp[j]){
  const v=termitePosition(a,j,Date.now()+offset,S.w),q=project(...v);if(!q)continue;
  const d=Math.hypot(X-q[0],Y-q[1]),r=P.mode==='map'?Math.max(13,scale()*.16):clamp(W*.035/q[2],15,42);
  if(d<r&&d<distance){distance=d;best={owner:+owner,swarm:a.id,j,i:indexAt(v[0],v[2]),x:v[0],y:v[1],z:v[2]}}
 }return best
}
// Eight cached gait frames per caste; all swarm members reuse the same artwork.
const termiteAtlas=new Map()
const workerFrames=new Image()
workerFrames.onload=()=>{
 for(let i=0;i<8;i++){
  let tile=document.createElement('canvas');tile.width=224;tile.height=144
  tile.getContext('2d').drawImage(workerFrames,i*224,0,224,144,0,0,224,144)
  termiteAtlas.set(i+':false',tile)
 }
}
workerFrames.src='/workers'
function termiteSprite(phase,soldier){
 let key=phase+':'+soldier
 if(soldier&&wildlifeSheet.naturalWidth&&!termiteAtlas.get(key)?.illustrated){
  let tile=document.createElement('canvas');tile.width=224;tile.height=144;tile.illustrated=true
  let [x,y]=microFrames.soldier[Math.floor(phase/2)]
  tile.getContext('2d').drawImage(wildlifeSheet,2*x,2*y+24,128,80,0,2,224,140)
  termiteAtlas.set(key,tile)
 }
 if(termiteAtlas.has(key))return termiteAtlas.get(key);
 let c=document.createElement('canvas');c.width=224;c.height=144;let g=c.getContext('2d');g.translate(104,72);g.scale(51,51);
 let f=phase*tau/8;
 function oval(x,y,rx,ry,colors){let h=g.createRadialGradient(x-rx*.28,y-ry*.4,rx*.03,x,y,Math.max(rx,ry));h.addColorStop(0,colors[0]);h.addColorStop(.48,colors[1]);h.addColorStop(1,colors[2]);g.fillStyle=h;g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);g.fill();g.strokeStyle='#65462e88';g.lineWidth=.018;g.stroke()}
 g.lineCap='round';g.lineJoin='round';
 for(let side of [-1,1])for(let j=0;j<3;j++){let x=-.12+j*.24,w=sin(f+j*Math.PI+(side>0?Math.PI:0))*.20;let points=[[x,side*.16],[x-.15+w,side*.43],[x-.40+w,side*.64],[x-.30+w,side*.76]];for(let layer=0;layer<2;layer++){g.strokeStyle=layer?'#c6a173':'#513822';g.lineWidth=layer?.038:.075;g.beginPath();points.forEach(([u,v],n)=>n?g.lineTo(u,v):g.moveTo(u,v));g.stroke()}}
 oval(-.57,0,.61,.32,['#fff2d2','#d8b88a','#92704c']);
 for(let j=0;j<6;j++){let x=-1.03+j*.17,ry=.27*Math.sqrt(Math.max(.1,1-((x+.57)/.64)**2));g.strokeStyle='#a4815a80';g.lineWidth=.025;g.beginPath();g.ellipse(x,0,.07,ry,0,-Math.PI/2,Math.PI/2);g.stroke()}
 // Fine amber cuticle highlights are baked into the cached gait frames.
 for(let j=0;j<6;j++){let x=-1.02+j*.16,ry=.23*Math.sqrt(Math.max(.1,1-((x+.57)/.61)**2));g.strokeStyle='#fff2cf9c';g.lineWidth=.018;g.beginPath();g.ellipse(x-.025,0,.045,ry,0,-1.1,1.1);g.stroke()}
 oval(.12,0,.29,.23,['#fff1c9','#cda16a','#79502d']);oval(.49,0,soldier?.34:.27,soldier?.27:.22,soldier?['#ffc77b','#bb7135','#62351e']:['#f0d9ac','#bc9868','#7b5736']);
 // Baked chitin pores, curved abdominal ridges and localized specular sheen.
 for(let k=0;k<105;k++){
  let angle=k*2.39996323,r=Math.sqrt((k+.5)/105),x=-.57+Math.cos(angle)*r*.55,y=Math.sin(angle)*r*.27;
  g.fillStyle=k%3?'rgba(80,52,29,.20)':'rgba(255,240,207,.40)';g.beginPath();g.ellipse(x,y,.012,.005,angle*.17,0,tau);g.fill();
 }
 g.strokeStyle='rgba(255,239,204,.55)';g.lineWidth=.022;
 g.beginPath();g.ellipse(.49,-.025,soldier?.25:.19,soldier?.18:.14,0,-2.6,-.8);g.stroke();
 g.fillStyle='#38251c';for(let side of [-1,1]){g.beginPath();g.ellipse(.63,side*.11,.022,.016,side*.45,0,tau);g.fill()}
 for(let side of [-1,1]){g.strokeStyle='#71462d';g.lineWidth=.028;g.beginPath();g.moveTo(.68,side*.08);g.quadraticCurveTo(.88,side*.15,1.16+sin(f+side)*.07,side*.43);g.stroke();for(let j=0;j<8;j++){let t=j/7;oval(.68+.48*t+sin(f+side)*.07*t,side*(.08+.35*t*t),.021,.021,['#d8b27e','#99704b','#61412c'])}g.strokeStyle=soldier?'#4c2c1c':'#996840';g.lineWidth=soldier?.085:.037;g.beginPath();g.moveTo(.69,side*.09);g.quadraticCurveTo(soldier?1.02:.82,side*.21,soldier?1.12:.87,side*.025);g.stroke()}
 termiteAtlas.set(key,c);return c;
}
function drawTermites(g){
 const time=Date.now()+offset;let total=0,seconds=Infinity;
 for(const a of Object.values(S.w?.termites||{})){seconds=Math.min(seconds,Math.max(0,Math.ceil((a.due-time)/1000)));
 for(let j=0;j<a.hp.length;j++)if(a.hp[j]){
 total++;let p=termitePosition(a,j,time,S.w),q=project(...p);if(!q)continue;
 let future=project(...termitePosition(a,j,time+90,S.w)),[x,y]=q,r=P.mode==='map'?clamp(scale()*.10,4,16):clamp(W*.027/q[2],4,55);
 if(x<-r*3||y<-r*3||x>W+r*3||y>H+r*3)continue;
 let heading=future?Math.atan2(future[1]-y,future[0]-x):j*2.399,frame=reduce?0:Math.floor(time/75+j*2)%8;
 if(P.mode==='surface'&&surfaceField&&!failedGL){
  const dest=termitePosition(a,j,time+90,S.w),type=j%4===0?'soldier':'worker'
  if(surfaceField.draw({a,type,x:p[0],y:p[1]-.065,z:p[2],r,size:.074,seed:j,
   heading:Math.atan2(dest[2]-p[2],dest[0]-p[0]),gait:reduce?0:time*.011+j},time))continue
 }
 g.save();g.translate(x,y);g.globalAlpha=.28;disk(g,0,r*.26,r*1.15,'#201a16',r*.32);g.globalAlpha=1;g.rotate(heading);g.drawImage(termiteSprite(frame,j%4===0),-r*2.04,-r*1.41,r*4.39,r*2.82);g.restore();
 if(!cleanHud)disk(g,x,y-r*1.45,Math.max(2,r*.12),'#ff9257');
 }}
 if(total&&!cleanHud){g.save();g.textAlign='center';g.font='bold 13px system-ui';g.fillStyle='#512d20';g.fillRect(W/2-125,121,250,27);g.fillStyle='#fff0d0';g.fillText('TERMITES · '+total+' left · '+seconds+'s to damage',W/2,139);g.restore()}
}

let singularityHit=null
function blackHoleHeight(a,x,z){
 return Math.max(0,surfaceY(x,z,P.k))+(a.automatic?.16:.45)
}
// Follow the actual lost parcels. Lift fragments out of world space before
// curling them into the projected disk, even when the observer moves.
// Consumed animals continue from their world-space capture locations.
// Use intact silhouettes, then non-graphic glowing particles and dust.
function drawGravityAnimals(g,a,day,e){
 const map=P.mode==='map',time=Date.now()+offset
 const budget=fxCount(canvasResolution*quality<.8?32:60)
 for(const b of (a.animalInfall||[]).slice(-budget)){
  const t=clamp((day-b.day+.12)/1.9,0,1);if(t>=1||!b.type)continue
  const dx=b.x-e.x,dz=b.z-e.z,d=Math.hypot(dx,dz),q=Math.atan2(dz,dx)+t*t*5.4
  const radius=Math.max(e.horizon*.15,d*(1-t*t)*.58),x=e.x+cos(q)*radius,z=e.z+sin(q)*radius
  const y=Math.max(0,surfaceY(x,z,P.k))+.10+sin(t*Math.PI)*(.30+Math.min(d,3)*.23)
  if(!map&&!canSee(x,y+.1,z))continue
  const p=project(x,y,z);if(!p||p[0]<-120||p[0]>W+120||p[1]<-150||p[1]>H+150)continue
  const size=animalSize[b.type]||.10,r=clamp((map?scale():W*.66/Math.max(.15,p[2]))*size*.65,2,115)
  const dissolve=easeTravel(clamp((t-.38)/.57,0,1)),stretch=1+.52*t,shrink=Math.max(.035,1-t*.93)
  const target=project(e.x,blackHoleHeight(a,e.x,e.z),e.z)
  const heading=target?Math.atan2(target[1]-p[1],target[0]-p[0]):q
  g.save();g.translate(p[0],p[1]);g.rotate(heading+t*1.8);g.scale(stretch*shrink,shrink)
  g.globalAlpha=1-dissolve
  const rows=wildlifeFrames[b.type]
  // Use the actual illustrated wildlife atlas during the final visual
  // dissolution; live skeletal models remain in use before capture.
  if(rows&&wildlifeSheet.naturalWidth){
   const row=rows[Math.min(2,rows.length-1)],frame=row[Math.floor(time*.006+b.seed)%row.length]
   drawWildFrame(g,b.type,frame,r,2)
  }else{g.scale(r,r);creature(g,b.type,r,time*.001+b.seed,1)}
  g.restore()
  if(!reduce){
   g.save();g.globalCompositeOperation='screen'
   for(let j=0;j<fxCount(12);j++){
    const v=rand(b.seed+j*19+7),u=(t*.82+v*.42)%1,aa=q+v*5+t*4
    const px=p[0]+cos(aa)*r*(.4+u)*(1-t),py=p[1]+sin(aa)*r*(.3+u)*(1-t)
    g.globalAlpha=(1-t)*(.25+.7*dissolve)
    g.fillStyle=j%3?'#eeb183':'#fff2bd';const k=Math.max(.6,r*.07*(1-t));g.fillRect(px,py,k*1.8,k)
    if(target){g.strokeStyle='#fbb268';g.lineWidth=.65;g.beginPath();g.moveTo(px,py);g.lineTo(px+(target[0]-px)*(.05+.08*t),py+(target[1]-py)*(.05+.08*t));g.stroke()}
   }g.restore()
  }
 }
}
// Fracture the approaching ring in world space. Small faceted pieces
// lift, rotate and feed into the same accretion flow as captured wildlife.
function drawGravityParcels(g,a,day,e){
 if(reduce)return
 const map=P.mode==='map',cx0=Math.floor(e.x),cz0=Math.floor(e.z),range=Math.min(42,Math.ceil(e.radius+2.1))
 const ox=map?cx:pos[0],oz=map?cz:pos[2],limit=fxCount(canvasResolution*quality<.8?56:100)
 let drawn=0
 for(let Z=Math.max(cz0-range,Math.floor(oz-12));Z<=Math.min(cz0+range,Math.ceil(oz+12))&&drawn<limit;Z++)for(let X=Math.max(cx0-range,Math.floor(ox-12));X<=Math.min(cx0+range,Math.ceil(ox+12))&&drawn<limit;X++){
  if(!inBounds(X,Z))continue
  const i=indexAt(X,Z),dx=X+.5-e.x,dz=Z+.5-e.z,d=Math.hypot(dx,dz)
  const t=easeTravel(clamp((e.radius+2-d)/2,0,1))
  if(t<.04||d<e.radius-.85||S.w?.erased?.[i])continue
  const p=project(X+.5,Math.max(0,surfaceY(X+.5,Z+.5,P.k))+.02,Z+.5)
  if(!p||p[0]<-100||p[0]>W+100||p[1]<-80||p[1]>H+80)continue
  if(!map&&!canSee(X+.5,Math.max(0,surfaceY(X+.5,Z+.5,P.k))+.08,Z+.5))continue
  drawn++
  const unit=map?scale():W*.66/Math.max(.35,p[2])
  g.save()
  // The active fracture front is broken ground, not a parcel outline.
  const dust=clamp(unit*.68,6,110)
  const veil=g.createRadialGradient(p[0],p[1],0,p[0],p[1],dust)
  veil.addColorStop(0,'#562a24');veil.addColorStop(1,'#ae683700')
  g.globalAlpha=t*.38
  disk(g,p[0],p[1],dust,veil)
  for(let j=0;j<fxCount(3);j++){
   const k=i*17+j,phase=(day*.8+rand(k))%1,q=Math.atan2(dz,dx)+t*phase*2.8
   const rad=d*(1-t*phase*.32),x=e.x+cos(q)*rad,z=e.z+sin(q)*rad
   const lift=sin(phase*Math.PI)*t*.42
   const v=project(x,Math.max(0,surfaceY(x,z,P.k))+.02+lift,z);if(!v)continue
   const r=clamp(unit*(.035+.06*rand(k+4))*(1-phase*.55),1,22)
   g.save();g.translate(v[0],v[1]);g.rotate(q+phase*4);g.globalAlpha=t*(.3+.5*sin(phase*Math.PI))
   poly(g,[[-r,-r*.35],[r*.8,-r*.65],[r*.55,r*.5],[-r*.7,r*.7]],'#98765b','#e4b37c',.8);g.restore()
  }g.restore()
 }
}
function drawInfall(g,X,Y,r,age,clock,a,day){
 const map=P.mode==='map',roll=map?mapRoll:0
 const flatten=Math.max(.12,Math.abs(sin(map?mapTilt:pitch)))
 const low=canvasResolution*quality<.8
 g.save();g.translate(X,Y);g.rotate(roll)
 const shade=g.createRadialGradient(0,0,r*.7,0,0,r*4.8)
 shade.addColorStop(0,'#100822bd');shade.addColorStop(.52,'#160d2366');shade.addColorStop(1,'#10072000')
 disk(g,0,0,r*4.8,shade)
 const halo=g.createRadialGradient(0,0,r*.65,0,0,r*4)
 halo.addColorStop(0,'#ffb34899');halo.addColorStop(.26,'#e4613244')
 halo.addColorStop(.58,'#45204144');halo.addColorStop(1,'#24163500')
 disk(g,0,0,r*4,halo)
 if(!reduce){
  const since=(day+a.start-a.infallDay)/(a.duration||36)*36
  if(since>=0&&since<1)for(const [i,kind] of a.infall||[]){
   const x=tx(i)+.5,z=tz(i)+.5
   const p=project(x,surfaceY(x,z,P.k),z)
   if(!p)continue
   const dx=p[0]-X,dy=p[1]-Y,u=dx*cos(roll)+dy*sin(roll),v=dy*cos(roll)-dx*sin(roll)
   const foliage=kind==='grove'||kind==='bloom',soil=kind==='plot'||kind==='trail'
   for(let j=0;j<fxCount(low?2:5);j++){
    const seed=i*13+j,t=clamp((since-rand(seed)*.19)/.8,0,1)
    if(!t||t===1)continue
    const f=t*t,theta=Math.atan2(v,u)+f*5+j*.32
    const lift=sin(t*Math.PI)*Math.min(H*.29,r*(1+rand(seed+9)*3))
    const px=u*(1-f)+cos(theta)*r*t,py=v*(1-f)-lift+sin(theta)*r*t*flatten
    const size=clamp(r*.18,3,14)*(.55+rand(seed+23))*(1-f)
    g.save();g.translate(px,py);g.rotate(seed+t*3+f*7)
    g.globalAlpha=Math.min(1,t*12)
    g.fillStyle=t>.78?'#ffb45e':foliage?'#90ac52':soil?'#af7042':'#c2d1d3'
    g.fillRect(-size,-size*.44,size*2,size*.88)
    g.fillStyle='#25152ccc';g.fillRect(-size,0,size*2,size*.44)
    g.fillStyle='#ffeabb';g.fillRect(-size,-size*.44,size*2,size*.11)
    g.restore()
   }
  }
  // Broad streamlines accelerate toward the throat. Fade in at their
  // origins and let the opaque shadow hide their inner ends.
  const reach=Math.min(Math.hypot(W,H)*.72,Math.max(r*5,H*(.32+age*.42)))
  const count=fxCount(Math.floor((low?42:86)*(1+age*.55)))
  g.globalCompositeOperation='lighter'
  for(let j=0;j<count;j++){
   const seed=rand(j+84),t=(seed+clock*(.096+.072*rand(j+123)))%1
   const outer=reach*(.4+.6*rand(j+321)),phase=j*2.4+clock*.055
   const slope=flatten+(1-flatten)*rand(j+322)
   g.globalAlpha=Math.min(1,t*5)*(.14+.51*t*t)
   g.strokeStyle=j%5?'#ffbc76':'#9adfff'
   g.lineWidth=.55+1.55*t*rand(j+2)
   g.beginPath()
   for(let k=0;k<=5;k++){
    const h=Math.max(0,t-k*(.007+.014*t)),f=h*h*h
    const d=outer*(1-h*h)+r*.51,theta=phase+f*(1.6+seed*2.4)
    g.lineTo(cos(theta)*d,sin(theta)*d*(slope+(flatten-slope)*f))
   }
   g.stroke()
  }
 }
 g.restore()
}
// The near face crosses in front of the shadow. Foreshortening and
// orbital speed vary with radius. The far side is in the Kerr image.
function drawDiskFront(g,X,Y,r,clock){
 const map=P.mode==='map',squash=Math.max(.12,Math.abs(sin(map?mapTilt:pitch)))
 g.save();g.translate(X,Y);g.rotate(map?mapRoll:0);g.scale(1,squash)
 g.globalCompositeOperation='lighter'
 const gas=g.createLinearGradient(-2.2*r,0,2.2*r,0)
 gas.addColorStop(0,'#ac411000');gas.addColorStop(.3,'#ff852a');gas.addColorStop(.72,'#fff4c4');gas.addColorStop(1,'#ff9d3700')
 g.strokeStyle=gas
 for(let i=0;i<12;i+=2){
  const d=1.04+i*.099
  g.globalAlpha=(.24+.14*cos(clock*1.8+i*2))*(1-i/14)
  g.lineWidth=r*(i===2?.085:.053)
  g.beginPath();g.arc(0,0,r*d,0,Math.PI);g.stroke()
 }
 for(let i=0;i<fxCount(canvasResolution*quality<.8?24:52);i++){
  const d=1.04+rand(i+72)*1.45,phase=(clock*(1.85/d**1.5)+i*2.4)%tau
  if(phase>Math.PI)continue
  g.globalAlpha=(.16+.6*rand(i+55))*sin(phase)
  g.strokeStyle=d<1.5?'#fff3ce':d<2?'#ffa047':'#dc572e'
  g.lineWidth=Math.max(1.4/squash,r*(.018+.046*rand(81+i)))
  g.beginPath();g.arc(0,0,r*d,phase,Math.min(Math.PI,phase+.16+rand(i)*.67));g.stroke()
 }
 g.restore()
}
function drawUnityEvent(g,now){
 singularityHit=null;
 let w=S.w;if(!w||wide||P.mode==='flight')return;
 g.save();
 if(!cleanHud&&w.unity&&!w.singularity&&P.mode==='map'&&(w.unity.owner!==P.id||!unityCollapsed())){
 let next=unityNext(w);
 for(let i of unitySites(w.unity.center)){let b=rim(i);if(b.some(p=>!p))continue;let active=i===next,done=w.unity.nodes.includes(i);poly(g,b,done?'#92f9ed44':active?'#fff9bb66':'#a9cfff18',active?'#fff9bb':'#a9e9ff',active?3:1)}
 }
 // Each completed edge remains lit as the array fills. The next link
 // pulses without exposing the project in worlds that have not reached it.
 const array=w.unity
 if(!cleanHud&&array&&!w.singularity&&array.owner===P.id&&!unityCollapsed()){
  const n=array.nodes.length,next=unityNext(w)
  if(P.mode==='map'){
   function center(i){
    const x=tx(i)+.5,z=tz(i)+.5
    return project(x,Math.max(0,surfaceY(x,z,P.k))+.06,z)
   }
   const sites=unitySites(array.center)
   g.save();g.lineWidth=2.1;g.lineCap='round'
   for(let i=1;i<sites.length&&i<=n;i++){
    let end=center(sites[i]),from=center(sites[i>8?i-8:0])
    if(!from||!end)continue
    g.strokeStyle=i===n?'#ffe194':'#b3ffef'
    g.globalAlpha=i===n?.68+.25*sin(now*.005):.76
    g.beginPath();g.moveTo(from[0],from[1]);g.lineTo(end[0],end[1]);g.stroke()
    disk(g,end[0],end[1],i===n?5:3,g.strokeStyle)
   }
   g.restore()
  }
  if(P.mode==='surface'&&!buildMode&&!P.weapon){
   let label='Geometric Unity  ·  '+n+'/13  ·  '+sector(next)
   g.font='600 13px system-ui';g.textAlign='center'
   let width=g.measureText(label).width+30
   g.fillStyle='#0a231eda';g.fillRect((W-width)/2,86,width,27)
   g.fillStyle='#b7f4df';g.fillText(label,W/2,104)
  }
 }
 let c=w.compression;if(c&&c.mass>=DEMATERIALIZER_OVERHEAT&&c.overheatAt!=null&&!w.singularity&&Date.now()+offset-c.last<=3000){let p=project(c.x,Math.max(0,surfaceY(c.x,c.z,P.k))+.06,c.z);if(p){let [X,Y]=p,r=clamp((P.mode==='map'?scale():W*.66/Math.max(.25,p[2]))*(.035+c.mass*.0018),3,55);g.save();g.globalCompositeOperation='screen';g.strokeStyle=c.mass>=60?'#ff8259':'#8deaff';g.lineWidth=1.5;for(let j=0;j<3;j+=2){let q=now*.002+j*tau/3;g.globalAlpha=.35+.45*c.mass/100;g.beginPath();g.ellipse(X,Y,r*(1+j*.32),r*(.38+j*.13),0,q,q+4.8);g.stroke()}g.restore()}}
 let a=w.singularity;
 if(a&&!a.done){
 const worldDay=S.day+clamp((Date.now()+offset-S.tick)/5000,0,1),envelope=gravityEnvelope(a,worldDay)
 const {x,z}=envelope,p=project(x,blackHoleHeight(a,x,z),z)
 if(a.choice!=='rebirth'&&a.choice!=='tundra'){drawGravityParcels(g,a,worldDay,envelope);drawGravityAnimals(g,a,worldDay,envelope)}
 if(p){
 const [X,Y]=p,day=worldDay-a.start
 const age=clamp(day/(a.duration||36),0,1),clock=reduce?0:day*5
 const unit=P.mode==='map'?scale():W*.66/p[2]
 const r=clamp(unit*(.14+.87*age+.014*Math.sqrt(a.consumed||0)),12+32*age,Math.min(W,H)*.19)
 drawInfall(g,X,Y,r,age,clock,a,day)
 singularityHit={x:X,y:Y,r:Math.max(18,r*1.7)};
 drawKerrSingularity(g,X,Y,r,now);
 drawDiskFront(g,X,Y,r,clock);
 }
 }
 g.restore();
 if(w.aftermath){g.save();g.fillStyle='#a6c9ea22';g.fillRect(0,0,W,H);
 let fire=w.aftermath.fireUntil>S.day;if(fire){let haze=g.createLinearGradient(0,0,0,H);haze.addColorStop(0,'#7e241d55');haze.addColorStop(1,'#ff7c2533');g.fillStyle=haze;g.fillRect(0,0,W,H)}
 for(let j=0;j<fxCount(reduce?15:65);j++){let x=(rand(j*13)*W+now*.035)%W,y=(rand(j*31)*H+now*.045)%H;g.fillStyle='#eaf6ff99';g.beginPath();g.arc(x,y,1,0,Math.PI*2);g.fill()}for(let j=0;j<fxCount(reduce?12:fire?95:38);j++){let speed=.055+rand(j+9)*.12,x=(rand(j*73+17)*W+now*.018)%W,y=(rand(j*41+7)*H+now*speed)%H,r=.8+rand(j+2)*1.7;g.strokeStyle='#ff542c88';g.lineWidth=r*1.6;g.beginPath();g.moveTo(x-2,y-8-r*3);g.lineTo(x,y);g.stroke();g.fillStyle='#ffbb60';g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.fillStyle='#fff0b9';g.fillRect(x-.5,y-.5,1,1)}g.restore()}
}

// Geometrized units G=c=M=1. Kerr spherical photon orbits determine the shadow.
// Disk images use a bounded strong-deflection approximation, not DNGR ray bundles.
const kerrCache=new Map();
function kerrImage(inclination){
 const spin=.94,theta=inclination,st=Math.max(.08,Math.sin(theta)),ct=Math.cos(theta),n=256,key=Math.round(theta*12);
 if(kerrCache.has(key))return kerrCache.get(key);
 const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n),d=im.data;
 const pro=2*(1+Math.cos(2*Math.acos(-spin)/3)),retro=2*(1+Math.cos(2*Math.acos(spin)/3));
 let contour=[];
 for(let j=0;j<=512;j++){
 let r=pro+(retro-pro)*j/512,xi=(r*r*(r-3)+spin*spin*(r+1))/(spin*(1-r)),eta=r*r*r*(4*spin*spin-r*(r-3)**2)/(spin*spin*(r-1)**2);
 let beta2=eta+spin*spin*ct*ct-xi*xi*ct*ct/(st*st);
 if(beta2>=0)contour.push([-xi/st,Math.sqrt(beta2)]);
 }
 // Convex shadow envelope sampled from the exact distant-observer critical curve.
 let hull=contour.concat(contour.slice().reverse().map(([x,y])=>[x,-y]));
 if(hull.length<6)hull=Array.from({length:128},(_,j)=>[5.1*cos(j*tau/128),5.1*sin(j*tau/128)]);
 let bounds=Array.from({length:256},()=>0);
 for(let j=0;j<256;j++){let ang=j*tau/256,ux=cos(ang),uy=sin(ang),best=0;
 for(let k=0;k<hull.length;k++){let [ax,ay]=hull[k],[bx,by]=hull[(k+1)%hull.length],dx=bx-ax,dy=by-ay,den=ux*dy-uy*dx;if(Math.abs(den)<1e-7)continue;let t=(ax*dy-ay*dx)/den,u=(ax*uy-ay*ux)/den;if(t>0&&u>=0&&u<=1)best=Math.max(best,t)}
 bounds[j]=best||5.1}
 const horizon=1+Math.sqrt(1-spin*spin),isco=2.02;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 let X=(x+.5-n/2)*30/n,Y=(y+.5-n/2)*30/n,b=Math.hypot(X,Y),phi=Math.atan2(Y,X),idx=((Math.round(phi/tau*256)%256)+256)%256,critical=bounds[idx],gap=b-critical,i=(y*n+x)*4;
 if(gap<0){d[i]=2;d[i+1]=2;d[i+2]=3;d[i+3]=255;continue}
 let direct=Math.hypot(X,Y/Math.max(.10,Math.abs(ct))),band=Math.exp(-Math.pow((direct-8.3)/3.4,4));
 let bend=-Math.log(Math.max(.008,gap/critical)),arc=Math.exp(-Math.pow((gap-.78-1.18*Math.abs(sin(phi)))/.68,2));
 let lensed=arc*(.25+.75*Math.abs(sin(phi)))*Math.exp(-Math.max(0,gap-2)*.6);
 let ring=Math.exp(-gap*13),radius=Math.max(isco,direct),omega=1/(radius**1.5+spin),red=Math.sqrt(Math.max(.04,1-2/radius+spin*spin/(radius*radius))),doppler=1/Math.max(.6,1-omega*X*st);
 let shift=clamp(red*doppler,.25,1.8),texture=.79+.13*sin(radius*7+phi*3)+.08*sin(radius*19+phi*11+bend*2);
 let intensity=clamp((band*.8+lensed*.95+ring*.75)*texture*shift**3,0,2),glow=.035*Math.exp(-gap*.55);
 if(direct<isco||direct>16)band=0;
 d[i]=Math.min(255,255*intensity+glow*255);d[i+1]=Math.min(255,170*intensity*shift**.32+glow*115);d[i+2]=Math.min(255,82*intensity*shift**.65+glow*45);
 d[i+3]=clamp(Math.max(band,lensed,ring,glow)*1.5,0,1)*255;
 }
 g.putImageData(im,0,0);if(kerrCache.size>=16)kerrCache.delete(kerrCache.keys().next().value);kerrCache.set(key,c);return c;
}
function drawKerrSingularity(g,X,Y,r,now){
 let inclination=P.mode==='map'?clamp(Math.PI/2-mapTilt,.12,1.55):clamp(Math.PI/2-Math.abs(pitch),.12,1.55);
 let img=kerrImage(inclination),size=r*4.8;
 g.save();g.translate(X,Y);g.rotate(P.mode==='map'?mapRoll:0);
 // Cached optical image: constant draw cost as mass and on-screen radius grow.
 g.drawImage(img,-size/2,-size/2,size,size);g.restore();
}

let lastGravityPaint=0,lastGravityBuzz=0;
let horizonStrength=0,horizonLast=0,horizonCopy=null
function drawHorizonDistortion(g,now,target,gpu){
 const dt=Math.min(.15,Math.max(0,(now-(horizonLast||now))/1000));horizonLast=now
 horizonStrength+=(target-horizonStrength)*(1-Math.exp(-dt*5.5))
 if(horizonStrength<.008){horizonStrength=0;return}
 if(reduce||wide||P.mode==='flight')return
 const strength=horizonStrength*horizonStrength,source=gpu?valley:cache
 if(!horizonCopy)horizonCopy=document.createElement('canvas')
 // Half the previous offscreen copy pixel area; do not alter lens radius.
 const copyScale=.5*Math.sqrt(SPATIAL_FX_SCALE),w=Math.max(1,Math.round(W*copyScale)),h=Math.max(1,Math.round(H*copyScale))
 if(horizonCopy.width!==w||horizonCopy.height!==h){horizonCopy.width=w;horizonCopy.height=h}
 const c=horizonCopy.getContext('2d');c.clearRect(0,0,w,h)
 try{c.drawImage(source,0,0,w,h);c.drawImage(canvas,0,0,w,h)}catch{return}
 const p=singularityHit||{x:W*.5,y:H*.5,r:Math.min(W,H)*.13}
 const reach=Math.max(p.r*2.9,Math.min(W,H)*.25),bands=fxCount(canvasResolution*quality<.8?16:28)
 // Sample concentric annuli so the image bends toward the actual horizon.
 // Leave the bright photon ring and dark centre sharp.
 const inner=p.r*.69
 for(let j=0;j<bands;j++){
  const u=j/bands,r0=inner+(reach-inner)*u,r1=r0+(reach-inner)/bands
  const bend=strength*(1-u)**2
  const magnify=1+.17*bend
  g.save();g.translate(p.x,p.y)
  g.beginPath();g.arc(0,0,r1,0,tau);g.moveTo(r0,0);g.arc(0,0,r0,0,tau)
  g.clip('evenodd')
  g.globalAlpha=.66*strength*(1-u*u)
  g.rotate(.055*bend)
  g.drawImage(horizonCopy,-p.x*magnify,-p.y*magnify,W*magnify,H*magnify)
  g.restore()
 }
 g.save();const vignette=g.createRadialGradient(W*.5,H*.5,Math.min(W,H)*.15,W*.5,H*.5,Math.hypot(W,H)*.56)
 vignette.addColorStop(0,'#120b2200');vignette.addColorStop(1,'rgba(19,8,36,'+strength*.58+')');g.fillStyle=vignette;g.fillRect(0,0,W,H)
 g.restore()
}
function singularityProximity(){
 let a=S?.w?.singularity;if(!a||a.done||wide||a.choice==='rebirth')return 0;
 let x=P.mode==='map'?cx:pos[0],z=P.mode==='map'?cz:pos[2],d=Math.hypot(x-(a.x??tx(a.center)+.5),z-(a.z??tz(a.center)+.5));
 let horizon=gravityEnvelope(a,S.day).horizon;return easeTravel(clamp(1-(d-horizon)/7,0,1));
}
function singularityRumble(now,f){
 if(f<=.08||now-lastGravityBuzz<700)return;lastGravityBuzz=now;
 try{let pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);pad?.vibrationActuator?.playEffect('dual-rumble',{duration:110,strongMagnitude:f*f*.32,weakMagnitude:f*.22})?.catch(()=>{})}catch{}
}
let rebirthSending=false;
function drawRebirth(now){
 let a=S?.w?.singularity;if(a?.choice!=='rebirth'){rebirthSending=false;return false}
 let f=clamp(1-(a.rebirthAt-Date.now()-offset)/16000,0,1),g=ctx,A=W/2,B=H/2;
 g.save();g.fillStyle='#03050b';g.fillRect(0,0,W,H);
 if(f<.67){let collapse=clamp((f-.12)/.55,0,1);
 for(let j=0;j<fxCount(260);j++){let angle=rand(j+71)*tau+collapse*3,d=Math.pow(rand(j+3),.55)*Math.max(W,H)*.68*(1-collapse)**2;
 g.globalAlpha=(1-collapse)*(.25+.75*rand(j+12));disk(g,A+cos(angle)*d,B+sin(angle)*d,Math.max(.5,(1-collapse)*rand(j+4)*2),'#e7d8b5')}
 g.globalAlpha=1;if(f<.25)globe(g,A,B,Math.max(3,H*.24*(1-f/.25)),P.k,true);drawKerrSingularity(g,A,B,Math.max(5,20*(1-collapse)),now);
 }else{let u=clamp((f-.67)/.33,0,1),r=u<.35?2+sin(now*.006):Math.max(2,H*.20*((u-.35)/.65)**2);
 if(u>.48)globe(g,A,B,r,0,true);else{let glow=g.createRadialGradient(A,B,0,A,B,22);glow.addColorStop(0,'#fff7ce');glow.addColorStop(1,'#fff7ce00');disk(g,A,B,22,glow);disk(g,A,B,r,'#fff')}}
 if(!cleanHud){g.globalAlpha=1;g.textAlign='center';g.font='15px system-ui';g.fillStyle='#e8dcc0';g.fillText(f<.2?'Beyond the valley':f<.67?'Matter returns to the singularity':f<.83?'A seed remains':'Reality reforms',A,H*.86)}g.restore();
 if(f>=1&&!busy&&!rebirthSending){rebirthSending=true;Promise.resolve(send('completeRebirth')).finally(()=>{rebirthSending=false})}return true
}

let tundraSending=false;
function drawTundraTransition(now){
 let a=S?.w?.singularity;if(!a||a.done||a.choice!=='tundra'){tundraSending=false;return false}
 let f=clamp(1-(a.tundraAt-Date.now()-offset)/8000,0,1),g=ctx,x=W*.5,y=H*.45;
 g.save();g.fillStyle='#080c14';g.fillRect(0,0,W,H);
 if(f<.62){
 let t=f/.62;globe(g,x,y,Math.max(5,H*.23*(1-t*.86)),P.k,true);
 drawKerrSingularity(g,x,y,Math.min(W,H)*(.045+.085*t),now);
 for(let j=0;j<fxCount(80);j++){let ang=rand(j+12)*tau+t*3,r=rand(j+57)*H*.28*(1-t);g.globalAlpha=1-t;disk(g,x+cos(ang)*r,y+sin(ang)*r,1.6,'#ffd4a2')}
 }else{
 let t=(f-.62)/.38;g.globalAlpha=1;g.fillStyle='#adc3d4';g.fillRect(0,0,W,H);g.fillStyle='#e2eaf0';g.beginPath();g.moveTo(0,H*.62);for(let j=0;j<=20;j++)g.lineTo(W*j/20,H*(.55-.08*rand(j+91)));g.lineTo(W,H);g.lineTo(0,H);g.fill();
 for(let j=0;j<fxCount(70);j++){let xx=(rand(j+71)*W+now*.06)%W,yy=(rand(j+9)*H+now*.045)%H;disk(g,xx,yy,1.4,'#ffffffaa')}
 }
 if(!cleanHud){g.globalAlpha=1;g.textAlign='center';g.fillStyle=f<.62?'#ffe7c8':'#263e51';g.font='bold 18px system-ui';g.fillText(f<.62?'Black hole formed · Gravitational collapse':'Age of Ash and Ice',x,H*.83)}g.restore();
 if(f>=1&&!busy&&!tundraSending&&(a.owner??S.w.unity?.owner)===P.id){tundraSending=true;Promise.resolve(send('completeTundra')).finally(()=>{tundraSending=false})}return true
}
