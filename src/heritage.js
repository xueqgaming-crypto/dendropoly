// A shared architectural kit for the survey camera and first-person terrain.
const structures=new Map()
function lodge(kind,detail=false){
 let key=detail?kind+"-street":kind
 if(structures.has(key))return structures.get(key)
 let faces=[],seed=0
 const shade=(c,f)=>c.map((v,i)=>i===3?v:v*f)
 const wood=[.47,.265,.135],frame=[.26,.148,.085],brass=[.86,.56,.24],roof=[.59,.24,.11],glass=[.32,.56,.53],ivory=[.9,.78,.54],lamp=[1,.79,.38],stone=[.4,.35,.28]
 function face(a,b,c,d,t){faces.push([[a,b,c,d],t])}
 function box(x,y,z,w,h,d,t){
 let X=x+w/2,Z=z+d/2,Y=y+h;x-=w/2;z-=d/2
 let a=[x,y,z],b=[X,y,z],c=[X,y,Z],v=[x,y,Z],e=[x,Y,z],f=[X,Y,z],g=[X,Y,Z],l=[x,Y,Z]
 face(a,b,f,e,t);face(b,c,g,f,shade(t,.67));face(c,v,l,g,shade(t,.84));face(v,a,e,l,shade(t,1.14));face(e,f,g,l,shade(t,1.2))
 }
 function spire(x,y,z,r,R,h,t,n=12){
 for(let i=0;i<n;i++){
 let a=i*tau/n,b=(i+1)*tau/n
 face([x+r*cos(a),y,z+r*sin(a)],[x+r*cos(b),y,z+r*sin(b)],[x+R*cos(b),y+h,z+R*sin(b)],[x+R*cos(a),y+h,z+R*sin(a)],shade(t,.84+.26*cos(a+2.5)))
 }}
 if(kind==='trail'){
 for(let i=0;i<12;i++)box((i-5.5)*.073,.009,0,.066,.016,.21,shade(wood,1.17+rand(i)*.24))
 for(let a of [-1,1]){for(let i=-2;i<3;i++)box(i*.2,0,a*.113,.018,.11,.018,frame);box(0,.09,a*.113,.86,.014,.014,wood)}
 }else if(kind==='port'){
 box(0,-.17,0,.67,.215,.56,stone)
 box(-.21,.04,0,.06,.59,.06,frame)
 for(let j=0;j<8;j++)box(-.19,.08+j*.074,0,.13,.012,.098,brass)
 spire(.05,.04,0,.135,.103,.13,frame);spire(.05,.17,0,.103,.103,.38,ivory);spire(.05,.55,0,.103,0,.19,roof)
 for(let a of [-1,1]){spire(.05,.09,a*.11,.051,.04,.29,ivory);spire(.05,.38,a*.11,.04,0,.07,roof)}
 for(let y of [.19,.48])spire(.05,y,0,.106,.106,.029,roof)
 }
 foundry(kind,box,spire,face,detail)
 structures.set(key,faces);return faces
}
// Slice faces in world space before the survey projection so the roof,
 // walls, windows and stilts disintegrate in the same order in both views.
function sliceStructure(points,limit){
 let result=[],a=points.at(-1)
 for(let b of points){
 if((a[1]<=limit)!==(b[1]<=limit)){
 let t=(limit-a[1])/(b[1]-a[1])
 result.push([a[0]+(b[0]-a[0])*t,limit,a[2]+(b[2]-a[2])*t])
 }
 if(b[1]<=limit)result.push(b)
 a=b
 }
 return result
}
function surveyHouse(g,x,y,z,kind,r,cut){
 if(cut?.f>=1)return
 let center=project(x,y,z);if(!center)return
 let [A,B]=center
 disk(g,A+r*.11,B+r*.026,r*.53,'#2e1b0980',r*.24)
 disk(g,A,B,r*.42,'#130e0580',r*.17)
 let faces=lodge(kind,r>102).filter(([pts])=>keptFace(terrainTiles[indexAt(x,z)],pts)).map(([points,c])=>{
 let d=0
 if(cut)points=sliceStructure(points,cut.limit)
 if(points.length<3)return null
 let pts=points.map(([u,v,w])=>{d+=w*cos(angle)+u*sin(angle)+v*.76;return [A+(u*cos(angle)-w*sin(angle))*r,B+((w*cos(angle)+u*sin(angle))*.55-v*.835)*r]})
 return [d/pts.length,pts,'rgb('+c.slice(0,3).map(v=>Math.min(255,Math.round(v*255))).join(',')+')',cut&&points.map((p,j)=>p[1]===cut.limit?pts[j]:null).filter(Boolean)]
 }).filter(Boolean)
 faces.sort((a,b)=>a[0]-b[0])
 for(let [,pts,color,edge] of faces){
 poly(g,pts,color,color,.53)
 if(edge?.length>=2)poly(g,edge,null,'#ffce74',1.25)
 }
 for(let i=0;i<18;i++){
 let a=i*2.4,X=A+r*.4*cos(a),Y=B+r*.24*sin(a)
 if(sin(a)<-.22||Math.abs(cos(a))<.26)continue
 disk(g,X,Y,.048*r,'#454523');disk(g,X-.008*r,Y-.018*r,.033*r,i%3?'#7c822f':'#cb7328')
 disk(g,X-.016*r,Y-.035*r,.013*r,i%4?'#d6c350':'#fff0af')
 }
}

