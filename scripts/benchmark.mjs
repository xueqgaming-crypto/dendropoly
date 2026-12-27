// Run against a local npm start server, with Playwright installed separately.
// Synthetic preview only. Never joins a saved world or sends gameplay actions.
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || void 0, args: ["--enable-precise-memory-info", ...process.env.SOFTWARE ? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] : []] });
try {
  const pg = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  pg.on("pageerror", console.error);
  await pg.addInitScript(() => {
    window.setInterval = window.requestAnimationFrame = () => 0;
  });
  await pg.goto("http://localhost:" + (process.env.PORT || 8080) + "/?new");
  await pg.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    valleySeed = 457123;
    P.mode = "surface";
    S.w.bareStart = false;
    pos = [7.5, surfaceY(7.5, 7.5, 0) + 0.33, 7.5];
    cameraY = pos[1];
    yaw = 0.35;
    pitch = -0.12;
    S.w.miso = { from: 170, to: 170, start: 0, arrive: 5, power: 1 };
    window.calls = 0;
    window.verts = 0;
    let proto = WebGLRenderingContext.prototype;
    let original = proto.getExtension, tracked = /* @__PURE__ */ new WeakSet();
    proto.getExtension = function(name) {
      let e = original.call(this, name);
      if (e && !tracked.has(e)) {
        tracked.add(e);
        for (let k of ["multiDrawArraysWEBGL", "drawArraysInstancedANGLE", "drawElementsInstancedANGLE"]) if (e[k]) {
          let f = e[k];
          e[k] = function(...a) {
            calls++;
            if (k === "multiDrawArraysWEBGL") {
              for (let i = 0; i < a[5]; i++) verts += a[3][i + a[4]];
            } else verts += k === "drawArraysInstancedANGLE" ? a[2] * a[3] : a[1] * a[4];
            return f.apply(this, a);
          };
        }
      }
      return e;
    };
    for (let k of ["drawArrays", "drawElements"]) {
      let f = proto[k];
      proto[k] = function(...args) {
        calls++;
        verts += args[k === "drawArrays" ? 2 : 1];
        return f.apply(this, args);
      };
    }
  });
  console.log("scene, GPU ms, index, residents, throughput fps, CPU submit ms, draw API calls, submitted vertices, heap bytes, animals in view, GL error");
  const names = ["forest", "herd", "settlement", "cleared"];
  for (const [index, scene] of names.entries()) {
    const sample = await pg.evaluate(async (s) => {
      let w = S.w;
      for (let i = 0; i < 324; i++) {
        let kind = s === 2 && i >= 150 && i < 220 && i % 18 >= 6 && i % 18 < 13 ? "home" : "grove";
        w.tiles[i] = { kind, id: 0, growth: 1 };
        if (s === 3) {
          w.erased ??= {};
          w.erased[i] = true;
          delete w.tiles[i];
        }
      }
      terrainTiles = w.tiles;
      w.life.deer = s === 1 ? 72 : 0;
      w.life.bear = s === 1 ? 40 : 0;
      populate();
      if (s === 1) {
        for (let a of residents) if (!a.wild) {
          a.x = 7.55 + a.seed % 7 * 0.26;
          a.z = 8.45 + Math.floor(a.ordinal / 7) * 0.26;
          a.site = indexAt(a.x, a.z);
        }
      }
      worldRevision++;
      let iTime = 0;
      let frame = () => {
        iTime += 17;
        if (!perspective(1e4 + s * 110 + iTime)) throw Error("GL failed");
        fauna(ctx, 17e11 + iTime, false);
        guardianView(ctx, 17e11 + iTime, false);
      };
      frame();
      // Give the lazy GLB loader two task turns before timed draws.
      for (let warm = 0; warm < 3; warm++) {
        await new Promise(resolve => setTimeout(resolve, 240));
        frame();
      }
      valley.hidden = false;
      cache.hidden = true;
      let gl = valley.getContext("webgl"), ext = gl.getExtension("EXT_disjoint_timer_query");
      let cpu = 0, n = 5, arr = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, arr);
      let q = ext?.createQueryEXT();
      ext?.beginQueryEXT(ext.TIME_ELAPSED_EXT, q);
      let start = performance.now();
      calls = verts = 0;
      for (let i = 0; i < n; i++) {
        let t = performance.now();
        frame();
        cpu += performance.now() - t;
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, arr);
      }
      let elapsed = performance.now() - start;
      ext?.endQueryEXT(ext.TIME_ELAPSED_EXT);
      await new Promise((r) => setTimeout(r, 150));
      return [ext?.getQueryObjectEXT(q, ext.QUERY_RESULT_AVAILABLE_EXT) && !gl.getParameter(ext.GPU_DISJOINT_EXT) ? ext.getQueryObjectEXT(q, ext.QUERY_RESULT_EXT) / n / 1e6 : null, s, residents.length, n * 1e3 / elapsed, cpu / n, calls / n, verts / n, performance.memory.usedJSHeapSize, beamAnimals.length, gl.getError()];
    }, index);
    console.log(scene, ...sample);
  }
} finally {
  await browser.close();
}
