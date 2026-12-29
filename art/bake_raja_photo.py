"""Fit the photo-derived Raja texture atlas to the new neutral 3D anatomy.
The input is a generated photographic reconstruction based on Raja's own
reference photos; there are no source-video pixels or old anime artwork.
Runs from repo root; requires NumPy, SciPy, Pillow.
  python art/bake_raja_photo.py in.glb out.glb [texture.webp]
"""
from pathlib import Path
import numpy as np, json,struct,sys
from PIL import Image
from scipy.ndimage import distance_transform_edt, binary_erosion, map_coordinates
from scipy.interpolate import PchipInterpolator
src=Path(sys.argv[1]);dst=Path(sys.argv[2]);atlas=Path(sys.argv[3] if len(sys.argv)>3 else 'src/models/yuzu-coat.webp')
im=np.asarray(Image.open('art/raja-photo-reference.png').convert('RGBA'))
H,W=im.shape[:2];assert (W,H)==(1774,887),(W,H)
# Prepare separate inpainted photo views. Fill external alpha pixels from
# interior fur rather than projecting a background, leaving no halo seam.
tex=np.zeros((1024,2048,3),np.uint8)
validity=np.zeros((1024,2048),np.uint8)
def fill(region):
 rgb=region[:,:,:3].copy();mask=binary_erosion(region[:,:,3]>242,iterations=2)
 indices=distance_transform_edt(~mask,return_distances=False,return_indices=True)
 return rgb[tuple(indices)]
side=fill(im[:,:1240]);front=fill(im[:,1240:])
tex[:H,:1240]=side;tex[:H,1240:W]=front
validity[:H,:W]=binary_erosion(im[:,:,3]>242,iterations=2).astype(np.uint8)*255
# Preserve the photorealistic iris/eyelid from the reference; the independent
# eye mesh samples its own crop and blinks over a clean inpainted socket.
eyeCentres=[(1603,337),(1437,337)] # right and left respectively
eyeTargets=[(70,948),(190,948)]
for (cx,cy),(tx,ty) in zip(eyeCentres,eyeTargets):
 crop=tex[cy-48:cy+48,cx-48:cx+48].copy()
 tex[ty-48:ty+48,tx-48:tx+48]=crop
 validity[ty-48:ty+48,tx-48:tx+48]=255
# Inpaint eye regions on the underlying fur. No duplicate baked eyeballs.
for cx,cy,rx,ry in [(1603,337,45,40),(1437,337,45,40),(1154,180,23,22)]:
 y,x=np.ogrid[:H,:W]
 mask=((x-cx)/rx)**2+((y-cy)/ry)**2<1
 sub=tex[:H,:W];idx=distance_transform_edt(mask,return_distances=False,return_indices=True)
 sub[mask]=sub[tuple(idx[:,mask])]
# Extend border pixels of each view and atlas padding; custom UVs never
# sample the blank separation band. Keep the image low overhead and mipmappable.
tex[:H,W:]=tex[:H,W-1:W]
tex[H:900]=tex[H-1:H]
if not atlas.exists() or len(sys.argv)>3:Image.fromarray(np.dstack([tex,validity])).save(atlas,'WEBP',quality=95,method=6)
else:Image.fromarray(np.dstack([tex,validity])).save(atlas,'WEBP',quality=95,method=6)
print('Photo atlas',atlas,atlas.stat().st_size,flush=True)
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def interp(a,b,v):return PchipInterpolator(a,b)(np.clip(v,a[0],a[-1]))
def mix(a,b,w):return a+(b-a)*w
raw=src.read_bytes();n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);buf=bytearray(raw[28+n:])
def get(i):
 a=doc['accessors'][i];bv=doc['bufferViews'][a['bufferView']];types={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'};count={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
 v=np.frombuffer(buf,dtype=types[a['componentType']],count=a['count']*count,offset=bv.get('byteOffset',0)+a.get('byteOffset',0)).copy().reshape(-1,count)
 return v
def put(a,dtype,kind,component,normalized=False):
 while len(buf)%4:buf.append(0)
 a=np.ascontiguousarray(a,dtype=dtype);doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes));buf.extend(a.tobytes())
 acc=dict(bufferView=len(doc['bufferViews'])-1,componentType=component,count=len(a),type=kind)
 if normalized:acc['normalized']=True
 if component==5126:acc.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 doc['accessors'].append(acc);return len(doc['accessors'])-1
def colours(u,v):
 return np.stack([map_coordinates(tex[:,:,i].astype(float),[v,u],order=1,mode='nearest') for i in range(3)],1)/255
