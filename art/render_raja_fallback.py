"""Render the exported exact Raja rig into the compatibility sprite atlas. Requires ModernGL, NumPy and Pillow; run from repository root."""
import moderngl as mg,numpy as np,sys
from pathlib import Path
root=Path(sys.argv[1] if len(sys.argv)>1 else "/tmp/raja-atlas")
from PIL import Image,ImageDraw,ImageFont
ctx=mg.create_standalone_context(backend='egl')
p=ctx.program(vertex_shader='''
#version 330
in vec3 pos;in vec3 norm;in vec3 color;in float eye;in vec3 rest;uniform vec3 right;uniform vec3 up;uniform vec3 forward;uniform vec3 center;uniform vec2 zoom;out vec3 n;out vec3 c;out float e;out vec3 r;
void main(){vec3 d=pos-center;gl_Position=vec4(dot(d,right)/zoom.x,dot(d,up)/zoom.y,-dot(d,forward)*.65,1);n=norm;c=color;e=eye;r=rest;}
''',fragment_shader='''
#version 330
in vec3 n;in vec3 c;in float e;in vec3 r;uniform sampler2D fibre;uniform vec3 forward;out vec4 frag;
float hair(vec3 p){float leg=1.-smoothstep(.235,.355,p.y);float muzzle=smoothstep(.385,.53,p.x)*smoothstep(.54,.64,p.y);vec2 along=mix(vec2(p.x,p.y+.19*p.z),vec2(-p.y,p.x+.23*p.z),leg);vec2 face=vec2(p.x+.25*p.y,p.z+.12*p.y);float h=mix(texture(fibre,along*vec2(4.8,6.3)).r,texture(fibre,face*vec2(5.4,7.0)).r,muzzle*.82);float ear=smoothstep(.705,.78,p.y)*smoothstep(.35,.42,p.x);float nose=smoothstep(.575,.589,p.x)*(1.-smoothstep(.021,.036,abs(p.z)))*(1.-smoothstep(.623,.641,p.y));return mix(h,.5,max(ear*.74,nose));}
void main(){vec3 N=normalize(n);if(dot(N,forward)<0.)N=-N;vec3 light=normalize(vec3(.50,.93,.47));float d=dot(N,light);float shade=.37+.24*(N.y*.5+.5)+.69*max(0.,d);vec3 rgb=c;float wet=pow(max(0.,dot(N,normalize(forward+light))),46.);if(e<.5){rgb*=pow(mix(.85,1.17,hair(r)),2.2);float rim=.10*pow(1.-max(0.,dot(N,forward)),3.);rgb=rgb*shade+rgb*rim+sqrt(rgb)*.045*pow(1.-abs(dot(N,forward)),2.0);}else if(e<1.5){rgb=rgb*.93+vec3(.54,.62,.60)*wet*.19;}else rgb*=.9;frag=vec4(pow(clamp(rgb,0.,1.),vec3(.4545)),1);}
''')
tex=ctx.texture((256,256),4,open(root/'fibres.bin','rb').read());tex.repeat_x=True;tex.repeat_y=True;tex.build_mipmaps();tex.filter=(mg.LINEAR_MIPMAP_LINEAR,mg.LINEAR);tex.use(0);p['fibre'].value=0

# 384 px tiles oversampled, then downsample to the shipped 1024² atlas.
w=h=384
f=ctx.simple_framebuffer((w,h),components=4);f.use();ctx.enable(mg.DEPTH_TEST)
out=Image.new('RGBA',(1024,1024),(0,0,0,0))
forward=np.array([-.045,.04,-.998]);forward/=np.linalg.norm(forward)
right=np.cross([0.,1.,0.],forward);right/=np.linalg.norm(right);up=np.cross(forward,right)
for name,val in [('right',right),('up',up),('forward',forward),('center',[-.15,.66,0]),('zoom',[.99,.99])]:p[name].value=tuple(val)
for i in range(16):
 d=np.fromfile(root/(str(i)+'.verts'),np.float32)
 inds=np.fromfile(root/(str(i)+'.inds'),np.uint32)
 vb=ctx.buffer(d.tobytes());ib=ctx.buffer(inds.tobytes());vao=ctx.vertex_array(p,[(vb,'3f 3f 3f 1f 3f','pos','norm','color','eye','rest')],ib)
 f.clear(0,0,0,0);vao.render()
 img=Image.frombytes('RGBA',(w,h),f.read(components=4)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
 img=img.resize((256,256),Image.Resampling.LANCZOS);out.paste(img,(i%4*256,i//4*256))
 vao.release();vb.release();ib.release()
out.save('src/miso.webp',format='WEBP',quality=93,method=6)
