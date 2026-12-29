"""Small, natural eye/ear proportions on the current photo-fitted mesh.
Retains all texture coordinates, skin weights, joint pivots and body geometry
outside the face. Apply after polish_raja_fit.py for both resolutions.
"""
import sys,struct,json
from pathlib import Path
import numpy as np
src,dst=map(Path,sys.argv[1:3]);raw=src.read_bytes();n=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+n]);buf=bytearray(raw[28+n:])
assert doc['scenes'][0]['extras']['yuzuAnatomy']==4
types={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}
sizes={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(i):
 a=doc['accessors'][i];bv=doc['bufferViews'][a['bufferView']]
 return np.frombuffer(buf,dtype=types[a['componentType']],count=a['count']*sizes[a['type']],offset=bv.get('byteOffset',0)+a.get('byteOffset',0)).copy().reshape(-1,sizes[a['type']])
def replace(i,v):
 a=doc['accessors'][i];bv=doc['bufferViews'][a['bufferView']]
 v=np.ascontiguousarray(v,dtype=types[a['componentType']]);b=v.tobytes();off=bv.get('byteOffset',0)+a.get('byteOffset',0)
 buf[off:off+len(b)]=b
 if a['type']!='MAT4' and a['componentType']==5126:a['min']=v.min(0).tolist();a['max']=v.max(0).tolist()
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def norm(v):return v/np.maximum(1e-10,np.linalg.norm(v,axis=-1,keepdims=True))
nodes=doc['nodes'];joints=doc['skins'][0]['joints'];parent={c:i for i,node in enumerate(nodes) for c in node.get('children',[])}
world={}
for node in joints:
 p=np.array(nodes[node].get('translation',[0,0,0]),float)
 if node in parent:p+=world[parent[node]]
 world[node]=p
pivots={nodes[node]['name']:world[node] for node in joints}
for mesh in doc['meshes']:
 if mesh['name'] not in ['Tabby','Amber']:continue
 pr=mesh['primitives'][0];att=pr['attributes'];p=read(att['POSITION']).astype(float);q=p.copy()
 isEye=mesh['name']=='Amber'
 for side,s in [('L',1),('R',-1)]:
  center=pivots['Eye'+side]
  normal=norm(np.array([.88,.04,.48*s]));horizontal=norm(np.array([-.48,0,.88*s]))
  vertical=norm(np.cross(normal,horizontal));vertical*=np.sign(vertical[1])
  delta=p-center;u=delta@horizontal;v=delta@vertical;d=delta@normal
  # Shrink the actual corneal mesh 20% in both visible dimensions and
  # slightly flatten it. Surrounding orbital skin/texture follows the
  # same local transform instead of leaving a huge dark socket behind.
  same=(p[:,2]*s>0)
  if isEye:m=same.astype(float)
  else:
   radius=np.sqrt((u/.077)**2+(v/.060)**2+(d/.070)**2)
   m=(1-smooth(.45,1.,radius))*smooth(.004,.022,s*p[:,2])
  q-=m[:,None]*(.20*u[:,None]*horizontal+.20*v[:,None]*vertical+.045*d[:,None]*normal)
  if not isEye:
   ear=pivots['Ear'+side];yy=p[:,1];earMask=same*smooth(ear[1]-.018,ear[1]+.028,yy)*smooth(.33,.397,p[:,0])
   # Second, visibly stronger reduction from the current pinna size:
   # 28% less exposed height and 14% narrower, with the base untouched.
   q[:,1]-=.28*np.maximum(0,yy-ear[1])*earMask
   q[:,0]-=.12*(p[:,0]-ear[0])*earMask
   q[:,2]-=.14*(p[:,2]-ear[2])*earMask
 faces=read(pr['indices']).reshape(-1,3).astype(np.int64);originalN=read(att['NORMAL'])
 accum=np.zeros_like(q);cross=np.cross(q[faces[:,1]]-q[faces[:,0]],q[faces[:,2]]-q[faces[:,0]])
 for k in range(3):np.add.at(accum,faces[:,k],cross)
 nn=norm(accum)
 if np.sum(nn*originalN)<0:nn=-nn
 # Preserve untouched shaded regions byte-for-byte; blend local normals
 # smoothly through the face and ear edge.
 changed=np.linalg.norm(q-p,axis=1)>1e-8
 nn[~changed]=originalN[~changed]
 replace(att['POSITION'],q);replace(att['NORMAL'],nn)
 print(mesh['name'],int(changed.sum()),'vertices locally adjusted',flush=True)
 if isEye:
  for side,s in [('L',1),('R',-1)]:
   select=p[:,2]*s>0
   print(side,'eye height',float(np.ptp(p[select,1])),'->',float(np.ptp(q[select,1])))
 else:print('ear tip height',float(p[:,1].max()),'->',float(q[:,1].max()))
doc['scenes'][0]['extras']['yuzuAnatomy']=5
doc['asset']['generator']='Photo-fitted Raja smaller eyes and ears v5'
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
dst.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
