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
        ctx = await browser.new_context(viewport={"width":1920,"height":800})
        page = await ctx.new_page()
        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)
        await page.wait_for_timeout(3000)
        # Scroll directly to wedding
        await page.evaluate("""() => { const s = document.getElementById('weddings'); if (s) s.scrollIntoView({block:'start'}); }""")
        await page.wait_for_timeout(8000)

        # Sample wedding videos across time
        for label, ms in [("t0", 0), ("t+4", 4000), ("t+8", 8000)]:
            if ms:
                await page.wait_for_timeout(ms)
            data = await page.evaluate("""() => {
                const vids = document.querySelectorAll('[data-testid="wedding-video"]');
                return Array.from(vids).map((v,i) => ({
                    idx:i, src: (v.currentSrc||v.src).split('/').pop(),
                    paused: v.paused, rs: v.readyState, t: +v.currentTime.toFixed(2),
                    dur: v.duration, w: v.videoWidth, h: v.videoHeight,
                    err: v.error ? v.error.code : null,
                }));
            }""")
            print(f"WED {label}:", data)

        try:
            await page.screenshot(path="/app/scripts/chrome_step4_wed.png", full_page=False, timeout=15000, animations="disabled")
            print("Wedding screenshot ok")
        except Exception as e:
            print("Screenshot skipped:", e)

        await browser.close()

asyncio.run(main())
