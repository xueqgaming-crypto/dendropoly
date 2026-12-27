const wildlifeFrames={"rabbit":[[[28,18,43,50],[129,18,41,50],[230,18,40,50],[330,18,40,50],[430,18,40,50]],[[529,22,42,46],[629,22,42,46],[729,23,42,45],[829,23,42,45],[930,23,40,45]],[[23,102,54,38],[123,104,54,36],[222,104,55,36],[322,103,56,37],[421,101,57,39]],[[528,97,43,43],[627,105,45,35],[727,105,45,35],[827,105,45,35],[927,104,46,36]],[[24,181,51,31],[124,182,52,30],[224,182,51,30],[324,182,51,30],[424,182,51,30]]],"bear":[[[517,164,65,48],[617,165,66,47],[716,165,67,47],[817,165,66,47]],[[915,167,69,45],[15,240,69,44],[114,240,71,44],[215,239,70,45]],[[312,242,76,42],[412,242,76,42],[512,241,75,43],[613,239,74,45]],[[716,241,68,43],[817,242,65,42],[917,241,65,43],[18,313,64,43]],[[114,321,71,35],[215,321,70,35],[315,321,70,35],[413,321,73,35]]],"heron":[[[525,297,50,59],[625,297,49,59],[724,297,51,59],[824,297,52,59],[924,297,51,59]],[[25,374,49,54],[126,373,48,55],[227,373,46,55],[325,374,49,54],[426,373,48,55]],[[527,374,45,54],[628,375,44,53],[725,374,50,54],[828,374,44,54],[926,374,47,54]],[[20,456,60,44],[120,457,60,43],[215,465,69,35],[315,464,69,36]],[[414,435,71,65],[517,437,66,63],[615,437,69,63],[705,456,90,44]]],"deer":[[[824,442,51,58],[927,440,46,60],[27,512,46,60],[127,512,45,60],[227,514,45,58]],[[323,525,53,47],[423,525,54,47],[523,527,54,45],[624,526,52,46],[724,526,51,46]],[[823,529,53,43],[924,529,51,43],[24,602,51,42],[124,603,52,41],[224,602,52,42]],[[322,606,56,38],[423,605,53,39],[523,604,53,40],[623,604,54,40],[724,605,52,39]],[[822,602,56,42],[922,603,56,41],[21,674,57,42],[122,674,56,42],[222,674,56,42]]],"cougar":[[[317,668,66,48],[419,669,62,47],[519,668,62,48],[619,668,62,48]],[[713,680,73,36],[813,681,74,35],[913,680,73,36],[8,752,83,36]],[[111,752,77,36],[211,751,77,37],[311,754,77,34],[413,743,74,45]],[[511,761,78,27],[611,761,77,27],[715,760,69,28],[817,759,66,29]],[[915,754,70,34],[14,826,72,34],[115,826,69,34],[215,829,69,31]]],"fish":[[[319,830,62,30],[415,830,69,30],[512,832,76,28],[609,830,82,30]],[[717,825,66,35],[816,826,67,34],[913,827,73,33],[11,898,77,34]],[[116,899,68,33],[217,891,65,41],[317,896,65,36],[422,890,55,42]],[[519,902,62,30],[617,902,66,30],[717,900,66,32],[815,899,69,33]],[[911,895,78,37],[9,943,82,61],[107,939,86,65],[205,962,90,42]]]}
// Original hand-authored vector skins, baked once into a transparent atlas.
// Coordinates, frame count and sampling remain compatible with existing gameplay.
const wildlifeSheet=document.createElement('canvas')
wildlifeSheet.width=wildlifeSheet.height=2048
wildlifeSheet.naturalWidth=0
let wildlifeAtlasVersion=0
// Approved, externally authored model bakes override the procedural fallback by species.
const externalWildlifeSkins=new Set()
function loadExternalWildlifeSkins(){
 for(const [type,rows] of Object.entries(wildlifeFrames)){
  const img=new Image();img.onload=()=>{
   if(img.naturalWidth!==2048||img.naturalHeight!==2048)return;
   const check=document.createElement('canvas');check.width=check.height=2048;
   const c=check.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0);
   for(const row of rows)for(const frame of row){const [x,y,w,h]=frame.map(n=>n*2),p=c.getImageData(x,y,w,h).data;let count=0;for(let i=3;i<p.length;i+=4)if(p[i]>32)count++;if(count<w*h*.008)return;}
   const dst=wildlifeSheet.getContext('2d');for(const row of rows)for(const frame of row){const [x,y,w,h]=frame.map(n=>n*2);dst.clearRect(x,y,w,h);dst.drawImage(img,x,y,w,h,x,y,w,h)}
   externalWildlifeSkins.add(type);wildlifeAtlasVersion++;
  };img.src='/wildlife-'+type;
 }
}
// Actual authored skeletal asset, baked on demand once per session. The existing
// herd engine continues to select the same row/frame and world position.
const wildlifeAttempted=new Set();
let wildlifeInstalling=false;
async function installRiggedWildlife(){
 if(wildlifeInstalling)return;
 const seen=new Set((typeof residents!=='undefined'?residents:[]).map(a=>a.type));seen.add('deer');
 if(typeof S!=='undefined'&&Object.keys(S.w?.termites||{}).length)seen.add('termite');
 const type=['deer','rabbit','bear','cougar','heron','fish','termite'].find(n=>seen.has(n)&&!externalWildlifeSkins.has(n)&&!wildlifeAttempted.has(n));
 if(!type)return;
 wildlifeAttempted.add(type);wildlifeInstalling=true;
 try{
  const module=await import('/wildlife-model-baker.js');
  // A standing heron mesh cannot faithfully open its folded wings; keep the
  // existing articulated flight row rather than pretending to have a flight rig.
  const rows=type==='termite'?[Array.from({length:8},(_,i)=>[i*112,0,112,72])]:type==='heron'?wildlifeFrames.heron.slice(0,4):wildlifeFrames[type];
  const canvas=await module.bakeWildlife(type,rows,(frame,row)=>type==='termite'||type==='fish'?.5:spriteMetrics(type,frame,1,row)[2]);
  if(externalWildlifeSkins.has(type))return;
  if(type==='termite'){
   for(let i=0;i<8;i++){let c=document.createElement('canvas');c.width=224;c.height=144;c.getContext('2d').drawImage(canvas,i*224,0,224,144,0,0,224,144);termiteAtlas.set(i+':false',c);termiteAtlas.set(i+':true',c)}
  }else{
   const g=wildlifeSheet.getContext('2d');
   for(const row of rows)for(const frame of row){const [x,y,w,h]=frame.map(n=>n*2);g.clearRect(x,y,w,h);g.drawImage(canvas,x,y,w,h,x,y,w,h)}
   if(type==='fish'&&typeof names!=='undefined')names.fish='Largemouth bass';
   if(type==='heron'&&typeof names!=='undefined')names.heron='Grey heron';
  }
  externalWildlifeSkins.add(type);wildlifeAtlasVersion++;
  console.info('Dendropoly: imported wildlife appearance installed',type);
 }catch(e){console.warn('Imported wildlife unavailable; retaining fallback',type,e.message)}
 finally{wildlifeInstalling=false}
}
setInterval(installRiggedWildlife,3500)
function paintOrganism(g,type,row,phase){
 const t=phase*Math.PI*2,move=row===1||row===2||type==='cougar'&&row===3,run=row===2,feed=row===3,rest=row===4
 const colors={rabbit:['#795034','#bb8e60','#ead7b4'],deer:['#714021','#b8783f','#f2d5a0'],bear:['#35231c','#825536','#bd8953'],cougar:['#85512d','#c8935e','#f3d9af'],heron:['#324557','#829eb1','#e8edf0'],fish:['#355b54','#789b83','#e7cf91']}
 const [dark,mid,light]=colors[type]
 const sin=Math.sin,cos=Math.cos
 function oval(x,y,rx,ry,c=mid,angle=0){g.save();g.translate(x,y);g.rotate(angle);let p=g.createLinearGradient(0,-ry,0,ry);p.addColorStop(0,c===mid?light:c);p.addColorStop(.44,c);p.addColorStop(1,c===mid?dark:c);g.fillStyle=p;g.beginPath();g.ellipse(0,0,rx,ry,0,0,Math.PI*2);g.fill();g.strokeStyle=dark;g.lineWidth=.65;g.stroke();g.restore()}
 function line(points,c,w){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
 function shape(points,c){g.fillStyle=c;g.beginPath();g.moveTo(...points[0]);for(let p of points.slice(1))g.lineTo(...p);g.closePath();g.fill()}
 function eye(x,y,r=2){oval(x,y,r,r,'#241b18');oval(x+.5,y-.5,r*.34,r*.34,'#fff4da')}
 function fur(x,y,rx,ry,n){for(let j=0;j<n;j++){let a=j*2.399,r=Math.sqrt((j+.5)/n),X=x+cos(a)*rx*r,Y=y+sin(a)*ry*r;line([[X-1.8,Y-1.1],[X+1.9,Y+.4]],j%3===0?light:dark,.45)}}
 if(type==='fish'){
  let wave=sin(t)*5,yy=row===4?-5*sin(t*.5):0;
  g.translate(0,yy);shape([[29,48],[7,26+wave],[12,49+wave],[7,72+wave],[32,55]],'#b39160');oval(53,49,29,15);oval(64,55,17,6,light);
  shape([[33,37],[43,24],[61,34]],'#9b9164');shape([[47,56],[35,69],[57,58]],'#d0b37a');line([[69,39],[65,49],[69,58]],dark,1);
  for(let j=0;j<35;j++){let x=29+j%9*5,y=40+Math.floor(j/9)*5;if((x-53)**2/650+(y-49)**2/180<1){line([[x-2,y],[x,y+1.5],[x+2,y]],j%3===0?'#edc894':'#4c7566',.8)}}
  eye(73,45,2.6);line([[81,51],[76,52]],dark,1);return
 }
 if(type==='heron'){
  let flight=row===4,headY=feed?63:21,headX=feed?76:62;
  if(flight){let flap=sin(t);for(let k of [-1,1]){shape([[43,47],[16,43+k*flap*20],[4,18+k*flap*14],[32,29+k*flap*15],[62,44]],k<0?dark:mid);for(let j=0;j<5;j++)line([[42-j*5,42],[13-j*2,23+k*flap*13+j*3]],light,1.1)}}
  else for(let k=0;k<2;k++){let a=move?sin(t+k*Math.PI)*8:0;line([[44+k*8,61],[42+k*8-a*.45,76],[48+k*8+a,91-Math.max(0,a)]],'#80684d',2);line([[48+k*8+a,91-Math.max(0,a)],[57+k*8+a,91-Math.max(0,a)]],dark,1)}
  oval(44,52,23,13);oval(43,52,19,9,dark,-.16);for(let j=0;j<8;j++)line([[54-j*3,46],[44-j*4,57]],light,.8);
  line([[55,48],[49,35],[headX,headY]],dark,10);line([[55,48],[49,35],[headX,headY]],light,7);oval(headX,headY,8,5,light);shape([[headX+5,headY-2],[headX+24,headY+2],[headX+5,headY+3]],'#dca64a');line([[headX-1,headY-4],[headX-12,headY-9]],dark,2);eye(headX+4,headY-1,1.6);return
 }
 let rabbit=type==='rabbit',deer=type==='deer',bear=type==='bear',cougar=type==='cougar'
 let h=rest?67:rabbit?61:deer?48:bear?55:57,ry=rabbit?18:deer?13:bear?21:12,rx=rabbit?20:deer?25:bear?30:29
 let x=45,bob=move?sin(t*2)*(run?2.5:1):0;h+=bob
 let headX=rabbit?65:deer?73:bear?76:77,headY=feed?76:rest?65:rabbit?45:deer?25:bear?48:46
 if(cougar){let bend=sin(t)*5;line([[19,h],[8,h+7],[5,h+19+bend],[14,h+24+bend]],dark,7);line([[19,h],[8,h+7],[5,h+19+bend],[14,h+24+bend]],mid,4)}
 else if(!bear)oval(19,h-3,rabbit?8:5,rabbit?8:4,light)
 // Each limb has a hip, knee/hock and foot. Opposite limbs alternate
 // contact, with a separate swing arc instead of rotating the whole animal.
 for(let side=0;side<2;side++){
  for(let end=0;end<2;end++){
   let root= x+(end?1:-1)*rx*.62,base=h+ry*.4,theta=t+(side+end)*Math.PI
   let reach=move?(run?12:7):0,step=sin(theta)*reach,lift=move?Math.max(0,cos(theta))*(run?8:4):0
   if(rabbit){step=move?sin(t+end*1.7)*reach:0;lift=move?Math.max(0,cos(t+end*1.7))*6:0}
   let footY=rest?79:91-lift,footX=root+step,kneeX=root+step*.35+(end?3:-6),kneeY=(base+footY)*.5
   let w=deer?4:rabbit?7:bear?11:6,c=side?mid:dark
   line([[root,base],[kneeX,kneeY],[footX,footY-2]],c,w);oval(footX+1,footY-1,w*.65,w*.36,deer?'#423226':c)
  }
  if(!side){oval(x,h,rx,ry);oval(x+6,h+ry*.48,rx*.61,ry*.43,light);fur(x,h,rx*.82,ry*.72,bear?65:32)}
 }
 if(deer){line([[61,h],[66,headY+12],[headX,headY]],dark,12);line([[61,h],[66,headY+12],[headX,headY]],mid,9)}
 else line([[x+rx*.65,h-2],[headX,headY]],mid,bear?22:14)
 let hr=rabbit?12:deer?10:bear?14:12;oval(headX,headY,hr,hr*.9);oval(headX+hr*.7,headY+hr*.3,hr*.64,hr*.46,light)
 if(rabbit){for(let k=0;k<2;k++) {let a=-.22+k*.32+(move?sin(t)*.12:0);oval(headX-5+k*6,headY-16,4,16,mid,a);oval(headX-5+k*6,headY-16,2.2,12,'#d8a09a',a)}}
 else if(bear||cougar){for(let k=0;k<2;k++){oval(headX-8+k*12,headY-11,5,6,mid);oval(headX-8+k*12,headY-11,3,3,dark)}}
 else {for(let k=0;k<2;k++){oval(headX-8+k*12,headY-7,3.5,8,mid,k?.55:-.6);let ax=headX-5+k*7;line([[ax,headY-9],[ax-3,headY-19],[ax-6,headY-26]],'#8e6943',2.2);line([[ax-3,headY-19],[ax+4,headY-25]],'#b39461',1.5)}}
 eye(headX+hr*.48,headY-hr*.18,rabbit?2.7:2);oval(headX+hr*1.2,headY+hr*.22,2.5,1.8,dark);line([[headX+hr*.85,headY+hr*.54],[headX+hr*1.23,headY+hr*.39]],dark,.8)
 if(deer)for(let j=0;j<17;j++){let X=25+j%6*6,Y=h-8+Math.floor(j/6)*5;oval(X,Y,1.6,1.2,'#f5e5bc')}
 if(bear||rabbit){for(let j=0;j<7;j++){let X=(bear?24:53)+j*2.5,Y=(bear?h-ry:headY+10)+sin(j*1.5)*3;oval(X,Y,3,1.7,j%2?'#738b43':'#a5aa60',j*.7);if(j%3===0){for(let k=0;k<5;k++)oval(X+cos(k*1.257)*2,Y+sin(k*1.257)*2,1.6,1.6,'#fff0d4');oval(X,Y,1,1,'#d8a04c')}}}
}
{
 const g=wildlifeSheet.getContext('2d')
 for(const [type,rows] of Object.entries(wildlifeFrames))for(let row=0;row<rows.length;row++)for(let i=0;i<rows[row].length;i++){
  const [x,y,w,h]=rows[row][i].map(n=>n*2);g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();g.scale(w/100,h/100);paintOrganism(g,type,row,i/rows[row].length);g.restore()
 }
 wildlifeSheet.naturalWidth=2048
 loadExternalWildlifeSkins()
}
const wildlifeStates={
 rabbit:['idle','walk','run','eat','rest','hop'],
 deer:['idle','walk','run','graze','rest'],
 bear:['idle','walk','run','eat','rest'],
 cougar:['idle','walk','run','stalk','rest'],
 heron:['idle','walk','wade','hunt','fly'],
 fish:['idle','swim','turn','feed','leap']
}
function easeTravel(x){
 x=clamp(x,0,1)
 return x*x*(3-2*x)
}
// The clock is shared across visitors. Vary the duration and position of
// pauses by resident, keeping position and velocity continuous at both ends.
function trailClock(a,time){
 let span=8+4*rand(a.seed+33),t=time*.001/span+rand(a.seed+91)*97
 let lap=Math.floor(t),u=t-lap
 return {u,lap,seconds:span*(lap+easeTravel(u/.65))}
}
function routeProgress(a,time){
 let m=a.migration
 let t=clamp((time-Math.max(m.at,(m.born||0)+1600))/5000,0,1)
 if(!wildlifeFrames[a.type])return t
 let start=rand(a.seed+m.at%7919)*.31
 return easeTravel((t-start)/(.63+rand(a.seed+19)*.055))
}
function fieldPose(a,time,speed,activity,gait,old,dir,r){
 let {type,seed}=a,{u,lap}=trailClock(a,time)
 let fish=type==='fish',bird=type==='heron',rabbit=type==='rabbit'
 let phase=time*.001*(.87+.26*rand(seed+55))+seed*1.73
 let facing=Math.abs(dir)>.12?Math.sign(dir):old?.facing||1
 let turnUntil=old?.turnUntil||0
 if(fish&&old&&facing!==old.facing)turnUntil=time+410
 let resting=rand(lap+seed*177)<.35
 let moving=activity==='Evading'||speed>(old?.active ? .009 : .018)
 let row=0,lift=0,step=((gait/tau)%1+1)%1,cycle=phase*.66
 if(fish){
 let jump=(phase%14)/.86
 if(jump<1){row=4;cycle=jump}
 else if(time<turnUntil){row=2;cycle=1-(turnUntil-time)/410}
 else if(activity==='Stalking'||u>.77&&u<.94)row=3
 else if(moving)row=1
 if(row===1)cycle=step
 }else if(bird){
 let f=a.migration?routeProgress(a,time):easeTravel(u/.65)
 if(f>.005&&f<.995&&(a.migration||rand(seed+lap)>.65)&&moving){
 row=4;lift=.24*sin(Math.PI*f);cycle=phase*2
 }else if(moving){row=speed>.075?1:2;cycle=step}
 else if(activity==='Fishing'&&u>.36)row=3
 }else if(moving){
 row=type==='cougar'&&activity==='Stalking'?3:
 speed>({rabbit:.29,deer:.24,cougar:.25,bear:.19})[type]||activity==='Evading'?2:1
 if(rabbit&&row===1&&speed>(old?.state==='hop'?.085:.115))row=5
 cycle=step
 if(rabbit&&row!==1){let aerial=clamp((step-.28)/.55,0,1);lift=.045*4*aerial*(1-aerial)*clamp(speed*8,0,1)}
 }else if(activity==='Resting'||activity!=='Grazing'&&activity!=='Roaming'&&resting)row=4
 else if(['Grazing','Foraging','Drinking','Stalking'].includes(activity))row=3
 // Require a brief stable stop before settling into a low pose.
 let stopped=moving?time:old?.stopped??time
 if(!fish&&!moving&&time-stopped<280)row=0
 let state=wildlifeStates[type][row]
 if(row===5){row=cycle%1<.18||cycle%1>.82?1:2}
 let frames=wildlifeFrames[type][row]
 // Sample tiny distant animals less frequently, without restarting the clock.
 let i=Math.min(frames.length-1,Math.floor(((cycle%1+1)%1)*frames.length))
 // The last cougar walk cell is an extended bound. Reserve it for the
 // acceleration into a run, keeping slow steps on the three planted poses.
 if(type==='cougar'&&row===1&&speed<.21)i=[0,1,2,1][i]
 // The final aerial heron pose has its wings down. Reverse through
 // the intermediate feathers on the upstroke instead of snapping back.
 if(bird&&row===4)i=[0,1,2,3,2,1][Math.floor((cycle%1)*6)]
 if(r<4&&old?.state===state&&old.row===row&&time-old.sample<180)i=old.i
 let frame=frames[i],sample=i===old?.i&&old.row===row?old.sample:time
 return {stopped,frame,state,row,i,sample,active:moving,facing,lift,turnUntil}
}
function spriteMetrics(type,frame,r,row){
 let [, ,w,h]=frame
 let unit=r*({rabbit:2.02/43,deer:2.65/49,bear:2.54/66,cougar:2.88/70,heron:2.52/54,fish:2.31/68})[type]
 // The fish rows depict different lengths. Match nose-to-tail
 // scale within each swim stroke while retaining the full turn arc.
 if(type==='fish'&&row<2)unit*=68/w
 if(type==='cougar'&&row===3)unit*=74/w
 if(type==='rabbit'&&row===0)unit*=41/w
 // Flight pivots at the torso, standing poses at the feet.
 let anchor=type==='fish'?(row===4?.92:.5):type==='heron'&&row===4?(frame[3]<50?.35:.79):1-2/h
 return [w*unit,h*unit,anchor]
}
function drawWildFrame(g,type,frame,r,row){
 let [w,h,anchor]=spriteMetrics(type,frame,r,row)
 g.drawImage(wildlifeSheet,...frame.map(n=>n*2),-w/2,-anchor*h,w,h)
}
// Batch all visible atlas quads against the same depth buffer as the valley.
// Positions are projected in CSS pixels, matching pointer and beam targeting.
function sheetPainter(gl,ext){
 const program=gl.createProgram(),texture=gl.createTexture(),buffer=gl.createBuffer()
 function compile(kind,source){
 let shader=gl.createShader(kind)
 gl.shaderSource(shader,source);gl.compileShader(shader)
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
 gl.attachShader(program,shader)
 }
 compile(gl.VERTEX_SHADER,`
 attribute vec2 corner;
 attribute vec4 base,shape,rect;
 varying vec2 uv;
 varying float fog;
 uniform vec2 screen;
 void main(){
 vec2 delta=vec2(corner.x,corner.y-shape.w)*shape.xy;
 float c=cos(shape.z),s=sin(shape.z);
 vec2 pixel=base.xy+mat2(c,s,-s,c)*delta;
 gl_Position=vec4(pixel/screen*vec2(2.,-2.)+vec2(-1.,1.),base.z,1.);
 uv=(rect.xy+vec2(corner.x+.5,corner.y)*rect.zw)/1024.;
 fog=base.w;
 }`)
 compile(gl.FRAGMENT_SHADER,`precision highp float;
 uniform sampler2D sheet;
 varying vec2 uv;
 varying float fog;
 void main(){
 vec4 color=texture2D(sheet,uv);
 if(color.a<.025)discard;
 gl_FragColor=vec4(mix(color.rgb,vec3(.69,.74,.64)*color.a,fog),color.a);
 }`)
 ;['corner','base','shape','rect'].forEach((name,i)=>gl.bindAttribLocation(program,i,name))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 let screen=gl.getUniformLocation(program,'screen'),sampler=gl.getUniformLocation(program,'sheet')
 let quad=gl.createBuffer(),data=new Float32Array(1024*12),loaded=-1
 gl.bindBuffer(gl.ARRAY_BUFFER,quad)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,0,.5,0,-.5,1,.5,1]),gl.STATIC_DRAW)
 return (sprites,map)=>{
 if(!sprites.length)return
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture)
 if(loaded!==wildlifeAtlasVersion){
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,wildlifeSheet)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 loaded=wildlifeAtlasVersion
 }
 gl.activeTexture(gl.TEXTURE0)
 let n=0
 for(let a of sprites){
 if(n+12>data.length)break;
 let {frame,row,facing}=a.sprite,[w,h,anchor]=spriteMetrics(a.type,frame,a.r,row)
 let d=map?-((a.x-cx)*sin(angle)+(a.z-cz)*cos(angle))*.01002-a.y*.0066:1.001-.012/Math.max(.12,a.depth-(a.type==='fish'?.055:.003))
 data.set([a.X,a.foot,d,map?0:Math.min(.65,a.depth*a.depth*.01),w*facing,h,-a.slope*facing,anchor,...frame],n)
 n+=12
 }
 gl.useProgram(program);gl.uniform2f(screen,W,H);gl.uniform1i(sampler,2)
 gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,n),gl.STREAM_DRAW)
 for(let i=1;i<=3;i++){
 gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,(i-1)*16)
 ext.vertexAttribDivisorANGLE(i,1)
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
 ext.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP,0,4,n/12)
 gl.depthMask(true);gl.disable(gl.BLEND)
 for(let i=1;i<=3;i++){ext.vertexAttribDivisorANGLE(i,0);gl.disableVertexAttribArray(i)}
 }
}
