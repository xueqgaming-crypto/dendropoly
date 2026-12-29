"""Original, continuous Savannah/Bengal-inspired feline sculpt for Yuzu.

Generate from the repository root:
  PYTHONPATH=... python art/raja_anatomy.py .0060 /tmp/yuzu-new.glb
Uses an anatomical signed-distance sculpt, not the previous mesh or sprite.
All dimensions are in game units, +X forward, +Y up, +Z left.
Dependencies: NumPy, SciPy, scikit-image.
"""
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator, RegularGridInterpolator
from skimage.measure import marching_cubes
import json, struct, sys
step=float(sys.argv[1]) if len(sys.argv)>1 else .006
dest=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/yuzu-new.glb')
def sat(x):return np.clip(x,0,1)
def smooth(a,b,x):
 t=sat((x-a)/(b-a));return t*t*(3-2*t)
def unit(v):return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def blend(c,d,w):return c+(np.asarray(d)-c)*np.asarray(w)[...,None]
xs=np.arange(-1.10,.74,step,dtype=np.float32)
ys=np.arange(-.025,.91,step,dtype=np.float32)
zs=np.arange(-int(.24/step),int(.24/step)+1,dtype=np.float32)*step
X,Y,Z=np.ix_(xs,ys,zs)
D=np.full((len(xs),len(ys),len(zs)),10,np.float32)
def union(d,k=.013):
 global D
 h=np.maximum(k-np.abs(D-d),0)/k
 D=np.minimum(D,d)-h*h*k*.25
def ell(x,y,z,rx,ry,rz,k=.012,angle=0):
 a=(X-x)*np.cos(angle)+(Y-y)*np.sin(angle)
 b=-(X-x)*np.sin(angle)+(Y-y)*np.cos(angle)
 return union((np.sqrt((a/rx)**2+(b/ry)**2+((Z-z)/rz)**2)-1)*min(rx,ry,rz),k)
def loft(rows,axis='x',k=.015):
 a,b,c=(X,Y,Z) if axis=='x' else (Y,X,Z)
 r=np.asarray(rows)
 v=PchipInterpolator(r[:,0],r[:,1:])(np.clip(a,r[0,0],r[-1,0]))
 u,w,rb,rc=np.moveaxis(v,-1,0)
 d=(np.sqrt(((b-u)/rb)**2+((c-w)/rc)**2)-1)*np.minimum(rb,rc)
 union(np.maximum(d,np.maximum(r[0,0]-a,a-r[-1,0])),k)
def taper_segment(a,b,r0,r1,k=.008):
 a=np.array(a);b=np.array(b);v=b-a
 dx=X-a[0];dy=Y-a[1];dz=Z-a[2]
 t=sat((dx*v[0]+dy*v[1]+dz*v[2])/np.dot(v,v))
 union(np.sqrt((dx-t*v[0])**2+(dy-t*v[1])**2+(dz-t*v[2])**2)-(r0+(r1-r0)*t),k)
# Main rib cage and pelvis. The dorsal line stays level, the abdomen lifts
# toward the lumbar spine and the sternum is noticeably deep.
loft([(-.431,.445,0,.006,.012),(-.410,.442,0,.046,.067),
 (-.365,.443,0,.108,.090),(-.300,.443,0,.116,.099),
 (-.235,.465,0,.092,.081),(-.160,.474,0,.081,.067),
 (-.080,.471,0,.085,.064),(0,.456,0,.102,.081),
 (.10,.443,0,.127,.091),(.19,.439,0,.139,.093),
 (.252,.444,0,.134,.088),(.301,.458,0,.107,.070),
 (.342,.482,0,.063,.048),(.367,.496,0,.010,.015)],k=.021)
