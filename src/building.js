let buildMode=false,chosen=1,houseRevision=0,confirmClear=0
const faces=[
 [[-1,0,0],[0,4,6,2],.78],[[1,0,0],[1,3,7,5],.96],
 [[0,-1,0],[0,1,5,4],.52],[[0,1,0],[2,6,7,3],1.14],
 [[0,0,-1],[0,2,3,1],.88],[[0,0,1],[4,5,7,6],.66]]
function myPlot(){return Object.values(S.w?.houses||{}).find(h=>h.owner===P.id)}
function blockCorner(h,n,j){
 const [x,y,z]=cellCoords(n),o=originOf(h)
 return [o[0]+(x+(j&1))*BLOCK,o[1]+(y+((j>>1)&1))*BLOCK,o[2]+(z+(j>>2))*BLOCK]
}
function visitFaces(h,emit){
 for(let [cell,v] of Object.entries(h.cells)){
 let n=+cell,[x,y,z]=cellCoords(n)
 for(let [[a,b,c],ids,shade] of faces){
 if(insideCell(x+a,y+b,z+c)&&h.cells[cellIndex(x+a,y+b,z+c)])continue
 emit(ids.map(j=>blockCorner(h,n,j)),palette[v-1].map(t=>Math.min(1,t*shade)),v)
 }}
}
function houseGeometry(){
 let out=[]
 for(let h of Object.values(S.w?.houses||{})){
 visitFaces(h,(verts,color,v)=>{
 for(let j of [0,1,2,2,3,0])out.push(...verts[j],...color,+(j===1||j===2),+(j>=2),4+v)
 })
 }
 return new Float32Array(out)
}
function drawHouses(g,map,cut){
 let quads=[]
 for(let h of Object.values(S.w?.houses||{})){
 visitFaces(h,(verts,col)=>{
 if(cut?.site==='workshop'&&cut.i===h.i){
 verts=sliceStructure(verts,cut.ground+cut.limit)
 if(verts.length<3)return
 }
 let points=verts.map(v=>project(...v))
 if(points.includes(null))return
 let depth=verts.reduce((d,[x,y,z])=>d+(map?x*sin(angle)+z*cos(angle)+y*.75:-Math.hypot(x-pos[0],y-pos[1],z-pos[2])),0)
 quads.push([depth,points,'rgb('+col.map(q=>Math.round(q*255)).join(',')+')'])
 })
 }
 quads.sort((a,b)=>a[0]-b[0])
 for(let [,p,c] of quads)poly(g,p,c,map?c:'#60462f',.55)
}
function aimCell(h){
 let o=originOf(h),last=-1
 for(let d=.01;d<=.55;d+=.0025){
 let x=Math.floor((pos[0]+sin(yaw)*cos(pitch)*d-o[0])*20)
 let z=Math.floor((pos[2]+cos(yaw)*cos(pitch)*d-o[2])*20)
 let y=Math.floor((cameraY+sin(pitch)*d-o[1])*20)
 if(y<0)return {add:last,remove:-1}
 if(!insideCell(x,y,z)){last=-1;continue}
 let n=cellIndex(x,y,z)
 if(h.cells[n])return {add:last,remove:n}
 last=n
 }
 return {add:-1,remove:-1}
}
function editBlock(remove){
 let h=myPlot();if(!buildMode||!h)return
 let aim=aimCell(h),cell=remove?aim.remove:aim.add
 if(cell<0)return tell(remove?'Aim at a block':'Aim at the grid or an exposed block face')
 send('block',{i:h.i,cell,v:remove?0:chosen})
}
function selectMaterial(n){chosen=(n+5)%6+1;updateBelt()}
function updateBelt(){
 $('belt').innerHTML=materials.map((m,i)=>'<span style="border-color:rgb('+palette[i].map(q=>~~(q*255)).join(',')+')" class="'+(chosen===i+1?'chosen':'')+'">'+(i+1)+' '+m+' · '+pieces(P,supplies[i])+'</span>').join('')+'<div>1 '+supplies[chosen-1]+' = 24 pieces　Left place　 Right remove　 Scroll material　 B exit　 Esc menu</div>'
}
function toggleBuild(){
 if(!myPlot())return tell('Open a building plot on vacant land first')
 buildMode=!buildMode;updateBelt();render()
}
function buildingMenu(){
 let h=myPlot()
 if(!h)return '<p>To build a house, select an empty parcel you own on the map and choose Build a house.</p>'
 let n=Object.keys(h.cells).length,cost=bill(P,cabin()).cost
 let price=Object.entries(cost).map(([r,q])=>q+' '+r).join(' + ')||'saved pieces'
 let short=Object.entries(cost).some(([r,q])=>P.bag[r]<q)
 return '<small>Workshop / '+sector(h.i)+'</small><h1>'+n+' blocks</h1><p>1 supply = 24 pieces. Cedar uses wood, moss uses seeds, and masonry and amber use ore. Materials are shared across matching blocks. Removing blocks consumes them.</p><p>'+['wood','ore','seed'].map(r=>r+' · '+pieces(P,r)).join(' / ')+' pieces left</p><p>Click the view to look. Aim at the grid or a block. Left click places, right removes. Keys 1–6 select material. B toggles building.</p>'+btn('Leave build mode','builder')+(!n?(short?'<p>Gather supplies for the cottage · '+price+'</p>':btn('Cedar cottage · '+price,'cabin','','main')):btn('Clear all blocks…','clear'))+btn('Back to map','return')
}
function gridOverlay(g){
 let h=myPlot()
 if(!h||!buildMode)return
 let [x,y,z]=originOf(h)
 function line(a,b,c){
 let u=project(...a),v=project(...b);if(!u||!v)return
 g.strokeStyle=c;g.beginPath();g.moveTo(...u.slice(0,2));g.lineTo(...v.slice(0,2));g.stroke()
 }
 g.lineWidth=1
 for(let j=0;j<=12;j++){
 let d=BLOCK*j,c=j===0||j===12?'#ffebb6':'#fcffe877'
 line([x+d,y+.001,z],[x+d,y+.001,z+.6],c)
 line([x,y+.001,z+d],[x+.6,y+.001,z+d],c)
 }
 let {add,remove}=aimCell(h)
 for(let [n,col] of [[remove,'#ffd994'],[add,'#caffda']]){
 if(n<0)continue
 g.lineWidth=n===add?2:1
 for(let j=0;j<8;j++)for(let k of [1,2,4])if(!(j&k))line(blockCorner(h,n,j),blockCorner(h,n,j+k),col)
 }
}
