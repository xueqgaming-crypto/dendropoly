// Prepaint branch and leaf detail once. The camera draws only textured crowns.
const crowns=[]
function makeTree(id){
 let c=document.createElement('canvas');c.width=224;c.height=320
 let g=c.getContext('2d'),n=id*251,R=()=>rand(++n),broad=id>=5
 if(id>=10){woodlandSnag(g,R,id===11);return c}
 let hue=broad?[77,98,84,351,69][id-5]:[113,97,124,90,104,122][id]
 let bark=g.createLinearGradient(105,0,118,0)
 bark.addColorStop(0,'#bd9866');bark.addColorStop(.5,'#725639');bark.addColorStop(1,'#3b3f33')
 poly(g,[[102,314],[110,52],[115,52],[120,314]],bark)
 function twig(x,y,u,v,w,col){g.lineCap='round';g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 // Buttress roots, bark fissures and birch lenticels.
 for(let side of [-1,1])for(let i=0;i<4;i++){
  let x=112+side*(12+R()*28)
  poly(g,[[112+side*5,284+R()*14],[x,316],[112,312]],bark)
 }
 if(id===5)poly(g,[[102,313],[110,51],[115,51],[120,313]],'#dedacf')
 for(let i=0;i<75;i++){
  let x=106+R()*11,y=193+R()*114
  twig(x,y,id===5?x+4+R()*3:x+R()*1.5,y+(id===5?1:7*R()),.5+R(),id===5?'#4f493f':'#2e221c66')
 }
 if(broad){
 for(let j=0;j<16;j++){
 let x=48+R()*126,y=45+R()*122
 twig(112,259,x,y,4,'#634a33')
 }
 for(let j=0;j<68;j++){
 let a=R()*tau,r=Math.sqrt(R()),x=112+cos(a)*r*(id===5?46:id===7?85:76),y=126+sin(a)*r*(id===5?105:id===8?63:88)
 let l=(id===8?66:32)-(x-112)*.19-(y-126)*.12+R()*14
 disk(g,x,y,17+R()*11,'hsl('+hue+' 38% '+(l-12)+'%)')
 for(let i=0;i<49;i++){
 let a=R()*tau,r=Math.sqrt(R())*23
 let u=x+cos(a)*r,v=y+sin(a)*r
 disk(g,u,v,2+R()*5,'hsl('+(hue+R()*14)+(id===8?' 73% ':' 43% ')+(l+(y-v)*.55+R()*13)+'%)',2+R()*3)
 }
 }
 if(id===9)for(let n=0;n<96;n++){
  let x=22+R()*180,y=119+R()*40,drop=54+R()*88
  for(let i=0;i<drop;i+=4){
   let u=x+sin(i*.053+n)*3
   twig(u,y+i,u+2,y+i+7,1+R()*2,'hsl(78 40% '+(29+R()*26)+'%)')
  }
 }
 }else{
 for(let j=0;j<120;j++){
 let h=254-j*1.97,x=112+R()*3,y=h,a=j*2.4,d=h*(.22+R()*.18),u=x+cos(a)*d,v=y+sin(a)*d*.15+d*.28
 let l=16+R()*13+(x-u)*.16+(255-y)*.045
 twig(x,y,u,v,2,'#4e5140')
 for(let z=0;z<25;z++){
 let f=z/25,X=x+(u-x)*f,Y=y+(v-y)*f+sin(f*Math.PI)*d*.08,w=(1-f*.75)*(h*.068+5)
 for(let side of [-1,1]){
 let col='hsl('+(hue+R()*10-f*17)+' 37% '+(l+f*12+R()*9)+'%)'
 twig(X,Y,X+w*side*(.55+R()),Y+w*(.3+R())-f*9,w*.46,col)
 }
 }
 }
 }
 return c
}
function tree(g,A,B,Ht,id){
 let c=crowns[id]??=makeTree(id)
 g.drawImage(c,A-Ht*.35,B-Ht,Ht*.7,Ht)
}
function skyline(g){
 let horizon=H*(.5+Math.tan(pitch)*W/H*.66)
 for(let j=0;j<4;j++){
 let pts=[[0,H]]
 for(let x=0;x<=W+8;x+=8){
 let u=yaw+Math.atan((x-W/2)/(.66*W)),y=horizon-H*(.12-.038*j+.058*sin(u*8+j)+.021*sin(u*23+4*j)+.009*sin(u*91))
 pts.push([x,y])
 }
 pts.push([W,H]);poly(g,pts,['#c8dbdc','#9cb8c0','#7a9b9f','#65867f'][j])
 }
}
function sunWash(g,map){
 let mist=g.createLinearGradient(0,0,0,H)
 mist.addColorStop(0,map?'#ffdc9733':'#e8f8ff1a')
 mist.addColorStop(.42,map?'#ffeaa506':'#eafaf32b')
 mist.addColorStop(1,'#56361220')
 g.fillStyle=mist;g.fillRect(0,0,W,H)
 let sun=g.createRadialGradient(W*.18,H*.08,0,W*.18,H*.08,W*.68)
 sun.addColorStop(0,'#ffcf692e');sun.addColorStop(1,'#fff3b800');g.fillStyle=sun;g.fillRect(0,0,W,H)
}
const stormSound=new Audio('/storm'),climate=document.createElement('div')
stormSound.loop=true;stormSound.volume=.40
climate.id='climate';canvas.after(climate)
let reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,front=false,previewEnd=0,thunderAt=0,bolt,weatherTime=0
function rainSheet(id){
 let c=document.createElement('canvas');c.width=480;c.height=480
 let g=c.getContext('2d')
 for(let j=0;j<fxCount(id?95:280);j++){
 let x=rand(j+32)*480,y=rand(j)*480,d=(id?35:14)*(rand(j+9)*.74+.26)
 g.strokeStyle='rgba(222,248,255,'+(.16+rand(j+8)*.46)+')';g.lineWidth=id?1.45:.7
 g.beginPath();g.moveTo(x,y);g.lineTo(x-d*.25,y+d);g.stroke()
 }
 let div=document.createElement('div')
 div.className='rain';div.style.backgroundImage='url('+c.toDataURL()+')';div.style.animationDuration=(id?.48:.88)+'s'
 climate.append(div)
}
function strike(g,x,y,len,width,seed){
 let n=seed*1000
 g.strokeStyle='#def8ff';g.lineWidth=width;g.beginPath();g.moveTo(x,y)
 let branches=[]
 const segments=fxCount(31)
 for(let i=0;i<segments;i++){
 x+=(rand(++n)-.55)*len*.095;y+=len/segments;g.lineTo(x,y)
 if(width>1&&rand(++n)>.85)branches.push([x,y])
 }
 g.stroke()
 for(let [a,b] of branches)strike(g,a,b,len*.3,.72,++n)
}
function weather(now,force=false){
 if(!force&&now-weatherTime<90)return
 weatherTime=now
 let active=P.mode!=='flight'&&(S.w?.storm||previewEnd>now)
 if(active!==front||force){
 front=active
 if(front&&!bolt){
 rainSheet(0);rainSheet(1)
 bolt=document.createElement('canvas');bolt.width=1200;bolt.height=700;climate.append(bolt)
 }
 climate.classList.toggle('active',!!front)
 climate.classList.toggle('reduce',reduce)
 if(front&&!music.paused)stormSound.play().catch(()=>{})
 else stormSound.pause()
 if(front)thunderAt=now+2800
 }
 if(front&&!reduce&&now>thunderAt){
 let g=bolt.getContext('2d');g.clearRect(0,0,1200,700)
 g.shadowColor='#a5ceff';g.shadowBlur=9
 strike(g,120+rand(now)*960,0,280+rand(now+4)*220,2.5,now)
 bolt.animate([{opacity:.95,background:'#a8cbff48'},{opacity:0,background:'transparent'}],650)
 thunderAt=now+9500+rand(now+1)*4500
 }
}

// A grove's planting date and ecological growth survive a save. Unmanaged
// woodland starts at mixed ages and retains a stable canopy between visits.
function treeStage(t,slot,stress){
 const age=t?.kind==='grove'&&Number.isFinite(t.built)?Math.max(0,S.day-t.built):null
 if(age==null)return stress>=3&&slot%3===0?4:2
 if(stress>=3&&slot%3===0)return 4
 if(age<3)return 0
 if(age<9)return 1
 if(age>120&&slot%4===1)return 3
 return 2
}
function canopyProfile(t,slot,stress,R){
 let stage=treeStage(t,slot,stress)
 let id=stage===4?10:stage===3?11:Math.floor(R(slot+70)*(t?.kind==='grove'?10:8))
 return {id,factor:[.37,.68,1,1.07,.83][stage]}
}
function woodlandSnag(g,R,aging){
 function limb(x,y,a,length,width,depth){
  let u=x+sin(a)*length,v=y-cos(a)*length
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=width;g.strokeStyle='#544438';g.stroke()
  g.beginPath();g.moveTo(x-width*.26,y);g.lineTo(u-width*.22,v);g.lineWidth=width*.22;g.strokeStyle='#bca785';g.stroke()
  if(depth){
   limb(u,v,a*.52+R()*.53-.25,length*.74,width*.7,depth-1)
   limb(u,v,a+(R()>.5?1:-1)*(.38+R()*.62),length*.61,width*.54,depth-1)
  }else if(aging)for(let j=0;j<44;j++){
   let s=R()*tau,d=R()*24
   disk(g,u+cos(s)*d,v+sin(s)*d,2+R()*4,'hsl('+(34+R()*48)+' 41% '+(25+R()*29)+'%)',3)
  }
 }
 limb(112,315,.04,84,21,6)
 limb(111,240,-.65,54,9,4)
 limb(112,210,.74,55,10,4)
}

// Moisture follows the relief. This is a surface colour field only, never
// a source of harvestable plants or a change to ecological progression.
function valleyMoisture(x,z,h){
 const fold=sin(x*1.7+z*.92+valleySeed)*.075+cos(z*2.8-x*.63)*.036
 const wet=clamp((.49-h+fold)/.38,0,1)
 return wet*wet*(3-2*wet)
}
