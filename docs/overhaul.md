# Valley refinement checklist

- [x] A. Baseline at 6f29f29. 28 test files, build, artifact and local join passed.
- [ ] B. Shore rendering, terrain sampling, adaptive and fixed graphics budgets.
- [ ] C. Companion, wildlife and researchers.
- [ ] D. Progression and cinematic events.
- [ ] E. First objective, audio startup, controls and multiplayer.
- [ ] F. Repeat browser capture and regression suite.
- [ ] G. Production artifact and Railway verification.

Node 22 bundles shared simulation and server code into worker/index.js and concatenates browser scripts into the page. Railway runs local.mjs with SQLite via Docker. Cloudflare uses the separate worker artifact with D1. Map rendering caches Canvas terrain, surface uses WebGL with a Canvas fallback. Both share projection and interaction state. Keep the fallback. Three r180 serves the offline wildlife baker. Yuzu uses r160 with an esbuild alias. Keep the baker in development only. Existing wildlife reduction and parcel localization have dedicated regression tests.

For disposable profiling use DATABASE_PATH=:memory: npm run dev. With Python Playwright and system Chromium run
`python scripts/profile.py docs/comparison/before 'Begin civilization →'` and repeat with after. This seeds browser random draws for comparison only. Do not point the harness at live saves.
