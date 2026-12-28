# Dendropoly refinement and verification

## Implementation checklist

- [x] A. Baseline at 6f29f29. All 28 original test files, build, validation and local join passed. Separated offline asset tooling from runtime dependencies.
- [x] B. Shared terrain vertex samples, water contours, scalable shadow buffers, fixed and automatic graphics budgets.
- [x] C. Guardian path reuse, on-demand illustrated poses, wildlife layer scaling and empty-list handling. Existing 80% reduction preserved.
- [x] D. Nearby council fallback, buffered controller taps, dispersed planet layout, shared planet noise, circular lens distortion and moving fracture front.
- [x] E. Shorter onboarding, greeting alignment, background score synthesis, material-dependent footsteps, trunk queries shared within movement substeps.
- [x] F. Local browser comparisons, SQLite restart test, production build, validation and 31 test files.
- [x] G. Docker image built locally and tested for page, engine and player join.
- [ ] Railway deployment and live verification.
- [ ] Further asset, animation, researcher AI, ecology, weather, progression and audio work. Full art review, extended multiplayer testing, real device and hardware performance validation remain open.

## Architecture

Node 22 bundles shared simulation and server code into worker/index.js and concatenates browser scripts into the page. Railway runs local.mjs with SQLite via Docker. Cloudflare uses the separate worker artifact with D1. Map rendering caches Canvas terrain. The surface uses WebGL 1 with a Canvas fallback. Both share projection and interaction state. The wildlife baker uses Three r180 offline. The Yuzu import path uses r160 via an esbuild alias. Moving r180 to development excludes its 33 MiB installed tree from production without changing the loader. No external assets were added. Existing attribution is in [wildlife-assets.md](wildlife-assets.md).

## Local comparison

For a disposable server run `PORT=3000 DATABASE_PATH=:memory: npm run dev`. With Python Playwright and system Chromium run `python scripts/profile.py /tmp/check` and repeat with `--mobile`. The script creates a local world. Use only with disposable data. For the old build run the same harness against that server. The harness fixes browser randomness for the preview, waits three seconds after joining and samples animation callbacks for eight seconds.

One sequential pair on a four-vCPU Xeon Platinum 8573C cloud container, Chromium 156.0.8078.79 with SwiftShader, 1024 × 640, seed 244982. The map comparison was taken after the terrain and startup changes, before the later space, controller, shadow, lens and footfall refinements.

| Early map | Before | After |
|---|---:|---:|
| Navigation load event | 3185 ms | 2476 ms |
| Mean animation interval | 18.81 ms | 19.55 ms |
| 95th percentile interval | 33.4 ms | 33.4 ms |
| Browser task duration in sample | 7.56 s | 7.29 s |
| JS heap snapshot | 14.22 MB | 13.72 MB |
| Resource timing entries | 25 | 23 |
| WebGL 1 drawArrays and drawElements calls | 19 | 19 |

The frame interval regressed slightly in this sample. These are short browser measurements. They exclude instanced draws and Canvas calls from the WebGL counters. They cannot establish GPU utilization, long-run memory stability or laptop frame rates. The emulated touch viewport at 390 × 844 averaged 17.20 ms. No page errors or HTTP failures were recorded by the map harness. The surface test logged GPU readback stall warnings. All five presets rendered with zero WebGL errors on inspection.

First synchronous systemView draw at full zoom fell from 472 ms to 126 ms in separate browser runs. The 32 globe centers all selected the correct world in the revised layout. This measures CPU-side submission and texture baking. First draw still exceeds a frame budget.

The final simulated-clock progression test completed 347 requests in 565 ms with 42,699 KiB peak sampled heap. Two HTTP players shared a grove and movement on a temporary SQLite file, then rejoined with their original identities after a server restart. Browser calls to the guided tap handler progressed through soil, fungus, worms, grove, oak and the neighboring plot. A physical gamepad was not tested.

## Captures

| Scene | Earlier | Revised |
|---|---|---|
| New valley | [Preview](comparison/before.png) | [Preview](comparison/after.png) |
| First objective | [Map](comparison/beforeplay.png) | [Map](comparison/afterplay.png) |
| Maximum zoom | [Rings](comparison/beforespace.png) | [Dispersed worlds](comparison/afterspace.png) |
| Staged gravity event | [First pass](comparison/collapse-first.png) | [Radial lens](comparison/collapse.png) |

[Touch preview](comparison/mobile.png) · [Touch join](comparison/mobileplay.png) · [Early grove](comparison/grove.png) · [First person](comparison/surface.png)

[Settlement](comparison/settlement.png), collapse and [fire precipitation](comparison/ash.png) use local, synthetic browser state in the actual renderer. These scenes exercise visual paths independently of progression. The two collapse frames differ in animation timing. No staged state was sent to production.

## Release and rollback

Run `NODE_ENV=production npm run build && npm run validate && npm test`. Railway uses the Dockerfile. The local managed network build used `docker build --secret id=build_ca,src=/etc/ssl/certs/ca-certificates.crt -t dendropoly:local-release .`. The optional proxy trust bundle is mounted during npm installation only. No TLS checks were disabled.

Before publishing, confirm the existing Railway service has its original persistent volume and DATABASE_PATH, one replica and a current backup. Verify the running deployment revision. The cloud proxy denied access to the public Railway hostname. No deployment or migration was performed. Roll back a failed release by redeploying the previously healthy Railway image with the same volume and configuration. Verify the homepage and a test-world reconnect. The source baseline is 6f29f29. No schema change requires a data rollback.

### Final Docker recheck

A separate run of the updated harness against the final local Docker image at seed 244982 recorded a 1765 ms navigation load, 454 animation intervals averaging 17.69 ms, 33.3 ms p95, 7.06 s of main-thread task time, 14.26 MB sampled heap, 24 resource entries, 19 counted WebGL 1 calls and a 154 ms first draw for 32 worlds. Audio reached readyState 4. No page errors or HTTP failures were recorded. Different server and cache conditions limit direct comparison with the paired run.
