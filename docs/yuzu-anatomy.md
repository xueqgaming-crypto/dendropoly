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

## Raja-specific realistic appearance
The latest appearance was reconstructed specifically from Raja's photographs
on [her owner's official reference page](https://www.outdoorsavannah.com/raja/),
including the close-up, cat shelf, outdoor harness and feather-wand views.
No image from the prior anime cat is used for the active Yuzu renderer.
Her green eyes, darker agouti coat, three neck bands, asymmetric dense spots,
striped legs, tawny pads, pale lower muzzle, black tail tip and upright,
pink-beige cupped ears are authored on the new anatomical geometry. Fine
directions of short hair are added by a shared mipmapped 256×256 texture in
the valley and guide. No fur cards or additional draw calls are needed.
This is an original 3D reference-based approximation, not a photographic
scan or extraction of proprietary video frames.

The 2D compatibility fallback is also rendered from the exact current rig:
```sh
node art/render_raja_fallback.mjs /tmp/raja-atlas
python art/render_raja_fallback.py /tmp/raja-atlas
```

## Photo-fit revision
The synthetic coat is replaced by a photo-derived albedo. The generated
photographic reference, `art/raja-photo-reference.png`, is based specifically
on the owner's Raja photographs referenced above, with no harness or props.
It is a new reference reconstruction, not an original photograph or a
photogrammetric scan. The body and tail dimensions were refitted to the
standing profile; separate landmark-calibrated side and frontal UVs blend
according to the undeformed normal. Eye crops are projected on the independent
blinking eye meshes, while the underlying face is inpainted. The live game
fetches only the compact (2048 × 1024) WebP atlas. The 36-joint skeleton and
ground-aware gait still operate on the full 3D mesh.

To reconstruct:
```sh
python art/raja_anatomy.py .0065 /tmp/raja-neutral.glb
python art/bake_raja_photo.py /tmp/raja-neutral.glb /tmp/raja-standard.glb src/models/yuzu-coat.webp
gzip -n -7 -c /tmp/raja-standard.glb > src/models/yuzu.glb.gz
python art/raja_anatomy.py .0048 /tmp/raja-neutral-ultra.glb
python art/bake_raja_photo.py /tmp/raja-neutral-ultra.glb /tmp/raja-ultra.glb src/models/yuzu-coat.webp
gzip -n -7 -c /tmp/raja-ultra.glb > /tmp/raja-ultra.gz
python - <<'PY'
from pathlib import Path
data = Path('/tmp/raja-ultra.gz').read_bytes()
mid=(len(data)+1)//2
Path('src/models/yuzu-ultra.gz.aa').write_bytes(data[:mid])
Path('src/models/yuzu-ultra.gz.ab').write_bytes(data[mid:])
PY
node art/render_raja_fallback.mjs /tmp/raja-atlas
python art/render_raja_fallback.py /tmp/raja-atlas
```

## Proportion polish
The final bind-space pass preserves the photo texture and existing UVs. The
head is 8.5% longer, 7.5% taller and 11% wider at its core, ears are shortened
relative to the enlarged skull, and upper leg cross-sections are expanded
while the lower leg segments taper into unchanged paws. Two controlled
Taubin passes smooth the connected surface, and the neutral facial pivots
and inverse bind matrices are updated together. The swing also eases into
and out of contact, with a higher close-view moving preview cadence.
Apply this after the photo bake for both resolutions:
```sh
python art/polish_raja_fit.py /tmp/raja-standard.glb /tmp/raja-polished.glb
python art/polish_raja_fit.py /tmp/raja-ultra.glb /tmp/raja-polished-ultra.glb
```
Then compress these final assets and render the compatibility atlas as above.

## Smaller eyes and ears
A targeted final photo-mesh pass reduces both corneal surfaces by 20% in
width and height, gently fits the surrounding orbital skin, and reduces
the exposed ear height by 28% and ear width by 14%. The rest of the body,
all joints, paint, photo UVs, and gait remain unchanged. Apply after the
proportion polish:
```sh
python art/resize_raja_features.py /tmp/raja-polished.glb /tmp/raja-final.glb
python art/resize_raja_features.py /tmp/raja-polished-ultra.glb /tmp/raja-final-ultra.glb
```