# Shorter, strong feline neck with a visible shoulder-to-poll transition.
ell(.307,.499,0,.105,.080,.077,.024,.83)
ell(.359,.546,0,.083,.067,.072,.019,.95)
ell(.391,.574,0,.073,.065,.069,.015,.95)
# Rounded adult cat skull, prominent infraorbital cheekbones, short
# broad muzzle and real jawline. Unlike a canine, no long narrow snout.
ell(.441,.626,0,.091,.083,.087,.018,.09)
ell(.480,.607,0,.077,.057,.076,.016,-.03)
ell(.524,.615,0,.050,.045,.051,.014,-.08)
ell(.554,.614,0,.028,.027,.035,.009,-.10)
ell(.534,.586,0,.035,.024,.041,.010,.05)
for s in (-1,1):
 ell(.528,.607,s*.030,.035,.028,.034,.011)
 ell(.477,.637,s*.061,.046,.042,.028,.013,-.06)
 # Broad Savannah ears with rounded tips and a genuinely cupped pinna.
 loft([(.682,.415,s*.049,.029,.041),(.709,.405,s*.061,.029,.046),
       (.743,.400,s*.074,.022,.035),(.773,.403,s*.083,.016,.024),
       (.798,.412,s*.087,.009,.013),(.807,.415,s*.088,.003,.004)],axis='y',k=.013)
 cut=(np.sqrt(((X-.435)/.032)**2+((Y-.738)/.052)**2+((Z-s*.074)/.027)**2)-1)*.025
 D=np.maximum(D,-cut)
 # Scapular muscle to the elbow, slender radius/ulna to wrist and toes.
 loft([(.012,.275,s*.081,.016,.024),(.045,.276,s*.081,.032,.027),
       (.077,.290,s*.082,.025,.022),(.110,.282,s*.082,.021,.020),
       (.168,.270,s*.078,.021,.020),(.235,.252,s*.077,.025,.022),
       (.290,.245,s*.074,.029,.026),(.346,.250,s*.073,.045,.037),
       (.409,.260,s*.068,.060,.048),(.462,.248,s*.046,.056,.049),
       (.505,.235,s*.035,.025,.026)],axis='y',k=.021)
 ell(.270,.397,s*.071,.057,.095,.040,.014,-.20)
 # Hindquarter gluteal/thigh mass, stifle pointing forward, hock back.
 loft([(.010,-.323,s*.081,.015,.025),(.045,-.329,s*.081,.031,.027),
       (.077,-.340,s*.082,.023,.020),(.125,-.355,s*.082,.023,.020),
       (.182,-.327,s*.077,.032,.027),(.237,-.291,s*.074,.039,.035),
       (.290,-.256,s*.075,.040,.037),(.342,-.280,s*.071,.065,.050),
       (.399,-.305,s*.059,.085,.059),(.460,-.320,s*.039,.075,.060),
       (.505,-.317,s*.030,.037,.035)],axis='y',k=.020)
 ell(-.313,.406,s*.065,.074,.094,.047,.015,.36)
 # Soft paw pads, with subtle separate toes tied into the continuous foot.
 for px in (.288,-.313):
  ell(px,.025,s*.081,.037,.025,.032,.010)
  for j in (-1,0,1):
   ell(px+.025-.007*abs(j),.020,s*.081+j*.017,.019,.017,.012,.004)
# Long, natural tapering tail. It is built in neutral extension and posed
# by a nine-segment skeletal chain, so no hooked geometry is baked in.
tail=np.array([[-.399,.486,0],[-.468,.499,0],[-.535,.515,0],[-.606,.537,0],
 [-.677,.553,0],[-.747,.557,0],[-.813,.554,0],[-.875,.548,0],[-.931,.542,0]])
