"""Diagnose Three.js gallery state — check textures, camera, and photo mesh visibility."""
import asyncio, os
from playwright.async_api import async_playwright

URL = "https://fdc535b3-f4cb-4d46-ab99-c1d44166442a.preview.emergentagent.com/"
OUT = "/app/scripts/p3_diag"
os.makedirs(OUT, exist_ok=True)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
        )
        ctx = await browser.new_context(viewport={"width":1440,"height":900})
        page = await ctx.new_page()
        page.on("console", lambda m: print("CONSOLE:", m.type, m.text[:200]))
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.wait_for_timeout(4000)

        # Wait for loading hide
        for i in range(20):
            hidden = await page.evaluate("() => document.querySelector('[data-testid=\"loading-screen-overlay\"]')?.classList.contains('is-hidden')")
            if hidden: break
            await page.wait_for_timeout(500)
        print(f"Loading hidden after ~{i*0.5}s")

        # Check preload tags actually 200'd
        preload_status = await page.evaluate("""async () => {
            const links = Array.from(document.head.querySelectorAll('link[rel=preload][as=image]'));
            const results = [];
            for (const l of links) {
                const url = l.href;
                try {
                    const r = await fetch(url, {method:'HEAD'});
                    results.push({url: url.split('/').pop(), status: r.status, ct: r.headers.get('content-type')});
                } catch(e) {
                    results.push({url: url.split('/').pop(), error: String(e)});
                }
            }
            return results;
        }""")
        print("Preload HEAD checks:")
        for r in preload_status: print("  ", r)

        # Test: create an Image() for one photo and see if it decodes
        img_test = await page.evaluate("""() => new Promise(res => {
            const img = new Image();
            img.onload = () => res({ok:true, w:img.naturalWidth, h:img.naturalHeight});
            img.onerror = (e) => res({ok:false, err: String(e)});
            img.src = '/photos/prewed/pre-1.jpg';
        })""")
        print("Direct Image() load test:", img_test)

        # Scroll to middle of gallery
        bounds = await page.evaluate("""() => {
            const s = document.querySelector('.gallery-stage');
            return {top: s.offsetTop, height: s.offsetHeight};
        }""")
        print("Gallery bounds:", bounds)
        await page.evaluate(f"window.scrollTo(0, {bounds['top'] + bounds['height']*0.35})")
        await page.wait_for_timeout(2500)

        # Sample WebGL / scene state
        scene_state = await page.evaluate("""() => {
            const cnv = document.querySelector('[data-testid="lensaura-canvas"]');
            const gl = cnv.getContext('webgl2') || cnv.getContext('webgl');
            const glInfo = gl ? {
                vendor: gl.getParameter(gl.VENDOR),
                renderer: gl.getParameter(gl.RENDERER),
                version: gl.getParameter(gl.VERSION),
                canvasSize: [cnv.width, cnv.height],
                cssSize: [cnv.clientWidth, cnv.clientHeight],
                opacity: getComputedStyle(cnv).opacity,
            } : {none:true};
            return {gl: glInfo, scrollY: window.scrollY};
        }""")
        print("WebGL info:", scene_state)

        # Sample the canvas' rendered pixels (full canvas)
        pixel_scan = await page.evaluate("""() => {
            const cnv = document.querySelector('[data-testid="lensaura-canvas"]');
            const gl = cnv.getContext('webgl2') || cnv.getContext('webgl');
            if (!gl) return null;
            const w = cnv.width, h = cnv.height;
            const buf = new Uint8Array(w*h*4);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
            let bright = 0, dark = 0, mid = 0, red=0, warm=0, white=0;
            for (let i=0; i<buf.length; i+=4) {
                const r=buf[i],g=buf[i+1],b=buf[i+2];
                const lum = (r+g+b)/3;
                if (lum < 20) dark++;
                else if (lum > 200) bright++;
                else mid++;
                if (r>b+30 && r>100) warm++;
                if (r>200 && g>200 && b>200) white++;
            }
            const total = w*h;
            return {total, darkFrac: (dark/total).toFixed(3), midFrac: (mid/total).toFixed(3), brightFrac: (bright/total).toFixed(3), warmFrac: (warm/total).toFixed(3), whiteFrac: (white/total).toFixed(3)};
        }""")
        print("Pixel scan at 35% into gallery:", pixel_scan)

        await page.screenshot(path=f"{OUT}/mid_gallery.png", full_page=False, timeout=15000)

        # Scroll to end of gallery
        await page.evaluate(f"window.scrollTo(0, {bounds['top'] + bounds['height']*0.75})")
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f"{OUT}/late_gallery.png", full_page=False, timeout=15000)
        pixel_scan2 = await page.evaluate("""() => {
            const cnv = document.querySelector('[data-testid="lensaura-canvas"]');
            const gl = cnv.getContext('webgl2') || cnv.getContext('webgl');
            const w = cnv.width, h = cnv.height;
            const buf = new Uint8Array(w*h*4);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
            let dark = 0, warm = 0, bright = 0, white = 0;
            for (let i=0; i<buf.length; i+=4) {
                const r=buf[i],g=buf[i+1],b=buf[i+2];
                const lum = (r+g+b)/3;
                if (lum < 20) dark++;
                else if (lum > 200) bright++;
                if (r>b+30 && r>100) warm++;
                if (r>200 && g>200 && b>200) white++;
            }
            const total = w*h;
            return {darkFrac: (dark/total).toFixed(3), brightFrac: (bright/total).toFixed(3), warmFrac: (warm/total).toFixed(3), whiteFrac: (white/total).toFixed(3)};
        }""")
        print("Pixel scan at 75% into gallery:", pixel_scan2)

        await browser.close()

asyncio.run(main())
