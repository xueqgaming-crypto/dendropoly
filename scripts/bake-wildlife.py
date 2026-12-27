"""Offline Blender 4.2+ render of a licensed rigged GLB into Dendropoly's existing atlas cells.
Usage: blender -b -t 4 --python scripts/bake-wildlife.py -- model.glb deer actions.json frames/deer
actions.json: {"actions":["Idle","Walk","Run","Graze","Rest"],"side":[0,-1,0.16],"forward":[1,0,0]}
All five named actions must be present. No fabricated idle-as-walk substitution.
"""
import bpy, sys, json, math, pathlib, re
from mathutils import Vector
from array import array

model, species, config, output = sys.argv[sys.argv.index("--")+1:]
root = pathlib.Path(__file__).resolve().parents[1]
table = json.loads(re.search(r"const wildlifeFrames=(\{[^\n]+\})", (root/"src/fauna.js").read_text()).group(1))
rows = table[species]
cfg = json.loads(pathlib.Path(config).read_text())
out = pathlib.Path(output); out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(pathlib.Path(model).resolve()))
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
rigs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
if not meshes or len(rigs)!=1: raise RuntimeError("Expected one armature and at least one textured mesh")
if not any(m and m.use_nodes and any(n.type=="TEX_IMAGE" and n.image for n in m.node_tree.nodes) for o in meshes for m in o.data.materials):
    raise RuntimeError("No image textures found")
rig=rigs[0]
actions=[]
for name in cfg["actions"]:
    action=bpy.data.actions.get(name)
    if not action: raise RuntimeError("Missing animation: "+name+"; available: "+str([a.name for a in bpy.data.actions]))
    actions.append(action)
if len(actions)!=5: raise RuntimeError("Exactly five state clips required")
rig.animation_data_create()
rig.animation_data.use_nla=False
scene=bpy.context.scene
scene.render.engine="BLENDER_EEVEE_NEXT"
scene.render.film_transparent=True
scene.render.image_settings.file_format="PNG"
scene.render.image_settings.color_mode="RGBA"
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Wildlife ambient")
scene.world.use_nodes=True
scene.world.node_tree.nodes.get("Background").inputs["Color"].default_value=(.55,.63,.70,1)
scene.world.node_tree.nodes.get("Background").inputs["Strength"].default_value=.65
scene.view_settings.view_transform="AgX"
side=Vector(cfg.get("side",[0,-1,.16])).normalized()
forward=Vector(cfg.get("forward",[1,0,0])).normalized()
if abs(side.dot(forward))>.2: raise RuntimeError("Camera must look across the animal")
right=Vector((-side.y,side.x,0)).normalized()
if right.dot(forward)<0: side=Vector((-side.x,-side.y,side.z))
def pose(action,phase):
    rig.animation_data.action=action
    start,end=action.frame_range
    frame=start+(end-start)*phase
    scene.frame_set(math.floor(frame),subframe=frame-math.floor(frame))
    bpy.context.view_layer.update()
def bounds():
    dg=bpy.context.evaluated_depsgraph_get()
    return [o.evaluated_get(dg).matrix_world@Vector(c) for o in meshes for c in o.evaluated_get(dg).bound_box]
allpts=[]
for row,frames in enumerate(rows):
    for i in range(len(frames)):
        pose(actions[row],i/len(frames)); allpts.extend(bounds())
lo=Vector(tuple(min(v[k] for v in allpts) for k in range(3)))
hi=Vector(tuple(max(v[k] for v in allpts) for k in range(3)))
center=(lo+hi)*.5
extent=max(hi-lo)
if not extent>0: raise RuntimeError("Invalid model bounds")
def area(name,offset,power,size):
    data=bpy.data.lights.new(name,"AREA");data.energy=power*extent*extent;data.shape="DISK";data.size=size*extent
    ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=center+Vector(offset)*extent
    ob.rotation_euler=(center-ob.location).to_track_quat("-Z","Y").to_euler()
area("Key",[-2,-3,4],450,4);area("Fill",[2,2,2],230,3);area("Rim",[1,2,4],300,2)
cd=bpy.data.cameras.new("Orthographic");cd.type="ORTHO"
cam=bpy.data.objects.new("Camera",cd);scene.collection.objects.link(cam);scene.camera=cam
cam.location=center+side*extent*4
cam.rotation_euler=(center-cam.location).to_track_quat("-Z","Y").to_euler()
rot=cam.rotation_euler.to_matrix();right=rot@Vector((1,0,0));up=rot@Vector((0,1,0))
# Use a single global projected width/height to avoid pose-dependent zoom.
xs=[(v-center).dot(right) for v in allpts];ys=[(v-center).dot(up) for v in allpts]
width=max(xs)-min(xs);height=max(ys)-min(ys)
for row,frames in enumerate(rows):
    for i,(x,y,w,h) in enumerate(frames):
        pose(actions[row],i/len(frames))
        aspect=w/h
        # Blender ortho_scale spans the wider camera axis. Preserve model aspect.
        vertical=max(height,width/aspect)*1.12
        cd.ortho_scale=vertical*max(1,aspect)
        anchor=.5 if species=="fish" and row!=4 else (.92 if species=="fish" else (.35 if species=="heron" and row==4 and h<50 else .79 if species=="heron" and row==4 else 1-2/h))
        # Ground/torso pivot is measured in projected coordinates, aligned with the runtime anchor.
        points=bounds()
        pivot=(min((v-center).dot(up) for v in points) if species!="fish" or row==4 else 0)
        if species=="heron" and row==4: pivot=0
        target=center+right*((min(xs)+max(xs))*.5)+up*(pivot+(anchor-.5)*vertical)
        cam.location=target+side*extent*4
        scene.render.resolution_x=w*2;scene.render.resolution_y=h*2
        scene.render.filepath=str((out/f"{row}-{i}.png").resolve())
        bpy.ops.render.render(write_still=True)
print("Rendered",sum(map(len,rows)),"frames to",out)
