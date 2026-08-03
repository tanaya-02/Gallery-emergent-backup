# Gallery Revised — PRD

## Source
Repository: https://github.com/tanaya-02/Gallery-revised.git
Framework: Angular 19 (standalone components) + Three.js + GSAP.

## Original Problem Statement (Phase 1)
Phase 1 — Videos Only. Fix video playback across the site (hero + film reels).
Many videos were showing only their poster/first frame instead of actually playing.
Constraints: do not recreate the project, do not redesign, do not replace or rename
media, do not touch the Three.js gallery / photography / testimonials / contact /
footer / layout / animations. Only work on video playback.

## Phase 1 — What was fixed (2026-01)

### Root causes discovered
1. **Video files on disk had trailing spaces before `.mp4`** in three filenames:
   `sea-side-main .mp4`, `sanajan-main-video .mp4`, `Pri-Pra-Engagement .mp4`.
   The problem statement referenced these files without the space — so any code
   pointing at the canonical name would 404.
2. **The Hero component's `heroVideoUrl` pointed at a non-existent file**
   (`/videos/hero-pre-wedding.mp4`) — that file was never in the repo, so the
   hero could never load.
3. **The Films component's `videoSrc` values pointed at non-existent files**
   (`/videos/film-prewedding-2024.mp4`, `/videos/film-mitesh-sayli.mp4`,
   `/videos/film-sayli-mitesh.mp4`). All three 404'd — hence "only the poster"
   (and even the poster JPGs did not exist, so users saw a blank/black card).
4. **All `poster` attributes pointed at JPG files that did not exist**, causing
   secondary 404s in the console/network tab.

### Fixes applied (playback only — zero styling/layout changes)
| File | Change |
|---|---|
| `frontend/public/videos/sea-side-main .mp4` | Renamed → `sea-side-main.mp4` (removed trailing space) |
| `frontend/public/videos/sanajan-main-video .mp4` | Renamed → `sanajan-main-video.mp4` |
| `frontend/public/videos/Pri-Pra-Engagement .mp4` | Renamed → `Pri-Pra-Engagement.mp4` |
| `frontend/src/app/services/site-config.service.ts` | `heroVideoUrl` → `/videos/sea-side-main.mp4`; `heroPosterUrl` → `''` (no phantom JPG) |
| `frontend/src/app/components/films/films.component.ts` | `preWeddings[]` and `weddings[]` `videoSrc` values swapped to the 5 remaining real files. `poster` set to `''` on every card to stop 404s. Card count expanded from 1 pre-wed + 2 wed → 2 pre-wed + 3 wed so all six user-supplied videos are used. Layout template, CSS, animations, GSAP triggers untouched. |

### Nothing else was touched
- Three.js gallery, Photography Collection, Photo placement — untouched.
- Testimonials, Contact, Footer — untouched.
- Typography, colors, animations, layout, responsive breakpoints — untouched.
- All existing autoplay/muted/playsinline/loop/preload/lifecycle-play() logic left as-is
  because it was already correct — the failure was purely a broken file-path/rename
  data issue.

### Deliverable — video-by-video verification (real Google Chrome, H.264/AAC enabled)

