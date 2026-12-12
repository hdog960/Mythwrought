"""Run from repository root: python tests/polish/photo/browser_capture.py.
Requires installed Python Playwright and Chromium (CHROMIUM override supported).
Serves only the local checkout; no external dependencies or network requests.
"""
import functools
import http.server
import os
import threading
from playwright.sync_api import sync_playwright

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.getcwd()))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'), args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 800, 'height': 700}, accept_downloads=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{server.server_port}/tests/polish/photo/demo.html')
        page.wait_for_function('!!window.photoFixture')
        button = lambda name: page.get_by_role('button', name=name, exact=True)
        state = lambda: page.evaluate('photoFixture.hostState')
        initial = state()
        assert page.evaluate('photoFixture.gl.getContextAttributes().preserveDrawingBuffer') is False
        page.evaluate('photoFixture.hostState.recording=true')
        button('Photo mode').click()
        assert button('Photo mode').is_visible() and not state()['leased']
        page.evaluate('photoFixture.hostState.recording=false')
        button('Photo mode').click()
        assert page.evaluate('document.activeElement.textContent') == 'Exit photo mode'
        assert not state()['actions'] and not state()['cosmetics'] and not page.locator('[data-hud]').is_visible()
        page.get_by_role('slider').fill('90')
        assert state()['fov'] == 90
        button('Capture photo').click()
        page.wait_for_function("photoFixture.session.snapshot().state==='ready'")
        page.wait_for_function("document.querySelector('img').complete && document.querySelector('img').naturalWidth===320")
        pixels = page.evaluate('''async()=>{const p=photoFixture.session.snapshot().preview;const b=await createImageBitmap(p.blob);const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const ctx=c.getContext('2d');ctx.drawImage(b,0,0);const rgba=Array.from(ctx.getImageData(160,90,1,1).data);b.close();return {width:p.width,height:p.height,mime:p.mime,rgba,bytes:p.blob.size}}''')
        assert pixels['width']==320 and pixels['height']==180 and pixels['mime']=='image/png'
        assert pixels['rgba'] in ([0,127,255,255],[0,128,255,255]) and pixels['bytes']>0
        with page.expect_download() as download:
            button('Save photo').click()
        assert download.value.suggested_filename=='mythwrought-photo.png'
        assert page.evaluate('photoFixture.liveURLs.size')==1
        button('Capture photo').click()
        page.wait_for_function("photoFixture.session.snapshot().state==='ready'")
        assert page.evaluate('photoFixture.liveURLs.size')==1
        button('Exit photo mode').click()
        assert state()==initial and page.locator('[data-hud]').is_visible()
        assert page.evaluate('photoFixture.liveURLs.size')==0 and not page.locator('img').get_attribute('src')
        assert page.evaluate('document.activeElement.textContent')=='Photo mode'
        for event,target in [('orientationchange','window'),('pagehide','window'),('webglcontextlost',"document.querySelector('canvas')")]:
            button('Photo mode').click()
            page.evaluate(f"{target}.dispatchEvent(new Event('{event}'))")
            assert state()==initial and button('Photo mode').is_visible()
        button('Photo mode').click()
        page.evaluate("()=>{const b=Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Capture photo');b.click();window.dispatchEvent(new Event('resize'));}")
        assert state()==initial and page.evaluate('photoFixture.liveURLs.size')==0
        button('Photo mode').click()
        page.evaluate('photoFixture.controls.dispose()')
        assert state()==initial and page.locator('[data-controls]').locator('button').count()==0
        assert not errors, errors
        print('PASS WebGL2 PNG pixels/dimensions, download request, recorder exclusion, lease/FOV/focus restoration, replacement/exit URL cleanup, lifecycle interruptions, pending draw cancel and dispose;', pixels)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