radius=np.array([.037,.034,.031,.028,.025,.021,.018,.015,.007])
for i in range(8):taper_segment(tail[i],tail[i+1],radius[i],radius[i+1],.006)
# Reconstruct the single outer surface.
v,f,n,_=marching_cubes(D,0,spacing=(step,)*3,allow_degenerate=False,gradient_direction='ascent')
v+=np.array([xs[0],ys[0],zs[0]])
v=np.asarray(v,np.float32)
# Correct outward normals and winding robustly with the signed field.
sampler=RegularGridInterpolator((xs,ys,zs),D,bounds_error=False,fill_value=1)
n=unit(n)
if np.mean(sampler(v+n*.002)-sampler(v-n*.002))<0:n=-n
cross=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
if np.sum(cross*n[f].mean(1))<0:f=f[:,::-1]
x,y,z=v.T;a=np.abs(z)
# Raja-like short coat: golden tawny base, varied natural dark rosettes,
# dark back and tail bands, cream chin and ventral fur. All pigments wrap
# the entire geometry; the design has no photographic projection or seam.
warm=np.broadcast_to([202.,144.,77.],(len(v),3)).copy()
warm=blend(warm,[226,174,112],smooth(.28,.52,y)*.42)
warm=blend(warm,[157,111,57],smooth(.48,.57,y)*(1-smooth(.025,.095,a))*.60)
# Dense pigment mottling approximates the appearance of a short coat.
fine=(np.sin(x*1240+y*789+z*552)+np.cos(x*571-y*1100+a*808))*.5
warm=blend(warm,[251,205,144],.095*(.5+.5*fine))
under=1-smooth(.325,.405,y)
flank=smooth(-.415,-.36,x)*(1-smooth(.27,.35,x))*smooth(.26,.36,y)
warm=blend(warm,[237,218,175],(.77*under*(1-smooth(.075,.12,a)))*smooth(-.38,-.27,x)*(1-smooth(.29,.37,x)))
# Curving lanes of non-periodic oval spots, with irregular orientations.
# Jittered centers are generated once and mirrored as natural markings.
rng=np.random.default_rng(46)
pattern=np.zeros(len(v))
for row,cy in enumerate([.345,.402,.466,.524]):
 for i,cx in enumerate(np.linspace(-.36,.26,8)):
  u=cx+.025*(row%2)+rng.uniform(-.012,.012)
  w=cy+rng.uniform(-.012,.012)
  rx=rng.uniform(.017,.032);ry=rng.uniform(.012,.022)
  t=rng.uniform(-.7,.7)
  dx=(x-u)*np.cos(t)+(y-w)*np.sin(t)
  dy=-(x-u)*np.sin(t)+(y-w)*np.cos(t)
  q=np.hypot(dx/rx,dy/ry)*(1+.095*np.sin(np.arctan2(dy,dx)*3+i+row))
  rim=1-smooth(.76,1.08,q)
  center=smooth(.24,.48,q)
  pattern=np.maximum(pattern,rim*(.78+.22*center))
warm=blend(warm,[87,59,37],pattern*flank*smooth(.039,.081,a)*.92)
# Dark spine streak, shoulder and leg bars; a lighter chest/muzzle.
spine=smooth(.52,.57,y)*(1-smooth(.016,.035,a))*flank
warm=blend(warm,[104,70,40],spine*.85)
leg=(1-smooth(.29,.37,y))*smooth(.035,.075,a)
bars=smooth(.62,.88,.5+.5*np.cos((y+.015*np.sin(x*45))*2*np.pi/.115))
warm=blend(warm,[107,73,45],leg*bars*.65*smooth(.075,.13,y))
socks=(1-smooth(.043,.081,y))*smooth(.026,.05,a)
warm=blend(warm,[242,226,190],socks*.8)
throat=smooth(.24,.39,x)*(1-smooth(.08,.115,a))*(1-smooth(.555,.595,y))*smooth(.318,.365,y)
chin=smooth(.45,.54,x)*(1-smooth(.609,.643,y))
warm=blend(warm,[243,224,188],np.maximum(throat*.95,chin*.92))
# Face: slender tabby forehead marks and dark tear-lines, muted pale
# orbital rim, whisker follicles, and naturally pink-brown nose leather.
fx=x+.032
fy=y+.008
head=smooth(.37,.46,fx)*smooth(.578,.615,fy)
brow=head*smooth(.662,.70,fy)
fore=smooth(.63,.89,.5+.5*np.cos((a+.007*np.cos(fy*68))*2*np.pi/.041))
warm=blend(warm,[97,67,37],brow*fore*.83)
temple=head*smooth(.05,.065,a)*smooth(.603,.626,fy)*(1-smooth(.665,.69,fy))
warm=blend(warm,[100,66,40],temple*smooth(.63,.86,.5+.5*np.cos((fy+.036*np.cos(a*40))*2*np.pi/.044))*.77)
muzzle=smooth(.53,.58,fx)*(1-smooth(.63,.651,fy))
warm=blend(warm,[247,231,202],muzzle*.83)
nose=smooth(.603,.613,fx)*(1-smooth(.007+.010*smooth(.610,.625,fy),.015+.011*smooth(.610,.625,fy),a))*smooth(.605,.613,fy)*(1-smooth(.628,.637,fy))
warm=blend(warm,[114,73,65],nose)
lip=smooth(.600,.616,fx)*np.exp(-((fy-.592-.005*smooth(0,.035,a))/.0038)**2)*(1-smooth(.030,.048,a))
warm=blend(warm,[97,65,55],lip*.88)
for u,w in [( .585,.607),(.574,.613),(.583,.620),(.596,.613)]:
 pt=np.exp(-((fx-u)/.0027)**2-((fy-w)/.0027)**2)*smooth(.028,.043,a)
 warm=blend(warm,[101,66,48],pt*.8)
