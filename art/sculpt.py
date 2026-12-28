"""Build the rigged illustrated Yuzu from repository root with NumPy, SciPy, Pillow and scikit-image.
The original anime atlas guides its warm ginger, cream and deep-amber palette.
Landmarks are in standing profile pixels; all four legs, eyes, and tail remain rigged."""
import numpy as np, json,struct,sys
from PIL import Image
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates
from pathlib import Path
rng=np.random.default_rng(778)
atlas=np.asarray(Image.open('art/tabby.webp'))[:,:,:3].astype(float)
def paint(x,y):
 return np.stack([map_coordinates(a,[y,x],order=1) for a in atlas.transpose(2,0,1)],1)
def smooth(x):
 x=np.clip(x,0,1)
 return x*x*(3-2*x)
def mix(a,b,w):return a+(b-a)*w[:,None]
step=float(sys.argv[1]) if len(sys.argv)>1 else 2.15
X,Y,Z=np.ogrid[600:975:step,-5:330:step,-79:80:step]
D=np.full((len(X),Y.size,Z.size),100,dtype='f')
def union(d,k=5):
 global D
 D=np.minimum(D,d)-np.maximum(0,k-abs(D-d))**2/(4*k)
def loft(rows,k=6,side=False):
 # Stations give centerline, two offsets and elliptical cross-section.
 a,b,c=(X,Y,Z) if side else (Y,X,Z)
 v=PchipInterpolator(np.array(rows)[:,0],np.array(rows)[:,1:])(np.clip(a,rows[0][0],rows[-1][0]))
 u,w,r,t=v.transpose(3,0,1,2)
 d=(np.sqrt(((b-u)/r)**2+((c-w)/t)**2)-1)*np.minimum(r,t)
 union(np.maximum(d,np.maximum(rows[0][0]-a,a-rows[-1][0])),k)
def bulge(x,y,z,a,b,c,k=4):
 union((np.sqrt(((X-x)/a)**2+((Y-y)/b)**2+((Z-z)/c)**2)-1)*min(a,b,c),k)
loft([(693,180,0,2,2),(704,178,0,31,29),(728,181,0,45,40),(756,180,0,46,41),(790,181,0,46,38),(823,186,0,49,39),(852,187,0,52,45),(872,180,0,45,39),(892,177,0,28,25),(900,176,0,2,2)],10,True)
loft([(80,893,0,18,17),(110,887,0,33,34),(141,879,0,38,39),(167,870,0,37,40),(205,853,0,26,30)],12)
loft([(50,895,0,3,6),(56,895,0,22,25),(68,895,0,33,39),(84,896,0,38,44),(100,897,0,39,47),(111,897,0,35,43),(122,900,0,22,26),(128,909,0,6,9)],5)
bulge(930,99,0,11,10,12,5)
for s in [-1,1]:
 bulge(926,108,s*11,14,12,14,5)
 bulge(924,93,s*18,14,12,14,4)
 loft([(22,890,s*36,1,1),(31,889,s*34,5,5),(50,888,s*28,11,14),(67,886,s*25,16,19),(80,886,s*23,14,15)],3)
 loft([(154,851,s*23,12,9),(187,853,s*26,23,19),(222,850,s*25,20,16),(242,850,s*24,16,13),(272,855,s*24,12,10),(294,859,s*24,10,10),(308,863,s*24,9,8)],9)
 loft([(151,731,s*21,10,9),(188,733,s*22,30,22),(215,735,s*24,30,21),(237,735,s*24,24,18),(255,719,s*24,19,14),(270,708,s*24,13,11),(292,709,s*24,10,10),(305,713,s*24,9,9)],10)
 for x in [712,862]:
  bulge(x,303,24*s,13,10,12)
  for i in [-1,0,1]:bulge(x+11-2*abs(i),305,24*s+7.6*i,8,8,4.7,1.2)
