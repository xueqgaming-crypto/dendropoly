# Wildlife in the current build

The production renderer uses a shared, mipmapped 2048×2048 WebP atlas. The map, first-person view and specimen viewer share the same source regions for large mammals, fish and herons. Each 128 px square uses UV coordinates in half-resolution units. The WebGL batch draws animated impostors. The meshes used to render them are offline sources. Close views have the same side-view limitation as distant ones.

## Attribution and slots

The following items are derived from [Mint's CC0 1.0 model library](https://mint.gg/free-3d-models). The first nine blocks in woodland.webp contain 25 cells each, ordered by state then phase. The three deer skins use separate meshes. Young bears use a scaled adult.

| Block | Source |
| --- | --- |
| 0 | [White-tailed buck](https://mint.gg/free-3d-models/white-tailed-deer-buck) |
| 1 | [White-tailed doe](https://mint.gg/free-3d-models/white-tailed-doe) |
| 2 | [Black bear](https://mint.gg/free-3d-models/black-bear) |
| 3 | [Mountain lion](https://mint.gg/free-3d-models/mountain-lion) |
| 4 | [Largemouth bass](https://mint.gg/free-3d-models/largemouth-bass) |
| 5 | [Cottontail rabbit](https://mint.gg/free-3d-models/cottontail-rabbit) |
| 6 | [Grey heron](https://mint.gg/free-3d-models/grey-heron), with four flight frames from the game's illustrated animation |
| 7 | [Spotted fawn](https://mint.gg/free-3d-models/spotted-fawn) |
| 8 | [Barn swallow](https://mint.gg/free-3d-models/barn-swallow), forward view |

The last row used by the atlas includes twelve cells from the project's supplied “Macro motion atlas: worms, Daphnia, termites” artwork. These are worm, water flea and soldier termite sequences, four cells each. The supplied art and existing Yuzu illustration retain their project rights. No independent public domain grant is implied. Workers use workers.webp, eight views rendered from the Mint termite worker asset identified in scripts/fetch-wildlife-models.mjs. Existing articulated geometry remains for bees, side-view swallows, bobcats, raids and fallback rendering.

## Build

The game no longer runs a GLB loader or a second Three.js rendering pass to prepare skins. Docker builds and the local server bundle the finished WebP files directly. The GLB fetch helper and Three.js baker are offline tools only. The existing Quaternius stylized Deer.glb (Ultimate Animated Animal Pack, CC0) remains in source for reference. It is no longer served by the production build.

The grey heron is a visual substitute for a great blue heron. The atlas bakes vertex motion from static sources, without runtime skeletal animation or terrain foot IK. Never describe this build as fully rigged. For new authored motion, preserve cell order and foot line (91% of the cell for standing poses, 50% for fish and flight). Confirm that transparent edges do not sample adjacent cells.
