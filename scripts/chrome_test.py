"""Test video playback in the actual system Chrome browser via Playwright."""
import asyncio
from playwright.async_api import async_playwright

URL = "https://fdc535b3-f4cb-4d46-ab99-c1d44166442a.preview.emergentagent.com/"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required",
                  "--disable-features=IsolateOrigins,site-per-process"],
        )
        ctx = await browser.new_context(viewport={"width":1920,"height":800})
        page = await ctx.new_page()

        await page.goto("about:blank")
        codec = await page.evaluate("""() => {
            const v = document.createElement('video');
            return {
                h264: v.canPlayType('video/mp4; codecs="avc1.4D4028"'),
                mp4: v.canPlayType('video/mp4'),
                aac: v.canPlayType('audio/mp4; codecs="mp4a.40.2"'),
                ua: navigator.userAgent,
            };
        }""")
        print("BROWSER CODEC SUPPORT:", codec)

        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        page.on("requestfailed", lambda req: print("FAILED:", req.url, "reason:", (req.failure or "")))
        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.wait_for_timeout(6000)
        await page.screenshot(path="/app/scripts/chrome_step1.png", full_page=False)

        hero = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="hero-video"]');
            if (!v) return {found:false};
            return {
                found:true, src: v.currentSrc || v.src,
                paused: v.paused, muted: v.muted, autoplay: v.autoplay,
                playsInline: v.playsInline, loop: v.loop,
                readyState: v.readyState, networkState: v.networkState,
                currentTime: v.currentTime, duration: v.duration,
                videoWidth: v.videoWidth, videoHeight: v.videoHeight,
                error: v.error ? {code: v.error.code, message: v.error.message} : null,
            };
        }""")
        print("HERO t0:", hero)

        for i in range(1, 6):
            await page.wait_for_timeout(2000)
            t = await page.evaluate("""() => {
                const v = document.querySelector('[data-testid="hero-video"]');
                return {t: v.currentTime, paused: v.paused, rs: v.readyState};
            }""")
            print(f"HERO @{i*2}s:", t)
        await page.screenshot(path="/app/scripts/chrome_step2_hero.png", full_page=False)

        await page.evaluate("""() => { const s = document.getElementById('pre-wedding'); if (s) s.scrollIntoView({block:'start'}); }""")
        await page.wait_for_timeout(6000)
        await page.screenshot(path="/app/scripts/chrome_step3_prewed.png", full_page=False)

        prewed = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="prewedding-video"]');
            return Array.from(vids).map((v,i) => ({
                idx: i, src: v.currentSrc || v.src, paused: v.paused,
                rs: v.readyState, ns: v.networkState, t: v.currentTime,
                dur: v.duration, w: v.videoWidth,
                err: v.error ? v.error.code : null,
            }));
        }""")
        print("PREWED t0:", prewed)

        await page.wait_for_timeout(5000)
        prewed2 = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="prewedding-video"]');
            return Array.from(vids).map((v,i) => ({idx:i, t: v.currentTime, paused: v.paused, rs: v.readyState}));
        }""")
        print("PREWED after 5s:", prewed2)

        await page.evaluate("""() => { const s = document.getElementById('weddings'); if (s) s.scrollIntoView({block:'start'}); }""")
        await page.wait_for_timeout(6000)
        await page.screenshot(path="/app/scripts/chrome_step4_wed.png", full_page=False)

        wed = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="wedding-video"]');
            return Array.from(vids).map((v,i) => ({
                idx: i, src: v.currentSrc || v.src, paused: v.paused,
                rs: v.readyState, ns: v.networkState, t: v.currentTime,
                dur: v.duration, w: v.videoWidth,
                err: v.error ? v.error.code : null,
            }));
        }""")
        print("WED t0:", wed)

        await page.wait_for_timeout(6000)
        wed2 = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="wedding-video"]');
            return Array.from(vids).map((v,i) => ({idx:i, t: v.currentTime, paused: v.paused, rs: v.readyState}));
        }""")
        print("WED after 6s:", wed2)

        await ctx.close()
        ctx = await browser.new_context(
            viewport={"width":390,"height":844},
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        )
        page = await ctx.new_page()
        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.wait_for_timeout(6000)
        await page.screenshot(path="/app/scripts/chrome_mobile.png", full_page=False)
        m1 = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="hero-video"]');
            return {rs: v.readyState, t: v.currentTime, paused: v.paused, err: v.error ? v.error.code : null};
        }""")
        print("MOBILE HERO t0:", m1)
        await page.wait_for_timeout(4000)
        m2 = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="hero-video"]');
            return {t: v.currentTime, paused: v.paused};
        }""")
        print("MOBILE HERO after 4s:", m2)

        await browser.close()

asyncio.run(main())
