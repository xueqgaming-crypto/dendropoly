# Wildlife in the current build

Nearby animals use lazy-loaded gzip GLBs in src/field, with weighted skinning in the game's existing WebGL context. The renderer limits detailed draws to four animals, two at reduced resolution. A shared mipmapped atlas and existing geometry cover the remaining animals, including heron flight. The rotatable field guide at /?new&wildlife requests one mesh at a time.

## Attribution and slots

The following items are derived from [Mint's CC0 1.0 model library](https://mint.gg/free-3d-models). The first nine blocks in woodland.webp contain 25 cells each, ordered by state then phase. The three deer skins use separate meshes. The atlas uses a scaled adult for young bears.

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

## Close models and rebuild

The first nine sources above also supply the close models. Additional Mint CC0 sources include the [brown bear cub](https://mint.gg/free-3d-models/brown-bear-cub) with darker fur, the [honey bee](https://mint.gg/free-3d-models/honey-bee) reshaped for a fuller body and the termite worker for both castes. The soldier has a modified head. The cub, bee and grey heron are visual approximations of the requested species. Earthworm and Daphnia meshes are original project work.

Run node scripts/field-meshes.mjs DIR with unpacked source GLBs named as in the script, then node scripts/pond-meshes.mjs and node field-test.mjs. The offline build uses ImageMagick. Runtime animation uses generated weights and procedural poses. Ground contacts are approximate. Texture compression uses embedded images and HTTP gzip. KTX2 is not included.
