# HANDOFF — macOS Web Desktop (Liquid Glass)

Repo: https://github.com/Qixeley/mac-web-desktop (public, branch `main`). Commit author: Qixeley <Qixeley@users.noreply.github.com>.
**Do not push unless the user explicitly approves.** The user wants to see screenshots before anything is published.

## Stack and how to run
- Static front end: `index.html` + `css/style.css` + `js/*.js` (plain ES, no build step). Assets in `assets/` (icons, fonts, wallpapers), games in `games/`.
- Backend: Node >= 20, Express (`server.js`) on port 3030 (or `$PORT`). It serves the static files, the Scramjet proxy (libcurl transport + Wisp at `/wisp/`), the `/rp` WebSocket, and `/api/*` (Gemini status/proxy, config with the public Google client id).
- Run locally:
  ```
  npm install
  node server.js                      # http://localhost:3030
  WISP_ALLOW_PRIVATE=1 WISP_ALLOW_LOOPBACK=1 node server.js   # for tests that hit local fixtures
  ```
- Static hosts (githack, GitHub Pages) work too: the proxy falls back to the Render backend, and the Calendar icon loads through a CORS image.

## Deploy
- Render: https://mac-web-desktop.onrender.com — defined by `render.yaml` (web service, node runtime, free plan, branch main, build `npm install`, start `node server.js`, health check `/`). The free plan sleeps when idle, so the first load can be slow. Secrets (`GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`) live only in the Render environment.
- githack: https://raw.githack.com/Qixeley/mac-web-desktop/main/index.html (shows an interstitial "Open the page" first). githack only serves what is pushed to GitHub.
- Unpushed local commits will not show up on either host.

## Visual spec (keep these)
- **Liquid Glass** (CSS vars at top of `css/style.css`, tuned by the Ultraclear↔Tinted slider in `js/glass.js`):
  - tint `rgba(255,255,255,0.72)` (`--glass-alpha` .72; Ultraclear .25 → Tinted .82)
  - `backdrop-filter: blur(18px) saturate(180%)` (blur 18→24px)
  - refraction: a wallpaper clone (`.glass-bg`) passed through an `feImage` lens map + `feDisplacementMap`, scale 45, clone opacity .8
  - hairline edge `rgba(0,0,0,.18)`; shadows soft, `rgba(0,0,0,.22)`
  - Firefox and `?refraction=off` use the blur-only fallback (`html.no-refraction`)
  - UI chrome stays light Liquid Glass even on the dark wallpaper.
- **Font:** SF Pro Display (`--font`), user-supplied Latin-subset woff2 in `assets/fonts/`. There is no Regular cut, so 400 maps to Medium. Base size 13px.
- **Menu bar:** fixed, 26px tall, padding 0 8px. Apple menu, app menus on the left; status items on the right (weather, sound, Bluetooth, battery %, Wi-Fi, Spotlight, Control Center, date/time). When the screen is narrow, `fitMenubar` hides the less important items (`mb-wx`, `mb-snd`, `mb-bt`, `mb-bat`). At 1024px all items still show.
- **Dock:**
  - Pill: radius 22px, padding 6px 10px, gap 6px, 1px border, Trash divider.
  - Max icon 50px (`--dock-size`).
  - **Adaptive fit:** icon size is computed from the available width and the real item count (27). Available width = innerWidth minus 8px margins (4px under 700px wide). Minimum about 28px; gap and padding shrink slightly if needed. Recomputed on resize.
  - Hover magnification up to 1.6. The horizontal spread is reduced first, then the scale, so the row never goes past the screen edges.
  - Measured icon sizes: 1920→50px, 1366→42px, 1280→39px, 1093→32px, 1024→30px.
- **Windows:** kept between the menu bar and the dock and inside the viewport (`fitInView` in `js/wm.js`, which must run after the window is appended).
- **Widgets:** defaults are Calendar, Weather and Photo at the **top-left, 42px from the top, 18px from the left**.
  - Cards: white/glass, about 20px radius, soft shadows.
  - On the dark wallpaper they switch to dark glass with light text.
  - Layout is stored in localStorage `mw.widgetsLayout`.