# curled plume as continuous bent loft, separate from back above root
tail=np.array([[716,164,12],[690,164,13],[668,150,15],[658,124,16],[660,96,16],[678,71,15],[705,61,13],[727,64,10],[740,81,2]])
for a,b in zip(tail,tail[1:]):
 for x,y,r in np.linspace(a,b,11):bulge(x,y,0,r,r,r*.88,2.0)
v,f,n,_=marching_cubes(D,0,spacing=(step,)*3)
v+= [600,-5,-79]
del D
# normals from skimage point inward for a negative interior
n=-n
x,y,z=v.T
a=abs(z)
# Clean, warm hand-illustrated pigment, not projected photographs. Broad tapered
# markings and cream socks remain legible at the game's overhead scale.
ginger=np.array([223.,149.,93.]); light=np.array([250.,220.,171.]); stripe=np.array([161.,86.,54.])
coat=np.broadcast_to(ginger,(len(x),3)).copy()
# Bright back, warm sides and a cream underside that wraps in 3D.
warm=smooth((y-125)/85)*.13
coat=mix(coat,np.array([194.,117.,75.]),warm)
bodyband=(.5+.5*np.cos((x-700+13*np.sin((y-135)/37)+7*np.cos(z/20))*np.pi/23))
bandMask=smooth((bodyband-.58)/.23)*smooth((x-685)/28)*smooth((887-x)/36)*smooth((222-y)/15)
coat=mix(coat,stripe,bandMask*.83)
# Chest bib, chin, belly and ankle socks with a gently irregular boundary.
belly=smooth((y-194+5*np.cos(x/14))/24)*smooth((y-165)/48)
bib=smooth((x-843)/29)*smooth((y-110)/16)*smooth((240-y)/40)
muzzle=smooth((x-912)/16)*smooth((y-94)/10)*smooth((145-y)/22)
cream=np.maximum.reduce([belly*.78,bib,muzzle])
coat=mix(coat,light,cream)
legs=smooth((y-220)/25)
legstripe=smooth((.5+.5*np.cos((y+3*np.sin(x/12))*np.pi/17)-.60)/.20)*legs*smooth((283-y)/12)
coat=mix(coat,stripe,legstripe*.74)
coat=mix(coat,light,smooth((y-278+5*np.sin(x/12))/11))
# Distinct forehead M and temple stripes; keep the actual cheeks pale and clean.
face=smooth((x-888)/20)*smooth((137-y)/19)
foreheadMask=smooth((97-y)/13)*face
foreMark=smooth((.50+.50*np.cos((z+4*np.sin(y/6))*np.pi/12)-.64)/.22)
coat=mix(coat,stripe,foreheadMask*foreMark*.94)
cheek=smooth((x-901)/19)*smooth((y-93)/15)*smooth((131-y)/12)
coat=mix(coat,light,cheek)
ear=smooth((72-y)/14)*smooth((x-872)/12)
earPink=ear*smooth((x-889)/8)*smooth((69-y)/8)
coat=mix(coat,np.array([217.,137.,129.]),earPink*.75)
# Deliberate dark ginger tail rings and pale tip follow the curled centreline.
dTail=((v[:,None,:2]-tail[None,:,:2])**2).sum(2)
nt=np.argmin(dTail,axis=1)
tailMask=smooth((727-x)/25)*smooth((151-y)/24)
rings=smooth((.5+.5*np.cos(nt*np.pi*.78+(y%21)*.035)-.45)/.28)
coat=mix(coat,stripe,tailMask*rings*.78)
coat=mix(coat,light,tailMask*smooth((nt-6)/2))
# Narrow burgundy scarf below the muzzle. Ribbon and bell are separate rigged parts.
band=y-143-.53*(x-866)
neck=smooth((x-812)/28)*smooth((y-107)/10)
coat=mix(coat,np.array([115.,44.,58.]),neck*smooth((12-abs(band))/3))
# localized skeletal influences
bones=[];nodes=[];weights=[]
def bone(name,pos,parent=None,w=0):
 i=len(bones); p=np.array(pos,float)
 node=dict(name=name,translation=((p-(bones[parent] if parent!=None else [790,314,0]))*[1,-1,1]/314).tolist())
 if parent!=None:nodes[parent].setdefault('children',[]).append(i)
 bones.append(p);nodes.append(node);weights.append(np.broadcast_to(w,len(x)))
 return i