// Bake the miniature ground cover once, then composite it with the lit slopes.
let mossSheet
function speckle(g){
 if(!mossSheet){
 let c=document.createElement('canvas');c.width=c.height=384
 let b=c.getContext('2d')
 for(let i=0;i<38000;i++){
 let x=rand(i)*384,y=rand(i+39201)*384,f=rand(i+80011)
 b.fillStyle=f>.51?'#fff6bc':'#312308';b.globalAlpha=.04+.18*rand(i+123009)
 b.fillRect(x,y,1+rand(i+24)*1.5,1)
 }
 mossSheet=g.createPattern(c,'repeat')
 }
 g.fillStyle=mossSheet;g.fillRect(0,0,W,H)
 let glow=g.createRadialGradient(W*.42,H*.49,H*.2,W*.42,H*.49,W*.66)
 glow.addColorStop(0,'#38210000');glow.addColorStop(1,'#25170680')
 g.fillStyle=glow;g.fillRect(0,0,W,H)
}
function fieldPlate(){
 let lines='<g fill="none" stroke="#938660" stroke-width=".55"><path d="M8 86H241M24 7V93M219 7V93M19 18H235M49 38H199M75 9V92M174 9V92"/><circle cx="127" cy="51" r="35"/><circle cx="127" cy="51" r="42" stroke-dasharray="2 3"/></g>'
 for(let i=0;i<46;i++){
 let x=10+5*i
 lines+='<path d="M'+x+' 92v-'+(4+rand(i)*10)+'" stroke="#6a6749" stroke-width=".6"/>'
 }
 let stem='<path d="M122 94Q115 53 142 9M121 77Q105 60 73 52M124 59Q149 40 178 40M129 39L110 29" fill="none" stroke="#49472c" stroke-width="1.7"/>'
 let leaves=''
 for(let [x,y,a,l,c] of [[73,52,-70,1,'#818141'],[100,62,-20,.65,'#5b6b45'],[122,80,65,1,'#65704a'],[143,45,15,.72,'#9a8730'],[171,41,70,.92,'#908534'],[131,38,-56,.95,'#5f7346'],[139,16,38,.72,'#486344'],[121,91,-65,.72,'#a8823f']]){
 leaves+='<g transform="translate('+x+' '+y+') rotate('+a+') scale('+l+')" stroke="#3e4229" stroke-width=".65"><path fill="'+c+'" d="M0 0Q-18 -12 0 -32Q17 -12 0 0"/><path d="M0 0V-30"/>'
 for(let i=2;i<24;i+=2){let w=6*sin(i*.115)
 leaves+='<path fill="none" d="M-'+w+' -'+(i+5)+'L0 -'+i+'L'+w+' -'+(i+5)+'" stroke="#e0cb86" stroke-width=".55"/>'}
 leaves+='</g>'
 }
 return '<svg viewBox="0 0 250 100" style="width:100%;margin:0 0 12px;background:#f5edd4;border-radius:10px" aria-hidden="true">'+lines+stem+leaves+'<text x="12" y="13" font-size="8" fill="#58502b" font-family="Georgia">Fig. 01</text></svg>'
}