- **Icons:** use **real squircle PNGs from macosicons.com, or icons the user supplies**. No drawn or emoji stand-ins. Normalize to the same squircle grid (256px, plus 512px where used).
- **Wallpapers: ONLY Golden Gate (default, id `bakerbeach`) and macOS 27** (Light `mac27-light`, Dark `mac27-dark`, Automatic `mac27-auto`; Automatic is Light 07:00–19:00, Dark otherwise).
  - Settings and the Change Wallpaper… menu show only these.
  - A saved choice that is no longer valid (old ids, old custom uploads) falls back to Golden Gate.
  - Sources: `assets/wallpapers/macos27-dark.webp` (2560 wide), `macos27-light.jpg` (upscaled 2560x1599), plus thumbnails. The 16 MB originals in `assets/wallpapers/src/` are gitignored and must not be committed.
- **Dark icons (NOT done):** when macOS 27 Dark is active (including Automatic at night, `html.wp-dark`), dock, Launchpad and desktop icons should swap to dark-mode versions.
  - Save as `assets/icons/dark/<name>.png`, normalized to 256px (+512px), and fall back to the normal icon when there is no dark version.
  - The user's dark Minecraft reference is `assets/icons/dark/minecraft-user-ref.png` (1024px, near-black #1a1a1a squircle, flat green creeper face). It is not normalized or wired yet.
  - Other dark icons should come from macosicons.com (search "`<app> dark`"). The public search page works in a browser; `api.macosicons.com` returns 403 without an API key.

## Security rules
- **Never commit keys, tokens or secrets.** Keep them in env vars / Render env only. `.env` is gitignored.
- **Device link (`js/link.js`) never transfers Google OAuth tokens, client IDs or API keys.** Settings keys matching `/key|token|secret|client|passw|turn|cred|auth|proxy|peer|custom|oauth/i` are filtered out of the link bundle. Keep that filter if you change the link.
- Don't commit `shots/` (gitignored), `node_modules` or large source media.

## Done (tested)
- Adaptive dock, windows, menu bar, Launchpad fit for small Chromebooks. No horizontal overflow at 1366x768, 1280x720, 1024x600, 1920x1080, 1093x614.
- **Desktop icons** (`js/desktop.js`):
  - add from Launchpad by drag, or by right-click "Add to Desktop"
  - 64px squircle with white-shadow label; snap to a grid starting top-right; drag anywhere
  - double-click opens; click selects
  - right-click menu: Open, Move to Trash, Get Info, Rename, Duplicate, Make Alias, Quick Look, Copy, Share…, 7 color tag dots, Tags…
  - Move to Trash animates into the dock Trash; Delete/Backspace trashes the selection
  - persisted in `mw.deskIcons`
- **Desktop right-click menu:** New Folder, Paste Item, Get Info, Change Wallpaper…, Edit Widgets…, Use Stacks, Sort By ›, Clean Up, Clean Up By ›, Show View Options, Import from iPhone ›. Light glass, radius ~12px, 13px text, ~22px rows, accent-blue hover, submenus, clamped on screen.
- **Dock icon right-click menu:** sits above the icon with a pointer tail. New Window, Options › (Keep in Dock / Remove from Dock), Show All Windows, Hide, Quit. Dock membership is persisted in `mw.dockApps`.
- **Widgets and Edit Widgets:**
  - edit mode: jiggle, gray "–" remove badges, drag with snapping
  - bottom glass gallery: "Search Widgets", category sidebar with app icons, Suggestions, per-app S/M/L previews, footer with blue Done
  - widgets: Calendar S/M, Weather S/M, Photo, Clock analog/digital, Reminders, Notes, Battery, Music, Stocks (real data or hidden), World Clock (Burleson, New York, London, Tokyo), Screen Time uptime, Shortcuts tiles
- **macOS 27 wallpapers** added. Only Golden Gate and macOS 27 are offered; invalid saved choices fall back to Golden Gate.

## Half-done / not done
- **Dark icons: not done.** Only the user reference PNG is in `assets/icons/dark/`. No normalization, fetching or swapping is wired, and nothing is broken because of it: normal icons are always used. `shots/dark-icons.png` was not taken.
- Stocks widget: depends on real data through the proxy. It hides when unavailable (by design), so it may not show on static hosts.
- Some desktop-menu items are stubs or minimal: Use Stacks, Show View Options, Import from iPhone ›. Not verified in depth.
- The widget gallery does not place widgets in Notification Center (the footer mentions it).

