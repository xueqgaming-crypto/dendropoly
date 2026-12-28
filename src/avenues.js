// Roads follow the edge of developed land. Both cameras and pedestrians
// sample the same center lines. A wetland has a reed bank instead.
function streets(i,t){
 if(!Number.isInteger(t?.id)||t.kind==='pool')return []
 let x=tx(i),z=tz(i),paths=[]
 let adjacent=(u,v)=>{let q=terrainTiles[indexAt(x+u,z+v)];return q?.id===t.id&&q.kind!=='pool'}
 let west=adjacent(-1,0),east=adjacent(1,0),north=adjacent(0,-1),south=adjacent(0,1)
 if(!(west||east||north||south)&&t.kind==='plot'&&!t.yard)return []
 paths.push([x+(west?0:.14),z+.878,x+(east?1:south||north?.878:.82),z+.878])
 if(north||south)paths.push([x+.878,z+(north?0:.878),x+.878,z+(south?1:.878)])
 if(t.yard||['home','lab','sun','mill','tower','port','relay','ark','cloud','nexus','den'].includes(t.kind)){
 let entry=x+(t.yard?.5:.492)
 paths.push([entry,z+(t.yard?.78:t.kind==='port'?.81:.726),entry,z+.878])
 }
 return paths
}
function roadGrade(t){return clamp((t?.developmentEra??plans[t?.kind]?.[1]??1)-1,0,3)}
function trailPath(g,i,t,s){
 let level=roadGrade(t),paved=level>0,wide=[.069,.085,.115,.134][level]
 for(let [a,b,c,d] of streets(i,t)){
 let n=Math.ceil(Math.hypot(c-a,d-b)*16),v=c===a
 g.save();g.lineCap='round';g.lineJoin='round'
 let draw=(shift,width,color,dash=[])=>{
 g.beginPath()
 for(let j=0;j<=n;j++){
 let x=a+(c-a)*j/n+(v?shift:0),z=b+(d-b)*j/n+(v?0:shift)
 let [X,Y]=project(x,Math.max(0,surfaceY(x,z,P.k))+.009,z)
 if(j===0)g.moveTo(X,Y);else g.lineTo(X,Y)
 }
 g.setLineDash(dash);g.lineWidth=Math.max(.62,s*width);g.strokeStyle=color;g.stroke()
 }
 draw(0,wide+.018,'#50352085');draw(0,wide,paved?'#d9c9a6':'#b68b5a')
 draw(0,wide*.66,['#d6ae76','#af855c','#8c7966','#655c51'][level])
 if(paved&&s>46)draw(0,wide*.59,'#ffe6bd40',[s*.018,s*.045])
 if(level>=2){
 for(let q of [-1,1])draw(q*wide*.47,.007,'#fff0cc')
 if(!v)for(let f of [.19,.75]){
 let x=a+(c-a)*f,z=b-.093,h=surfaceY(x,z,P.k)
 let [X,Y]=project(x,h,z)
 g.strokeStyle='#413c31';g.setLineDash([]);g.lineWidth=Math.max(1,.009*s);g.beginPath();g.moveTo(X,Y);g.lineTo(X,Y-s*.12);g.stroke()
 disk(g,X,Y-s*.12,.018*s,'#554334');disk(g,X,Y-s*.12,.012*s,'#ffe89f')
 }}
 g.restore()
 }
}
function streetMesh(i,t,k,tri,column){
 let level=roadGrade(t),w=[.069,.085,.115,.134][level]*.5
 for(let [a,b,c,d] of streets(i,t)){
 let v=a===c,n=Math.ceil(Math.hypot(c-a,d-b)*(level?32:15))
 function point(u,lift,side){
 let x=a+(c-a)*u+(v?side:0),z=b+(d-b)*u+(v?0:side)
 return [x,Math.max(0,surfaceY(x,z,k))+lift,z]
 }
 function band(f,g,l,r,h,tint,mat){
 let A=point(f,h,l),B=point(f,h,r),C=point(g,h,r),D=point(g,h,l)
 tri(A,B,C,tint,mat);tri(A,C,D,tint,mat)
 }
 for(let j=0;j<n;j++){
 let f=j/n,g=(j+1)/n
 band(f,g,-w,w,.006,[.33,.27,.19],16)
 let stone=[[.74,.54,.33],[.64,.41,.239],[.59,.524,.429],[.47,.46,.43]][level].map(q=>q*(.92+.15*rand(i+j)))
 let space=level?.00068:0
 band(f+space,g-space,-w*.83,w*.83,.008,stone,16)
 for(let s of [-1,1])band(f+space,g-space,s*w*.84,s*w,.011,level?[.87,.78,.61]:stone,16)
 }
 if(!v&&level>=2)for(let f of [.19,.75]){
 let [x,y,z]=point(f,0,-.093)
 column(x,y,z,.012,.006,.03,[.28,.24,.19])
 column(x,y+.028,z,.005,.003,.094,[.16,.19,.18])
 column(x,y+.12,z,.01,.014,.022,[1,.81,.43],15)
 column(x,y+.142,z,.02,.001,.015,[.29,.24,.16])
 }
 }
}