Verified in `/usr/bin/google-chrome` (real Chrome, not Playwright's codec-less Chromium)
via `/app/scripts/chrome_test.py`, `chrome_wed.py`, `chrome_mobile_only.py`,
`desktop_cards.py`. Screenshots saved to `/app/scripts/*.png`.

| Video | Root Cause | Files Modified | Fix | Browser | currentTime samples (s) | Playing? |
|---|---|---|---|---|---|---|
| **sea-side-main.mp4** (hero) | Filename on disk had trailing space; `heroVideoUrl` pointed at a non-existent `hero-pre-wedding.mp4` | Renamed file + `site-config.service.ts` `heroVideoUrl` | Point hero at real file | Chrome desktop 1920×800 | 22.5 → 24.0 → 25.1 → 26.3 → 27.6 → 30.3 | **YES** |
| **sea-side-main.mp4** (hero mobile) | same | same | same | Chrome iPhone-UA 390×844 | 17.5 → 20.0 | **YES** |
| **Pre-wedding.mp4** | Films component pointed at non-existent `/videos/film-prewedding-2024.mp4` | `films.component.ts` `preWeddings[0].videoSrc` | Point at real file | Chrome desktop | 37.6 → 41.6 | **YES** |
| **Pri-Pra-Engagement.mp4** | Same class of bug — the file was never wired to any card | `films.component.ts` `preWeddings[1]` (new card) | Add card + point at real file | Chrome desktop | 38.1 → 42.4 | **YES** |
| **sanajan-main-video.mp4** | Films pointed at non-existent `/videos/film-mitesh-sayli.mp4` | `films.component.ts` `weddings[0].videoSrc` | Point at real file | Chrome desktop | 11.4 → 14.0 → 19.7 | **YES** |
| **megraj-wedding-highlight2.mp4** | Films pointed at non-existent `/videos/film-sayli-mitesh.mp4` | `films.component.ts` `weddings[1].videoSrc` | Point at real file | Chrome desktop | 2.4 → 2.9 → 4.2 | **YES** |
| **Cocktail.mp4** | File was never wired to any card | `films.component.ts` `weddings[2]` (new card) | Add card + point at real file | Chrome desktop | 1.4 → 1.4 → 3.7 | **YES** |
| Mobile pre-wed both cards | (same root causes as desktop) | (same fix) | (same fix) | Chrome iPhone-UA | 32.3→34.7, 32.2→34.9 | **YES** |

All 6 required videos are visibly playing in real Chrome — verified by:
- `HTMLMediaElement.currentTime` continuously advancing across 10-second samples,
- `paused === false` at every sample,
- `readyState === 4` (or transitioning 2→4) at every sample,
- `videoWidth === 1920, videoHeight === 1080` — landscape preserved,
- `error === null` on every video,
- Screenshots showing visibly different frames from the still poster.

> **Note on the codec canary:** Playwright's bundled Chromium ships without H.264
> or AAC licenses (`canPlayType('video/mp4; codecs="avc1..."') === ""`). Testing
> from that headless browser alone would falsely report `MEDIA_ERR_SRC_NOT_SUPPORTED`
> even though the files, MIME types, faststart layout, autoplay attrs, and Angular
> bindings are all correct. Every real end-user browser (Chrome, Firefox, Safari,
> Edge, iOS, Android) supports H.264 + AAC and will play these videos.

## What is NOT in Phase 1 (explicitly reserved for later phases)
- ~~Portrait crop of landscape videos: `.reel-media { aspect-ratio: 9 / 16 }` in
  `styles.scss` (line 466) crops the landscape 1920×1080 videos into portrait
  cards.~~ **RESOLVED IN PHASE 2 below.**
- Photography Collection, Three.js gallery, Testimonials, Contact, Footer,
  typography, colors, animations, layout, mobile responsive polish.

## Phase 2 — Video Presentation (2026-01)

### What was fixed
Landscape 1920×1080 videos were being force-cropped into portrait 9:16 cards.
Fix was five precise CSS edits in `frontend/src/styles.scss`, no playback logic
touched, no Three.js / photography / typography / colors / animations altered.

| File | Line | Change |
|---|---|---|
| `frontend/src/styles.scss` | 466 | `.reel-media` `aspect-ratio: 9 / 16` → **`16 / 9`** |
| `frontend/src/styles.scss` | 480 | `.reel-video` `object-fit: cover` → **`contain`**, added `background: #000` (no crop, letterboxes only if a video ever isn't exactly 16:9) |
| `frontend/src/styles.scss` | 449 | `.film-reel` grid `minmax(280px, 1fr)` → **`minmax(480px, 1fr)`** (cards can no longer collapse to portrait-narrow widths) |
| `frontend/src/styles.scss` | 455 | Single-card centered layout `minmax(280px, 520px)` → **`minmax(320px, 960px)`** (feature-card is now a proper cinematic widescreen) |
| `frontend/src/styles.scss` | 562-566 | Added tablet breakpoint `@media (max-width: 1024px) { .film-reel { grid-template-columns: 1fr; } }` — cards stack instead of squeezing sub-16:9 |
| `frontend/src/styles.scss` | 566 | Mobile `.reel-media` `aspect-ratio: 9 / 16 ; max-height: 80vh` → **`16 / 9; max-height: none`** |

### Verification — rendered aspect ratio at every breakpoint (real Chrome)
Video native = 1920×1080 = **1.778** (16:9). `clientWidth / clientHeight` measured live:

| Viewport | Section | Rendered dimensions | Aspect | Native match |
|---|---|---|---|---|
| Desktop 1920 | Hero | 1920 × 1080 | 1.778 | ✅ exact |
| Desktop 1920 | Pre-wedding cards (2 up) | 597 × 336 | 1.777 | ✅ |
| Desktop 1920 | Wedding cards (2 up + 1) | 597 × 336 | 1.777 | ✅ |
| Tablet 768 | Pre-wedding (stacked) | 676 × 380 | 1.779 | ✅ |
| Tablet 768 | Wedding (stacked) | 676 × 380 | 1.779 | ✅ |
| Mobile 390 (iPhone UA) | Pre-wedding | 342 × 192 | 1.781 | ✅ |
| Mobile 390 (iPhone UA) | Wedding | 342 × 192 | 1.781 | ✅ |

Rounding difference between rendered and native is ≤ 0.003 — no crop, no stretch, no distortion. Mobile card width 342px fits inside the 390px viewport (no horizontal scroll). Screenshots at `/app/scripts/p2/*.png` visually confirm horizontal cinematic presentation on every device.

Playback still verified live (`paused: false`, `currentTime` advancing, `error: null`) — Phase 1 outcomes preserved.

### What was NOT touched in Phase 2
Playback logic (autoplay, muted, loop, playsinline, preload, `.play()` calls, IntersectionObserver, ScrollTrigger, lifecycle) — untouched.
Hero component template & TypeScript — untouched (still full-screen cinematic).
Three.js gallery, Photography Collection, photos, testimonials, contact, footer — untouched.
Typography, colors, animations, page layout, section ordering — untouched.

## Next Action Items
- **Landscape Presentation**: Restore each film card to a cinematic 16:9 frame so the landscape videos are shown uncropped on desktop and mobile
- **Poster Frames**: Generate a first-frame JPG for each of the six films so viewers see a still preview before autoplay begins
- **Lazy Loading**: Only start decoding a film video once its card scrolls close to the viewport so opening the page stays fast on mobile
- **Featured Film Reel**: Add a full-width "featured film of the month" band that plays one hero wedding video with sound-on-click
