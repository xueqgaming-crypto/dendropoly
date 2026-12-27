// Each variant owns 25 padded cells in one mipmapped 2048px texture.
function woodlandRows(slot){
 return Array.from({length:5},(_,row)=>Array.from({length:5},(_,i)=>{
  const index=slot*25+row*5+i
  return [index%16*64,(index>>4)*64,64,64]
 }))
}
const wildlifeFrames={deer:woodlandRows(0),bear:woodlandRows(2),cougar:woodlandRows(3),fish:woodlandRows(4),rabbit:woodlandRows(5),heron:woodlandRows(6)}
const doeRows=woodlandRows(1),fawnRows=woodlandRows(7),swallowRows=woodlandRows(8)
wildlifeFrames.heron[4].pop()
function familyRows(a){
 if(a.type!=='deer')return wildlifeFrames[a.type]
 const rank=a.wild?a.seed%4:a.ordinal%6
 return rank===0?wildlifeFrames.deer:rank===2||rank===5?fawnRows:doeRows
}
const microFrames={}
for(const [index,type] of ['worm','flea','soldier'].entries()){
 microFrames[type]=Array.from({length:4},(_,i)=>[(1+index*4+i)*64,896,64,64])
}
const wildlifeSheet=new Image()
wildlifeSheet.src='/woodland'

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
 let moving=speed>(old?.active ? .009 : .018)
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
 let frames=familyRows(a)[row]
 // Sample tiny distant animals less frequently, without restarting the clock.
 let i=Math.min(frames.length-1,Math.floor(((cycle%1+1)%1)*frames.length))
 // The final aerial heron pose has its wings down. Reverse through
 // the intermediate feathers on the upstroke instead of snapping back.
 if(bird&&row===4)i=[0,1,2,3,2,1][Math.floor((cycle%1)*6)]
 if(r<4&&old?.state===state&&old.row===row&&time-old.sample<180)i=old.i
 let frame=frames[i],sample=i===old?.i&&old.row===row?old.sample:time
 return {stopped,frame,state,row,i,sample,active:moving,facing,lift,turnUntil}
}
function spriteMetrics(type,frame,r,row){
 let extent=r*({rabbit:2.22,deer:3.12,bear:3.02,cougar:3.48,heron:3.12,fish:2.68,bird:2.8,worm:3.8,flea:2.9})[type]
 let anchor=type==='worm'?.61:type==='flea'?.5:type==='fish'||type==='bird'||type==='heron'&&row===4?.5:.91
 return [extent,extent,anchor]
}
function drawWildFrame(g,type,frame,r,row){
 let [w,h,anchor]=spriteMetrics(type,frame,r,row)
 if(type==='fish'){g.save();g.scale(-1,1)}
 g.drawImage(wildlifeSheet,...frame.map(n=>n*2),-w/2,-anchor*h,w,h)
 if(type==='fish')g.restore()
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
 if(loaded<0){
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,wildlifeSheet)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 loaded=1
 }
 gl.activeTexture(gl.TEXTURE0)
 let n=0
 for(let a of sprites){
 if(n+12>data.length)break;
 let {frame,row,facing}=a.sprite,[w,h,anchor]=spriteMetrics(a.type,frame,a.r,row)
 let d=map?-((a.x-cx)*sin(angle)+(a.z-cz)*cos(angle))*.01002-a.y*.0066:1.001-.012/Math.max(.12,a.depth-(a.type==='fish'?.055:.003))
 data.set([a.X,a.foot,d,map?0:Math.min(.65,a.depth*a.depth*.01),w*facing*(a.type==='fish'?-1:1),h,-a.slope*facing,anchor,...frame],n)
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
