# Yuzu

The supplied tabby atlas is the pigment and proportion reference. From the repository root, use Python with NumPy, SciPy, scikit-image and Pillow to rebuild both skins.

```sh
python art/sculpt.py 1.2 /tmp/master.glb
python art/sculpt.py 1.65 /tmp/standard.glb
gzip -nc /tmp/master.glb | split -b 9500000 - src/models/yuzu-ultra.gz.
gzip -9nc /tmp/standard.glb > src/models/yuzu.glb.gz
node yuzu-import-test.mjs
```

The two ultra files are consecutive parts of a gzip stream. To open the master in Blender, run `cat src/models/yuzu-ultra.gz.aa src/models/yuzu-ultra.gz.ab | gzip -dc > /tmp/Yuzu.glb`. The breathing track is embedded. Gameplay poses and bone constraints run in src/yuzu-import.mjs. Color is baked into the vertices. The master and standard mesh share bone names.

Railway runs local.mjs which serves both assets. The browser caches the chosen mesh. Open Yuzu's journal and cycle Coat detail. Layer changes apply immediately. Reload after switching into or out of Ultra to change mesh density. The sprite supports initialization and browsers lacking GPU skinning. Adjust the model URL version when rebaking.

Known limitations include soft facial detail under extreme zoom, approximate paw contacts on slopes and procedural rest transitions. Sound events are not wired to gaze.
