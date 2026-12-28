"""Build from repository root with numpy, scipy, pillow and scikit-image.
Landmarks in standing profile atlas pixels, depth positive toward viewer."""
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
step=float(sys.argv[1]) if len(sys.argv)>1 else 1.65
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
bulge(930,99,0,14,12,10,4)
for s in [-1,1]:
 bulge(929,108,s*8,13,10,11)
 bulge(926,89,s*15,10,9,10,2)
 loft([(22,890,s*36,1,1),(31,889,s*34,5,5),(50,888,s*28,11,14),(67,886,s*25,16,19),(80,886,s*23,14,15)],3)
 loft([(154,851,s*23,12,9),(187,853,s*26,23,19),(222,850,s*25,20,16),(242,850,s*24,16,13),(272,855,s*24,12,10),(294,859,s*24,10,10),(308,863,s*24,9,8)],9)
 loft([(151,731,s*21,10,9),(188,733,s*22,30,22),(215,735,s*24,30,21),(237,735,s*24,24,18),(255,719,s*24,19,14),(270,708,s*24,13,11),(292,709,s*24,10,10),(305,713,s*24,9,9)],10)
 for x in [712,862]:
  bulge(x,303,24*s,13,10,12)
  for i in [-1,0,1]:bulge(x+11-2*abs(i),305,24*s+7.6*i,8,8,4.7,1.2)
# curled plume as continuous bent loft, separate from back above root
tail=np.array([[716,164,13],[690,164,20],[668,150,29],[663,121,36],[670,94,40],[697,74,39],[722,69,31],[745,76,16],[756,92,1]])
for a,b in zip(tail,tail[1:]):
 for x,y,r in np.linspace(a,b,7):bulge(x,y,0,r,r,r*.88,1.5)
v,f,n,_=marching_cubes(D,0,spacing=(step,)*3)
v+= [600,-5,-79]
del D
# normals from skimage point inward for a negative interior
n=-n
x,y,z=v.T
a=abs(z)
q=np.minimum(y,310)
coat=paint(np.clip(x,632,939),q)
# Wrap stripes through the underside and wrap socks around each leg.
for front,c in [(False,710),(True,859)]:
 mask=(x>788)==front
 center=np.interp(y,[215,245,270,295,306],[852,850,855,859,866] if front else [735,731,709,710,717])
 leg=paint(center+(x-center)*.72,np.minimum(309,y))
 leg=mix(leg,np.array([246,226,208]),smooth((y-276)/22)*.50)
 coat=mix(coat,leg,mask*smooth((y-214)/28))
face=smooth((x-898)/20)*smooth((127-y)/12)
ear=smooth((72-y)/14)*smooth((x-882)/10)*(x>820)
fy=82+(y-89)*1.16
fx=175+z*1.30
portrait=paint(fx,np.maximum(fy,13))
eyeR=((a-15)/9.4)**2+((y-89+.17*(a-15))/7.5)**2
portrait=mix(portrait,paint(fx,fy+12),smooth((1.5-eyeR)*2))
coat=mix(coat,portrait,np.maximum(face,ear))
# replace second painted profile eye on temples
temple=smooth((x-881)/14)*smooth((109-y)/8)*smooth((y-66)/8)*(1-face)
coat=mix(coat,paint(175+np.sign(z)*(44+(x-900)*.36),fy),temple)
# Clear reference scarf before fitting dimensional collar
ruff=smooth((x-815)/34)*smooth((y-105)/20)*smooth((194-y)/28)
base=paint(175+np.clip(z*1.36,-56,56),186+abs(y-128)*.83)
coat=mix(coat,base,ruff)
# scarf and chest
bib=smooth((x-869)/24)*smooth((y-115)/19)*smooth((236-y)/42)
coat=mix(coat,paint(175+z*1.2,191+abs(y-171)*.76),bib)
band=y-143-.53*(x-866)
neck=smooth((x-812)/28)*smooth((y-107)/10)
coat=mix(coat,np.array([99,39,43])+np.sin(band[:,None]*.6)*12,neck*smooth((12-abs(band))/3))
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
# Tapered locks, direction following the cheek, mane and plume.
mask=(face<.1)&(y<252)&(ear<.3)&((abs(band)>17)|(x<815))
ix=rng.permutation(np.where(mask)[0])
for level,idx in enumerate(np.array_split(ix,3)):
 N=n[idx];V=v[idx];T=tw[idx,None]
 tangent=np.stack([-(y[idx]-95),x[idx]-697,np.zeros(len(idx))],1)/40
 G=np.array([-.5,1,0])+rng.normal(0,.19,N.shape)
 cheek=smooth((x[idx]-840)/32)*smooth((y[idx]-65)/20)*smooth((135-y[idx])/24)
 G[:,2]+=np.sign(z[idx])*(.25+cheek*1.8)
 G=G*(1-T)+tangent*T
 def unit(A):return A/np.maximum(.0001,np.linalg.norm(A,axis=1,keepdims=True))
 A=unit(G-N*(G*N).sum(1,keepdims=True))
 B=unit(np.cross(A,N))
 length=rng.uniform(4,14,(len(idx),1))*(1+.6*T)
 base=V-.8*N
 tip=base+length*(A+(.36+cheek[:,None]*.57)*N)
 edge=B*rng.uniform(.32,1.44,(len(idx),1))
 pts=np.stack([base-edge,base+edge,tip],1)
 color=coat[idx]*rng.uniform(.82,1.16,(len(idx),1))
 part('Silk'+str(level),pts.reshape(-1,3),np.arange(pts.size//3).reshape(-1,3)[:,::-1],N.repeat(3,0),color.repeat(3,0),ids[idx].repeat(3,0),wt[idx].repeat(3,0))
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
 zz=15+8.4*a1
 yy=89-1.4*a1+6.1*a2*np.sqrt(1-a1**2)
 xx=938.7-2*a1-3*(a1*a1+a2*a2*(1-a1*a1))
 iris=paint(175+sign*zz.flatten()*1.3,82+(yy.flatten()-89)*1.16)
 iris=(iris-116)*1.23+116
 iris=mix(iris,np.array([35,19,16]),smooth((abs(a2.flatten())-.8)*6))
 patch('Amber',(xx,yy,sign*zz),iris,eye)
jewel('Nose',943,100,0,1.35,1.6,3.35,[162,83,76],head)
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
