// Parcel-scale industrial architecture. Material IDs 11–16 identify finishes,
// 20+ are station signs in the lettering atlas.
const stations=Object.keys(plans).slice(3)
function foundry(kind,box,spire,face,detail){
 const steel=[.105,.155,.157,14],wood=[.67,.407,.22,11],rim=[.94,.911,.807,16],lit=[1,.79,.42,15],turf=[.4,.57,.216,17],leaf=[.19,.37,.14,17]
 const tall=['tower','relay','nexus','cloud'].includes(kind),vault=['lab','sun','ark'].includes(kind),tree=kind==='home',dock=kind==='port'
 let floors=tall||tree?3:vault||kind==='mill'?2:1
 const tint=(c,f)=>c.map((x,i)=>i===3?x:x*f)
 function terrace(x,y,z,w,d,h,c,r=.035){
 let ring=[],n=detail?4:1
 for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
 let a=(i+j/n)*Math.PI/2
 ring.push([x+(i===0||i===3?1:-1)*(w-r)+cos(a)*r,z+(i<2?1:-1)*(d-r)+sin(a)*r])
 }
 for(let i=0;i<ring.length;i++){
 let [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length]
 face([a,y,b],[u,y,v],[u,y+h,v],[a,y+h,b],tint(c,.87+.14*(v-b)/Math.hypot(u-a,v-b)))
 face([x,y+h,z],[a,y+h,b],[u,y+h,v],[x,y+h,z],c)
 if(detail)face([x,y,z],[a,y,b],[u,y,v],[x,y,z],wood)
 }
 }
 if(kind==='barracks'){
  box(0,0,0,.39,.08,.39,steel);box(0,.08,0,.26,.22,.25,[.31,.37,.32,13]);box(0,.30,0,.29,.045,.28,rim);
  for(const a of [-1,1]){box(a*.35,.08,0,.035,.18,.39,steel);box(0,.08,a*.35,.39,.18,.035,steel);for(const b of [-1,1])box(a*.32,.08,b*.32,.07,.31,.07,steel)}
  box(0,.08,-.256,.08,.13,.014,wood);box(0,.35,0,.024,.18,.024,steel);box(.065,.47,0,.075,.045,.015,lit);return
 }
 if(kind==='trail'){
 for(let a of [-1,1])for(let x of [-.38,0,.38]){
 box(x,.105,a*.113,.018,.024,.018,lit)
 box(x,.02,a*.145,.16,.033,.049,wood);box(x,.053,a*.145,.165,.029,.054,leaf)
 }
 return
 }
 let base=tree?.136:.062
 for(let a of [-1,1])for(let b of [-1,1])box(.21*a,-.21,.116*b-.046,.034,.21+base,.034,steel)
 let top,X,Z
 for(let l=0;l<floors;l++){
 let x=X=dock?0:l%2?.049:-.024,z=Z=dock?.235:-.056-l*.014
 let w=dock?.239:tall?.185-l*.021:.269-.034*l,d=dock?.065:.153-l*.015,y=base+l*.211,H=dock?.098:.174
 top=y+H
 let trim=tree||kind==='mill'?steel:rim
 terrace(x,y-.024,z+.037,w+.047,d+.079,.019,steel)
 terrace(x,y-.005,z+.037,w+.043,d+.076,.006,wood)
 terrace(x,y,z,w,d,H,[.168,.333,.342,13],.048)
 for(let s of [-1,1]){
 let front=z+s*(d+.002)
 for(let j=-3;j<=3;j+=detail?1:3){
 let u=x+j*(w-.042)/3
 box(u,y,front,.006,H,.007,steel)
 if(detail||j===-2)box(u+.005,y,front,.005,H,.009,wood)
 }
 box(x-w*.56,y,front,.071,H,.012,wood)
 box(x+s*w,y,z,.013,H,d*1.08,wood)
 if(detail){
 for(let q=-3;q<=3;q++)box(x+s*(w+.009),y,z+q*d*.158,.008,H,.007,steel)
 box(x,y+H-.009,front+s*.009,w*1.58,.004,.005,lit)
 }
 }
 terrace(x,top,z,w+.036,d+.04,.018,trim)
 terrace(x,top+.018,z,w+.028,d+.032,.008,steel)
 terrace(x,top+.026,z,w+.024,d+.028,.011,turf)
 let f=z+d+.107
 for(let j=0;j<=6;j++)box(x+(j/3-1)*w,y,f,.005,.064,.005,steel)
 box(x,y+.063,f,w*2,.005,.006,steel)
 if(detail){
 for(let j=0;j<9;j++)box(x,y+.001,z+d+.009+j*.011,w*1.95,.002,.009,tint(wood,1+.12*rand(j)))
 for(let j=0;j<16;j++){
 let a=rand(j+11*l),u=x+(2*a-1)*w,v=z+d+.026
 if(a>.32&&a<.69)continue
 let h=rand(j+81)*.069
 spire(u,top+.031-h,v,.002,.013,h+.016,tint(leaf,.87+rand(j)*.69),4)
 }
 }
 for(let a of [-1,1]){
 let u=x+a*(w-.032)
 spire(u,y,f-.039,.017,.023,.037,wood,6)
 spire(u,y+.033,f-.039,.035,.002,.061,leaf,7)
 }
 if(!dock&&detail){
 let rise=l?.211:base,n=l?13:6
 for(let j=0;j<n;j++){
 let u=l?x-.18+j*.024:x+.016,v=l?f+.049:f+.03+j*.017
 let h=y-rise*(j+1)/n
 box(u,h,v,l?.024:.1,.012,l?.078:.017,wood)
 if(detail)box(u,h+.012,v,l?.021:.096,.002,l?.004:.003,lit)
 }
 }
 }
 if(detail){
 let y=base+(dock?.063:.112),z=dock?.311:.112
 box(0,y-.03,z,.201,.06,.009,steel)
 face([.096,y-.026,z+.005],[-.096,y-.026,z+.005],[-.096,y+.026,z+.005],[.096,y+.026,z+.005],[1,1,1,20+stations.indexOf(kind)])
 }
 let Y=top+.037
 if(vault){
 let n=detail?24:10
 for(let i=0;i<n;i++){
 let p=a=>[X+.202*cos(a*Math.PI/n),Y+.112*sin(a*Math.PI/n)], [x,y]=p(i),[u,v]=p(i+1)
 face([x,y,Z-.15],[u,v,Z-.15],[u,v,Z+.15],[x,y,Z+.15],tint([.25,.59,.61,13],.74+i*.42/n))
 if(detail)for(let z of [Z-.074,Z,Z+.074]){
 face([x,y+.002,z],[u,v+.002,z],[u,v+.002,z+.006],[x,y+.002,z+.006],rim)
 }
 for(let a of [-1,1]){
 let z=Z+a*.15
 face([x,y,z],[u,v,z],[u,Y,z],[x,Y,z],[.14,.31,.32,13])
 face([x,y,z+a*.002],[u,v,z+a*.002],[u,v-.012,z+a*.002],[x,y-.012,z+a*.002],steel)
 }
 }
 }
 if(detail&&(tree||kind==='mill'||tall)){
 for(let i=0;i<3;i++){
 let x=X+.025+.048*i
 face([x,Y+.012,Z-.07],[x+.044,Y+.012,Z-.07],[x+.044,Y+.05,Z+.077],[x,Y+.05,Z+.077],[.095,.25,.34,13])
 box(x+.022,Y,.072+Z,.006,.05,.008,steel)
 }
 }
 if(tall){
 spire(X,Y,Z,.025,.007,.23,steel)
 for(let j=0;j<stations.indexOf(kind)%3+1;j++)spire(X,Y+.066+j*.046,Z,.035,.112,.026,kind==='cloud'?rim:[.63,.39,.17,14])
 spire(X,Y+.23,Z,.016,0,.033,lit)
 }
 if(kind==='mill')for(let x of [-.105,0]){
 spire(x,Y,Z,.043,.03,.185,steel);spire(x,Y+.185,Z,.032,.032,.013,lit)
 }
 if(tree||kind==='den'||kind==='nexus'){
 for(let j=0;j<4;j++){
 let x=X-.17+.035*j,z=Z+.04*sin(j*9)
 spire(x,Y,z,.007,.004,.086,wood);spire(x,Y+.038,z,.046,.001,.11+.042*rand(j),tint(leaf,1+j*.13),7)
 }
 }
}
// Seamless octave noise, with independent fine grit for stone and grain.
function finishTextures(gl,program){
 const textures=[]
 function upload(slot,name,size,paint){
 let c=document.createElement('canvas');c.width=c.height=size
 paint(c.getContext('2d'),size)
 gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,textures[slot]=gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,name),slot)
 }
 upload(3,'grain',512,(g,n)=>{
 let p=g.createImageData(n,n),d=p.data,field=new Float32Array(n*n)
 for(let k=4;k<=n;k*=2){
 let a=Float32Array.from({length:k*k},(_,i)=>rand(i+k*97)-.5)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let u=i*k/n,v=j*k/n,x=Math.floor(u),y=Math.floor(v),b=(x+1)%k,c=(y+1)%k
 u-=x;v-=y;u*=u*(3-2*u);v*=v*(3-2*v)
 field[j*n+i]+=((a[y*k+x]*(1-u)+a[y*k+b]*u)*(1-v)+(a[c*k+x]*(1-u)+a[c*k+b]*u)*v)*100*Math.pow(4/k,.22)
 }}
 for(let i=0;i<n*n;i++){d[i*4]=128+field[i];d[i*4+1]=rand(i)*255;d[i*4+2]=128+field[(i+69358)%field.length];d[i*4+3]=255}
 g.putImageData(p,0,0)
 })
 upload(4,'letters',2048,(g,n)=>{
 stations.forEach((kind,i)=>{
 let x=i%2*1024,y=(i>>1)*256
 g.fillStyle='#143432';g.fillRect(x,y,1024,256);g.strokeStyle='#c59e57';g.lineWidth=5
 g.strokeRect(x+27,y+26,970,204);g.strokeRect(x+37,y+36,950,184)
 g.textAlign='center';g.fillStyle='#efcc86';g.font='bold 35px Georgia'
 g.fillText('◆     D E N D R O P O L Y     •     '+String(i+1).padStart(2,'0')+'     ◆',x+512,y+87)
 g.font='bold 100px Georgia';g.fillStyle='#ffedc8';g.fillText(plans[kind][0].toUpperCase(),x+512,y+190,892)
 })
 })
 gl.activeTexture(gl.TEXTURE0)
 return ()=>{
  for(const slot of [3,4]){
   gl.activeTexture(gl.TEXTURE0+slot)
   gl.bindTexture(gl.TEXTURE_2D,textures[slot])
  }
  gl.activeTexture(gl.TEXTURE0)
 }
}
