from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':1024,'height':640})
 t.on('pageerror',lambda e: print(str(e)[:150]))
 t.add_init_script("""window.framesMs=[];window.calls=0;let last;requestAnimationFrame(function frame(n){if(last)framesMs.push(n-last);last=n;requestAnimationFrame(frame)});for(let k of ['drawArrays','drawElements']){let a=WebGLRenderingContext.prototype,fn=a[k];a[k]=function(...args){calls++;return fn.apply(this,args)}}""")
 t.add_init_script('let rngState=23;Math.random=()=>((rngState=Math.imul(1664525,rngState)+1013904223)>>>0)/4294967296')
 t.goto('http://127.0.0.1:8080')
 t.wait_for_timeout(2500)
 print(t.locator('body').inner_text()[:400],flush=True)
 t.screenshot(path=sys.argv[1]+'.png')
 if len(sys.argv)>2:
  t.get_by_text(sys.argv[2],exact=True).first.click(timeout=4000)
  t.wait_for_timeout(3000)
  t.evaluate('framesMs=[];calls=0')
  t.wait_for_timeout(8000)
  print(t.evaluate('''()=>[framesMs.length,framesMs.reduce((a,b)=>a+b,0)/framesMs.length,calls,performance.memory.usedJSHeapSize,performance.getEntriesByType("resource").length,performance.getEntriesByType("navigation")[0].loadEventEnd,document.body.innerText.slice(0,250)]'''))
  t.screenshot(path=sys.argv[1]+'play.png')
