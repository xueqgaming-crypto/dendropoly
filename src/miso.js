const catImage=new Image()
catImage.src='/miso'
const gifts={spring:'Moon spring',rise:'Cedar ridge',bloom:'Sun meadow'}
function sector(i){return i<324?String.fromCharCode(65+tx(i))+(1+tz(i)):'['+tx(i)+', '+tz(i)+']'}
let catRect=null
function catLocation(){
 let m=S.w?.miso
 if(!m)return null
 let day=S.day+clamp((Date.now()+offset-S.tick)/5000,0,1.3),f=clamp((day-m.start)/(m.arrive-m.start),0,1)
 let a=lot(m.from,P.k),b=lot(m.to,P.k),u=clamp((f-.15)/.73,0,1),turn=sin(u*Math.PI)*.33
 let x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u+turn
 let t=S.w.twister
 if(t){let g=chaseAt(t,Math.min(day,t.end??day)),blend=clamp((day-(t.end??day))/Math.max(.5,t.start+5-(t.end??day)),0,1);x=g.x+(x-g.x)*blend;z=g.z+(z-g.z)*blend;u=.5;a={x:0,z:0};b=g}
 let y=Math.max(0,surfaceY(x,z,P.k))
 return {m,f,x,z,y,u,dx:b.x-a.x,dz:b.z-a.z}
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
 if(!state||!catImage.naturalWidth)return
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
 if(!map&&drawGiant&&!failedGL){
 drawGiant(state,frame,facing>0,size,time)
 if(p&&p[2]>.15&&canSee(x,y,z)){
 g.save();g.strokeStyle='#ffe58fad';g.lineWidth=1.5
 for(let j=0;j<2;j++){
 let prev=null
 for(let i=0;i<=48;i++){
 let angle=i*tau/48,dist=size*(.37+j*.03),X=x+dist*sin(angle),Z=z+dist*cos(angle)
 let pt=project(X,Math.max(0,surfaceY(X,Z,P.k))+.014,Z)
 if(prev&&pt){g.beginPath();g.moveTo(...prev.slice(0,2));g.lineTo(...pt.slice(0,2));g.stroke()}prev=pt
 }}
 g.restore()
 }
 return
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
 g.save();if(facing>0)g.scale(-1,1)
 let sw=catImage.naturalWidth/4,foot=catFootLine(frame)
 g.drawImage(catImage,frame%4*sw,Math.floor(frame/4)*sw,sw,sw,-r*.5,-r*foot-jump,r,r)
 g.restore()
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
 let intro='<small>World guardian · Power '+m.power+'</small><h1>Yuzu</h1><p>Heading to '+sector(m.to)+' to create a <b>'+gifts[m.action]+'</b> on day '+m.arrive+'.</p>'
 let visitor=residents.find(a=>a.wild&&a.type!=='bird'&&!m.away?.[a.seed])
 return intro+btn('Find Yuzu','locate','','main')+(visitor?btn('Feed a wild '+names[visitor.type].toLowerCase(),'guest',visitor.seed):'')+'<p>Drag wildlife onto Yuzu or use Life to feed a resident. Each meal adds strength to the next blessing.</p><b>Meals '+(m.fed||0)+' / 3</b><progress max="3" value="'+(m.fed||0)+'"></progress>'+'<p>One guardian roams this world. Higher eras strengthen blessings. Yuzu shapes unclaimed land and leaves buildings untouched.</p><hr><small>Offer 3 food · '+sector(selected)+'</small><p>Select your land and request the next blessing nearby. The current journey finishes first.</p>'+(m.request?'<p>Queued · '+gifts[m.request.effect]+' near '+sector(m.request.i)+'</p>':btn('Spring · purify water','wish','spring')+btn('Ridge · enrich soil','wish','rise')+btn('Meadow · clear vines','wish','bloom'))+'<hr><small>'+m.count+' blessings</small>'+log+'<p>The 16 most recent landscapes can coexist. Claim one to take over its care.</p>'
}

// A fixed-size, upright sprite in world space. The depth buffer clips it against hills.
function giantPass(gl,program){
 let pr=program(`attribute vec3 position;attribute vec2 coord;
 uniform vec4 view;uniform float aspect;
 varying vec2 uv;
 void main(){
 vec3 v=position;
 v.xz=mat2(view.y,view.x,-view.x,view.y)*v.xz;
 v.yz=mat2(view.w,view.z,-view.z,view.w)*v.yz;
 uv=coord;
 gl_Position=vec4(v.x*1.32,v.y*aspect*1.32,v.z*1.001-.012,v.z);
 }`,`varying vec2 uv;uniform sampler2D skin;uniform float aura;
 void main(){
 vec4 c=texture2D(skin,uv);
 if(c.a<.15)discard;
 gl_FragColor=vec4(c.rgb+vec3(.09,.057,.014)*aura,c.a);
 }`)
 let slot=gl.getAttribLocation(pr,'coord'),buf=gl.createBuffer(),tex=gl.createTexture(),ready=false
 let loc=n=>gl.getUniformLocation(pr,n),skin=loc('skin'),view=loc('view'),aspect=loc('aspect'),aura=loc('aura')
 return (m,frame,flip,size,time)=>{
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex)
 if(!ready){
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,catImage)
 for(let v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);ready=true}
 gl.activeTexture(gl.TEXTURE0)
 let verts=[],x=m.x-pos[0],z=m.z-pos[2],dist=Math.hypot(x,z)||.01
 for(let [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
 let w=size*(u-.5)
 verts.push(x+w*z/dist,Math.max(0,surfaceY(m.x+w*z/dist,m.z-w*x/dist,P.k))-cameraY+size*(catFootLine(frame)-v)+((m.f>.97)?Math.sin((m.f-.97)/.03*Math.PI)*size*.18:0),z-w*x/dist,(frame%4+.003+.994*(flip?1-u:u))/4,((frame>>2)+.003+.994*v)/4)
 }
 gl.useProgram(pr);gl.uniform4f(view,sin(yaw),cos(yaw),sin(pitch),cos(pitch));gl.uniform1f(aspect,W/H);gl.uniform1f(aura,.7+.3*sin(time*.003))
 gl.uniform1i(skin,2)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STREAM_DRAW)
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,2,gl.FLOAT,false,20,12)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.BLEND)
 }
}
let drawGiant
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
 const dismiss=()=>card.remove()
 card.querySelector('button').onclick=dismiss
 setTimeout(dismiss,13000)
}

let yuzuPulseAt=0,yuzuPulseStrength=0,yuzuLastHarvest=0,yuzuHarvestWorld='',yuzuEffects=[];
function yuzuImpact(c,time){
 let x=P.mode==='map'?cx:pos[0],z=P.mode==='map'?cz:pos[2],distance=Math.hypot(x-c.x,z-c.z),strength=clamp(1-distance/7,0,1);
 if(c.f>.97)strength=Math.min(1,strength*1.35);
 yuzuPulseAt=performance.now();yuzuPulseStrength=strength;
 if(strength>.06&&!reduce)try{let pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);pad?.vibrationActuator?.playEffect('dual-rumble',{duration:Math.round(85+strength*130),strongMagnitude:strength*.85,weakMagnitude:strength*.45})?.catch(()=>{})}catch{}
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
