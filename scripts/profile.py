"""Compare disposable local servers with a seeded Chromium session."""
import argparse
import json
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("prefix")
parser.add_argument("--port", type=int, default=3000)
parser.add_argument("--mobile", action="store_true")
args = parser.parse_args()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium",
                                args=["--enable-unsafe-swiftshader"])
    width, height = (390, 844) if args.mobile else (1024, 640)
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=args.mobile)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(str(r.status) + " " + r.url) if r.status >= 400 else None)
    page.add_init_script("""
        let rngState=23
        Math.random=()=>((rngState=Math.imul(1664525,rngState)+1013904223)>>>0)/4294967296
        window.framesMs=[];window.calls=0
        let last
        requestAnimationFrame(function frame(n){
            if(last)framesMs.push(n-last)
            last=n
            requestAnimationFrame(frame)
        })
        for(const k of ['drawArrays','drawElements']){
            const proto=WebGLRenderingContext.prototype,fn=proto[k]
            proto[k]=function(...args){calls++;return fn.apply(this,args)}
        }
    """)
    session = page.context.new_cdp_session(page)
    session.send("Performance.enable")

    def task_time():
        return next(m["value"] for m in session.send("Performance.getMetrics")["metrics"]
                    if m["name"] == "TaskDuration")

    page.goto(f"http://127.0.0.1:{args.port}")
    page.wait_for_timeout(2500)
    page.screenshot(path=args.prefix+".png")
    begin = page.locator("#begin")
    begin.tap() if args.mobile else begin.click()
    page.wait_for_url("**/?world=*")
    page.wait_for_timeout(3000)
    page.evaluate("framesMs=[];calls=0")
    start = task_time()
    page.wait_for_timeout(8000)
    elapsed = task_time()-start
    stats = page.evaluate("""()=>({
        samples:framesMs.length,
        meanMs:framesMs.reduce((a,b)=>a+b,0)/framesMs.length,
        p95Ms:framesMs.sort((a,b)=>a-b)[Math.floor(framesMs.length*.95)],
        webgl1Calls:calls,heap:performance.memory.usedJSHeapSize,
        resources:performance.getEntriesByType('resource').length,
        loadMs:performance.getEntriesByType('navigation')[0].loadEventEnd,
        audioReady:music.readyState,seed:valleySeed
    })""")
    print(json.dumps(dict(stats, taskSeconds=elapsed, browser=browser.version, errors=errors)), flush=True)
    page.screenshot(path=args.prefix+"play.png")
    if not args.mobile:
        space = page.evaluate("""()=>{
            document.getElementById('welcomeMiso')?.remove()
            wide=1
            const start=performance.now()
            systemView(ctx,start)
            return {firstDrawMs:performance.now()-start,worlds:starHits.length}
        }""")
        print(json.dumps(space))
        assert space["worlds"] == 32
        page.screenshot(path=args.prefix+"space.png")
    browser.close()
    assert not errors and stats["samples"] and stats["seed"] == 244982
