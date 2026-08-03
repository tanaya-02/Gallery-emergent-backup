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
        # Mobile viewport (iPhone-like)
        ctx = await browser.new_context(
            viewport={"width":390,"height":844},
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        )
        page = await ctx.new_page()
        try:
            await page.goto(URL, wait_until="commit", timeout=60000)
        except Exception as e:
            print("goto err (ignoring):", e)
        await page.wait_for_timeout(8000)

        m_hero = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="hero-video"]');
            if (!v) return null;
            return {rs: v.readyState, t: +v.currentTime.toFixed(2), paused: v.paused,
                    err: v.error ? v.error.code : null, w: v.videoWidth, h: v.videoHeight,
                    clientW: v.clientWidth, clientH: v.clientHeight};
        }""")
        print("MOBILE HERO t0:", m_hero)
        await page.wait_for_timeout(4000)
        m_hero2 = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="hero-video"]');
            return {t: +v.currentTime.toFixed(2), paused: v.paused, rs: v.readyState};
        }""")
        print("MOBILE HERO after 4s:", m_hero2)
        try:
            await page.screenshot(path="/app/scripts/mobile_hero.png", full_page=False, timeout=20000, animations="disabled")
            print("mobile hero screenshot ok")
        except Exception as e:
            print("mobile hero screenshot fail:", e)

        # Scroll to a prewedding video on mobile
        await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="prewedding-video"]');
            if (v) v.scrollIntoView({block:'center'});
        }""")
        await page.wait_for_timeout(8000)
        m_pw = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="prewedding-video"]');
            return Array.from(vids).map((v,i) => ({idx:i, t: +v.currentTime.toFixed(2), rs: v.readyState, paused: v.paused, w: v.videoWidth, cW: v.clientWidth, cH: v.clientHeight}));
        }""")
        print("MOBILE PREWED t0:", m_pw)
        await page.wait_for_timeout(4000)
        m_pw2 = await page.evaluate("""() => {
            const vids = document.querySelectorAll('[data-testid="prewedding-video"]');
            return Array.from(vids).map((v,i) => ({idx:i, t: +v.currentTime.toFixed(2), paused: v.paused}));
        }""")
        print("MOBILE PREWED after 4s:", m_pw2)

        try:
            await page.screenshot(path="/app/scripts/mobile_prewed.png", full_page=False, timeout=20000, animations="disabled")
            print("mobile prewed screenshot ok")
        except Exception as e:
            print("mobile prewed screenshot fail:", e)

        await browser.close()

asyncio.run(main())