inner=smooth(.709,.737,fy)*smooth(.421,.440,fx)*smooth(.041,.052,a)*(1-smooth(.087,.112,a))
warm=blend(warm,[184,130,113],inner*.87)
# Tail rings, follows axial stations rather than global Y.
tailMask=(1-smooth(-.455,-.395,x))*smooth(.410,.465,y)
ring=smooth(.48,.76,.5+.5*np.cos((x+.005*np.sin(y*120))*2*np.pi/.093))
warm=blend(warm,[87,57,36],tailMask*ring*.88)
warm=blend(warm,[78,54,35],1-smooth(-.923,-.888,x))
# Rig fitted to the new sculpt. All joints have authored neutral transforms.
bones=[];nodes=[];W=[]
def joint(name,at,parent=None,w=0):
 i=len(bones);p=np.array(at,float)
 nodes.append(dict(name=name,translation=(p-(bones[parent] if parent is not None else 0)).tolist()))
 if parent is not None:nodes[parent].setdefault('children',[]).append(i)
 bones.append(p);W.append(np.broadcast_to(w,len(v)).copy());return i
def takeover(m):
 for i in range(len(W)):W[i]*=(1-m)
pel=joint('Pelvis',[-.301,.448,0],w=1-smooth(-.26,-.10,x))
lum=joint('Lumbar',[-.03,.465,0],pel,smooth(-.26,-.10,x)*(1-smooth(.06,.22,x)))
ch=joint('Chest',[.237,.455,0],lum,smooth(.06,.22,x))
neckMask=smooth(.250,.352,x)*smooth(.40,.51,y)
takeover(neckMask)
hd=smooth(.535,.590,y)*smooth(.32,.412,x)
neck=joint('Neck',[.310,.508,0],ch,neckMask*(1-hd))
head=joint('Head',[.427,.619,0],neck,neckMask*hd)
jawMask=smooth(.47,.52,x)*(1-smooth(.585,.606,y))*smooth(.552,.584,y)
takeover(jawMask);joint('Jaw',[.493,.597,0],head,jawMask)
# Keep the same 36 semantic joints, not the old geometry or landmarks.
for side,s in [('L',1),('R',-1)]:
 earMask=smooth(.694,.748,y)*smooth(.025,.052,s*z)
 takeover(earMask);joint('Ear'+side,[.408,.701,s*.060],head,earMask)
 for front in [True,False]:
  prefix=('F' if front else 'B')+side
  chain=[(.250,.431,s*.075),(.245,.290,s*.075),(.286,.108,s*.082),(.288,.031,s*.081)] if front else [(-.310,.443,s*.070),(-.256,.285,s*.075),(-.355,.129,s*.082),(-.322,.032,s*.081)]
  m=(1-smooth(.367,.458,y))*smooth(.006,.052,s*z)*(smooth(.02,.16,x) if front else 1-smooth(-.17,-.04,x))
  takeover(m)
  j=1-smooth(.259,.327,y)
  k=1-smooth(chain[2][1]-.032,chain[2][1]+.039,y)
  t=1-smooth(.038,.078,y)
  p=ch if front else pel
  for label,at,wt in zip(['Arm','Shin','Hock','Paw'],chain,[1-j,j-k,k-t,t]):
   p=joint(prefix+label,at,p,m*sat(wt))
