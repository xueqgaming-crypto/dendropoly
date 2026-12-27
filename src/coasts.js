// Triangle cuts interpolate the waterline instead of coloring whole grid cells.
function shoreCut(vertices,wet){
 let out=[],a=vertices.at(-1)
 for(let b of vertices){
 if((b[1]<0)!==(a[1]<0)){
 let t=a[1]/(a[1]-b[1])
 out.push([a[0]+t*(b[0]-a[0]),0,a[2]+t*(b[2]-a[2])])
 }
 if((b[1]<0)===wet)out.push(wet?[b[0],0,b[2]]:b)
 a=b
 }
 return out
}
function shoreRings(i,k,t){
 let x=tx(i)+.5,z=tz(i)+.5,h=waterLevel(i,k,t),rows=[[],[],[],[]]
 for(let j=0;j<80;j++){
 let a=tau*j/80,u=cos(a),v=sin(a),r=basinRadius(i,a),edge=.5/Math.max(Math.abs(u),Math.abs(v))
 for(let b=0;b<4;b++){
 let d=b===3?edge:r+Math.min((edge-r)*.86,[0,.012,.033][b]),X=x+u*d,Z=z+v*d
 rows[b].push([X,b===0?h:Math.max(0,bankHeight(i,X,Z,k,t)),Z])
 }}
 return rows
}
function basinMap(g,i,k,t,s){
 let rows=shoreRings(i,k,t).map(row=>row.map(p=>project(...p)))
 let c=project(tx(i)+.5,waterLevel(i,k,t),tz(i)+.5)
 if(!c||rows[0].includes(null))return
 for(let b=1;b>=0;b--)for(let j=0;j<80;j++){
 let l=(j+1)%80,col=['#d4bc82','#969754','#a8a36d'][b]
 poly(g,[rows[b][j],rows[b][l],rows[b+1][l],rows[b+1][j]],col,col,.9)
 }
 let [x,y]=c,grad=g.createRadialGradient(x,y,0,x,y,.46*s)
 grad.addColorStop(0,'#185963');grad.addColorStop(.58,'#327f81');grad.addColorStop(1,'#83bc9c')
 poly(g,rows[0],grad,'#d8e8bb',1.2)
 for(let j=0;j<80;j++){
 let [X,Y]=rows[1][j]
 if(rand(i+j*31)>.68+.08*strain(S.w,i)){
 for(let l=-1;l<=1;l++){
 let h=s*(.018+.039*rand(i+j+l*8))
 poly(g,[[X-1,Y],[X+h*l*.41,Y-h],[X+1,Y]],l?'#626b32':'#a9b05c')
 }}
 }
}
