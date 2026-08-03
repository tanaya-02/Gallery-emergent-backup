import asyncio, os
from playwright.async_api import async_playwright

URL = "https://fdc535b3-f4cb-4d46-ab99-c1d44166442a.preview.emergentagent.com/"
OUT = "/app/scripts/p2"
os.makedirs(OUT, exist_ok=True)

async def capture(page, tag, sel):
    await page.evaluate(f"""() => {{
        const v = document.querySelector('{sel}');
        if (v) v.scrollIntoView({{block:'center'}});
    }}""")
    await page.wait_for_timeout(7000)
    data = await page.evaluate(f"""() => {{
        const vids = document.querySelectorAll('{sel}');
        return Array.from(vids).map((v,i) => ({{
            idx:i, src: (v.currentSrc||v.src).split('/').pop(),
            paused: v.paused, rs: v.readyState, t: +v.currentTime.toFixed(2),
            w: v.videoWidth, h: v.videoHeight,
            clientW: v.clientWidth, clientH: v.clientHeight,
            aspectVideo: (v.videoWidth/v.videoHeight).toFixed(3),
            aspectRendered: (v.clientWidth/v.clientHeight).toFixed(3),
            err: v.error ? v.error.code : null,
        }}));
    }}""")
    print(f"{tag}:", data)
    try:
        await page.screenshot(path=f"{OUT}/{tag}.png", full_page=False, timeout=20000, animations="disabled")
    except Exception as e:
        print(f"{tag} cap fail:", e)

async def run(viewport, ua, prefix):
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
        )
        ctx = await browser.new_context(viewport=viewport, user_agent=ua) if ua else await browser.new_context(viewport=viewport)
        page = await ctx.new_page()
        try:
            await page.goto(URL, wait_until="commit", timeout=60000)
        except Exception as e:
            print("goto err:", e)
        await page.wait_for_timeout(6000)
        # Hero (top of page)
        await capture(page, f"{prefix}_hero", '[data-testid="hero-video"]')
        # Pre-wedding
        await capture(page, f"{prefix}_prewed", '[data-testid="prewedding-video"]')
        # Wedding
        await capture(page, f"{prefix}_wed", '[data-testid="wedding-video"]')
        await browser.close()

async def main():
    print("=== DESKTOP 1920 ===")
    await run({"width":1920,"height":1080}, None, "d1920")
    print("=== TABLET 768 ===")
    await run({"width":768,"height":1024}, None, "t768")
    print("=== MOBILE iPhone ===")
    await run({"width":390,"height":844},
              "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
              "m390")

asyncio.run(main())
