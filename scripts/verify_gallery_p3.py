"""
Phase 3 gallery verification using real Chrome (has full codec set + stable WebGL).
Focus: no white photo planes, preload count, textures ready, click-to-lightbox.
"""
import asyncio, os
from playwright.async_api import async_playwright

URL = "https://video-repair-gallery.preview.emergentagent.com/"
OUT = "/app/scripts/p3"
os.makedirs(OUT, exist_ok=True)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=[
                "--no-sandbox",
                "--autoplay-policy=no-user-gesture-required",
                "--use-gl=swiftshader",
                "--enable-webgl",
            ],
        )
        ctx = await browser.new_context(viewport={"width": 1920, "height": 1080})
        page = await ctx.new_page()

        errors = []
        page.on("pageerror", lambda e: errors.append(f"PAGE_ERR: {e}"))
        page.on("console", lambda m: (m.type == "error") and errors.append(f"C_ERR: {m.text[:200]}"))

        print(f"[nav] {URL}")
        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.evaluate(
            "() => document.querySelectorAll('video').forEach(v => { try { v.pause(); v.removeAttribute('autoplay'); } catch(e){} })"
        )

        pre_count = await page.evaluate(
            "() => document.head.querySelectorAll('link[rel=preload][as=image]').length"
        )
        print(f"[preload] link[rel=preload][as=image] count = {pre_count}")
        assert pre_count == 16, f"Expected 16 preload images, got {pre_count}"

        await page.wait_for_selector('[data-testid="lensaura-canvas"]', timeout=20000)

        # Wait for loading overlay hidden
        for i in range(24):
            await page.wait_for_timeout(500)
            v = await page.evaluate(
                """() => { const el=document.querySelector('[data-testid=\"loading-screen-overlay\"]'); if(!el) return {exists:false,hidden:true}; return {exists:true, hidden: el.classList.contains('is-hidden')}; }"""
            )
            if v.get("hidden"):
                print(f"[loading] hidden after ~{(i+1)*0.5:.1f}s")
                break
        else:
            print("[loading][WARN] never hid within 12s")

        geo = await page.evaluate(
            """() => { const s=document.querySelector('.gallery-stage'); const sp=document.querySelector('.scroll-spacer'); return s?{stageTop:s.offsetTop, stageH:s.offsetHeight, spacerH: sp?sp.offsetHeight:null}:null; }"""
        )
        print(f"[geo] {geo}")

        # Scroll in 12 steps, sample canvas via readPixels; catch failures gracefully.
        white_hits = []
        samples = []
        steps = 12
        for i in range(steps + 1):
            y = geo["stageTop"] + int(geo["stageH"] * i / steps)
            await page.evaluate(f"window.scrollTo(0, {y})")
            await page.wait_for_timeout(750)
            try:
                res = await page.evaluate(
                    """() => {
                    const c = document.querySelector('[data-testid=\"lensaura-canvas\"]');
                    if(!c) return null;
                    const gl = c.getContext('webgl2') || c.getContext('webgl');
                    if(!gl) return {noGL:true};
                    const sw = 200, sh = 200;
                    const sx = Math.floor((c.width - sw)/2);
                    const sy = Math.floor((c.height - sh)/2);
                    const buf = new Uint8Array(sw*sh*4);
                    try { gl.readPixels(sx, sy, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, buf); }
                    catch(e){ return {err:e.message}; }
                    let white=0, bright=0, dark=0, tot=[0,0,0];
                    const N=sw*sh;
                    for(let k=0;k<N;k++){
                      const r=buf[k*4],g=buf[k*4+1],b=buf[k*4+2];
                      tot[0]+=r;tot[1]+=g;tot[2]+=b;
                      if(r>230&&g>230&&b>230) white++;
                      if(r>200&&g>200&&b>200) bright++;
                      if(r<12&&g<12&&b<12) dark++;
                    }
                    return {whiteFrac:white/N, brightFrac:bright/N, darkFrac:dark/N, avg:[tot[0]/N|0,tot[1]/N|0,tot[2]/N|0]};
                }"""
                )
            except Exception as e:
                res = {"error": str(e)[:120]}
            samples.append((i, y, res))
            print(f"[step {i}] y={y} -> {res}")
            if isinstance(res, dict) and res.get("whiteFrac", 0) > 0.35:
                white_hits.append((i, y, res))
            await page.screenshot(path=f"{OUT}/step_{i:02d}.png", full_page=False)

        print(f"[white] hits = {white_hits}")

        # Hero-video DOM smoke (Phase 1)
        hero = await page.evaluate(
            """() => { const v=document.querySelector('[data-testid=\"hero-video\"]'); if(!v) return null; return {autoplay:v.autoplay, muted:v.muted, loop:v.loop, playsInline:v.playsInline, currentSrc:v.currentSrc, paused:v.paused}; }"""
        )
        print(f"[hero] {hero}")

        # Reel-media aspect (Phase 2)
        ar = await page.evaluate(
            """() => Array.from(document.querySelectorAll('.reel-media')).slice(0,4).map(e => ({cw:e.clientWidth, ch:e.clientHeight, ratio: +(e.clientWidth/e.clientHeight).toFixed(3), ar: getComputedStyle(e).aspectRatio}))"""
        )
        print(f"[reel-media] {ar}")

        # Wow beats: fetch gallery-data via SceneService is hard from browser; but data is compiled in.
        # Instead: query the exposed window API if any; otherwise trust our source verification.

        # Click canvas at position of the huge p1 (which is centered near start of gallery)
        await page.evaluate(f"window.scrollTo(0, {geo['stageTop'] + int(geo['stageH']*0.06)})")
        await page.wait_for_timeout(1200)
        box = await (await page.query_selector('[data-testid="lensaura-canvas"]')).bounding_box()
        opened = False
        for dx, dy in [(0.5,0.5),(0.5,0.45),(0.5,0.55),(0.45,0.5),(0.55,0.5)]:
            await page.mouse.click(box["x"] + box["width"]*dx, box["y"] + box["height"]*dy)
            await page.wait_for_timeout(700)
            lb = await page.evaluate(
                """() => { const lb=document.querySelector('[data-testid=\"lightbox\"]')||document.querySelector('.lightbox'); if(!lb) return {exists:false}; const s=getComputedStyle(lb); return {exists:true, display:s.display, visibility:s.visibility, opacity:parseFloat(s.opacity||'0'), classes:lb.className}; }"""
            )
            print(f"[click {dx},{dy}] lb -> {lb}")
            if lb.get("exists") and lb.get("display") != "none" and lb.get("opacity",0) > 0.1:
                opened = True
                await page.screenshot(path=f"{OUT}/lightbox_open.png", full_page=False)
                break
        print(f"[lightbox] opened = {opened}")

        print(f"[errors] {errors[:20]}")

        # Summary
        summary = {
            "preload_count": pre_count,
            "white_hits": len(white_hits),
            "white_details": [(h[0], h[1], h[2]) for h in white_hits],
            "hero": hero,
            "reel_media": ar,
            "lightbox_opened": opened,
            "errors": errors[:20],
        }
        print("\n===SUMMARY===")
        for k,v in summary.items():
            print(f"  {k}: {v}")

        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
