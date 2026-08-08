"""Verify gallery scroll behavior in real Chrome — no clicks required, photos must appear as we scroll."""
import asyncio, os
from playwright.async_api import async_playwright

URL = "https://fdc535b3-f4cb-4d46-ab99-c1d44166442a.preview.emergentagent.com/"
OUT = "/app/scripts/p3_scroll"
os.makedirs(OUT, exist_ok=True)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required",
                  "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
        )
        ctx = await browser.new_context(viewport={"width":1440,"height":900})
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        page.on("console", lambda m: print("CONSOLE:", m.type, m.text) if m.type in ("error","warning") else None)

        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.wait_for_timeout(4000)

        # Wait for loading overlay to hide
        for i in range(20):
            hidden = await page.evaluate("() => document.querySelector('[data-testid=\"loading-screen-overlay\"]')?.classList.contains('is-hidden')")
            if hidden: break
            await page.wait_for_timeout(500)
        print(f"Loading hidden after {i*0.5}s: {hidden}")

        # Get gallery stage bounds
        bounds = await page.evaluate("""() => {
            const stage = document.querySelector('.gallery-stage');
            return { top: stage.offsetTop, height: stage.offsetHeight, docH: document.body.scrollHeight, winH: window.innerHeight };
        }""")
        print("Bounds:", bounds)

        # Scroll gradually through the gallery — 15 steps, no clicks
        start_y = bounds["top"] - 100
        end_y = bounds["top"] + bounds["height"] - bounds["winH"] // 2
        steps = 15
        for i in range(steps + 1):
            y = start_y + (end_y - start_y) * (i / steps)
            await page.evaluate(f"window.scrollTo(0, {y})")
            await page.wait_for_timeout(700)  # let ScrollTrigger + render loop catch up
            state = await page.evaluate("""() => {
                const cnv = document.querySelector('[data-testid="lensaura-canvas"]');
                const cs = getComputedStyle(cnv);
                return {
                    scrollY: window.scrollY,
                    canvasOpacity: cs.opacity,
                    pe: cs.pointerEvents,
                };
            }""")
            # Sample canvas pixel brightness via WebGL readPixels
            pixel_stats = await page.evaluate("""() => {
                const cnv = document.querySelector('[data-testid="lensaura-canvas"]');
                const gl = cnv.getContext('webgl2') || cnv.getContext('webgl');
                if (!gl) return null;
                const w = cnv.width, h = cnv.height;
                // sample a strip across center
                const sw = 200, sh = 200;
                const x = (w - sw) >> 1, y = (h - sh) >> 1;
                const buf = new Uint8Array(sw*sh*4);
                gl.readPixels(x, y, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
                let rSum=0,gSum=0,bSum=0,whiteCount=0,nonBlackCount=0;
                for (let i=0;i<buf.length;i+=4) {
                    const r=buf[i],g=buf[i+1],b=buf[i+2];
                    rSum+=r; gSum+=g; bSum+=b;
                    if (r>230 && g>230 && b>230) whiteCount++;
                    if (r>15 || g>15 || b>15) nonBlackCount++;
                }
                const n = sw*sh;
                return {
                    avgR: (rSum/n).toFixed(1), avgG: (gSum/n).toFixed(1), avgB: (bSum/n).toFixed(1),
                    whiteFrac: (whiteCount/n).toFixed(3),
                    nonBlackFrac: (nonBlackCount/n).toFixed(3),
                };
            }""")
            print(f"step {i:2d} y={state['scrollY']:5} opac={state['canvasOpacity']} pe={state['pe']} px={pixel_stats}")
            try:
                await page.screenshot(path=f"{OUT}/step_{i:02d}.png", full_page=False, timeout=8000, animations="disabled")
            except Exception as e:
                print(f"  cap fail: {e}")

        await browser.close()

asyncio.run(main())
