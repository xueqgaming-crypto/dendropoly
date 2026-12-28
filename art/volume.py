"""Yuzu's original artwork lofted into closed, softly rounded animation meshes.

Each pose uses the source art as its lateral skin, with an independent opaque
wrap colour for steep curvatures. The head, ears and legs have distinct depths.
No runtime meshing or derivative sprite redraw. Requires Pillow, NumPy,
SciPy, scikit-image; run from the repository root.
"""
from PIL import Image
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter, map_coordinates
from skimage.measure import marching_cubes
import base64, gzip, json, struct
from pathlib import Path

src=Image.open('src/miso.webp').convert('RGBA')
N=56
# Nose x, eye y, nose y, far/near ear division, ear root y, head eye spread.
heads=[
    *[(.105,.361,.397,.235,.315,.050)]*8,
    (.277,.180,.218,.46,.135,.065),(.277,.180,.218,.46,.135,.065),
    (.213,.285,.315,.375,.215,.060),(.254,.316,.372,.40,.22,.061),
    (.242,.668,.708,.39,.602,.053),(.066,.643,.692,.22,.55,.051),
    (.104,.386,.418,.205,.335,.047),(.182,.624,.681,.33,.53,.055),
]
poses=[]
for i in range(16):
    w,h=src.width/4,src.height/4
    art=np.asarray(src.transform((N,N),Image.Transform.EXTENT,(i%4*w,i//4*h,(i%4+1)*w,(i//4+1)*h),Image.Resampling.BICUBIC))
    alpha=art[:,:,3]
    mask=alpha>100
    d=gaussian_filter(distance_transform_edt(mask)-distance_transform_edt(~mask),.54)
    # Sculpt smooth local radii instead of a constant-thickness extrusion.
    z=np.arange(-22,23,dtype=np.float32)*.85
    medial=gaussian_filter(maximum_filter(d,size=7),.75)
    radius=np.minimum(np.maximum(1,2*medial-d),14)
    center=np.zeros_like(d)
    yy,xx=np.mgrid[0:N,0:N]
    nose,eye,nose_y,ear_split,ear_root,spread=heads[i]
    # Skull has a slightly broader cheek cross-section. Ears occupy different
    # sides of the skull, not the same vertical sheet viewed from the front.
    cheek=np.exp(-(((xx/N-(nose+.108))/.11)**2+((yy/N-(eye+.018))/.085)**2))
    radius+=cheek*2.0
    ear_region=(xx/N>nose+.06)&(xx/N<nose+.33)&(yy/N<ear_root)&mask
    taper=np.clip((ear_root-yy/N)/.09,0,1)
    center+=np.where(ear_region,np.where(xx/N<ear_split,-1,1)*taper*N*.055,0)
    # Place opposite pairs of paws on different sides of the torso.
    if i<8 or i in (12,13,14):
        foot_top=int(np.max(np.nonzero(mask)[0]))
        for y in range(max(0,foot_top-int(N*.28)),foot_top+1):
            runs=np.flatnonzero(np.diff(np.r_[False,mask[y],False]))
            pairs=[(a,b) for a,b in zip(runs[::2],runs[1::2]) if b-a>=2]
            if len(pairs)<2: continue
            lift=np.clip((y-(foot_top-N*.28))/(N*.21),0,1)
            for j,(a,b) in enumerate(pairs):
                center[y,a:b]=((1 if j%2==0 else -1)*lift*N*.075)
    center=gaussian_filter(center,1.05)/np.maximum(.25,gaussian_filter(mask.astype(float),1.05))
    field=d[:,:,None]-(z[None,None,:]-center[:,:,None])**2/(radius[:,:,None]*1.13)
    # Sitting artwork views two forelegs and paws in profile. Carve an
    # anatomical central notch between the distal legs while their shoulders
    # remain connected. The rear quarters and curled tail stay untouched.
    if i in (8,9,10):
        paw_boundary=.53 if i<10 else .49
        front_zone=np.clip((paw_boundary-xx/N)/.075,0,1)
        leg_zone=np.clip((yy/N-.69)/.22,0,1)*front_zone
        gap=(np.abs(z)[None,None,:]-N*.019)*leg_zone[:,:,None]+(1-leg_zone[:,:,None])*11
        field=np.minimum(field,gap)
    padded=np.pad(field,1,constant_values=-3)
    vv,ff,nn,_=marching_cubes(padded,0,allow_degenerate=False,step_size=1)
    row,col,zi=(vv-1).T
    pts=np.stack(((col+.5)/N-.5,1-(row+.5)/N,(zi-22)*.85/N),axis=1)
    # Taubin smoothing removes the stair-step/ridged contour without eroding
    # the silhouette. Rebuild consistent area-weighted vertex normals.
    edges=np.vstack((ff[:,[0,1]],ff[:,[1,2]],ff[:,[2,0]]))
    edges=np.unique(np.sort(edges,axis=1),axis=0)
    a,b=np.r_[edges[:,0],edges[:,1]],np.r_[edges[:,1],edges[:,0]]
    degree=np.bincount(a,minlength=len(pts))
    for weight in (.34,-.32,.28,-.26):
        sums=np.zeros_like(pts); np.add.at(sums,a,pts[b])
        pts+=weight*(sums/degree[:,None]-pts)
    oldnorm=np.stack((nn[:,1],-nn[:,0],nn[:,2]),axis=1)
    f_norm=np.cross(pts[ff[:,1]]-pts[ff[:,0]],pts[ff[:,2]]-pts[ff[:,0]])
    if np.sum(f_norm*oldnorm[ff[:,0]])<0:
        ff=ff[:,[0,2,1]]; f_norm=-f_norm
    norm=np.zeros_like(pts)
    for k in range(3): np.add.at(norm,ff[:,k],f_norm)
    norm/=np.maximum(1e-8,np.linalg.norm(norm,axis=1)[:,None])
    # Quantized continuous closed mesh, 16 bytes per vertex; 16 frames still
    # stream independently so only active poses need GPU storage.
    quant=np.round(pts*16384).astype('<i2')
    normals=np.round(norm*127).astype('i1')
    out=np.zeros((len(vv),16),dtype='u1')
    out[:,:6]=quant.view('u1').reshape(-1,6)
    out[:,6:9]=normals.view('u1')
    # Keep side artwork exactly in register while moving contour UVs only
    # toward opaque pixels. This reduces dark fringes near ears and tail.
    solid=alpha>205
    near=distance_transform_edt(~solid,return_distances=False,return_indices=True)
    py=(1-pts[:,1])*N-.5; px=(pts[:,0]+.5)*N-.5
    iy=np.clip(np.rint(py).astype(int),0,N-1); ix=np.clip(np.rint(px).astype(int),0,N-1)
    sy,sx=near[:,iy,ix]
    edge=~solid[iy,ix]
    u=np.where(edge,(sx+.5)/N,(px+.5)/N)
    v=np.where(edge,(sy+.5)/N,(py+.5)/N)
    uv=np.round(np.clip(np.stack((u,v),axis=1),0,1)*32767).astype('<i2')
    out[:,10:14]=uv.view('u1').reshape(-1,4)
    # Interior-weighted wrap paint. Unlike the side image, it is opaque and
    # deliberately excludes silhouette outlines; stripes continue under the
    # chest, on the rump and over the back as the camera moves around Yuzu.
    dist=distance_transform_edt(solid)
    weights=np.clip((dist-.65)/1.55,0,1)
    # Preserve warm coat and cream; dark ink lines should not stretch across
    # the 3D end caps. Weighted blur samples actual neighbouring coat pixels.
    luminosity=art[:,:,:3].mean(axis=2)
    weights*=np.clip((luminosity-52)/72,0,1)
    den=gaussian_filter(weights,1.1)
    smooth=np.stack([gaussian_filter(art[:,:,c].astype(float)*weights,1.1)/np.maximum(den,1e-7) for c in range(3)],axis=2)
    good=den>.18
    near2=distance_transform_edt(~good,return_distances=False,return_indices=True)
    smooth=smooth[near2[0],near2[1]]
    coat=np.stack([map_coordinates(smooth[:,:,c],[py,px],order=1,mode='nearest') for c in range(3)],axis=1)
    coat=np.clip(coat,0,255)/255.
    packed=(np.round(coat[:,0]*31).astype('<u2')<<11)|(np.round(coat[:,1]*63).astype('<u2')<<5)|np.round(coat[:,2]*31).astype('<u2')
    out[:,14:16]=packed.view('u1').reshape(-1,2)
    if len(vv)>=65536: raise RuntimeError('pose exceeds uint16')
    indices=ff.astype('<u2')
    blob=struct.pack('<II',len(vv),indices.size)+out.tobytes()+indices.tobytes()
    poses.append(base64.b64encode(gzip.compress(blob,compresslevel=9,mtime=0)).decode())
    print(i,len(vv),len(ff),'thickness',round(float(np.ptp(pts[:,2])),3))
Path('src/yuzu-poses.js').write_text('// Generated by art/volume.py from the original Yuzu artwork.\nconst yuzuPoseData='+json.dumps(poses,separators=(',',':'))+'\n')