tw=(1-smooth(-.449,-.403,x))*smooth(.395,.465,y)
takeover(tw)
ds=np.linalg.norm(v[:,None,:]-tail[None,:,:],axis=2)
ww=np.exp(-((ds-ds.min(1,keepdims=True))/.055)**2);ww/=ww.sum(1,keepdims=True)
p=pel
for i,at in enumerate(tail):p=joint('Fan'+str(i),at,p,tw*ww[:,i])
bodyCount=len(W)
weights=np.stack(W,1)
ids=np.argsort(-weights,axis=1)[:,:4]
wt=np.take_along_axis(weights,ids,axis=1);wt/=np.maximum(wt.sum(1,keepdims=True),1e-9)
parts=[]
def part(name,pts,tri,norm,col,joints,blend):
 p=np.asarray(pts,np.float32)
 parts.append((name,p,np.asarray(tri,np.uint32),np.asarray(norm,np.float32),np.broadcast_to(col,(len(p),3)),np.broadcast_to(joints,(len(p),4)),np.broadcast_to(blend,(len(p),4))))
part('Tabby',v,f,n,warm,ids,wt)
# An invisible legacy socket keeps the game API compatible.
joint('Bell',[.390,.478,0],neck)
# Convex eye surface fitted by ray sampling the new cranium (never floating
# through a cheek). Almond outline and golden olive irises, dark eyelid rim.
for side,s in [('R',-1),('L',1)]:
 direction=unit(np.array([.84,.045,.54*s]))
 horizontal=unit(np.array([-.54,0,.84*s]))
 vertical=unit(np.cross(direction,horizontal))*s*-1
 if vertical[1]<0:vertical=-vertical
 center=np.array([.487,.649,.051*s])
 def surface(u,w):
  base=center+horizontal*u+vertical*w
  lo=-.03;hi=.13
  for _ in range(19):
   mid=(lo+hi)/2
   if float(sampler((base+direction*mid)[None,:])[0])<0:lo=mid
   else:hi=mid
  return base+direction*(lo+hi)/2
 eyeCenter=surface(0,0)
 eid=joint('Eye'+side,eyeCenter,head)
 pts=[eyeCenter+direction*.006];col=[];tr=[]
 rings=16;segments=56
 uv=[(0.,0.)]
 for i in range(1,rings+1):
  rr=i/rings
  for j in range(segments):
   th=j*2*np.pi/segments
   u=rr*np.cos(th);w=rr*np.sin(th)
   pt=surface(u*.032,w*.0205*(1-.24*abs(u)))+direction*(.0017+.0045*(1-rr*rr))
   pts.append(pt);uv.append((u,w))
 for j in range(segments):tr.append([0,1+j,1+(j+1)%segments])
 for i in range(1,rings):
  base=1+(i-1)*segments;outer=base+segments
  for j in range(segments):
   k=(j+1)%segments
   tr.extend([[base+j,outer+j,outer+k],[base+j,outer+k,base+k]])
 uv=np.asarray(uv);u,w=uv.T;r=np.hypot(u,w)
 iris=np.broadcast_to([165.,165.,81.],(len(u),3)).copy()
 iris=blend(iris,[213,173,82],smooth(.03,.80,r)*.66)
 iris=blend(iris,[65,78,44],smooth(.65,.90,r)*.7)
 # Fine iris radial fibres and a medium-wide pupil.
 fibres=.5+.5*np.sin(np.arctan2(w,u)*53+3*np.cos(r*22))
 iris=blend(iris,[244,193,90],fibres*.13*smooth(.35,.55,r)*(1-smooth(.70,.94,r)))
 pupil=np.hypot((u+.025)/.46,(w-.015)/.76)
 iris=blend(iris,[25,24,20],1-smooth(.88,1.07,pupil))
 iris=blend(iris,[58,40,31],smooth(.84,1,r))
 shine=1-smooth(.72,1,np.hypot((u+.24)/.16,(w-.39)/.21))
 iris=blend(iris,[255,249,228],shine)
 part('Amber',pts,tr,np.broadcast_to(direction,(len(pts),3)),iris,[eid,0,0,0],[1,0,0,0])