root=bone('Pelvis',[730,183,0],w=smooth((794-x)/53))
mid=bone('Lumbar',[780,180,0],root,smooth((x-741)/53)*smooth((846-x)/52))
ch=bone('Chest',[837,182,0],mid,smooth((x-794)/52))
def takeover(amount):
 for j in range(len(weights)):weights[j]=weights[j]*(1-amount)
neckw=smooth((x-802)/52)*smooth((193-y)/50)
takeover(neckw)
h=smooth((150-y)/32)
neckid=bone('Neck',[855,171,0],ch,neckw*(1-h))
head=bone('Head',[890,114,0],neckid,neckw*h)
jaw=smooth((y-108)/12)*smooth((x-917)/15)*smooth((132-y)/10)
takeover(jaw);bone('Jaw',[917,111,0],head,jaw)
for s,L in [(1,'L'),(-1,'R')]:
 m=smooth((70-y)/16)*(x>835)*(s*z>0)
 takeover(m);bone('Ear'+L,[888,64,s*26],head,m)
 for fore in [True,False]:
  m=smooth((y-180)/55)*smooth((s*z-1)/12)*smooth(((x-797) if fore else (783-x))/20)
  takeover(m)
  j=smooth((y-219)/25);k=smooth((y-258)/19);t=smooth((y-289)/14)
  p=ch if fore else root
  for label,(u,b),wt in zip(['Arm','Shin','Hock','Paw'],[(854,184),(848,232),(854,267),(859,297)] if fore else [(727,182),(744,231),(707,270),(710,297)],[1-j,j-k,k-t,t]):
   p=bone(('F' if fore else 'B')+L+label,[u,b,24*s],p,m*wt)
tw=np.maximum(smooth((727-x)/35),smooth((132-y)/25)*(x<790))
takeover(tw)
d=((v[:,None,:2]-tail[None,:,:2])**2).sum(2)
w=np.exp(-d/1000);w/=w.sum(1,keepdims=True)
p=root
for i,(u,b,r) in enumerate(tail):p=bone('Fan'+str(i),[u,b,0],p,tw*w[:,i])
weights=np.array(weights).T
ids=np.argsort(-weights,axis=1)[:,:4]
wt=np.take_along_axis(weights,ids,1);wt/=wt.sum(1,keepdims=True)
print(len(v),len(f),len(nodes),flush=True)
# Skin secondary geometry to the same bones as its roots.
parts=[]
def part(name,pts,tri,norm,col,joints,blend):
 parts.append((name,np.array(pts),np.array(tri),np.array(norm),np.broadcast_to(col,(len(pts),3)),np.broadcast_to(joints,(len(pts),4)),np.broadcast_to(blend,(len(pts),4))))
part('Tabby',v,f[:,::-1],n,coat,ids,wt)
# No strand-card geometry: the continuous sculpt is deliberately smooth like
# painted cel animation. The existing articulated skeleton is preserved.
def unit(A):return A/np.maximum(.0001,np.linalg.norm(A,axis=1,keepdims=True))
def patch(name,xyz,col,bone):
 p=np.stack(np.broadcast_arrays(*xyz),-1)
 u,w=p.shape[:2]
 grid=np.arange(u*w).reshape(u,w)[:-1,:-1].flatten()
 tri=np.vstack([np.stack([grid,grid+w,grid+1],1),np.stack([grid+1,grid+w,grid+w+1],1)])
 normal=unit(np.cross(*np.gradient(p,axis=(0,1))).reshape(-1,3))
 part(name,p.reshape(-1,3),tri,normal,np.asarray(col).reshape(-1,3),[bone,0,0,0],[1,0,0,0])
