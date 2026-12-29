"""Polish the current photo-fitted feline without repainting its UVs.
Run after bake_raja_photo.py; accepts GLB input and output. The original
vertex connectivity, photo maps, skin weights, and authored gait remain.
"""
import sys,struct,json
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.interpolate import PchipInterpolator
src,dst=map(Path,sys.argv[1:3])
raw=src.read_bytes();n=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+n]);buf=bytearray(raw[28+n:])
assert doc['scenes'][0]['extras']['yuzuAnatomy']==3,'Expected photo-fitted source mesh'
types={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}
sizes={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(i):
 a=doc['accessors'][i];bv=doc['bufferViews'][a['bufferView']]
 return np.frombuffer(buf,dtype=types[a['componentType']],count=a['count']*sizes[a['type']],offset=bv.get('byteOffset',0)+a.get('byteOffset',0)).copy().reshape(-1,sizes[a['type']])
def replace(i,v):
 a=doc['accessors'][i];bv=doc['bufferViews'][a['bufferView']]
 v=np.ascontiguousarray(v,dtype=types[a['componentType']]);b=v.tobytes()
 off=bv.get('byteOffset',0)+a.get('byteOffset',0);buf[off:off+len(b)]=b
 if a['type']!='MAT4' and a['componentType']==5126:
  a['min']=v.min(0).tolist();a['max']=v.max(0).tolist()
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def normalize(v):return v/np.maximum(1e-10,np.linalg.norm(v,axis=1,keepdims=True))
nodes=doc['nodes'];joints=doc['skins'][0]['joints']
parent={c:i for i,node in enumerate(nodes) for c in node.get('children',[])}
world={}
for node in joints:
 p=np.array(nodes[node].get('translation',[0,0,0]),float)
 if node in parent:p+=world[parent[node]]
 world[node]=p
names={nodes[node]['name']:node for node in joints}
heads=world[names['Head']];ears=[world[names['EarR']],world[names['EarL']]]
# All face and ear components share this continuous bind-space transform,
# including the actual eyeballs, fitted nose, whiskers and their pivots.
def headwarp(points):
 p=np.array(points,float,copy=True);x,y,z=p.T.copy()
 m=smooth(.34,.425,x)*smooth(.50,.61,y)
 p+=(p-heads)*np.array([.085,.075,.11])*m[:,None]
 s=np.where(z>=0,1.,-1.)
 em=smooth(.704,.760,y)*smooth(.35,.40,x)
 # Shorten the ear by ~16% measured from its root, subtly narrow the
 # pinna; the larger skull itself, not the tips, is the visual anchor.
 earbase=np.where(s[:,None]>0,ears[1],ears[0])
 earbase=earbase+(earbase-heads)*np.array([.085,.075,.11])
 p[:,1]-=.20*np.maximum(0,p[:,1]-earbase[:,1])*em
 p[:,2]-=.12*(p[:,2]-earbase[:,2])*em
 p[:,0]-=.055*(p[:,0]-earbase[:,0])*em
 return p
weights_by_name={nodes[node]['name']:i for i,node in enumerate(joints)}
def bodywarp(p,skin,weights):
 q=headwarp(p)
 x,y,z=p.T
 for front in [True,False]:
  for side in ['L','R']:
   tag=('F' if front else 'B')+side
   chain=[tag+j for j in ['Arm','Shin','Hock','Paw']]
   chainIndices=[weights_by_name[name] for name in chain]
   influence=sum(np.where(skin==j,weights,0).sum(1) for j in chainIndices)
   strength=smooth(.10,.73,influence)
   if not np.any(strength>0):continue
   # Fit cross sections to the actual elbow/stifle, hock and shoulder
   # axes. A full upper limb transitions into a fine lower limb, with
   # unchanged paws and joint heights to preserve planted contact.
   stations=np.array([world[names[name]] for name in chain])
   order=np.argsort(stations[:,1]);stations=stations[order]
   py=np.clip(y,stations[0,1],stations[-1,1])
   centers=PchipInterpolator(stations[:,1],stations[:,[0,2]])(py)
   upper=smooth(.225,.310,y)*(1-smooth(.395,.47,y))
   lower=smooth(.065,.115,y)*(1-smooth(.215,.280,y))
   factor=1+strength*((.22 if front else .25)*upper-.175*lower)
   q[:,0]+=(x-centers[:,0])*(factor-1)
   q[:,2]+=(z-centers[:,1])*(factor-1)
 return q
def smoothmesh(p,faces):
 # Two Taubin passes: smooth uneven implicit-surface tessellation without
 # shrinking the body or flattening the nose, paw pads or ear tips.
 n=len(p)
 edges=np.concatenate([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
 edges=np.unique(np.sort(edges,axis=1),axis=0)
 e=np.concatenate([edges,edges[:,::-1]],axis=0)
 mat=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)).tocsr()
 inv=1/np.maximum(1,np.asarray(mat.sum(axis=1)).ravel())
 factor=smooth(.055,.095,p[:,1])*(1-.60*smooth(.75,.82,p[:,1]))
 muzzle=smooth(.52,.585,p[:,0])*smooth(.56,.62,p[:,1])
 factor*=1-.70*muzzle
 for lam in [.38,-.40,.27,-.29]:
  delta=(mat@p)*inv[:,None]-p
  norm=np.linalg.norm(delta,axis=1)
  limit=np.minimum(1,.0027/np.maximum(1e-9,norm))
  p=p+lam*delta*factor[:,None]*limit[:,None]
 return p
for mesh in doc['meshes']:
 pr=mesh['primitives'][0];attrs=pr['attributes'];p=read(attrs['POSITION']);normal=read(attrs['NORMAL'])
 faces=read(pr['indices']).reshape(-1,3).astype(np.int64)
 if mesh['name']=='Tabby':
  q=bodywarp(p,read(attrs['JOINTS_0']),read(attrs['WEIGHTS_0']))
  q=smoothmesh(q,faces)
 else:q=headwarp(p)
 # Recompute outward shared-vertex normals from the finished surface,
 # preserving the original orientation of both eye and hair meshes.
 accum=np.zeros_like(q)
 cross=np.cross(q[faces[:,1]]-q[faces[:,0]],q[faces[:,2]]-q[faces[:,0]])
 for i in range(3):np.add.at(accum,faces[:,i],cross)
 nn=normalize(accum)
 if np.sum(nn*normal)<0:nn=-nn
 invalid=np.linalg.norm(accum,axis=1)<1e-12;nn[invalid]=normal[invalid]
 replace(attrs['POSITION'],q);replace(attrs['NORMAL'],nn)
 print(mesh['name'],len(q),'vertices; UVs & weights untouched',flush=True)
# Refit the enlarged head's entire neutral skeletal chain (including the
# eye, ear and jaw pivots) and calculate equivalent inverse-bind matrices.
old=np.array([world[i] for i in joints]);new=old.copy()
for k,node in enumerate(joints):
 name=nodes[node]['name']
 if name in ['Neck','Head','Jaw','EarL','EarR','EyeL','EyeR','Bell']:
  new[k]=headwarp(old[k:k+1])[0]
worldNew={node:new[k] for k,node in enumerate(joints)}
for node in joints:
 nodes[node]['translation']=(worldNew[node]-worldNew.get(parent.get(node),np.zeros(3))).tolist()
bind=np.tile(np.eye(4),(len(joints),1,1));bind[:,3,:3]=-new
replace(doc['skins'][0]['inverseBindMatrices'],bind)
doc['scenes'][0]['extras']['yuzuAnatomy']=4
doc['asset']['generator']='Photo-fitted Raja proportion polish v4'
doc['buffers'][0]['byteLength']=len(buf)
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
dst.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
