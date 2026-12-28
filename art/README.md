# Yuzu — illustrated 3D guardian

The original orange-and-cream anime sprite guides the palette and proportions. The 3D mesh has continuous smooth surfaces, a tapered tabby tail, rounded amber eyes, a burgundy scarf and a shared 36-bone skeleton. It uses authored vertex pigments and lightweight cel shading; no fur cards or photoreal microcoat. Far-view and WebGL fallback still use the original sprite.

From the repository root (requires NumPy, SciPy, scikit-image and Pillow):
```sh
python art/sculpt.py 2.15 /tmp/standard.glb
python art/sculpt.py 1.55 /tmp/master.glb
gzip -9nc /tmp/standard.glb > src/models/yuzu.glb.gz
gzip -9nc /tmp/master.glb > /tmp/yuzu-master.gz
python - <<'PY'
from pathlib import Path
b=Path('/tmp/yuzu-master.gz').read_bytes()
n=len(b)//2
Path('src/models/yuzu-ultra.gz.aa').write_bytes(b[:n])
Path('src/models/yuzu-ultra.gz.ab').write_bytes(b[n:])
PY
node yuzu-import-test.mjs
node bundle.mjs
```

The ultra files are consecutive parts of one gzip stream. To inspect the actual mesh in Blender, concatenate and decompress them to a GLB. The same animated model is used in the map, terrain renderer and wildlife journal. The original anime sprite remains the loading fallback. Adjust the model URL version after rebaking. Gameplay behavior, shared movement, blessings and harvesting remain separate from rendering.
