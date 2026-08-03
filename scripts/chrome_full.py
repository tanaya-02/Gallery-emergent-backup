import asyncio
from playwright.async_api import async_playwright

URL = "https://fdc535b3-f4cb-4d46-ab99-c1d44166442a.preview.emergentagent.com/"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
        )
        # Desktop full-page scan of the film sections
        ctx = await browser.new_context(viewport={"width":1920,"height":1080})
        page = await ctx.new_page()
        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.wait_for_timeout(3000)

        # Scroll to a prewedding video and capture
        await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="prewedding-video"]');
            if (v) v.scrollIntoView({block:'center'});
        }""")
        await page.wait_for_timeout(8000)
        try:
            await page.screenshot(path="/app/scripts/prewed_card.png", full_page=False, timeout=15000, animations="disabled")
        except Exception as e: print("prewed cap fail:", e)

        # Scroll to wedding video
        await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="wedding-video"]');
            if (v) v.scrollIntoView({block:'center'});
        }""")
        await page.wait_for_timeout(8000)
        try:
            await page.screenshot(path="/app/scripts/wed_card.png", full_page=False, timeout=15000, animations="disabled")
        except Exception as e: print("wed cap fail:", e)

        await ctx.close()

        # Mobile
        ctx = await browser.new_context(
            viewport={"width":390,"height":844},
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        )
        page = await ctx.new_page()
        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.wait_for_timeout(6000)
        try:
            await page.screenshot(path="/app/scripts/mobile_hero.png", full_page=False, timeout=15000, animations="disabled")
        except Exception as e: print("mobile hero cap fail:", e)

        m_hero = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="hero-video"]');
            return {rs: v.readyState, t: +v.currentTime.toFixed(2), paused: v.paused,
                    err: v.error ? v.error.code : null, w: v.videoWidth, h: v.videoHeight};
        }""")
        print("MOBILE HERO t0:", m_hero)
        await page.wait_for_timeout(4000)
        m_hero2 = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="hero-video"]');
            return {t: +v.currentTime.toFixed(2), paused: v.paused, rs: v.readyState};
        }""")
        print("MOBILE HERO after 4s:", m_hero2)

        # Scroll to film videos on mobile
        await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="prewedding-video"]');
            if (v) v.scrollIntoView({block:'center'});
        }""")
        await page.wait_for_timeout(6000)
        m_pw = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="prewedding-video"]');
            return Array.from(vids).map((v,i) => ({idx:i, t: +v.currentTime.toFixed(2), rs: v.readyState, paused: v.paused, w: v.videoWidth}));
        }""")
        print("MOBILE PREWED t0:", m_pw)
        await page.wait_for_timeout(4000)
        m_pw2 = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="prewedding-video"]');
            return Array.from(vids).map((v,i) => ({idx:i, t: +v.currentTime.toFixed(2), paused: v.paused}));
        }""")
        print("MOBILE PREWED after 4s:", m_pw2)
        try:
            await page.screenshot(path="/app/scripts/mobile_prewed.png", full_page=False, timeout=15000, animations="disabled")
        except Exception as e: print("mob prewed cap fail:", e)

        await browser.close()

asyncio.run(main())
