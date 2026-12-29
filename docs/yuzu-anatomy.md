# Yuzu: anatomical model
The deployed guardian now uses a new original continuous feline sculpt, rather than the previous sprite-derived or rounded painted model. Reference: Raja, the Savannah–Bengal cat from Outdoor Savannah. This is an independent interpretation, not a scan of that animal.

The shared standard and ultra meshes contain a proportioned rib cage, lumbar taper, independent pelvic and scapular muscles, digitigrade fore/hind limbs, sculpted ears and cheekbones, fitted convex eyes, whisker tubes and a progressively tapered tail. A 36-joint neutral skeleton is authored alongside the surface. The runtime poses derive from those bind landmarks, and the terrain-aware IK solver uses the actual segment lengths. The mesh is opaque and has no camera-facing sprite, fur-card or texture dependency.

## Rebuild
From repository root, with Python NumPy, SciPy and scikit-image installed:
```sh
python art/raja_anatomy.py .0065 /tmp/yuzu-standard.glb
python art/raja_anatomy.py .0048 /tmp/yuzu-ultra.glb
gzip -n -7 -c /tmp/yuzu-standard.glb > src/models/yuzu.glb.gz
gzip -n -7 -c /tmp/yuzu-ultra.glb > /tmp/yuzu-ultra.glb.gz
python - <<'PY'
from pathlib import Path
data = Path('/tmp/yuzu-ultra.glb.gz').read_bytes()
mid = (len(data)+1)//2
Path('src/models/yuzu-ultra.gz.aa').write_bytes(data[:mid])
Path('src/models/yuzu-ultra.gz.ab').write_bytes(data[mid:])
PY
```
`npm test` verifies the continuous watertight mesh, skin weights, paired eyes, foot contacts, actual deformed skin, leap apex and recovery, animation, projection and map triangle budgets. Standard and ultra share identical gameplay logic. Runtime gait remains procedural rather than baked into GLB clips; the GLBs include the breathing clip.

Original code and assets remain in repository history for rollback.