def side_projection(p):
 x,y,z=p.T
 # Body profile is calibrated to explicit photographed landmarks rather than
 # a bounding-box stretch. Leg projections track their fitted anatomical
 # chains separately, avoiding a dark belly stripe smeared onto the paws.
 u=interp([-.868,-.40,-.30,-.03,.237,.322,.39,.59],[20,390,475,690,955,1048,1086,1222],x)
 v=847-y*970
 h=smooth(.345,.43,x)*smooth(.505,.565,y)
 hu=interp([.35,.40,.415,.445,.49,.524,.55,.59],[987,1042,1074,1100,1128,1154,1185,1222],x)
 hv=interp([.545,.583,.61,.656,.705,.75,.842],[326,274,235,181,130,76,33],y)
 u=mix(u,hu,h);v=mix(v,hv,h)
 # Match the actual reference tail centerline; avoid stretching the pale
 # silhouette border when the shorter tail bends.
 ta=1-smooth(-.438,-.398,x)
 stations=[-.868,-.820,-.764,-.704,-.643,-.580,-.519,-.458,-.399]
 mc=[.399,.398,.398,.399,.405,.420,.445,.469,.486]
 pc=[460,462,464,462,454,441,420,394,371]
 v=mix(v,interp(stations,pc,x)-(y-interp(stations,mc,x))*820,ta)

 fore=smooth(.055,.145,x)*(1-smooth(.355,.43,y))
 yc=[.0,.045,.08,.11,.168,.235,.29,.346,.409]
 mc=[.288,.276,.29,.282,.27,.252,.245,.250,.260]
 pc=[967,954,947,944,937,926,923,946,990]
 u=mix(u,interp(yc,pc,y)+(x-interp(yc,mc,y))*800,fore)
 hind=(1-smooth(-.17,-.04,x))*(1-smooth(.345,.42,y))*smooth(-.46,-.40,x)
 yc=[.0,.045,.077,.125,.182,.237,.29,.342,.399]
 mc=[-.313,-.329,-.340,-.355,-.327,-.291,-.256,-.280,-.305]
 pc=[365,354,348,348,367,399,440,466,473]
 u=mix(u,interp(yc,pc,y)+(x-interp(yc,mc,y))*760,hind)
 return u,v
def front_projection(p):
 x,y,z=p.T
 # Frontal eye landmarks are z=±.057, y=.656; align the reference iris
 # centres there. Upper ear geometry has its own measured scale.
 scale=1500+280*(1-smooth(.60,.645,y))+360*smooth(.705,.84,y)
 u=1520-z*scale
 v=interp([.30,.36,.41,.48,.545,.575,.60,.612,.656,.70,.717,.74,.842],[854,835,780,685,575,530,484,444,337,205,181,143,32],y)
 return np.clip(u,1260,1765),np.clip(v,8,855)
def weights(p,n):
 x,y,z=p.T
 head=smooth(.18,.37,x)*smooth(.325,.46,y)
 front=head*smooth(-.06,.70,n[:,0])
 side=smooth(.06,.45,abs(n[:,2]))
 photo=np.clip(.35+.65*np.maximum(side,front),0,1)
 return front,photo
for mesh in doc['meshes']:
 name=mesh['name'];pr=mesh['primitives'][0];att=pr['attributes'];p=get(att['POSITION']);normal=get(att['NORMAL']);original=get(att['COLOR_0']).astype(float)/255
 if name=='Tabby':
  u,v=side_projection(p);u=np.clip(u,5,1235);v=np.clip(v,4,853)
  fu,fv=front_projection(p)
  cloth,coverage=weights(p,normal)
  srcRGB=colours(u,v);frontRGB=colours(fu,fv)
  sideA=map_coordinates(validity.astype(float),[v,u],order=1,mode='nearest')/255
  frontA=map_coordinates(validity.astype(float),[fv,fu],order=1,mode='nearest')/255
  frontW=cloth*frontA;sideW=(1-cloth)*sideA
  confidence=sideW+frontW
  lin=((srcRGB*sideW[:,None]+frontRGB*frontW[:,None])/np.maximum(confidence[:,None],1e-5))**2.2
  baked=mix(original,lin,(coverage*confidence)[:,None])
 elif name=='Amber':
  z=p[:,2];s=np.where(z>0,1.,-1.)
  center=np.stack([np.full(len(p),.5236),np.full(len(p),.656),.05717*s],1)
  delta=p-center;horizontal=np.stack([np.full(len(p),-.48),np.zeros(len(p)),.88*s],1)
  U=np.sum(delta*horizontal,1)/.0315
  V=(p[:,1]-.656)/(.0225*np.maximum(.65,1-.16*np.abs(U)))
  # Use the actual photo iris. The two clean crops sit in the atlas bottom.
  u=np.where(s>0,190.,70.)-s*np.clip(U,-1,1)*36
  v=948-np.clip(V,-1,1)*31
  fu,fv=u,v;baked=colours(u,v)**2.2
 else:
  u,v=side_projection(p);fu,fv=front_projection(p);baked=original
 att['TEXCOORD_0']=put(np.stack([u/2048,v/1024],1),'f4','VEC2',5126)
 att['TEXCOORD_1']=put(np.stack([fu/2048,fv/1024],1),'f4','VEC2',5126)
 att['COLOR_0']=put(np.round(np.clip(baked,0,1)*255),'u1','VEC3',5121,True)
doc['asset']['generator']='Raja photo-projected anatomical mesh v3'
doc['scenes'][0]['extras']['yuzuAnatomy']=3
doc['scenes'][0]['extras']['photoTexture']='raja-photo'
doc['buffers'][0]['byteLength']=len(buf)
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
dst.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print(dst,dst.stat().st_size,flush=True)
