import asyncio, os, json
from playwright.async_api import async_playwright

URL = "https://fdc535b3-f4cb-4d46-ab99-c1d44166442a.preview.emergentagent.com/"
OUT = "/app/scripts/p3_final"
os.makedirs(OUT, exist_ok=True)

RESULT = {
    "url": URL,
    "criteria": {},
    "console_errors": [],
    "console_warnings_preload": [],
}

async def scan_pixels(page):
    return await page.evaluate("""() => {
        const cnv = document.querySelector('[data-testid="lensaura-canvas"]');
        if (!cnv) return null;
        const gl = cnv.getContext('webgl2') || cnv.getContext('webgl');
        if (!gl) return null;
        const w = cnv.width, h = cnv.height;
        const sw = Math.min(600, w), sh = Math.min(400, h);
        const x = (w - sw) >> 1, y = (h - sh) >> 1;
        const buf = new Uint8Array(sw*sh*4);
        gl.readPixels(x, y, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        let dark=0, mid=0, white=0;
        for (let i=0;i<buf.length;i+=4) {
            const r=buf[i], g=buf[i+1], b=buf[i+2];
            const lum = (r+g+b)/3;
            if (lum < 20) dark++;
            else if (r>230 && g>230 && b>230) white++;
            else mid++;
        }
        const n = sw*sh;
        return {darkFrac: dark/n, midFrac: mid/n, whiteFrac: white/n};
    }""")

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
        )
        ctx = await browser.new_context(viewport={"width":1440,"height":900})
        page = await ctx.new_page()

        def on_console(msg):
            t = msg.text
            if msg.type == "error":
                RESULT["console_errors"].append(t)
            if "preload" in t.lower() and "credentials" in t.lower():
                RESULT["console_warnings_preload"].append(t)
        page.on("console", on_console)
        page.on("pageerror", lambda e: RESULT["console_errors"].append(f"PAGEERROR: {e}"))

        await page.goto(URL, wait_until="domcontentloaded", timeout=45000)

        # === Criterion: white-flash regression window — scroll during first ~4s
        early_white = []
        await page.wait_for_timeout(500)
        bounds_early = await page.evaluate("() => { const s=document.querySelector('.gallery-stage'); return s ? {top:s.offsetTop, height:s.offsetHeight} : null; }")
        if bounds_early:
            for i, frac in enumerate([0.1, 0.4, 0.7]):
                y = bounds_early["top"] + bounds_early["height"] * frac
                await page.evaluate(f"window.scrollTo(0, {y})")
                await page.wait_for_timeout(400)
                px = await scan_pixels(page)
                early_white.append({"frac": frac, "px": px})
        RESULT["criteria"]["early_scroll_no_white_flash"] = {
            "samples": early_white,
            "max_whiteFrac": max((e["px"]["whiteFrac"] for e in early_white if e["px"]), default=None),
        }

        # Scroll back to top
        await page.evaluate("window.scrollTo(0, 0)")

        # Wait for loading overlay hidden
        hidden_at = None
        for i in range(40):
            hidden = await page.evaluate("() => document.querySelector('[data-testid=\"loading-screen-overlay\"]')?.classList.contains('is-hidden')")
            if hidden:
                hidden_at = i * 0.5
                break
            await page.wait_for_timeout(500)
        RESULT["criteria"]["loading_overlay_hidden_at_seconds"] = hidden_at

        await page.wait_for_timeout(1500)

        # === Criterion: all 16 photos hasMap, color=ffffff
        state = await page.evaluate("() => window.__gallery ? window.__gallery.getState() : null")
        RESULT["criteria"]["debug_hook_exists"] = bool(state)
        if state:
            photos = state["photos"]
            not_ready = [p for p in photos if not p["hasMap"] or p["color"] != "ffffff" or not p["visible"] or p["opacity"] != 1]
            RESULT["criteria"]["all_photos_ready"] = {
                "total": len(photos),
                "ready": sum(1 for p in photos if p["hasMap"] and p["color"]=="ffffff"),
                "not_ready_ids": [p["id"] for p in not_ready],
                "camera_z_initial": state["camera"]["z"],
            }
            # wow-beat rhythm
            wow = {p["id"]: p["z"] for p in photos}
            expected = {"p1": -8, "p4": -34, "p7": -56, "p10": -66, "p13": -78, "p15": -90}
            wb_ok = {k: (wow.get(k), v, abs((wow.get(k) or 0)-v) < 0.5) for k,v in expected.items()}
            RESULT["criteria"]["wow_beat_positions"] = wb_ok

        # === Criterion: scroll fractions with camera movement + pixel scan
        bounds = await page.evaluate("() => { const s=document.querySelector('.gallery-stage'); return {top:s.offsetTop, height:s.offsetHeight}; }")
        RESULT["criteria"]["gallery_bounds"] = bounds
        scroll_samples = []
        for frac in [0.05, 0.30, 0.55, 0.80]:
            y = bounds["top"] + bounds["height"] * frac
            await page.evaluate(f"window.scrollTo(0, {y})")
            await page.wait_for_timeout(1200)
            s = await page.evaluate("() => window.__gallery.getState()")
            px = await scan_pixels(page)
            n_loaded = sum(1 for p in s["photos"] if p["hasMap"])
            sample = {
                "frac": frac, "y": y, "camera_z": s["camera"]["z"],
                "loaded": n_loaded, "total": len(s["photos"]),
                "px": px,
            }
            scroll_samples.append(sample)
            try:
                await page.screenshot(path=f"{OUT}/frac_{int(frac*100):02d}.png", full_page=False, timeout=8000)
            except Exception as e:
                pass
        RESULT["criteria"]["scroll_samples"] = scroll_samples

        # === Criterion: fast scroll to bottom
        await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        await page.wait_for_timeout(1500)
        s_bot = await page.evaluate("() => window.__gallery.getState()")
        RESULT["criteria"]["fast_scroll_bottom"] = {
            "camera_z": s_bot["camera"]["z"],
            "loaded": sum(1 for p in s_bot["photos"] if p["hasMap"]),
            "total": len(s_bot["photos"]),
        }
        await page.evaluate("window.scrollTo(0, 0)")
        await page.wait_for_timeout(1500)
        s_top = await page.evaluate("() => window.__gallery.getState()")
        RESULT["criteria"]["fast_scroll_back_top"] = {
            "camera_z": s_top["camera"]["z"],
            "loaded": sum(1 for p in s_top["photos"] if p["hasMap"]),
        }

        # === Criterion: click on canvas at rendered photo → lightbox
        # scroll to mid gallery
        y_mid = bounds["top"] + bounds["height"] * 0.35
        await page.evaluate(f"window.scrollTo(0, {y_mid})")
        await page.wait_for_timeout(1500)
        # click center of viewport where canvas is
        canvas_box = await page.evaluate("""() => {
            const c = document.querySelector('[data-testid=\"lensaura-canvas\"]');
            const r = c.getBoundingClientRect();
            return {x:r.x, y:r.y, w:r.width, h:r.height};
        }""")
        cx = canvas_box["x"] + canvas_box["w"]/2
        cy = canvas_box["y"] + canvas_box["h"]/2
        # try a few clicks in center strip
        lightbox_open = False
        click_attempts = []
        for dx in [0, -120, 120, -240, 240, 0]:
            for dy in [0, -80, 80]:
                await page.mouse.click(cx+dx, cy+dy)
                await page.wait_for_timeout(500)
                lb = await page.evaluate("""() => {
                    const sel = document.querySelector('[data-testid=\"lightbox\"], .lightbox, [role=\"dialog\"]');
                    return sel ? {tag: sel.tagName, cls: sel.className, visible: sel.offsetParent !== null} : null;
                }""")
                click_attempts.append({"dx":dx,"dy":dy,"lb":lb})
                if lb and lb.get("visible"):
                    lightbox_open = True
                    break
            if lightbox_open: break
        RESULT["criteria"]["lightbox_opens_on_canvas_click"] = {
            "opened": lightbox_open,
            "attempts": len(click_attempts),
            "last_lb": click_attempts[-1]["lb"] if click_attempts else None,
        }
        # close lightbox with Escape if open
        if lightbox_open:
            await page.keyboard.press("Escape")
            await page.wait_for_timeout(500)
            still_open = await page.evaluate("() => { const s=document.querySelector('[data-testid=\"lightbox\"], .lightbox, [role=\"dialog\"]'); return s && s.offsetParent!==null; }")
            RESULT["criteria"]["lightbox_closes_via_escape"] = not still_open
            # verify canvas still rendering
            s_after = await page.evaluate("() => window.__gallery.getState()")
            RESULT["criteria"]["gallery_alive_after_lightbox_close"] = sum(1 for p in s_after["photos"] if p["hasMap"]) == len(s_after["photos"])

        # === Video regression
        video_info = await page.evaluate("""() => {
            const v = document.querySelector('[data-testid=\"hero-video\"]');
            if (!v) return null;
            return {
                exists:true, autoplay:v.autoplay, muted:v.muted, playsInline:v.playsInline, loop:v.loop,
                currentSrc:v.currentSrc, readyState:v.readyState, paused:v.paused,
            };
        }""")
        RESULT["criteria"]["hero_video"] = video_info
        reel_info = await page.evaluate("""() => {
            const els = Array.from(document.querySelectorAll('.reel-media'));
            return els.map(e => {
                const cs = getComputedStyle(e);
                return {ar: cs.aspectRatio, w:e.clientWidth, h:e.clientHeight, ratio: e.clientHeight ? (e.clientWidth/e.clientHeight):null};
            });
        }""")
        RESULT["criteria"]["reel_media"] = reel_info

        # === Preload tags
        preloads = await page.evaluate("""() => {
            const links = Array.from(document.querySelectorAll('link[rel=\"preload\"][as=\"image\"]'));
            return {count: links.length, crossorigin: links.map(l=>l.crossOrigin), samples: links.slice(0,3).map(l=>l.href)};
        }""")
        RESULT["criteria"]["preloads"] = preloads

        await browser.close()

    with open("/app/scripts/p3_final/result.json","w") as f:
        json.dump(RESULT, f, indent=2, default=str)
    print(json.dumps(RESULT, indent=2, default=str)[:6000])

asyncio.run(main())
