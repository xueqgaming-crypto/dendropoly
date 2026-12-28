// Orthographic globe with procedural relief, shallows and a separate cloud shell.
// The silhouette is drawn in degrees and sampled on the sphere, not a screen disk.
const planetCache=new Map()
function worldMask(){
 let c=document.createElement('canvas');c.width=1440;c.height=720
 let g=c.getContext('2d');g.translate(720,360);g.scale(4,-4)
 function region(path){
 g.beginPath()
 for(let pair of path.split(' '))g.lineTo(...pair.split(',').map(Number))
 g.closePath();g.fill()
 }
 region('-17,15 -16,23 -10,29 -6,35 4,37 11,37 12,33 19,30 22,32 32,31 34,25 38,17 44,11 51,12 49,6 42,-2 39,-10 41,-17 34,-24 32,-30 26,-34 18,-35 14,-26 12,-17 14,-12 9,-5 8,4 2,6 -7,4 -12,7')
 region('43,-12 50,-12 48,-22 45,-26 43,-23')
 region('-10,36 -9,43 -2,43 -5,48 2,51 9,55 12,54 17,54 26,59 29,60 24,64 20,55 14,56 12,60 6,58 5,62 15,67 25,71 40,67 38,64 48,68 57,68 66,73 74,69 94,77 116,73 145,71 174,68 161,58 136,53 140,44 128,37 122,38 123,30 109,20 108,10 101,13 101,2 96,9 94,19 88,22 80,9 76,8 71,22 65,24 58,25 52,28 56,23 51,16 44,12 39,19 34,29 35,36 29,36 26,39 35,42 41,42 36,46 30,46 27,41 22,37 19,41 14,45 18,40 15,38 10,44 8,44 4,43 -1,40 -2,37')
 region('-6,50 -5,55 -6,59 -2,58 1,52');region('-11,51 -10,55 -6,55 -6,52')
 region('-24,64 -20,67 -13,66 -15,63');region('-54,60 -63,70 -72,78 -58,83 -23,82 -14,75 -25,68')
 region('-81,-4 -78,7 -72,12 -62,10 -53,5 -49,0 -35,-6 -39,-15 -42,-23 -51,-26 -58,-36 -65,-43 -66,-54 -73,-53 -74,-40 -72,-20')
 region('-168,66 -135,70 -114,71 -90,74 -64,69 -59,54 -53,49 -66,45 -75,40 -81,31 -80,25 -85,29 -96,28 -97,20 -90,18 -86,22 -84,16 -78,9 -81,7 -93,15 -108,22 -116,32 -125,42 -126,53 -145,60 -165,57')
 g.setTransform(1,0,0,1,0,0)
 let b=document.createElement('canvas');b.width=c.width;b.height=c.height
 let q=b.getContext('2d');q.filter='blur(5px)';q.drawImage(c,0,0)
 return q.getImageData(0,0,1440,720).data
}
let sharedWorldMask=null,planetNoise
// The 32 original seed sequences are overlapping windows of one sequence.
function noiseWindow(i){
 planetNoise??=Float32Array.from({length:65536+37*31},(_,j)=>rand(j)-.5)
 return planetNoise.subarray(37*i,37*i+65536)
}
function bakePlanet(i,n,yaw=0,tilt=.3){
 let sheet=document.createElement('canvas');sheet.width=sheet.height=n
 let g=sheet.getContext('2d'),im=g.createImageData(n,n),d=im.data,mask=i===0?(sharedWorldMask??=worldMask()):null
 let table=noiseWindow(i)
 function noise(a,b){
 let x=Math.floor(a),y=Math.floor(b),u=a-x,v=b-y
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 let k=x+y*233
 return (table[k&65535]*(1-u)+table[k+1&65535]*u)*(1-v)+(table[k+233&65535]*(1-u)+table[k+234&65535]*u)*v
 }
 function fb(a,b){
 let sum=0,w=.65
 for(let j=0;j<6;j++){sum+=noise(a,b)*w;let q=a*1.66+b*1.27+7;b=b*1.66-a*1.27;a=q;w*=.58}
 return sum
 }
 let palette=[[36,97,127],[61,138,162],[185,90,55],[124,103,173],[139,153,99],[198,138,70],[57,107,186],[79,118,125]][i%8]
 for(let j=0;j<n;j++)for(let k=0;k<n;k++){
 let x=(2*k+1-n)/n,y=(2*j+1-n)/n,z2=1-x*x-y*y
 if(z2<=0)continue
 let z=Math.sqrt(z2),L=-.706*x-.528*y+.47*z,sun=Math.sqrt(Math.max(0,L)),rim=(1-z)**3
 let lon=Math.atan2(x,cos(tilt)*z+sin(tilt)*y)+yaw,lat=Math.asin(clamp(sin(tilt)*z-cos(tilt)*y,-1,1));lon=((lon+Math.PI)%tau+tau)%tau-Math.PI
 let a=lon*8+35,b=lat*8+47
 let m=fb(a,b),v=fb(a*3,b*3),grain=table[(j*n+k)&65535]
 let h=mask?mask[4*(clamp(Math.floor(720+4*(lon*57.296+9+3.7*m+v*2)),0,1439)+1440*clamp(Math.floor(360-4*(lat*57.296+m*2+v*1.5)),0,719))+3]/255-.51+.44*v:m-.045
 let arid=Math.exp(-(((Math.abs(lat)-.41)*5)**2)),ice=clamp((Math.abs(lat)+.12*m-1.15)*8,0,1)
 let cx=a+1.54*m+.47*v,cy=b+1.4*noise(a*.4,b*.4)+.66*m
 let swirl=Math.exp(-(((a-31)**2+(b-50)**2)*.37))*3
 let clouds=fb(cx*1.4+swirl*(b-50),cy*2.5-swirl*(a-31))
 let cloud=clamp((clouds+.1*v-.064)*3.1,0,.98)
 let glare=Math.pow(Math.max(0,-.411*x-.308*y+.858*z),47)
 let shelf=Math.exp(-Math.abs(h)*8),texture=1+m*.38+v*.34+.09*grain
 let bright=clamp((v+.22*m-.23)*3,0,1)
 let light=.065+.98*sun,atmos=rim*(.3+sun)
 for(let c=0;c<3;c++){
 let ground
 if(i===0){
 ground=h<0?([8,48,89][c]+shelf*[22,101,89][c])*texture+glare*[165,166,146][c]*(1.1+v):
 ([48,95,57][c]+arid*[142,61,38][c]+bright*[61,42,41][c])*texture
 }else{
 ground=palette[c]*(.84+.58*m+.4*v+.19*sin(b*1.8+3*m)+.12*grain)+(h>0?37:0)
 }
 ground=ground*(1-ice)+ice*232
 let haze=[26,80,134][c]*(1-z)**1.62
 let value=(ground*(1-cloud)+cloud*(221+30*v)+haze)*light+atmos*[53,124,188][c]+[2,5,15][c]
 if(h>0&&L<.05&&grain>.432&&v>.135&&i===0)value+=[210,129,46][c]*(1-cloud)
 d[(j*n+k)*4+c]=value
 }
 d[(j*n+k)*4+3]=clamp(z2*n*.35,0,1)*255
 }
 g.putImageData(im,0,0);return sheet
}
function globe(g,x,y,r,i,detail,rotation){
 let moving=rotation&&typeof rotateDrag!=='undefined'&&rotateDrag?.wide,n=detail?(moving?128:r<90?192:448):r<16?32:64;
 let yaw=rotation?Math.round(rotation.yaw/(moving?.13:.025))*(moving?.13:.025):0,tilt=rotation?Math.round(rotation.tilt/(moving?.13:.025))*(moving?.13:.025):.3;
 let key=i+'-'+n+(rotation?':'+yaw.toFixed(2)+':'+tilt.toFixed(2):'')
 if(!planetCache.has(key)){
 if(rotation){for(let id of planetCache.keys())if(id.startsWith(i+'-')&&id.includes(':'))planetCache.delete(id)}
 if(planetCache.size>=40)planetCache.delete(planetCache.keys().next().value);
 planetCache.set(key,bakePlanet(i,n,yaw,tilt))
 }
 g.save();g.translate(x,y)
 if(detail){
 let halo=g.createRadialGradient(0,0,r*.98,0,0,r*1.23)
 halo.addColorStop(0,'#96e9ffd9');halo.addColorStop(.12,'#47acfe63');halo.addColorStop(.45,'#389ffd20');halo.addColorStop(1,'#197cee00')
 disk(g,0,0,r*1.23,halo)
 }
 g.rotate(rotation?.roll??-.19)
 g.drawImage(planetCache.get(key),-r,-r,2*r,2*r)
 g.restore()
}