## File map
- `index.html`: loads scripts; `js/desktop.js` loads after `launchpad.js`.
- `server.js`: Express, static files, Scramjet/Wisp, /rp, /api.
- `js/shell.js`: menu bar, dock (fit, magnification, dock list), menus (`showMenu`), wallpapers (`WALLPAPERS`, `resolveWallpaper`, `setWallpaper`, `currentWallpaper`), settings store.
- `js/desktop.js`: desktop icons, desktop context menu, dock context menu, widgets board and gallery.
- `js/wm.js`: windows (`fitInView`). `js/glass.js`: Liquid Glass slider/refraction. `js/launchpad.js`: Launchpad. `js/settings.js`: Settings app (wallpaper rows). `js/link.js`: device link. `js/icons.js`: icon paths.
- `css/style.css`: all styling.
- `assets/icons/` (+ `dark/`), `assets/wallpapers/`, `assets/fonts/`. `tools/`: asset scripts. `refs/`: design references.
- Tests: `test/*.mjs` (Playwright; Chromium and usually WebKit). `test/run-all.sh` runs the full suite.

## Test commands
Server must be running with `WISP_ALLOW_PRIVATE=1 WISP_ALLOW_LOOPBACK=1 node server.js`.
```
node test/dock.mjs chromium        # 15/15
node test/spec.mjs chromium        # 25/25
node test/launchpad.mjs chromium   # 30/30
node test/icons.mjs chromium       # 4/4
node test/fit.mjs                  # ALL PASSED
node test/desktop.mjs chromium 1366x768   # 35/35
node test/desktop.mjs chromium 1024x600   # 35/35
sh test/run-all.sh                 # full suite, both browsers
```
Results above are from the last run in this session, after the wallpaper restriction.

## Screenshots (local only, gitignored)
`shots/fit-1366.png`, `shots/fit-1024x600.png`, `shots/desktop-icons.png`, `shots/edit-widgets.png`, `shots/desktop-menu.png`, `shots/wallpaper-dark.png`, `shots/dock-menu.png`. `shots/dark-icons.png` does not exist (dark icons not done).

- Add a Chess app (e.g. chess.js + board UI or lichess embed); dark icon at assets/icons/dark/chess-user-ref.png.

## Update Dec 12, 2026 (3:45 PM CT)
- Commits ba19fbf + ba9f844: macOS 27 Safari (≡ menu, Notify Me, Describe Extension), wood-board Chess with engine, Photo Booth, Apple-style widgets, 18-app dock + Launchpad, live Clock icon, icon style setting (Automatic/Light/Dark, 24 dark icons from macosicons.com), clear refractive Liquid Glass dock.
- "Golden Gate" = macOS 27. Wallpapers offered: Golden Gate Light/Dark/Automatic only (old bridge photo removed).
- Repo now also at https://github.com/jewboy065-ai/mac-web-desktop (has .github/workflows/render-deploy.yml + RENDER_DEPLOY_HOOK secret, auto-deploys). Render service still builds from Qixeley/mac-web-desktop; switch repo in Render settings.
- TODO next: (1) HD/full-res Golden Gate (macOS 27) wallpapers. (2) Research macOS 27 widget/icon appearance — add a Clear (Liquid Glass) style in Settings › Appearance that makes all widgets and icons clear glass.
- Known gaps: Find on Page can't search proxied pages; Clock face hand-drawn; Chess record line wrap.

## Update Dec 12, 2026 (5:20 PM CT) — clearer glass, Chess fix
- Liquid Glass clearer by default: slider range is now -1 (Ultra Clear) .. 1 (Tinted). Default t=0.35 → alpha 0.45, blur 10.5px, saturate 180%, refraction kept. Ultra Clear (t=-1) → alpha 0.08, blur 3px, displacement 55. Saved old frosted default (0.80–0.85) migrates to the new default. Settings › Appearance › Liquid Glass labels: Ultra Clear / Ultraclear / Tinted.
- Chess: legal-move squares used class "tg", which collided with the global toggle-switch rule (.tg{width:38px;height:22px}) in css/style.css, shrinking e3/e4 and letting the background show through. Renamed to "ch-tg"; dots centered and kept round. Board and squares now have solid opaque wood backgrounds and no backdrop-filter.
- Slime Rancher NOT installed: https://litter.catbox.moe/ru62txhpulh6kexm.html could not be downloaded from the box (TLS connection gets no reply, HTTP 000, several tries). js/slimerancher.js still expects games/slimerancher/index.html.
- Local commits only, not pushed.
- Chess grid hardened (follow-up): the squished rows / pale column came from the "tg" class clash (global .tg toggle size 38x22 on legal-move squares); the rainbow was a phone-camera artifact. Board now uses repeat(8,minmax(0,1fr)) rows/cols + aspect-ratio:1; squares min 0, overflow hidden, aspect-ratio 1. Checked with e2 selected at 1366x768, 1366x650, 1280x600, 1024x560: board square, all rows/cols equal.