l,r=np.mgrid[0:np.pi:26j,0:np.pi*2:44j]
def jewel(name,u,b,d,rx,ry,rz,col,j):
 patch(name,(u+rx*np.cos(r)*np.sin(l),b-ry*np.cos(l),d+rz*np.sin(r)*np.sin(l)),col,j)
weights=[]
bell=bone('Bell',[910,170,0],neckid)
jewel('Gold',912,180,0,10,11,10,np.where((abs(l-1.6)<.13)[:,:,None],[255,221,128],[213,138,35]),bell)
jewel('Keyhole',921.6,181,0,1,2.6,2.6,[48,25,21],bell)
jewel('Knot',906,165,0,9,8,10,[126,48,49],neckid)
t,s=np.mgrid[0:1:24j,-1:1:11j]
for sign in [-1,1]:
 patch('Ribbon',(907+6*np.sin(t*3)+2*np.cos(s*4),166+46*t-8*abs(s)*t,sign*(6+13*t+8*s)),np.stack([111+22*np.cos(4*s),39+8*np.cos(4*s),46+8*np.cos(4*s)],2),neckid)
 for i in range(6):
  patch('Whiskers',(939-16*t*t-i*.5,105+i*1.65+(i-3)*3*t+9*t*t+s*.21*(1-t),sign*(11+t*(46+i*3))),[235,214,196],head)
 # Painted almond eyes with a convex corneal surface and independent blink pivots.
 eye=bone('Eye'+('L' if sign>0 else 'R'),[934,89,15*sign],head)
 a1,a2=np.mgrid[-1:1:42j,-1:1:29j]
 zz=16+10.7*a1
 yy=88-.3*a1+9.0*a2*np.sqrt(1-a1**2)
 xx=941.6-3.2*a1-2.1*(a1*a1+a2*a2*(1-a1*a1))
 # Golden iris, wide almost-round pupil and two painted catchlights.
 u=a1.flatten();q=a2.flatten();rr=np.sqrt(u*u+q*q)
 iris=np.broadcast_to([230.,164.,56.],(len(u),3)).copy()
 iris=mix(iris,np.array([170.,99.,31.]),smooth((rr-.63)/.30)*.82)
 iris=mix(iris,np.array([30.,21.,25.]),1-smooth((np.sqrt((u/.58)**2+(q/.70)**2)-.91)/.10))
 iris=mix(iris,np.array([69.,39.,29.]),smooth((rr-.84)/.13))
 shine=1-smooth((np.sqrt(((u+.26)/.20)**2+((q+.32)/.22)**2)-.80)/.20)
 small=1-smooth((np.sqrt(((u-.28)/.09)**2+((q-.29)/.13)**2)-.75)/.25)
 iris=mix(iris,np.array([255.,248.,225.]),np.maximum(shine,small*.86))
 patch('Amber',(xx,yy,sign*zz),iris,eye)
jewel('Nose',942,100,0,1.5,1.8,3.6,[126,64,65],head)
for sign in [-1,1]:
 # Subtle, curved line from nose to cheek; stays attached to the head bone.
 patch('Mouth',(942.7-5*t+0*s,104+4.8*np.sin(t*np.pi)+.42*s,sign*9.0*t),[108,59,53],head)
# Anime silhouette: slightly oversized round cheeks and head with a
# shorter muzzle, while all facial accessories and bones deform together.
def stylize(P):
 P=np.array(P,dtype=float,copy=True); xx,yy,zz=P.T
 mask=smooth((xx-854)/33)*smooth((168-yy)/45)
 P[:,0]=xx+(xx-889)*.055*mask
 P[:,1]=yy+(yy-105)*.075*mask+8*mask+4*smooth((63-yy)/37)*mask
 P[:,2]=zz*(1+.17*mask)
 return P
oldBones=np.array(bones)
bones=list(stylize(oldBones))
parents={}
for parent,node in enumerate(nodes):
 for child in node.get('children',[]):parents[child]=parent
for i,node in enumerate(nodes):
 node['translation']=((bones[i]-(bones[parents[i]] if i in parents else [790,314,0]))*[1,-1,1]/314).tolist()
