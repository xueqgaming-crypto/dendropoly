"""Render the exact photo-fit 3D rig into the compatibility sprite atlas. Requires ModernGL, NumPy and Pillow; run from repository root."""
import moderngl as mg,numpy as np,sys
from pathlib import Path
root=Path(sys.argv[1] if len(sys.argv)>1 else "/tmp/raja-atlas")
from PIL import Image,ImageDraw,ImageFont
ctx=mg.create_standalone_context(backend='egl')
p=ctx.program(vertex_shader='''
#version 330
in vec3 pos;in vec3 norm;in vec3 color;in float eye;in vec3 rest;in vec3 rn;in vec2 sideUV;in vec2 frontUV;uniform vec3 right;uniform vec3 up;uniform vec3 forward;uniform vec3 center;uniform vec2 zoom;out vec3 n;out vec3 c;out float e;out vec3 r;out vec3 rnorm;out vec2 suv,fuv;
void main(){vec3 d=pos-center;gl_Position=vec4(dot(d,right)/zoom.x,dot(d,up)/zoom.y,-dot(d,forward)*.65,1);n=norm;c=color;e=eye;r=rest;rnorm=rn;suv=sideUV;fuv=frontUV;}
''',fragment_shader='''
#version 330
in vec3 n;in vec3 c;in float e;in vec3 r;in vec3 rnorm;in vec2 suv,fuv;uniform sampler2D photo;uniform vec3 forward;out vec4 frag;
vec2 weights(vec3 p,vec3 rn){float head=smoothstep(.18,.37,p.x)*smoothstep(.325,.46,p.y);float front=head*smoothstep(-.06,.70,rn.x);float side=smoothstep(.06,.45,abs(rn.z));return vec2(front,clamp(.35+.65*max(side,front),0.,1.));}
void main(){vec3 N=normalize(n);if(dot(N,forward)<0.)N=-N;vec3 light=normalize(vec3(.50,.93,.47));float d=dot(N,light);float shade=.53+.20*(N.y*.5+.5)+.44*max(0.,d);vec3 rgb=c;float wet=pow(max(0.,dot(N,normalize(forward+light))),46.);if(e<.5){vec2 w=weights(r,normalize(rnorm));vec4 ps=texture(photo,suv),pf=texture(photo,fuv);float sw=(1.-w.x)*ps.a,fw=w.x*pf.a;rgb=mix(rgb,pow((ps.rgb*sw+pf.rgb*fw)/max(.0001,sw+fw),vec3(2.2)),w.y*(sw+fw));float rim=.10*pow(1.-max(0.,dot(N,forward)),3.);rgb=rgb*shade+rgb*rim;}else if(e<1.5){rgb=pow(texture(photo,suv).rgb,vec3(2.2))*.97+vec3(.54,.62,.60)*wet*.08;}else rgb*=.9;frag=vec4(pow(clamp(rgb,0.,1.),vec3(.4545)),1);}
''')
im=Image.open('src/models/yuzu-coat.webp').convert('RGBA')
tex=ctx.texture(im.size,4,im.tobytes());tex.build_mipmaps();tex.filter=(mg.LINEAR_MIPMAP_LINEAR,mg.LINEAR);tex.use(0);p['photo'].value=0

w=h=384
f=ctx.simple_framebuffer((w,h),components=4);f.use();ctx.enable(mg.DEPTH_TEST)
out=Image.new('RGBA',(1024,1024),(0,0,0,0))
forward=np.array([-.045,.04,-.998]);forward/=np.linalg.norm(forward)
right=np.cross([0.,1.,0.],forward);right/=np.linalg.norm(right);up=np.cross(forward,right)
for name,val in [('right',right),('up',up),('forward',forward),('center',[-.12,.66,0]),('zoom',[.99,.99])]:p[name].value=tuple(val)
for i in range(16):
 d=np.fromfile(root/(str(i)+'.verts'),np.float32)
 inds=np.fromfile(root/(str(i)+'.inds'),np.uint32)
 vb=ctx.buffer(d.tobytes());ib=ctx.buffer(inds.tobytes());vao=ctx.vertex_array(p,[(vb,'3f 3f 3f 1f 3f 3f 2f 2f','pos','norm','color','eye','rest','rn','sideUV','frontUV')],ib)
 f.clear(0,0,0,0);vao.render()
 img=Image.frombytes('RGBA',(w,h),f.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
 img=img.resize((256,256),Image.Resampling.LANCZOS);out.paste(img,(i%4*256,i//4*256))
 vao.release();vb.release();ib.release()
out.save('src/miso.webp',format='WEBP',quality=93,method=6)
