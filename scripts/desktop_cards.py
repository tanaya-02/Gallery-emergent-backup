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
        ctx = await browser.new_context(viewport={"width":1440,"height":900})
        page = await ctx.new_page()
        try:
            await page.goto(URL, wait_until="commit", timeout=60000)
        except Exception as e:
            print("goto err:", e)
        await page.wait_for_timeout(6000)
        await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="prewedding-video"]');
            if (v) v.scrollIntoView({block:'center'});
        }""")
        await page.wait_for_timeout(9000)
        try:
            await page.screenshot(path="/app/scripts/prewed_card_desktop.png", full_page=False, timeout=20000, animations="disabled")
            print("prewed desktop card ok")
        except Exception as e:
            print("prewed cap fail:", e)
        
        await page.evaluate("""() => {
            const v = document.querySelector('[data-testid="wedding-video"]');
            if (v) v.scrollIntoView({block:'center'});
        }""")
        await page.wait_for_timeout(9000)
        try:
            await page.screenshot(path="/app/scripts/wed_card_desktop.png", full_page=False, timeout=20000, animations="disabled")
            print("wed desktop card ok")
        except Exception as e:
            print("wed cap fail:", e)

        await browser.close()

asyncio.run(main())