newParts=[]
for name,p,tri,norm,col,j,b in parts:
 p=stylize(p)
 # Cross-product aggregate produces smooth normals after the deformation;
 # keep the pre-existing orientation for small props and two-sided patches.
 accN=np.zeros_like(p)
 vectors=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]])
 for i in range(3):np.add.at(accN,tri[:,i],vectors)
 nn=unit(accN)
 if np.sum(nn*norm)<0:nn=-nn
 zero=np.linalg.norm(accN,axis=1)<1e-8;nn[zero]=norm[zero]
 newParts.append((name,p,tri,nn,col,j,b))
# Batch identical material names (especially twelve whisker patches) into
# single drawables without losing per-vertex bone weights.
grouped={}
for part in newParts:grouped.setdefault(part[0],[]).append(part)
parts=[]
for name,group in grouped.items():
 points=[];triangles=[];normals=[];colors=[];jointIds=[];blends=[];offset=0
 for _,p,tri,norm,col,j,b in group:
  points.append(p);triangles.append(tri+offset);normals.append(norm);colors.append(col);jointIds.append(j);blends.append(b);offset+=len(p)
 parts.append((name,*[np.concatenate(a,axis=0) for a in [points,triangles,normals,colors,jointIds,blends]]))
# Standard glTF skin with authored inverse bind matrices.
buf=bytearray();views=[];acc=[]
def put(arr,dtype,typ=None):
 while len(buf)%4:buf.append(0)
 data=np.ascontiguousarray(arr,dtype)
 views.append(dict(buffer=0,byteOffset=len(buf),byteLength=data.nbytes))
 buf.extend(data.tobytes())
 item=dict(bufferView=len(views)-1,componentType={'f':5126,'B':5121,'I':5125}[dtype],count=len(data),type=typ or ('SCALAR' if data.ndim==1 else 'VEC'+str(data.shape[1])))
 if dtype=='f' and typ!='MAT4':item.update(min=data.min(0).tolist() if data.ndim>1 else [float(data.min())],max=data.max(0).tolist() if data.ndim>1 else [float(data.max())])
 acc.append(item);return len(acc)-1
bind=np.tile(np.eye(4),(len(bones),1,1))
bind[:,3,:3]=-(np.array(bones)-[790,314,0])*[1,-1,1]/314
skin=dict(joints=list(range(len(bones))),inverseBindMatrices=put(bind,'f','MAT4'),skeleton=0)
meshes=[];materials=[];roots=[0]
for name,p,tri,norm,col,j,b in parts:
 attr=dict(POSITION=put((p-[790,314,0])*[1,-1,1]/314,'f'),NORMAL=put(norm*[1,-1,1],'f'),COLOR_0=put(np.clip(col/255,0,1)**2.2,'f'),JOINTS_0=put(j,'B'),WEIGHTS_0=put(b,'f'),TEXCOORD_0=put(p[:,:2]/314,'f'))
 materials.append(dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(roughnessFactor={'Gold':.29,'Amber':.24,'Nose':.5}.get(name,.93),metallicFactor=.68 if name=='Gold' else 0)))
 meshes.append(dict(name=name,primitives=[dict(attributes=attr,indices=put(tri.flatten(),'I'),material=len(materials)-1)]))
 roots.append(len(nodes));nodes.append(dict(name=name,mesh=len(meshes)-1,skin=0))
anim=dict(name='Breath',samplers=[dict(input=put([0,1.65,3.3],'f'),output=put([[1,1,1],[1,1.018,1.032],[1,1,1]],'f'))],channels=[dict(sampler=0,target=dict(node=ch,path='scale'))])
doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=roots)],animations=[anim],skins=[skin],nodes=nodes,meshes=meshes,materials=materials,buffers=[dict(byteLength=len(buf))],bufferViews=views,accessors=acc)
js=json.dumps(doc,separators=(',',':')).encode()
js+=b' '*(-len(js)%4)
Path(sys.argv[2] if len(sys.argv)>2 else 'src/yuzu.glb').write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