# Real tapered whisker tubes, not flat cards. Four per side, tiny on the game.
for s in [-1,1]:
 for j in range(4):
  pts=[];ns=[];tri=[];rows=18;sides=6
  path=[]
  for t in np.linspace(0,1,rows):
   path.append([.547-.057*t*t-.008*j,.597+.004*j+(j-1.5)*.017*t-.016*t*t,s*(.038+.123*t)])
  path=np.asarray(path)
  for i in range(rows):
   t=i/(rows-1);tg=unit(path[min(i+1,rows-1)]-path[max(i-1,0)])
   u=unit(np.cross([0,1,0],tg));w=unit(np.cross(tg,u));rad=.0012*(1-t)+.00014
   for k in range(sides):
    d=u*np.cos(k*2*np.pi/sides)+w*np.sin(k*2*np.pi/sides)
    pts.append(path[i]+d*rad);ns.append(d)
    if i<rows-1:
     a0=i*sides+k;b=i*sides+(k+1)%sides
     tri.extend([[a0,b,b+sides],[a0,b+sides,a0+sides]])
  for k in range(1,sides-1):tri.extend([[0,k+1,k],[(rows-1)*sides,(rows-1)*sides+k,(rows-1)*sides+k+1]])
  part('Whiskers',pts,tri,ns,[230,215,191],[head,0,0,0],[1,0,0,0])
# Combine identical materials into three low-overhead skinned drawables.
grouped={}
for item in parts:grouped.setdefault(item[0],[]).append(item)
parts=[]
for name,group in grouped.items():
 arrays=[[] for _ in range(6)];offset=0
 for _,p,f,n,c,j,w in group:
  for a,b in zip(arrays,[p,f+offset,n,c,j,w]):a.append(b)
  offset+=len(p)
 parts.append((name,*[np.concatenate(a,axis=0) for a in arrays]))
# Standard glTF 2.0, genuine bind/inverse-bind matrices, vertex pigments and
# normalized four-joint skinning. Colors and weights are quantized to reduce
# transfers; precise positions and normals are maintained for deformation.
buf=bytearray();views=[];acc=[]
def put(arr,dtype,typ=None,normalized=False):
 while len(buf)%4:buf.append(0)
 data=np.ascontiguousarray(arr,dtype)
 views.append(dict(buffer=0,byteOffset=len(buf),byteLength=data.nbytes))
 buf.extend(data.tobytes())
 item=dict(bufferView=len(views)-1,componentType={'f':5126,'B':5121,'H':5123,'I':5125}[dtype],count=len(data),type=typ or ('SCALAR' if data.ndim==1 else 'VEC'+str(data.shape[1])))
 if normalized:item['normalized']=True
 if dtype=='f' and typ!='MAT4':item.update(min=data.min(0).tolist() if data.ndim>1 else [float(data.min())],max=data.max(0).tolist() if data.ndim>1 else [float(data.max())])
 acc.append(item);return len(acc)-1
assert len(bones)==36,len(bones)
bind=np.tile(np.eye(4),(len(bones),1,1));bind[:,3,:3]=-np.asarray(bones)
skin=dict(joints=list(range(len(bones))),inverseBindMatrices=put(bind,'f','MAT4'),skeleton=0)
meshes=[];materials=[];roots=[0]
for name,p,tri,norm,col,j,b in parts:
 attr=dict(POSITION=put(p,'f'),NORMAL=put(norm,'f'),COLOR_0=put(np.round(sat(col/255)**2.2*255),'B',normalized=True),JOINTS_0=put(j,'B'),WEIGHTS_0=put(b,'f'),TEXCOORD_0=put(sat((p[:,:2]+[1.1,.025])/[1.84,.94]),'f'))
 materials.append(dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(roughnessFactor=.28 if name=='Amber' else .81,metallicFactor=0)))
 meshes.append(dict(name=name,primitives=[dict(attributes=attr,indices=put(tri.flatten(),'H' if len(p)<65536 else 'I'),material=len(materials)-1)]))
 roots.append(len(nodes));nodes.append(dict(name=name,mesh=len(meshes)-1,skin=0))
 print(name,len(p),len(tri),flush=True)
anim=dict(name='Breath',samplers=[dict(input=put([0,1.8,3.6],'f'),output=put([[1,1,1],[1,1.009,1.017],[1,1,1]],'f'))],channels=[dict(sampler=0,target=dict(node=ch,path='scale'))])
doc=dict(asset=dict(version='2.0',generator='Yuzu anatomical sculpt v1'),scene=0,scenes=[dict(nodes=roots,extras=dict(yuzuAnatomy=1))],animations=[anim],skins=[skin],nodes=nodes,meshes=meshes,materials=materials,buffers=[dict(byteLength=len(buf))],bufferViews=views,accessors=acc)
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
dest.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print(dest,len(buf),flush=True)
