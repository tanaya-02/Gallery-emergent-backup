import asyncio, os, json
from playwright.async_api import async_playwright

URL = "https://fdc535b3-f4cb-4d46-ab99-c1d44166442a.preview.emergentagent.com/"
OUT = "/app/scripts/p3_verify"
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
        page.on("pageerror", lambda e: print("PAGEERROR:", e))

        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        # Wait for loading overlay to hide (all textures done)
        for i in range(20):
            hidden = await page.evaluate("() => document.querySelector('[data-testid=\"loading-screen-overlay\"]')?.classList.contains('is-hidden')")
            if hidden: break
            await page.wait_for_timeout(500)
        print(f"Loading overlay hidden after ~{i*0.5}s")

        # Give the scene a beat to build if not already
        await page.wait_for_timeout(1500)

        state = await page.evaluate("() => window.__gallery ? window.__gallery.getState() : null")
        if not state:
            print("NO DEBUG HOOK — build may not have refreshed yet")
            await page.wait_for_timeout(3000)
            state = await page.evaluate("() => window.__gallery ? window.__gallery.getState() : null")
        print("Camera BEFORE scroll:", state["camera"] if state else None)
        photos = state["photos"] if state else []
        print(f"Total photos: {len(photos)}")
        loaded = [p for p in photos if p["hasMap"]]
        print(f"Photos with texture map at t=1.5s post-load: {len(loaded)} / {len(photos)}")
        for p in photos:
            print(f"  {p['id']:>4}: hasMap={p['hasMap']} color=#{p['color']} tex={p['textureImage']} visible={p['visible']} opacity={p['opacity']} z={p['z']}")

        # Scroll into gallery — cover different depths
        bounds = await page.evaluate("() => { const s=document.querySelector('.gallery-stage'); return {top:s.offsetTop, height:s.offsetHeight}; }")
        for frac in [0.05, 0.30, 0.55, 0.80]:
            y = bounds["top"] + bounds["height"] * frac
            await page.evaluate(f"window.scrollTo(0, {y})")
            await page.wait_for_timeout(1200)
            s = await page.evaluate("() => window.__gallery.getState()")
            n_loaded = sum(1 for p in s["photos"] if p["hasMap"])
            print(f"frac={frac:.2f} y={y:.0f} camera.z={s['camera']['z']:.2f} loaded={n_loaded}/{len(s['photos'])}")
            try:
                await page.screenshot(path=f"{OUT}/frac_{int(frac*100):02d}.png", full_page=False, timeout=8000, animations="disabled")
            except Exception as e:
                print("  cap fail:", e)

        # WITHOUT any click, sample if photos would ever render as white
        # by checking canvas pixels in a strip around center
        px = await page.evaluate("""() => {
            const cnv = document.querySelector('[data-testid="lensaura-canvas"]');
            const gl = cnv.getContext('webgl2') || cnv.getContext('webgl');
            if (!gl) return null;
            // sample center strip
            const w = cnv.width, h = cnv.height;
            const sw = Math.min(400, w), sh = Math.min(300, h);
            const x = (w - sw) >> 1, y = (h - sh) >> 1;
            const buf = new Uint8Array(sw*sh*4);
            gl.readPixels(x, y, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
            let dark=0, mid=0, white=0, r_avg=0, g_avg=0, b_avg=0;
            for (let i=0;i<buf.length;i+=4) {
                const r=buf[i], g=buf[i+1], b=buf[i+2];
                r_avg+=r; g_avg+=g; b_avg+=b;
                const lum = (r+g+b)/3;
                if (lum < 20) dark++;
                else if (r>230 && g>230 && b>230) white++;
                else mid++;
            }
            const n = sw*sh;
            return {darkFrac: (dark/n).toFixed(3), midFrac: (mid/n).toFixed(3), whiteFrac: (white/n).toFixed(3),
                    avgRGB: [(r_avg/n).toFixed(1),(g_avg/n).toFixed(1),(b_avg/n).toFixed(1)]};
        }""")
        print("Center-strip pixel scan at end:", px)

        await browser.close()

asyncio.run(main())
