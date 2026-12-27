const wildlifeFrames={"rabbit":[[[28,18,43,50],[129,18,41,50],[230,18,40,50],[330,18,40,50],[430,18,40,50]],[[529,22,42,46],[629,22,42,46],[729,23,42,45],[829,23,42,45],[930,23,40,45]],[[23,102,54,38],[123,104,54,36],[222,104,55,36],[322,103,56,37],[421,101,57,39]],[[528,97,43,43],[627,105,45,35],[727,105,45,35],[827,105,45,35],[927,104,46,36]],[[24,181,51,31],[124,182,52,30],[224,182,51,30],[324,182,51,30],[424,182,51,30]]],"bear":[[[517,164,65,48],[617,165,66,47],[716,165,67,47],[817,165,66,47]],[[915,167,69,45],[15,240,69,44],[114,240,71,44],[215,239,70,45]],[[312,242,76,42],[412,242,76,42],[512,241,75,43],[613,239,74,45]],[[716,241,68,43],[817,242,65,42],[917,241,65,43],[18,313,64,43]],[[114,321,71,35],[215,321,70,35],[315,321,70,35],[413,321,73,35]]],"heron":[[[525,297,50,59],[625,297,49,59],[724,297,51,59],[824,297,52,59],[924,297,51,59]],[[25,374,49,54],[126,373,48,55],[227,373,46,55],[325,374,49,54],[426,373,48,55]],[[527,374,45,54],[628,375,44,53],[725,374,50,54],[828,374,44,54],[926,374,47,54]],[[20,456,60,44],[120,457,60,43],[215,465,69,35],[315,464,69,36]],[[414,435,71,65],[517,437,66,63],[615,437,69,63],[705,456,90,44]]],"deer":[[[824,442,51,58],[927,440,46,60],[27,512,46,60],[127,512,45,60],[227,514,45,58]],[[323,525,53,47],[423,525,54,47],[523,527,54,45],[624,526,52,46],[724,526,51,46]],[[823,529,53,43],[924,529,51,43],[24,602,51,42],[124,603,52,41],[224,602,52,42]],[[322,606,56,38],[423,605,53,39],[523,604,53,40],[623,604,54,40],[724,605,52,39]],[[822,602,56,42],[922,603,56,41],[21,674,57,42],[122,674,56,42],[222,674,56,42]]],"cougar":[[[317,668,66,48],[419,669,62,47],[519,668,62,48],[619,668,62,48]],[[713,680,73,36],[813,681,74,35],[913,680,73,36],[8,752,83,36]],[[111,752,77,36],[211,751,77,37],[311,754,77,34],[413,743,74,45]],[[511,761,78,27],[611,761,77,27],[715,760,69,28],[817,759,66,29]],[[915,754,70,34],[14,826,72,34],[115,826,69,34],[215,829,69,31]]],"fish":[[[319,830,62,30],[415,830,69,30],[512,832,76,28],[609,830,82,30]],[[717,825,66,35],[816,826,67,34],[913,827,73,33],[11,898,77,34]],[[116,899,68,33],[217,891,65,41],[317,896,65,36],[422,890,55,42]],[[519,902,62,30],[617,902,66,30],[717,900,66,32],[815,899,69,33]],[[911,895,78,37],[9,943,82,61],[107,939,86,65],[205,962,90,42]]]}
// Frame coordinates use the original sheet's pixels. The refined atlas
// is packed at double density with transparent gutters for mip filtering.
// Bake the nature-inspired skin palette into the existing animation atlas once.
 // All frame coordinates and alpha silhouettes stay unchanged.
const wildlifeSheet=document.createElement('canvas')
wildlifeSheet.naturalWidth=0
const wildlifeOriginal=new Image()
wildlifeOriginal.onload=()=>{
 const w=wildlifeOriginal.naturalWidth,h=wildlifeOriginal.naturalHeight
 wildlifeSheet.width=w;wildlifeSheet.height=h
 const g=wildlifeSheet.getContext('2d',{willReadFrequently:true})
 g.drawImage(wildlifeOriginal,0,0)
 const palettes={rabbit:[1.09,1.025,.91],deer:[1.15,1.04,.88],bear:[1.12,1.04,.88],cougar:[1.13,1.055,.91],heron:[.98,1.025,1.09],fish:[1.03,1.075,1.08]}
 for(const [species,rows] of Object.entries(wildlifeFrames)){
  const tint=palettes[species]
  for(const row of rows)for(const frame of row){
   const [x,y,fw,fh]=frame.map(n=>n*2)
   const image=g.getImageData(x,y,fw,fh),d=image.data
   for(let py=0;py<fh;py++)for(let px=0;px<fw;px++){
    const i=(py*fw+px)*4;if(d[i+3]<8)continue
    const l=(d[i]*.299+d[i+1]*.587+d[i+2]*.114)/255
    const u=px/fw,v=py/fh
    const grain=Math.sin(u*73+v*41)*Math.sin(v*113-u*37)
    const soft=Math.sin(u*13+v*8)*Math.sin(v*17-u*7)
    const ridge=Math.pow(Math.max(0,Math.sin(u*32+v*12+Math.sin(v*19))),6)
    const detail=1+.045*grain+.055*soft+.065*ridge*(1-l)
    for(let c=0;c<3;c++)d[i+c]=Math.min(255,d[i+c]*tint[c]*detail)
   }
   g.putImageData(image,x,y)
  }
 }
 wildlifeSheet.naturalWidth=w
}
wildlifeOriginal.src='/fauna2'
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
 }else if(resting)row=4
 else if(type!=='cougar'&&u>.22||type==='cougar'&&activity==='Stalking')row=3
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
 let quad=gl.createBuffer(),data=new Float32Array(1024*12),loaded=false
 gl.bindBuffer(gl.ARRAY_BUFFER,quad)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,0,.5,0,-.5,1,.5,1]),gl.STATIC_DRAW)
 return (sprites,map)=>{
 if(!sprites.length)return
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture)
 if(!loaded){
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,wildlifeSheet)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 loaded=true
 }
 gl.activeTexture(gl.TEXTURE0)
 let n=0
 for(let a of sprites){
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
