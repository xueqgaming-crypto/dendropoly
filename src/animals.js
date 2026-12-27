// Original articulated wildlife. Local X runs noseward, Y up, Z across the shoulders.
// Each muscle or feather has its own oriented basis in a single instanced mesh.
const animalSize={deer:.064,bear:.082,cat:.046,cougar:.065,rabbit:.034,bee:.012,bird:.029,heron:.052,fish:.024,worm:.011,flea:.007,lions:.084,insects:.017}
function anatomy(type,t,moving,act,detail,put,travelPhase,skin){
 const ink=0x211d1a,cream=0xffedcf,black=0x161516,white=0xfffbe9,gold=0xe9ae42
 const ball=(x,y,z,w,h,d,c)=>put(x,y,z,w,0,0,0,h,0,0,0,d,c)
 function bone(a,b,r,c,flat=1){
 let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(x,y,z)||.001
 let h=Math.hypot(x,y),u=h?-y/h:1,v=h?x/h:0,q=.5+.48*r/len
 put(a[0]+x*.5,a[1]+y*.5,a[2]+z*.5,x*q,y*q,z*q,u*r,v*r,0,-z*v/len*r*flat,z*u/len*r*flat,h/len*r*flat,c)
 }
 const pair=[-1,1],phase=t*7.5,blink=sin(t*1.72)>.993?.1:1
 function eye(x,y,z,r){
 ball(x,y,z,r,r*blink,r,black)
 if(detail&&blink===1){
 let s=Math.sign(z)
 ball(x+r*.29,y,z+s*r*.72,r*.71,r*.77,r*.34,0x875427)
 ball(x+r*.32,y,z+s*r*.9,r*.46,r*.61,r*.23,0x100f14)
 ball(x+r*.58,y+r*.4,z+s*r*.91,r*.215,r*.215,r*.215,white)
 }
 }
 if(type==='miso'){
 const ginger=0xf5a047,rust=0xb85a27,pink=0xf19386,step=t*5
 let h=.77+.045*moving*cos(2*step)+.016*sin(t*3),y=h+.52-(act==='Eating'?.34:0)
 ball(-.17,h,0,.81,.56,.5,ginger)
 ball(.04,h-.124,0,.62,.475,.456,white)
 ball(.49,h+.09,0,.44,.52,.45,white)
 for(let s of pair){
 for(let a of pair){
 let q=s*a,dx=moving*q*.185*cos(step),lift=.23*moving*Math.max(0,q*sin(step))
 let x=a*.51-.13,z=s*.292
 bone([x,h,z],[x+dx,.16+lift,z],.183,ginger)
 ball(x+dx+.044,.122+lift,z,.214,.134,.165,white)
 }
 for(let j=0;j<3;j++)ball(-.55+j*.255,h+.259,s*(.366+j*.022),.055,.196,.045,rust)
 }
 ball(.555,y,0,.565,.559,.649,ginger)
 ball(.776,y-.173,0,.424,.349,.536,white)
 for(let s of pair){
 let z=s*.411
 if(skin){
 for(let inside of [false,true]){
 let a=inside?.102:0,k=inside?.64:1
 skin([[.232,.24,.19],[.385,.197,.18],[.57,.12,.108],[.739,.012,.009]].map(([b,w,d])=>[.51+a,y+b*k+(inside?.174:0),z+s*b*.153,w*k,0,d*k]),inside?pink:ginger)
 }
 }else ball(.53,y+.44,z,.161,.29,.177,ginger)
 let X=1.014,Z=s*.313
 ball(X,y+.024,Z,.104,.16*blink,.128,ink)
 ball(X+.051,y+.02,Z+s*.031,.078,.135*blink,.1,0x97743a)
 ball(X+.081,y+.037,Z+s*.043,.064,.119*blink,.085,0x181619)
 if(blink===1)ball(X+.136,y+.093,Z+s*.055,.032,.034,.033,white)
 ball(1.126,y-.16,s*.116,.112,.117,.156,white)
 for(let j=0;j<3;j++)bone([1.156,y-.169-j*.025,s*.198],[1.131,y-.096-j*.101,s*.757],.006,cream)
 bone([1.224,y-.192,0],[1.214,y-.228,s*.08],.011,ink)
 }
 for(let j=-1;j<2;j++)ball(.927,y+.35,j*.14,.079,.116,.05,rust)
 ball(1.215,y-.119,0,.053,.039,.07,pink)
 let line=[]
 for(let j=0;j<=18;j++){
 let f=j/18,q=[-.75-.56*sin(f*2.56),h+1.02*f,.32*f*sin(2*t+f)]
 let a=Math.atan2(1.434*cos(f*2.56),1.02),r=.123-.018*f
 if(j&&!skin)bone(line[j-1],q,r,j>15?white:j%6<2?rust:ginger)
 line.push([...q,r*cos(a),r*sin(a),r])
 }
 if(skin)for(let [a,b,c] of [[0,5,ginger],[5,7,rust],[7,11,ginger],[11,13,rust],[13,15,ginger],[15,18,white]])skin(line.slice(a,b+1),c)
 ball(...line[18].slice(0,3),.105,.105,.105,white)
 return
 }
 if(type==='worm'){
 for(let j=0;j<33;j++){
 let f=j/32,r=(.045+.06*sin(f*Math.PI)**.35)*(1+.18*sin(17*f-4*t))
 ball((f-.5)*2.68+.067*cos(17*f-4*t),.12+.04*sin(t*3+8*f),.25*sin(8*f+t*2),.085,r,r,j>=22&&j<26?0xc8876d:j%2?0x944735:0xad5847)
 }
 return
 }
 if(type==='flea'){
 ball(-.13,.94,0,.72,.91,.43,0xb4d5b7);ball(.46,1.56,0,.4,.4,.32,0xd6c896)
 for(let s of pair){
 eye(.66,1.65,s*.23,.121)
 let a=[.27,1.61,s*.21],b=[.21,1.94,s*.87]
 bone(a,b,.06,0xb39860)
 for(let j=0;j<4;j++)bone(b,[-.4+j*.22,2.17+.33*sin(t*6),s*1.35],.018,0x866b42)
 for(let j=0;j<5;j++)bone([.3,.61+j*.115,s*.28],[.7+.14*sin(t*13+j),.29+j*.1,s*.42],.035,0xe9cb76)
 }
 bone([-.61,.48,0],[-1.19,-.04,0],.039,0x83653e);return
 }
 if(type==='fish'){
 let swim=travelPhase??t*9,tail=(.08+.31*moving)*sin(swim-sin(swim*.5)*.15)
 if(skin)skin([[-1.12,0,tail,.01,.013],[-1,0,tail,.14,.06],[-.74,.008,tail*.49,.26,.126],[-.36,.016,tail*.08,.48,.23],[.03,.01,0,.57,.27],[.45,-.018,0,.495,.249],[.75,-.048,0,.31,.175],[.96,-.048,0,.083,.054],[.98,-.048,0,.008,.012]].map(([x,y,z,h,w])=>[x,y,z,0,h,w]),0x608a76,0xe6ac4f)
 else{
 ball(.04,0,0,.94,.56,.27,0x5e8e71);ball(.18,-.23,0,.74,.32,.23,0xd69b3e)
 bone([-.4,0,0],[-1.04,0,tail],.21,0x51755d)
 }
 if(detail)for(let j=0;j<9;j++)bone([-1,0,tail],[-1.52+.16*sin(j*.392),.101*(j-4),tail*1.55],.051,0x94754d,.39)
 for(let s of pair){
 bone([-.99,0,tail],[-1.43,.38*s,tail*1.7],.177,0x987942,.23)
 eye(.67,.1,s*.192,.081);ball(.32,.016,s*.26,.107,.12,.034,0x142f35)
 bone([.26,-.08,s*.24],[-.19,-.24,s*(.47+.12*sin(t*7))],.09,0xc1b76a,.44)
 bone([.33,.01,.18*s],[-.21,-.26,.48*s+.086*sin(t*7)],.093,0xb79864,.3)
 if(detail)for(let row=-2;row<=2;row++)for(let j=0;j<10;j++){
 let X=-.68+.133*j+.044*(row%2),Y=row*.14
 let Z=.27*Math.sqrt(Math.max(0,1-((X-.04)/.94)**2-(Y/.56)**2))
 ball(X,Y,s*Z,.066,.037,.009,(row+j)%2?0x7c9981:0x557967)
 }
 for(let j=0;j<5;j++)ball(-.53+j*.16,.09,s*(.266-.13*(.58-j*.16)**2),.039,.32,.016,0x365b50)
 }
 for(let j=0;j<11;j++)bone([.31-j*.076,.31,0],[.18-j*.085,.59+.16*sin(j*.31),0],.051,0x968d57,.4)
 return
 }
 if(type==='bee'||type==='insects'){
 let bee=type==='bee',hue=bee?gold:0x728243
 ball(-.36,0,0,.7,.38,.37,ink)
 for(let j=0;j<5;j++){let r=.4-.015*j*j;ball(-.2-j*.17,0,0,.165,r,r,bee&&j%2?ink:hue)}
 ball(.23,.04,0,.41,.43,.43,hue);ball(.69,.04,0,.32,.33,.33,ink)
 for(let s of pair){
 eye(.83,.12,.24*s,.14)
 bone([.86,.23,.14*s],[1.19,.58,.45*s],.025,ink)
 for(let j=0;j<3;j++){
 let x=-.39+j*.36,k=[x-.1,-.22,.55*s]
 bone([x,0,0],k,.045,ink);bone(k,[x-.23,-.65+.1*sin(t*10+j),.48*s],.033,ink)
 }
 for(let j=0;j<2;j++){
 let flap=sin(t*(bee?58:32)-.53*j),tip=[-.37-j*.45,.51+.79*flap,s*(1.49-j*.41-.24*flap*flap)]
 bone([.23,0,s*.18],tip,.11,0xcbe0db,1.64)
 if(detail)bone([.37,.06,s*.17],[tip[0]+.12,tip[1],tip[2]],.018,0x648584)
 }
 if(!bee){let knee=[-.74,.61,.39*s];bone([-.25,0,.26*s],knee,.102,0x83914e);bone(knee,[-1.34,-.48,.61*s],.036,0x503f23)}
 }
 return
 }
 if(type==='bird'||type==='heron'){
 let tall=type==='heron',flying=tall&&act==='Flying',body=tall?(flying?.28:1.22):0,slate=tall?0x718891:0x20394c
 if(skin)skin([[-.82,.075,.009],[-.61,.037,.14],[-.21,.02,.285],[.18,0,.345],[.47,.003,.31],[.69,.064,.143],[.76,.09,.014]].map(([x,y,r])=>[x,body+y,0,0,r,.92*r]),slate,cream)
 else{ball(0,body,0,.78,.33,.31,slate);ball(.19,body-.11,0,.51,.25,.278,cream)}
 let jab=tall&&act==='Fishing'?Math.max(0,sin(t*3))**8:0
 let x=tall?.77+jab*.47:.59,y=tall?(flying?.45:2.19-jab*1.7+.066*sin(t*2)):.14
 if(flying){bone([.36,body+.04,0],[.42,body+.19,0],.16,0xd1d3c4);bone([.42,body+.19,0],[x,y,0],.12,0xe1e2d8)}
 else if(tall&&skin){
 let X=.21+.58*jab,Y=1.67-.69*jab
 skin([[.4,1.17,0,-.08,.04,.08],[.43,1.33,0,-.196,-.022,.18],[X,Y,0,-.143,0,.136],[X+.175,Y+(y-Y)*.56,0,-.086,.091,.118],[x,y,0,-.03,.109,.096]],0xdadcd0)
 }else if(tall){let joint=[.21+.58*jab,1.67-.69*jab,0];bone([.47,1.19,0],joint,.16,0xd1d3c4);bone(joint,[x,y,0],.123,0xe1e2d8)}
 ball(x,y,0,.28,.2,.19,tall?white:slate)
 bone([x+.16,y,0],[x+(tall?1:.43),y-.06-jab*.35,0],.066,tall?gold:ink)
 for(let s of pair){
 eye(x+.08,y+.036,.17*s,.043)
 if(flying){
 let flap=sin(travelPhase??t*8),joint=[-.08,body+.23+.62*flap,s*.78];bone([.15,body+.08,s*.12],joint,.21,slate,.65);
 for(let i=0;i<10;i++){let f=i/9;bone(joint,[-.38-f*.6,body+(.95-.35*f)*flap,s*(1.88-.62*f)],.078,i%2?0x728e9f:0x506675,.42)}
 bone([-.29,body-.17,s*.1],[-1.38,body-.23,s*.12],.032,0x584735);
 }else if(tall){
 ball(-.08,body+.07,s*.23,.69,.26,.145,slate)
 if(detail)for(let f=0;f<9;f++)bone([.34-f*.068,body+.19,.29*s],[-.28-f*.073,body+.02-f*.022,.316*s],.047,f%2?0x8ba1a6:0x536d7f)
 let beat=(travelPhase??t*3)+(s<0?Math.PI:0)
 let k=[-.1+sin(beat)*.084*moving,.53,s*.1],foot=[.19*sin(beat)*moving,.015+.164*Math.max(0,cos(beat))*moving,s*.13]
 bone([0,1.15,.1*s],k,.033,0x594837);bone(k,foot,.026,0x493f31);bone(foot,[foot[0]+.24,foot[1],.15*s],.021,0x564a38)
 bone([x,y+.1,s*.17],[x-.52,y+.027,s*.13],.039,ink)
 }else{
 let flap=.1+sin(phase*1.78)*(.1+.87*Math.min(1,Math.max(0,1.6*cos(t*1.14)+.72))),joint=[.09,.71*flap,s*.98]
 bone([.15,.08,0],joint,.248,slate,.46)
 for(let i=0;i<7;i++)bone([.21-i*.08,.12,0],[-.32-i*.076,flap*(1.45-.11*i),s*(1.92-i*.13)],.106,i%2?slate:0x304e60,.42)
 bone([-.4,0,0],[-1.44,.045,s*.34],.102,slate)
 }
 }
 return
 }
 const bear=type==='bear',deer=type==='deer',rabbit=type==='rabbit',lion=type==='lions',bob=type==='cat'
 let coat={deer:0xb87b42,bear:0x62472e,cat:0xa67548,cougar:0xcba16c,rabbit:0xb18a65,lions:0xd29748}[type]||0x985932
 let foot=deer?0x39261d:bear?0x211d1c:coat
 let H0=deer?1.23:bear?1.08:rabbit?.49:.8,gait=travelPhase??phase*(bear?.58:1),sway=sin(gait*2)*.033*moving
 let h=H0*(act==='Resting'?.56:1)+sway+.013*sin(t*2.45),w=bear?.49:rabbit?.4:.348,l=rabbit?.6:.86
 let down=act==='Grazing'||act==='Foraging'||act==='Drinking'?.5+.5*sin(t*1.55):act==='Stalking'?.38:0
 if(act==='Evading')down=0
 // A tapered rib cage overlaps the haunches, withers and sternum.
 if(skin){
 let spine=[[-1.19,.03,.01,.01],[-1.12,.05,.65,.59],[-.91,.08,1.01,.98],[-.68,.085,1.12,1.08],[-.32,.016,bear?1.17:.96,.918],[.1,-.028,bear?1.29:1.08,.99],[.46,.004,1.16,1.026],[.72,.03,1.1,.934],[.96,.029,.8,.65],[1.075,.018,.025,.025]]
 skin(spine.map(([a,b,c,d])=>[a*l,h+b*w*2,0,0,w*c,w*d]),coat,bear?0x302621:deer?0xe6cc9e:rabbit?0xe5ccb4:0xdab587)
 }else{
 let breadth=bear?1.16:rabbit?1.09:.99
 ball(-.035,h,0,l*1.13,w*breadth,w*.97,coat+0x1000000)
 ball(-.65*l,h+.035,0,l*.54,w*(rabbit?1.24:1.1),w,coat)
 ball(l*.46,h-.024,0,l*.613,w*1.14,w,coat)
 if(!bear)ball(.16,h-w*.79,0,l*.64,w*.305,w*.62,rabbit?0xc7a580:0xd4ac7d)
 if(bear)bone([-.49,h+.34,0],[.57,h+.29,0],.252,coat)
 }
 if(lion){
 ball(.77,h+.2,0,.49,.6,.52,0x65371b)
 if(detail)for(let j=0;j<32;j++){
 let a=j*Math.PI/16
 bone([.88,h+.22+.39*cos(a),.36*sin(a)],[.56,h+.11+.64*cos(a),.56*sin(a)],.087,j%3?0x7e4524:0x8b5632)
 }}
 for(let s of pair)for(let end of pair){
 let offset=(rabbit?0:s>0?.5:0)+(end>0?0:rabbit?.29:bear?.23:.34)
 let f=((gait/(2*Math.PI)+offset)%1+1)%1
 let stance=rabbit?.38:act==='Evading'?.42:bear?.72:deer?.61:.66
 let swing=Math.max(0,(f-stance)/(1-stance))
 let step=moving*(f<stance?1-2*f/stance:2*swing*swing*(3-2*swing)-1)
 let reach=rabbit?.27:bear?.27:deer?.367:.31
 let x=end*l*.7,z=s*w*.6,ankle=x+step*reach,up=(bear?.137:.116)+moving*(rabbit?.13:.179)*sin(swing*Math.PI)
 let hip=[x,h,z],heel=[ankle-(end<0?.11:0),up+.13,z],paw=[ankle+.04,up,z]
 // Two-link limb constraint: solve the elbow/stifle in the sagittal plane.
 // The joint bends backwards for the forelimb and forwards for the hindlimb.
 let vx=heel[0]-hip[0],vy=heel[1]-hip[1],dist=Math.max(.001,Math.hypot(vx,vy)),L1=H0*(deer?.49:rabbit?.66:.54),L2=H0*(deer?.48:rabbit?.61:.48)
 let d=Math.min(dist,L1+L2-.001),along=(L1*L1-L2*L2+d*d)/(2*d),bend=Math.sqrt(Math.max(0,L1*L1-along*along)),sign=-end
 let knee=[hip[0]+vx/dist*along-vy/dist*bend*sign,hip[1]+vy/dist*along+vx/dist*bend*sign,z]
 let r=bear?.177:deer?.077:rabbit?.116:.113
 let upper=[x-end*.029,h+.092,z],shin=[knee[0]+.32*(heel[0]-knee[0]),knee[1]*.68+heel[1]*.32,z]
 if(skin){
 let mass=w*(end<0?.76:.627),dz=w*.51*s
 skin([[x,h+.66*w,dz,.015,0,.015],[x,h+.29*w,dz,mass*.84,0,mass*.68],
 [x-end*.041,h-.152,dz,mass,0,mass*.77],
 [knee[0],knee[1]+.086,z,r*1.28,0,r*1.08],[...knee,r,0,r*.92],
 [(knee[0]+heel[0])*.5,(knee[1]+heel[1])*.5,z,r*.7,0,r*.66],
 [...heel,r*.69,0,r*.7],[...paw,r*.59,0,r*.63],[paw[0],up-.048,z,.014,0,.014]],coat)
 }else{
 bone(upper,knee,r*(bear?1.18:1.52),coat)
 bone(hip,shin,r*.95,coat)
 bone(knee,heel,r*(bear?.91:.624),coat)
 bone([heel[0],heel[1]+.044,z],paw,r*.65,deer?0x81512e:coat)
 }
 ball(paw[0],up-.054,z,r*(rabbit?1.53:1.04),bear?.091:deer?.049:.064,r*.81,foot)
 if(detail&&deer)for(let toe of pair)ball(paw[0]+.064,up-.076,z+toe*.033,.068,.046,.031,0x291d19)
 if(detail&&!deer&&!bear)for(let toe=-1;toe<=1;toe++)ball(paw[0]+.085,up-.071,z+toe*.047,.053,.044,.044,foot)
 if(detail&&bear)for(let j=-1;j<=1;j++)ball(ankle+.23,up-.09,z+j*.063,.052,.019,.019,0x998466)
 }
 if(!skin)for(let side of pair)for(let end of pair){
 let X=end*l*.686,Z=side*w*.58
 bone([X,h+.13,Z],[X-end*.099,h-(bear?.446:.342),Z],w*(end<0?.694:.56),coat,.73)
 }
 let hx=l*.81+(deer?.32:bear?.55:.39)+(deer?.35:.26)*down
 let hy=h+(deer?.81:rabbit?.4:bear?.084:.29)-(H0+(deer?.62:bear?-.23:0)-.13)*down+.024*sin(t*3)
 let head=bear?.35:rabbit?.268:deer?.234:.299
 if(skin){
 let x0=l*.49,y0=h+.014,ang=Math.atan2(hy-y0,hx-x0)
 let width=bear?.345:deer?.149:.21
 skin([[0,.06],[.16,1.43],[.38,1.34],[.64,1.05],[.83,.935],[1,.8],[1.065,.04]].map(([f,r])=>{
 let a=ang*(.51+.49*f)
 return [x0+(hx-x0)*f,y0+(hy-y0)*f,0,-sin(a)*width*r,cos(a)*width*r,width*r*.91]
 }),coat,deer?0xd5ae7d:0)
 }else{
 bone([l*.54,h+.115,0],[hx,hy,0],bear?.39:deer?.195:.251,coat)
 bone([l*.46,h-.051,0],[hx*.88,hy-.028,0],bear?.354:deer?.208:.214,coat)
 if(deer)bone([.66,h-.048,0],[hx+.02,hy-.06,0],.148,0xdb9b5d)
 }
 ball(hx,hy,0,head*1.1,head,head,coat)
 let muzzle=deer?.231:bear?.312:.194
 ball(hx+muzzle*.87,hy-.105,0,muzzle*.87,head*.46,head*.65,bear?0x886049:deer?0xb87948:cream)
 if(deer||bear)bone([hx+.07,hy+.027,0],[hx+muzzle*1.52,hy-.079,0],deer?.084:.119,coat)
 if(bob||lion){
 for(let side of pair)ball(hx+.225,hy-.09,side*.091,.139,.105,.119,cream)
 }
 ball(hx+muzzle*1.68,hy-.086,0,.059,.045,.077,ink)
 for(let s of pair){
 let ear=[hx-.081,hy+head*.72,s*head*.62]
 if(bear||lion||type==='cougar'){ball(...ear,.098,.131,.115,coat);ball(ear[0]+.052,ear[1]+.025,ear[2],.058,.088,.077,ink)}
 else{
 let tip=[hx-.19+.055*sin(t*2+s)+.079*Math.max(0,cos(t*2.4+s))**18,hy+(rabbit?.85:deer?.55:.49),s*(deer?.36:.243)]
 bone(ear,tip,rabbit?.089:.079,coat,1.22)
 if(detail){let inside=tip.slice();inside[0]+=.045;inside[1]-=.052;bone([ear[0]+.065,ear[1],ear[2]],inside,.043,0xcd9081)}
 if(bob)bone(tip,[tip[0]-.028,tip[1]+.102,tip[2]],.021,ink)
 }
 if(detail){
 bone([hx+head*.51,hy+.109,s*head*.81],[hx+head*.87,hy+.105,s*head*.57],.02,bear?0x684e37:0xe1ba88)
 bone([hx+muzzle*.93,hy-.16,s*head*.49],[hx+muzzle*1.53,hy-.142,s*head*.21],.009,ink)
 }
 eye(hx+head*.765,hy+.056,s*head*.697,rabbit?.056:.042)
 if(detail&&(bob||lion||bear||type==='cougar'))for(let j=0;j<4;j++){
 let X=hx+(bear?.337:.31)
 bone([X,hy-.12+j*.022,s*.127],[X+.13,hy-.16+j*.038,s*(bear?.275:.415)],.004,cream)
 }
 if(detail&&deer){
 for(let j=0;j<12;j++){let xx=-.68+(j%6)*.19,yy=h+.12+Math.floor(j/6)*.12;ball(xx,yy,s*w*(.88-.12*Math.floor(j/6)),.034,.027,.012,0xf1d7a6)}
 let node=[hx-.042,hy+.15,s*.103]
 for(let j=0;j<4;j++){
 let next=[node[0]-.145+.069*j,node[1]+.152,node[2]+.087]
 bone(node,next,.028,0x785133)
 if(j)bone(node,[node[0]+.16,node[1]+.19,node[2]],.021,0xae895e)
 node=next
 }}
 if(detail&&bob)for(let j=0;j<15;j++){
 let x=-.69+(j%8)*.144,y=h+.11+(j%3)*.071
 ball(x,y,s*w*(.96-.08*(j%3)),.033,.031,.029,0x422d20)
 }
 }
 if(rabbit||deer)ball(-l-.13,h+.064,0,rabbit?.156:.087,rabbit?.18:.14,rabbit?.159:.074,cream)
 else if(!bear){
 let last=[-.74,h+.097,0]
 for(let j=1;j<=(bob?2:8);j++){
 let f=j/8,next=[-.79-f*.92,h+.09-.394*sin(f*2.6)+.089*f*sin(3*t-f*5),.35*f*sin(t*1.9-f*3)]
 bone(last,next,lion&&j===8?.097:.067,lion&&j===8||bob&&j===2?ink:coat)
 last=next
 }}
}
// Interpolate cross-sections along the animated spine or limb. Normals span
// neighboring sections so a joint bends without a hard seam at its pivot.
function sweepHide(rows,rings,steps,emit){
 let last=rows.length-1,n=last*steps,curve=[]
 for(let i=0;i<=n;i++){
 let j=Math.min(last-1,Math.floor(i/steps)),t=i/steps-j
 let a=rows[Math.max(0,j-1)],b=rows[j],c=rows[j+1],d=rows[Math.min(last,j+2)]
 curve.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*v-a[k]-3*c[k]+d[k])))))
 }
 for(let j=0;j<rings;j++){
 let a=2*Math.PI*j/rings,u=cos(a),v=sin(a)
 for(let i=0;i<=n;i++){
 let [x,y,z,rx,ry,rz]=curve[i],p=curve[Math.max(0,i-1)],q=curve[Math.min(n,i+1)]
 let dx=q[0]-p[0]+(q[3]-p[3])*u,dy=q[1]-p[1]+(q[4]-p[4])*u,dz=q[2]-p[2]+(q[5]-p[5])*v
 let X=dy*rz*u+dz*ry*v,Y=-dx*rz*u-dz*rx*v,Z=(dy*rx-dx*ry)*v
 let m=(X*rx*u+Y*ry*u+Z*rz*v>=0?1:-1)/(Math.hypot(X,Y,Z)||1)
 emit(x+rx*u,y+ry*u,z+rz*v,X*m,Y*m,Z*m,i/n,u,v,j,i,n+1)
 }}
}
function wildlifeRenderer(gl){
 const ext=gl.getExtension('ANGLE_instanced_arrays')
 if(!ext)throw Error('Instanced geometry unavailable')
 let pr=gl.createProgram()
 function shader(type,src){
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(pr,s)
 }
 shader(gl.VERTEX_SHADER,`attribute vec3 unit,center,U,V,T,paint;
 uniform float smoothMesh;uniform vec4 lens,view;uniform vec3 eye;uniform float survey;
 varying vec3 pigment,norm,model,sight;varying float fog,material;
 void main(){
 vec3 shape=unit;
 if(mod(paint.r,4.)>1.5){
 float a=abs(unit.x);
 shape.yz*=1.+.21*a*a-.12*a*a*a*a;
 shape.y+=.095*cos(unit.x*5.+1.36)+.045*unit.x;
 }
 vec3 p=center+shape.x*U+shape.y*V+shape.z*T-eye;
 sight=-p;model=unit; material=floor(paint.r/4.); pigment=vec3(paint.r-material*4.,paint.gb); if(pigment.r>1.5)pigment.r-=2.;
 norm=normalize(unit.x*U/max(dot(U,U),.0000000001)+unit.y*V/max(dot(V,V),.0000000001)+unit.z*T/max(dot(T,T),.0000000001));
 if(smoothMesh>.5){p=center-eye;model=V;norm=U;sight=-p;}
 float a=p.x*view.y-p.z*view.x,b=p.x*view.x+p.z*view.y;
 if(survey>.5){
 sight=vec3(view.x*view.w,view.z,view.y*view.w);
 gl_Position=vec4(lens.x+a*lens.z,lens.y+(p.y*view.w-b*view.z)*lens.w,-(b*view.w+p.y*view.z)*.012,1.);
 fog=0.;
 }else{
 float y=p.y*view.w-b*view.z,d=b*view.w+p.y*view.z;
 gl_Position=vec4(a*1.32,y*lens.y*1.32,d*1.001-.012,d);fog=min(.65,d*d*.01);
 }}`)
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec3 pigment,norm,model,sight;varying float fog,material;
 void main(){
 vec3 n=normalize(norm);
 vec3 sun=normalize(vec3(-.48,.56,.783)),viewer=normalize(sight);
 float light=dot(n,sun);
 float grain=fract(sin(dot(floor(model*vec3(157.,78.,179.)),vec3(2.7,1.43,8.2)))*2355.);
 float fibers=sin(model.x*197.+model.y*68.+9.*sin(model.z*6.))*sin(model.z*303.+model.y*296.);
 // Directional micro-normal and fine coat breakup, in local anatomical coordinates.
 float fine=fract(sin(dot(floor(model*vec3(291.,193.,337.)),vec3(12.9898,78.233,37.719)))*43758.5453);
 float clump=sin(model.x*49.+model.y*22.+4.*sin(model.z*12.));
 if(material>.5&&material<1.5){fibers=sin(model.x*75.+6.*sin(model.y*18.))*sin(model.y*125.);clump=sin(model.x*24.+model.y*9.);}
 if(material>1.5&&material<2.5){vec2 q=vec2(model.x*22.,model.y*28.);q.x+=.5*mod(floor(q.y),2.);vec2 cell=fract(q)-.5;fibers=smoothstep(.30,.47,length(cell));clump=sin(model.x*26.);}
 if(material>2.5){fibers=sin(model.x*32.)*.4;clump=0.;}
 vec3 micro=normalize(n+vec3(fibers*.055,(fine-.5)*.08,clump*.035));
 light=dot(micro,sun);
 float ambient=.52+.19*micro.y;
 float diffuse=.53*max(0.,light);
 vec3 c=pigment*(ambient+diffuse+.09*(grain-.5)+.07*fibers+.045*clump+.075*(fine-.5));
 c+=vec3(.055,.039,.022)*pow(max(0.,light),5.);
 float rim=pow(1.-abs(clamp(dot(viewer,n),-1.,1.)),3.);
 c+=vec3(1.,.775,.43)*(.075+.12*grain)*rim*max(0.,light+.38);
 float gloss=material>1.5?.65:1.-smoothstep(.065,.22,max(pigment.r,pigment.g));
 c+=vec3(.92,.92,.83)*(.035+.48*gloss)*pow(max(0.,dot(n,normalize(viewer+sun))),32.);
 c*=mix(vec3(.72,.79,.84),vec3(1.1,1.045,.98),smoothstep(-.85,.5,n.y));
 gl_FragColor=vec4(mix(c,vec3(.69,.74,.64),fog),1.);
 }`)
 let fields=['unit','center','U','V','T','paint']
 fields.forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 let uniform=n=>gl.getUniformLocation(pr,n),lens=uniform('lens'),view=uniform('view'),eye=uniform('eye'),survey=uniform('survey')
 const skinBuffer=gl.createBuffer(),indexBuffer=gl.createBuffer(),smoothMesh=uniform('smoothMesh')
 const skinData=new Float32Array(65000*15),indices=new Uint16Array(65000*6)
 let buf=gl.createBuffer(),geo=gl.createBuffer(),data=new Float32Array(15*12288),size=0
 function sphere(n){
 let v=[],point=(i,j)=>{let a=tau*i/n,b=Math.PI*(j/(n/2)-.5);v.push(cos(a)*cos(b),sin(b),sin(a)*cos(b))}
 for(let i=0;i<n;i++)for(let j=0;j<n/2;j++){
 point(i,j);point(i+1,j);point(i+1,j+1);point(i,j);point(i+1,j+1);point(i,j+1)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,geo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);size=v.length/3
 }
 const paintSheet=sheetPainter(gl,ext)
 return (list,time,mode=0,spin=0,tilt=.22)=>{
 let n=0,hi=mode===2||mode===3,skinN=0,ic=0
 const sprites=[]
 for(let a of list){
 if(a.sprite&&wildlifeSheet.naturalWidth&&mode!==2&&(externalWildlifeSkins.has(a.type)||a.r<(mode===1?19:24))){sprites.push(a);continue}
 let {type,x,y,z,heading,seed,activity,moving}=a,materialID=type==='fish'?2:type==='heron'||type==='bird'?1:['bee','insects','flea'].includes(type)?3:0,k=a.size||animalSize[type],c=cos(heading)*k,s=sin(heading)*k
 function put(X,Y,Z,u,v,w,d,e,f,h,i,j,col){
 if(n+15>data.length)return
 data[n++]=x+c*X-s*Z;data[n++]=y+k*Y;data[n++]=z+s*X+c*Z
 data[n++]=c*u-s*w;data[n++]=k*v;data[n++]=s*u+c*w
 data[n++]=c*d-s*f;data[n++]=k*e;data[n++]=s*d+c*f
 data[n++]=c*h-s*j;data[n++]=k*i;data[n++]=s*h+c*j
 data[n++]=((col>>16)&255)/255+(col>0xffffff?2:0)+materialID*4;data[n++]=((col>>8)&255)/255;data[n++]=(col&255)/255
 }
 let C=cos(a.slope||0),D=sin(a.slope||0),B=cos(a.bank||0),A=sin(a.bank||0)
 function tiltPart(X,Y,Z,u,v,w,d,e,f,h,i,j,col){
 put(C*X-D*Y,B*(D*X+C*Y)-A*Z,A*(D*X+C*Y)+B*Z,
 C*u-D*v,B*(D*u+C*v)-A*w,A*(D*u+C*v)+B*w,
 C*d-D*e,B*(D*d+C*e)-A*f,A*(D*d+C*e)+B*f,
 C*h-D*i,B*(D*h+C*i)-A*j,A*(D*h+C*i)+B*j,col)
 }
 function skin(rows,col,belly){
 let rings=hi?32:14,steps=hi?5:2,base=skinN/15
 if(base+rings*(steps*(rows.length-1)+1)>65000)return
 let R=col>>16,G=col>>8&255,F=col&255
 let rc=belly>>16,gc=belly>>8&255,bc=belly&255
 sweepHide(rows,rings,steps,(X,Y,Z,nx,ny,nz,f,u,v,j,q,stride)=>{
 let tx=C*X-D*Y,ty=D*X+C*Y,tz=A*ty+B*Z
 let ox=C*nx-D*ny,oy=D*nx+C*ny,oz=A*oy+B*nz
 let shade=belly?Math.min(1,Math.max(0,(-u-.48+.045*sin(f*18))*2.4)):0
 let wash=.91+.12*u+.04*sin(5*f)
 skinData[skinN++]=x+c*tx-s*tz;skinData[skinN++]=y+k*(B*ty-A*Z);skinData[skinN++]=z+s*tx+c*tz
 skinData[skinN++]=(c*ox-s*oz)/k;skinData[skinN++]=B*oy-A*nz;skinData[skinN++]=(s*ox+c*oz)/k
 skinData[skinN++]=2*f;skinData[skinN++]=u;skinData[skinN++]=v
 skinData[skinN++]=0;skinData[skinN++]=0;skinData[skinN++]=0
 skinData[skinN++]=(R+(rc-R)*shade)*wash/255+materialID*4;skinData[skinN++]=(G+(gc-G)*shade)*wash/255;skinData[skinN++]=(F+(bc-F)*shade)*wash/255
 if(q===0)return
 let l=base+j*stride+q,r=base+((j+1)%rings)*stride+q
 indices[ic++]=l-1;indices[ic++]=l;indices[ic++]=r
 indices[ic++]=l-1;indices[ic++]=r;indices[ic++]=r-1
 })
 }
 anatomy(type,time*.001+seed*1.73,moving,type==='heron'&&a.sprite?.row===4?'Flying':activity,hi||a.r>10,a.slope||a.bank?tiltPart:put,a.gait,(hi||a.r>16)&&skinN<850000?skin:null)
 }
 if(!n&&!ic){gl.enable(gl.DEPTH_TEST);paintSheet(sprites,mode);return}
 gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
 let orbit=hi?spin:mode?angle:yaw,b=hi?tilt:mode?.582:pitch
 gl.uniform4f(view,sin(orbit),cos(orbit),sin(b),cos(b));gl.uniform1f(survey,mode)
 if(mode===3){let ar=gl.canvas.width/gl.canvas.height,subject=list[0],v=subject.bakeScale||.46;gl.uniform3f(eye,0,0,0);gl.uniform4f(lens,subject.bakeX||0,subject.bakeY||0,v/ar,v)}
 else if(hi){let ar=gl.canvas.height/gl.canvas.width;gl.uniform3f(eye,0,0,0);gl.uniform4f(lens,0,0,Math.min(.42,.61*ar),Math.min(.42/ar,.61))}
 else if(mode){gl.uniform3f(eye,cx,0,cz);gl.uniform4f(lens,W>740?-245/W:0,W>740?0:.26,scale()*2/W,scale()*2/H)}
 else{gl.uniform3f(eye,pos[0],cameraY,pos[2]);gl.uniform4f(lens,0,W/H,0,0)}
 gl.uniform1f(smoothMesh,0)
 let sides=hi?36:mode?12:list.length<18?22:14
 if(size!==sides*sides*3)sphere(sides)
 gl.bindBuffer(gl.ARRAY_BUFFER,geo);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,n),gl.STREAM_DRAW)
 for(let j=1;j<6;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,60,(j-1)*12);ext.vertexAttribDivisorANGLE(j,1)}
 ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,size,n/15)
 for(let j=1;j<6;j++)ext.vertexAttribDivisorANGLE(j,0)
 if(ic){
 gl.uniform1f(smoothMesh,1)
 gl.bindBuffer(gl.ARRAY_BUFFER,skinBuffer);gl.bufferData(gl.ARRAY_BUFFER,skinData.subarray(0,skinN),gl.STREAM_DRAW)
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,60,0)
 for(let j=1;j<6;j++)gl.vertexAttribPointer(j,3,gl.FLOAT,false,60,(j-1)*12)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer)
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.subarray(0,ic),gl.STREAM_DRAW)
 gl.drawElements(gl.TRIANGLES,ic,gl.UNSIGNED_SHORT,0)
 }
 for(let j=1;j<6;j++)gl.disableVertexAttribArray(j)
 paintSheet(sprites,mode)
 }
}
let surfaceZoo,mapZoo,animalCanvas=document.createElement('canvas')
function animalLayer(canvas){
 let gl=canvas.getContext('webgl',{antialias:true,alpha:true})
 if(!gl)throw Error('WebGL unavailable')
 let paint=wildlifeRenderer(gl)
 return (list,time,mode,angle,tilt)=>{
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 paint(list,time,mode,angle,tilt)
 }
}
function wildModels(g,list,time,map){
 if(!map&&!surfaceZoo)return false
 let models=list.slice()
 let raid=S.w?.raids[P.id]
 if(raid)raid.hp.forEach((hp,j)=>{
 if(!hp)return
 let [x,y,z]=beast(raid,j,time,S.w.tiles)
 let l=lot(raid.site,P.k),big=raid.type==='lions'
 for(let k=0;k<(big?1:6);k++)models.push({type:raid.type,x:x+(big?0:.06*sin(k*4+time*.009)),y:big?y-.13:y+.063*cos(k+time*.006),z:z+(big?0:.061*cos(k)),moving:1,heading:Math.atan2(l.z-z,l.x-x),seed:j*5+k,r:12})
 })
 try{
 if(!map){surfaceZoo(models,time);return true}
 if(mapZoo===false)return false
 mapZoo??=animalLayer(animalCanvas)
 let ratio=Math.min(1.5,devicePixelRatio)*quality
 if(animalCanvas.width!==Math.floor(W*ratio)||animalCanvas.height!==Math.floor(H*ratio)){animalCanvas.width=W*ratio;animalCanvas.height=H*ratio}
 mapZoo(models,time,1);g.drawImage(animalCanvas,0,0,W,H)
 return true
 }catch(e){if(map)mapZoo=false;else surfaceZoo=null;console.warn(e.message);return false}
}
let renderedAnimals=false
// Bake the same articulated geometry and material shader into the distant atlas.
// Yield between batches; no ongoing per-animal texture generation is needed.
function bakeWildlifeAppearance(){
 let c=document.createElement('canvas');c.width=c.height=192;
 let gl=c.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)return;
 let paint;try{paint=wildlifeRenderer(gl)}catch(e){gl.getExtension('WEBGL_lose_context')?.loseContext();return}
 const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;
 const ctx=atlas.getContext('2d'),jobs=[];
 for(const [type,rows] of Object.entries(wildlifeFrames))for(let row=0;row<rows.length;row++)for(let i=0;i<rows[row].length;i++)jobs.push({type,row,i,count:rows[row].length,frame:rows[row][i]});
 let cursor=0;
 function work(){try{
  for(let j=0;j<3&&cursor<jobs.length;j++,cursor++){
   let {type,row,i,count,frame}=jobs[cursor],phase=i/count*Math.PI*2,fish=type==='fish',heron=type==='heron';
   let activity=row===3?(heron?'Fishing':type==='cougar'?'Stalking':fish?'Feeding':'Grazing'):row===4&&heron?'Flying':row===4&&!fish?'Resting':row===2?'Evading':'Roaming';
   let moving=row===1?.65:row===2||row===4&&heron?1:0,anchor=spriteMetrics(type,frame,1,row)[2];
   let [, ,fw,fh]=frame;let aspect=fw/fh;
   // Render at the final cell aspect; preserve the ground/torso anchor.
   c.width=fw*2;c.height=fh*2;
   gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   let bounds=fish?[3.1,1.8]:heron?[2.9,2.8]:type==='deer'?[2.8,3.0]:type==='rabbit'?[2.1,2.1]:type==='bear'?[3.2,1.9]:[3.8,1.7];
   let scale=Math.min(1.76/bounds[1],1.76*aspect/bounds[0]);
   let subject={type,x:0,y:0,z:0,heading:0,seed:0,size:1,r:100,moving,activity,gait:phase,bakeScale:scale,bakeY:1-2*anchor};
   paint([subject],phase*160,3,0,0);
   ctx.drawImage(c,frame[0]*2,frame[1]*2);
   // A lost context or incomplete render must never replace the working atlas.
   let pixels=ctx.getImageData(frame[0]*2,frame[1]*2,c.width,c.height).data,visible=0;
   for(let p=3;p<pixels.length;p+=4)if(pixels[p]>32)visible++;
   if(visible<c.width*c.height*.008)throw Error('Empty articulated frame: '+type+' '+row+' '+i);
  }
  if(cursor<jobs.length){setTimeout(work,12);return}
  const dst=wildlifeSheet.getContext('2d');for(const [type,rows] of Object.entries(wildlifeFrames)){if(externalWildlifeSkins.has(type))continue;for(const row of rows)for(const frame of row){const [x,y,w,h]=frame.map(n=>n*2);dst.clearRect(x,y,w,h);dst.drawImage(atlas,x,y,w,h,x,y,w,h)}}wildlifeAtlasVersion++;
 }catch(e){cursor=jobs.length;console.warn('Wildlife appearance bake retained fallback:',e.message)}finally{if(cursor>=jobs.length)gl.getExtension('WEBGL_lose_context')?.loseContext()}}
 setTimeout(work,0);
}
// Wait for the main bundle to initialize shared math and game globals.
setTimeout(bakeWildlifeAppearance,1200)
