"""Raja-referenced realistic feline sculpt for Yuzu.

Reference: Raja’s own OutdoorSavannah portraits and full-body photographs.
No legacy anime atlas, old cat pigment, or stock cat is used.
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
 (-.365,.443,0,.108,.098),(-.300,.443,0,.116,.107),
 (-.235,.465,0,.092,.081),(-.160,.474,0,.081,.067),
 (-.080,.471,0,.085,.064),(0,.456,0,.102,.081),
 (.10,.443,0,.127,.100),(.19,.439,0,.139,.103),
 (.252,.444,0,.134,.100),(.301,.458,0,.107,.070),
 (.342,.482,0,.063,.048),(.367,.496,0,.010,.015)],k=.021)
# Shorter, strong feline neck with a visible shoulder-to-poll transition.
ell(.307,.499,0,.105,.080,.086,.024,.83)
ell(.359,.546,0,.083,.072,.080,.019,.95)
ell(.391,.574,0,.073,.069,.078,.015,.95)
# Rounded adult cat skull, prominent infraorbital cheekbones, short
# broad muzzle and real jawline. Unlike a canine, no long narrow snout.
ell(.441,.630,0,.101,.088,.100,.018,.09)
ell(.480,.610,0,.080,.060,.087,.016,-.03)
ell(.524,.615,0,.047,.045,.059,.014,-.08)
ell(.554,.612,0,.029,.025,.040,.009,-.10)
ell(.534,.585,0,.037,.027,.048,.010,.05)
ell(.578,.611,0,.014,.015,.023,.005)
for s in (-1,1):
 ell(.528,.607,s*.035,.035,.029,.038,.011)
 ell(.477,.637,s*.072,.047,.044,.028,.013,-.06)
 # Broad Savannah ears with rounded tips and a genuinely cupped pinna.
 loft([(.685,.415,s*.051,.031,.045),(.710,.410,s*.064,.031,.048),
       (.754,.407,s*.071,.024,.041),(.790,.408,s*.077,.019,.030),
       (.825,.412,s*.081,.013,.018),(.838,.413,s*.081,.006,.010),(.842,.414,s*.081,.002,.003)],axis='y',k=.013)
 cut=(np.sqrt(((X-.435)/.032)**2+((Y-.761)/.064)**2+((Z-s*.073)/.032)**2)-1)*.025
 D=np.maximum(D,-cut)
 # Genuine shallow orbital recess: a rounded eye sits beneath its rim
 # rather than riding on the outer cheek. Align with the fitted eye axis.
 ex=X-.538;ey=Y-.655;ez=Z-s*.073
 orbitalD=ex*.88+ez*.48*s
 orbitalU=-ex*.48+ez*.88*s
 socket=(np.sqrt(((orbitalD-.018)/.025)**2+(orbitalU/.033)**2+(ey/.025)**2)-1)*.025
 D=np.maximum(D,-socket)
 cutN=(np.sqrt(((X-.588)/.010)**2+((Y-.607)/.005)**2+((Z-s*.013)/.008)**2)-1)*.005
 D=np.maximum(D,-cutN)
 # Scapular muscle to the elbow, slender radius/ulna to wrist and toes.
 loft([(.012,.275,s*.081,.016,.024),(.045,.276,s*.081,.032,.027),
       (.077,.290,s*.082,.027,.025),(.110,.282,s*.082,.024,.023),
       (.168,.270,s*.078,.025,.024),(.235,.252,s*.077,.029,.025),
       (.290,.245,s*.074,.033,.029),(.346,.250,s*.073,.045,.037),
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
  ell(px,.025,s*.081,.039,.025,.035,.010)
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
# Raja's actual colour pattern is not an orange tabby. The source portraits
# show a muted brown/grey ticked ground coat, near-black neck collars and leg
# bracelets, dark crown and nose bridge, black-tipped ringed tail, warm cheeks,
# pale chin only and green eyes. Paint all sides using the anatomical field.
warm=np.broadcast_to([155.,121.,83.],(len(v),3)).copy()
warm=blend(warm,[183,145,99],smooth(.24,.42,y)*(1-smooth(.50,.58,y))*.33)
warm=blend(warm,[100,83,64],smooth(.45,.57,y)*(.55+.45*(1-smooth(.03,.11,a))))
# Ticked agouti variation at vertices; subpixel fibres are added by a
# mipmapped short-fur material that follows the rest-space animal.
fine=(np.sin(x*895+y*723+z*553)+np.cos(x*463-y*906+a*671))*.5
warm=blend(warm,[211,175,122],.17*(.5+.5*fine))
warm=blend(warm,[99,83,65],.10*(.5-.5*fine))
under=(1-smooth(.33,.40,y))*(1-smooth(.07,.13,a))
warm=blend(warm,[193,169,133],under*.60*smooth(-.41,-.30,x)*(1-smooth(.29,.37,x)))
# Raja's flank has dense, irregular vertical broken spots/rosettes, rather
# than orderly leopard dots. Deterministic stagger and varied black centres.
rng=np.random.default_rng(146)
pattern=np.zeros(len(v))
for row,cy in enumerate([.332,.382,.431,.481,.527]):
 for i,cx in enumerate(np.linspace(-.38,.28,10)):
  u=cx+.024*(row%2)+rng.uniform(-.018,.018)
  w=cy+rng.uniform(-.015,.015)
  rx=rng.uniform(.011,.024);ry=rng.uniform(.020,.039)
  t=rng.uniform(-.72,.72)
  dx=(x-u)*np.cos(t)+(y-w)*np.sin(t)
  dy=-(x-u)*np.sin(t)+(y-w)*np.cos(t)
  q=np.hypot(dx/rx,dy/ry)*(1+.17*np.sin(np.arctan2(dy,dx)*3+i+row))
  rim=1-smooth(.74,1.12,q)
  center=smooth(.22,.55,q)
  solid=.88 if (i+row)%3 else .57
  pattern=np.maximum(pattern,rim*(solid+(1-solid)*center))
flank=smooth(-.416,-.358,x)*(1-smooth(.262,.345,x))*smooth(.25,.33,y)
warm=blend(warm,[40,31,25],pattern*flank*smooth(.027,.075,a)*.91)
spine=smooth(.51,.56,y)*(1-smooth(.027,.060,a))*flank
warm=blend(warm,[47,37,28],spine*.86)
# Thick black bands around her neck and shoulders, visible on the official
# shelf and forest portraits. The curves wrap beneath and around the throat.
collar=smooth(.20,.30,x)*(1-smooth(.42,.49,x))*smooth(.34,.40,y)*(1-smooth(.58,.62,y))
axis=y+.52*(x-.32)+.028*np.cos(a*25)
for cy,width in [(.432,.019),(.485,.021),(.536,.017)]:
 band=1-smooth(width*.73,width*1.25,np.abs(axis-cy))
 warm=blend(warm,[36,27,22],collar*band*.96)
# Legs are tawny, not white socks. Real thick asymmetrical black bracelets
# above the wrists and narrow broken bars down to the paws.
leg=(1-smooth(.29,.38,y))*smooth(.032,.070,a)
phase=(y+.017*np.sin(x*45)+.012*np.cos(a*31))/.064
bars=smooth(.48,.84,.5+.5*np.cos(phase*2*np.pi))
warm=blend(warm,[41,30,24],leg*bars*.88*smooth(.027,.07,y))
paws=(1-smooth(.04,.075,y))*smooth(.035,.05,a)
warm=blend(warm,[171,124,74],paws*.62)
# Actual Raja face: dark bridge from nose toward the forehead, dark tear
# markings, deep black eyelid rim, M-shaped crown with warm tawny cheek fur.
face=smooth(.365,.435,x)*smooth(.555,.607,y)
warm=blend(warm,[177,131,84],face*.67)
crown=face*smooth(.660,.706,y)
fore=smooth(.49,.82,.5+.5*np.cos((a+.008*np.cos(y*65))*2*np.pi/.036))
warm=blend(warm,[34,27,23],crown*fore*.94)
bridge=smooth(.495,.535,x)*smooth(.609,.630,y)*(1-smooth(.674,.704,y))*(1-smooth(.015,.039,a))
warm=blend(warm,[77,59,47],bridge*.88)
# Continuous black cheek flashes, not cartoon stripes around the full head.
cheek=face*smooth(.054,.071,a)*smooth(.591,.615,y)*(1-smooth(.655,.686,y))
tiger=(y+.027*np.sin((x-.48)*22)+.016*np.cos(a*23))/.037
warm=blend(warm,[43,31,25],cheek*smooth(.49,.80,.5+.5*np.cos(tiger*2*np.pi))*.95)
eyeU=(x-.523)*(-.48)+(a-.077)*.88
eyeV=y-.655
eyeRadius=np.hypot(eyeU/.039,eyeV/.028)
orbit=(1-smooth(1.13,1.43,eyeRadius))*smooth(.466,.50,x)*smooth(.042,.057,a)
warm=blend(warm,[39,32,26],orbit*.90)
# Ivory confined to the chin, lips and small whisker pads. Raja has no
# bright white bib, no white legs, and no animated tabby blaze.
lipClean=smooth(.508,.548,x)*(1-smooth(.605,.625,y))
chin=face*(1-smooth(.590,.611,y))*smooth(.469,.514,x)
warm=blend(warm,[223,205,170],np.maximum(lipClean*.86,chin*.86))
# Raised triangular salmon-pink nose with charcoal leather rim and nostrils.
nw=.009+.012*smooth(.603,.621,y)
nose=smooth(.578,.587,x)*(1-smooth(nw,nw+.007,a))*smooth(.596,.603,y)*(1-smooth(.622,.629,y))
warm=blend(warm,[55,41,36],nose)
pink=smooth(.582,.590,x)*(1-smooth(nw*.66,nw*.88,a))*smooth(.601,.607,y)*(1-smooth(.619,.625,y))
warm=blend(warm,[179,108,83],pink)
nostril=np.exp(-((a-.013)/.006)**2-((y-.607)/.005)**2)*smooth(.581,.59,x)
warm=blend(warm,[26,21,19],nostril*.94)
mouth=smooth(.540,.566,x)*np.exp(-((y-.583-.010*smooth(0,.038,a))/.0035)**2)*(1-smooth(.034,.055,a))
philtrum=smooth(.562,.580,x)*(1-smooth(.002,.006,a))*smooth(.581,.588,y)*(1-smooth(.596,.601,y))
warm=blend(warm,[54,39,31],np.maximum(mouth*.68,philtrum)*.85)
for u,w in [(.543,.601),(.534,.608),(.549,.612),(.555,.604),(.539,.616),(.559,.616),(.526,.601)]:
 pt=np.exp(-((x-u)/.0035)**2-((y-w)/.0035)**2)*smooth(.032,.049,a)
 warm=blend(warm,[57,40,30],pt*.89)
# Tall tawny ears, warm grey/pink cup interiors, dark backs and edging.
earback=smooth(.704,.75,y)*(1-smooth(.385,.408,x))
warm=blend(warm,[99,77,58],earback*.62)
inner=smooth(.706,.730,y)*smooth(.392,.412,x)*smooth(.030,.048,a)*(1-smooth(.102,.126,a))
warm=blend(warm,[173,135,112],inner*.93)
tailMask=(1-smooth(-.449,-.403,x))*smooth(.410,.465,y)
ring=smooth(.43,.76,.5+.5*np.cos((x+.007*np.sin(y*120))*2*np.pi/.086))
warm=blend(warm,[40,30,23],tailMask*ring*.94)
warm=blend(warm,[30,25,22],1-smooth(-.912,-.85,x))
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
 direction=unit(np.array([.88,.040,.48*s]))
 horizontal=unit(np.array([-.48,0,.88*s]))
 vertical=unit(np.cross(direction,horizontal))*s*-1
 if vertical[1]<0:vertical=-vertical
 center=np.array([.505,.655,.047*s])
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
 pts=[eyeCenter+direction*.0023];col=[];tr=[]
 rings=24;segments=72
 uv=[(0.,0.)]
 for i in range(1,rings+1):
  rr=i/rings
  for j in range(segments):
   th=j*2*np.pi/segments
   u=rr*np.cos(th);w=rr*np.sin(th)
   pt=surface(u*.0315,w*.0225*(1-.16*abs(u)))+direction*(.0011+.0018*(1-rr*rr))
   pts.append(pt);uv.append((u,w))
 for j in range(segments):tr.append([0,1+j,1+(j+1)%segments])
 for i in range(1,rings):
  base=1+(i-1)*segments;outer=base+segments
  for j in range(segments):
   k=(j+1)%segments
   tr.extend([[base+j,outer+j,outer+k],[base+j,outer+k,base+k]])
 uv=np.asarray(uv);u,w=uv.T;r=np.hypot(u,w)
 iris=np.broadcast_to([100.,144.,104.],(len(u),3)).copy()
 iris=blend(iris,[147,161,104],smooth(.03,.80,r)*.62)
 iris=blend(iris,[37,70,51],smooth(.65,.91,r)*.79)
 # Fine iris radial fibres and a medium-wide pupil.
 fibres=.5+.5*np.sin(np.arctan2(w,u)*53+3*np.cos(r*22))
 iris=blend(iris,[197,212,145],fibres*.20*smooth(.35,.55,r)*(1-smooth(.70,.94,r)))
 pupil=np.hypot((u+.015)/.43,(w-.012)/.78)
 iris=blend(iris,[12,17,17],1-smooth(.88,1.07,pupil))
 iris=blend(iris,[28,24,20],smooth(.84,1,r))
 shine=1-smooth(.72,1,np.hypot((u+.24)/.11,(w-.39)/.16))
 iris=blend(iris,[239,244,239],shine*.93)
 pts=np.asarray(pts);tr=np.asarray(tr)
 accN=np.zeros_like(pts)
 vectors=np.cross(pts[tr[:,1]]-pts[tr[:,0]],pts[tr[:,2]]-pts[tr[:,0]])
 for k in range(3):np.add.at(accN,tr[:,k],vectors)
 nn=unit(accN)
 if np.mean(nn@direction)<0:nn=-nn;tr=tr[:,::-1]
 part('Amber',pts,tr,nn,iris,[eid,0,0,0],[1,0,0,0])
# Real tapered whisker tubes, not flat cards. Four per side, tiny on the game.
for s in [-1,1]:
 for j in range(8):
  pts=[];ns=[];tri=[];rows=18;sides=6
  path=[]
  for t in np.linspace(0,1,rows):
   path.append([.549-.052*t*t-.004*j,.589+.004*j+(j-3.5)*.010*t-.020*t*t,s*(.047+(.125+.007*np.sin(j*2))*t)])
  path=np.asarray(path)
  for i in range(rows):
   t=i/(rows-1);tg=unit(path[min(i+1,rows-1)]-path[max(i-1,0)])
   u=unit(np.cross([0,1,0],tg));w=unit(np.cross(tg,u));rad=.0008*(1-t)+.00010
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
doc=dict(asset=dict(version='2.0',generator='Raja-referenced realistic sculpt v2'),scene=0,scenes=[dict(nodes=roots,extras=dict(yuzuAnatomy=2,reference="OutdoorSavannah Raja"))],animations=[anim],skins=[skin],nodes=nodes,meshes=meshes,materials=materials,buffers=[dict(byteLength=len(buf))],bufferViews=views,accessors=acc)
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
dest.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print(dest,len(buf),flush=True)
