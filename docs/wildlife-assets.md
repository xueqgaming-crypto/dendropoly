# Production wildlife assets

Use licensed textured rigged GLBs matching the actual species: white-tailed deer, American black bear, cottontail, cougar, great blue heron, bluegill. Do not substitute unrelated species or publish assets without a valid redistribution license. Keep Yuzu's original sprite and the current termite atlas intact until their own assets are approved.

## Offline asset workflow

1. Source or sculpt the mesh; retain albedo, normal and roughness maps. Rig it and supply five in-place clips matching the rows in `wildlifeStates` in src/fauna.js. For example deer: Idle, Walk, Run, Graze, Rest. A separate metadata JSON lists the exact imported action names in row order, and the model's forward and side vectors in Blender coordinates.
2. Run Blender 4.2+ headless: `blender -b -t 4 --python scripts/bake-wildlife.py -- model.glb deer actions.json frames/deer`.
3. Install Pillow in system Python and run `python3 scripts/pack-wildlife.py deer frames/deer`. Inspect all five cycles for clipping, foot contact, lighting, alpha and facing before committing the resulting src/wildlife-deer.webp. Keep source/license records with the art.
4. The standard bundle embeds any supplied wildlife-SPECIES.webp. The client validates all cells, installs the authored species atlas and prioritizes it in both gameplay camera modes. The existing herd engine continues selecting row and frame. Missing/invalid species files retain the working fallback. The in-browser procedural bake cannot overwrite a loaded authored atlas.
5. This is a lightweight animated impostor path, not a runtime GLB/skeleton renderer. Full close-up mesh inspection still needs a dedicated GLB rendering pipeline. Do not represent baked sprites as live 3D meshes.

No external art binaries have been acquired or approved yet. Example candidate references (not imported): https://mint.gg/free-3d-models/white-tailed-deer-buck (static CC0); https://mint.gg/free-3d-models/white-tailed-doe (static CC0); https://mint.gg/free-3d-models/black-bear (static CC0). Rigging and animation are required before baking. Avoid substituting red deer or grizzly bears for the project's species.
