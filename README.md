# macOS Web Desktop — Liquid Glass edition

A macOS-style desktop that runs in any browser tab: translucent menu bar, magnifying dock, draggable/resizable windows, widgets, Spotlight / "Search or Ask", Launchpad, System Settings, Music, Spotify, Siri (local intents + Google Gemini), Messages / FaceTime / Phone over WebRTC, and an optional **Scramjet web proxy** behind Safari. Plain HTML/CSS/JS on the front end — no build step. Light-mode Liquid Glass everywhere (dark glass only where macOS uses it: the compact Siri panel, Control Center in dark mode).

## Run it

**Static (e.g. GitHub + raw.githack.com)** – just open `index.html`. Everything works except the proxy (Safari falls back to a plain iframe, Spotify Web Player is unavailable) and the server-side Gemini key.

**With the proxy backend** (Node 20+):

```bash
npm install
npm start            # http://localhost:3030   (PORT=8080 npm start to change)
```

`server.js` is an Express server that serves the site and mounts the official Scramjet bootstrap (`@mercuryworkshop/proxy-bootstrap`): service worker, Scramjet + controller + utils bundles, libcurl transport client and the Wisp websocket server. It also exposes:

| route | purpose |
|---|---|
| `GET /api/health` | liveness probe used by Safari/Settings |
| `GET /api/proxy-json?u=…` | small allow-listed JSON proxy (iTunes Search, Apple RSS charts, Spotify oEmbed) used when the browser is blocked by CORS |
| `GET /api/gemini/status` | `{hasKey:boolean}` – whether `GEMINI_API_KEY` is set on the server |
| `POST /api/gemini` | streams `streamGenerateContent` from Gemini using the server key (same-origin only) |

If your machine/VPN resolves public sites to private addresses (e.g. 198.18.x.x in some sandboxes) Wisp refuses them by default; start with `WISP_ALLOW_PRIVATE=1 npm start` only on such a trusted setup.

### Gemini key (never committed)
Siri uses Gemini for anything its local intents don't handle. **No key is stored in this repo.** Pick one:

* **Per browser:** System Settings ▸ Apple Intelligence & Siri ▸ paste a key from https://aistudio.google.com/apikey. It is kept only in this browser's localStorage (`mw.gemini`) and sent only to `generativelanguage.googleapis.com` with the `x-goog-api-key` header.
* **On the server:** `GEMINI_API_KEY=your-key npm start` (or `export GEMINI_API_KEY=…` / a systemd `Environment=` line / your host's secret store). The browser then calls `/api/gemini` and the key never reaches the client. A key pasted in Settings wins unless "Use server key" is on. Do not put the key in a committed `.env` file.

### Using the proxy from the static site
Open Settings ▸ Network (or Safari's status dot) and enter the server URL, e.g. `http://localhost:3030` or your `https://…` deployment. An HTTPS page cannot embed a plain `http://` server (except `localhost`).

## What's in it
- **Desktop**: Golden Gate / Baker Beach wallpaper (+ 10 more, plus "Add Photo…"), 26 px transparent menu bar, Calendar / Weather (live Open-Meteo, Burleson default) / Photo widgets, floating dock with real macosicons.com icons, boot screen, full screen, Launchpad, light/dark.
- **Apple menu**: About This Mac, System Settings…, App Store, Recent Items ›, Force Quit…, Sleep (black overlay), Restart… / Shut Down… (boot screen), Lock Screen (clock, date, avatar; click or Enter unlocks), Log Out.
- **Menu bar extras** (right side): Now Playing, weather, sound, Bluetooth, battery, Wi-Fi (frosted dropdown with Known Network / Other Networks / Network Settings… / Wi-Fi Settings…), search, Control Center, date/time. Each can be hidden in Settings ▸ Menu Bar.
- **Control Center**: separate floating glass tiles (Wi-Fi, Now Playing, Bluetooth, AirDrop, Focus = real Do Not Disturb, Stage Manager, Screen Mirroring, Display, Sound, Dark Mode, Calculator, Timer, Screenshot), "Edit Controls" wiggle mode (hidden tiles persist).
- **System Settings** (macOS 27 look): Wi-Fi, Bluetooth, Network, Battery, General (About/Storage…), Appearance (Light/Dark/Auto, accent), Apple Intelligence & Siri, Desktop & Dock, Displays, Menu Bar, Spotlight, Wallpaper, Liquid Glass, Notifications, Sound, Focus, **Screen Time**, Lock Screen, Users & Groups, FaceTime & Messages. Everything persists in localStorage.
- **Screen Time** records real foreground-app seconds per day (`mw.usage`) while the tab is visible and draws the 7-day chart and per-app list from that data.
- **Music**: iTunes Search / Apple RSS charts (30-second **previews only**, marked "Preview"), Home / Search categories / New / Radio, album pages tinted from the artwork, library from local files or folders ("Add Music…", ID3 via jsmediatags, stored in IndexedDB), playlists, favorites, global audio engine (queue, shuffle, repeat, MediaSession, volume tied to Settings/Control Center, track-change banner unless Focus).
- **Spotify**: *Web Player* mode loads https://open.spotify.com through Scramjet (same frame component as Safari); *Player* mode uses the official embed + iFrame API with any pasted link/URI, a Featured grid and saved links. Music and Spotify pause each other. Full tracks need a Spotify login (and Widevine DRM for the Web Player, which headless browsers lack).
- **Siri**: chat app (conversation sidebar, Search pill, cards), compact dark floating panel (⤢ opens the chat app), and the "Search or Ask" bar (Cmd/Ctrl+Space or the menu-bar search icon: type for Spotlight results, press Enter on a question to ask Siri). Local intents first (open apps, time/date, weather card, play music, timers, dark mode / Wi-Fi / Bluetooth, brightness / volume, web search through Safari, "message <id>", "FaceTime <id>", help); everything else goes to Gemini with function calling (open_app, play_music, set_timer, toggle_setting, set_level, web_search, get_weather), streaming tokens, safe markdown, a Stop button and an Apple-Intelligence-style glow while thinking. With no key, Siri shows a friendly prompt linking to Settings and local commands keep working.
- **Calls & chat (WebRTC via the free PeerJS cloud server)**: Messages, FaceTime, Phone between two visitors using short IDs.
- **Liquid Glass**: glass surfaces get a 1 px dark outer border, an inset specular rim, 18 px/40 px shadow, a cloned wallpaper layer refracted through an SVG `feDisplacementMap` lens, and backdrop blur 18→24 px with saturate 180%. The corner slider goes Ultraclear ↔ Tinted (alpha .25↔.82, scale 45↔8).

### How refraction works in Chrome *and* Safari
Safari ignores `backdrop-filter: url()`. So each `.glass` element contains a cloned wallpaper layer (`.glass-bg`) lined up with the real wallpaper and run through an inline SVG filter (`feImage` lens map + `feDisplacementMap`, generated per element in `js/glass.js`) with a plain `filter:url(#…)`, on top of a normal `backdrop-filter` blur. Without SVG filter support it degrades to blur + tint.

### Google sign-in
Two separate things:

1. **Sign-in inside Safari (through Scramjet).** accounts.google.com renders and the flow runs (Scramjet persists cookies in IndexedDB, forwards the browser's real desktop Chrome/Safari user-agent, follows redirects, and popups opened with window.open() load through the proxy with a working window.opener/postMessage bridge). **Google still rejects the sign-in RPC from the proxy with "Couldn't sign you in – This browser or app may not be secure"** (it fingerprints the proxy/TLS client); this cannot be fixed client-side. Safari therefore has an **Open in New Tab** button (↗ in the address bar, plus a banner on sign-in pages) that opens the real URL in a normal browser tab outside the proxy.
2. **"Sign in with Google" on the desktop itself** (Settings ▸ top account row, Google Identity Services). Your Google name and picture then appear in Settings, on the lock screen, in the Apple menu, and Siri greets you by name. Setup:
   * Google Cloud Console ▸ APIs & Services ▸ Credentials ▸ Create credentials ▸ **OAuth client ID ▸ Web application**.
   * Add every origin you load the desktop from under **Authorized JavaScript origins** (e.g. `http://localhost:3030`, `https://raw.githack.com`). No client secret is needed.
   * Paste the Client ID into Settings ▸ Google Account (kept only in this browser's localStorage), **or** start the server with `GOOGLE_CLIENT_ID=… npm start` (served from `GET /api/config`).
   * **No client ID is committed anywhere.** The ID token is decoded in the browser only to display your name/avatar; no server session is created. Sign out is in the same pane and the Apple menu.

### Environment variables
| variable | purpose |
|---|---|
| `PORT` | server port (default 3030) |
| `GEMINI_API_KEY` | server-side Gemini key (never committed) |
| `GOOGLE_CLIENT_ID` | optional default OAuth Web Client ID for "Sign in with Google" |
| `WISP_ALLOW_PRIVATE=1` | let the proxy reach private IP ranges (sandboxes/VPNs that resolve public sites to 198.18.x.x) |
| `WISP_ALLOW_LOOPBACK=1` | dev/test only: let the proxy reach 127.0.0.1/localhost |

### Minecraft Launcher
`games/minecraft/` holds four single-file Eaglercraft builds (26.2, 1.12 WASM, 1.8.8 WASM, 1.5.2). PLAY opens the chosen build as a **same-origin iframe** (not via the proxy) in its own window with a fullscreen button, so pointer lock and keyboard focus work. **`26.2.html` is 77 MB** – under GitHub's 100 MB limit but too large for the web/API upload route: publish with the normal `git push` CLI (no LFS needed), or split the file. The WASM builds need WebAssembly GC (current Chromium/Firefox; WebKit support depends on its version).

### Launchpad, Utilities, Applications
Launchpad is a paged 7-column grid (drag to reorder, order saved in localStorage `mw.lpOrder`, type to filter, Esc/click to close). The Utilities folder opens as a glass panel: Terminal (fake shell), Activity Monitor (live JS heap/FPS/DOM nodes), Screenshot, Magnifier, Digital Color Meter (EyeDropper), System Information, Disk Utility, Console and Script Editor are functional; the rest are simple stand-in windows. "Apps" opens the Applications panel with category pills.

## iPhone Mirroring (RemotePlay)

A native-style frameless phone window (dock / Launchpad / Spotlight / Siri). It is a port of the
[remoteplay-web](https://github.com/Qixeley/remoteplay-web) client and speaks its signalling protocol, so the Android app
and its server work unchanged: the phone creates the WebRTC offer, this page answers, the 6-digit code is the room id.
Signalling is either ntfy.sh (topic `rplay-<code>`) or this server's own WebSocket at `/rp` (also `/ws`, health at `/rp/health`).
Server URL, code and saved devices live in localStorage (`mw.iphone*`); any TURN credential is entered by the user and never committed.

## Liquid Glass, dock, windows, tabs

* **Settings > Appearance > Liquid Glass** holds the Ultraclear <-> Tinted slider. It drives CSS variables on `:root`
  (`--glass-alpha`, `--glass-blur`, `--disp-scale`) and the feDisplacementMap scale live and persists to `mw.glass2`.
* The dock is a light glass pill with an edge-weighted chromatic lens, a mouse-following sheen, cosine magnification (max 1.6, toggle in Settings > Dock), bounce and running dots.
* Fonts: SF Pro Display woff2 (Latin subset) in `assets/fonts/`; the .ttf sources stay in `assets/fonts-src/` (gitignored).
* Windows drag from the title bar or any empty toolbar space, resize from every edge, tile left/right/full with a glass preview (dragging away restores).
* Safari tabs drag to reorder (neighbours slide), tear off into a new window at the drop point, move onto another Safari window's tab bar, and a double-click on empty tab-bar space opens a new tab. A moved tab keeps its title, URL and history; its page reloads because browsers reload an iframe that changes parents.

## Games, Discord, linking and the new apps

**Games.** Every game window comes from one shared component (js/gamewin.js): a letterboxed 16:9 stage, a fullscreen button, an iframe with allow="fullscreen; pointer-lock; autoplay; gamepad", and a Direct/Proxy toggle. It loads the site directly and switches to the Scramjet proxy by itself if the site sends X-Frame-Options or a CSP frame-ancestors. Hello Neighbor, the wasm.rip ports and GTA Vice City are embedded by URL: nothing is copied into this repo. The ports (js/ports.js, from https://wasm.rip/games.json) are Among Us, PEAK, Cuphead, Stardew Valley, Papers Please, Superflight, GTA 3, Bendy and the Ink Machine, Lethal Company and Rocket League; GTA Vice City is https://mrvaporwave25.github.io/GTA-VC-WP/GTA_Vice_City.html. They all sit in the Launchpad "Games" folder with DOOM, Slime Rancher and Hello Neighbor; Minecraft stays in the dock. Several are huge first-run downloads (PEAK ~240 MB, Stardew 64-540 MB, Inscryption 1.4 GB, Hello Neighbor 5.7 GB). Some need real threads, which an iframe on this page cannot give them; whether each plays past its loader was not verified, only that it loads. DOOM (games/doom/doom.html, 5.9 MB, shareware IWAD) has no sound: the WASM has no audio backend, and the upstream repo has no licence file. Slime Rancher expects a Unity WebGL build in games/slimerancher/; none is bundled (server.js already serves .gz/.br with the right Content-Encoding).

**Discord** loads https://discord.com/app through Scramjet in its own slim window (js/discord.js). The login page and Discord's QR-code login render through the proxy; if login is rejected or shows a captcha, use "Open in new tab". No credentials are entered or stored.

**Device linking** (Settings > account): the signed-in device shows a 6-digit code and QR (5 minutes, single use, 5 attempts); the other device types it under "Sign in with a code from another device"; the first device asks "Allow ... to sign in?". The bundle (profile, preferences, glass level, dock/Control Center layout, Notes, Siri history) travels over a PeerJS data channel (PeerJS cloud, or OS.settings.peerHost) encrypted with AES-GCM under a key derived from the code by HKDF-SHA256. Google OAuth tokens, client IDs, API keys and TURN credentials are never included (js/link.js filters them). Notes two-way sync is not implemented.

**Apps:** Photo Booth (webcam, 8 effects, 3-2-1, saves to the Photos library in IndexedDB), Preview (images + PDFs via vendored pdf.js, zoom, rotate, page sidebar, Export as PNG), Books (Gutendex + Project Gutenberg text via the server proxy), Podcasts (iTunes + RSS via the proxy, shared now-playing), Stocks (Yahoo chart data via the proxy; with no proxy it shows "Data unavailable", never invented prices) and Find My (Geolocation, Leaflet/OSM, linked devices over PeerJS, Play Sound). Home and Automator remain stand-ins. Vendored: Leaflet 1.9.4 (BSD-2) and pdf.js 3.11 (Apache-2.0) under assets/vendor.

**Icons.** tools/normalize-icons.mjs squares everything onto the 1024/824 grid with a squircle mask; a file assets/icons/NAME-user-ref.png is used as the source for NAME and is kept.

## Limits
- Calls need **both people online** and a reachable PeerJS cloud server; strict NATs may need TURN. Camera/mic need HTTPS or localhost.
- Without the backend Safari uses a plain iframe (many sites refuse embedding).
- Scramjet is experimental; DRM video (Spotify/Netflix playback) does not work through it. Spotify Web Player renders and its login page loads, but playing tracks needs a logged-in Premium/Widevine browser — use Player mode.
- iTunes previews are 30 s clips (AAC); headless Chromium builds without proprietary codecs cannot decode them. Local files you add play in full.
- IndexedDB stores audio/wallpapers as ArrayBuffers (some WebKit modes can't store Blobs).

## Tests
```bash
npm install && npx playwright install chromium webkit
WISP_ALLOW_PRIVATE=1 WISP_ALLOW_LOOPBACK=1 npm start &   # server must be running (LOOPBACK only for test/google.mjs) (drop the env var on a normal network)
node test/spec.mjs chromium|webkit       # original spec: glass, slider, wallpaper, widgets, dock, Safari default tab
node test/run.mjs chromium|webkit        # UI, slider, refraction, Scramjet (example.com, wikipedia.org)
node test/features.mjs chromium|webkit   # Settings, Apple menu, Control Center, Spotlight, Music, Spotify, Screen Time, Siri surfaces
node test/siri.mjs chromium|webkit       # local intents + Gemini via a MOCKED endpoint (Playwright route interception)
node test/comms.mjs                      # two browsers: messages, FaceTime, Phone via PeerJS cloud
node test/cc.mjs chromium|webkit         # Control Center v2 (layout, edit mode, gallery, extra controls)
node test/account.mjs chromium|webkit    # Google Identity Services account (GIS script + credential MOCKED)
node test/launchpad.mjs chromium|webkit  # Launchpad, Utilities folder + utilities, Applications panel
node test/google.mjs chromium|webkit     # proxy cookies/redirects/popups + the real accounts.google.com page (no credentials)
node test/minecraft.mjs chromium|webkit [26.2,1.12,1.8,1.5.2]   # launcher + each build boots
node test/dock.mjs chromium|webkit        # premium Liquid Glass dock: lens, sheen, magnification, bounce, tooltips
node test/fonts.mjs chromium|webkit       # SF Pro Display woff2 faces + site-wide stack
node test/wm.mjs chromium|webkit          # window manager: drag, resize, zoom, edge tiling + preview, iframe shield
node test/safaritabs.mjs chromium|webkit  # Safari draggable tabs: reorder, tear-off, cross-window move, dblclick new tab
node test/glassslider.mjs chromium|webkit # Settings > Appearance > Liquid Glass slider drives every surface live
node test/iphone.mjs chromium|webkit      # iPhone Mirroring (RemotePlay client) incl. loopback stream (Chromium only)
sh test/run-all.sh                       # everything, both browsers (logs in /tmp/suite)
node test/shots.mjs chromium|webkit      # feature screenshots into ./shots
```
(features.mjs needs `/tmp/Test Tone.wav` and `/tmp/test-wall.png`: `ffmpeg -f lavfi -i sine=frequency=440:duration=6 -ar 44100 -ac 1 "/tmp/Test Tone.wav"` and a 320×200 PNG.) The Gemini tests never call Google: the endpoint is mocked.

## Credits / licences
- **Wallpapers** (assets/wallpapers): *Golden Gate Bridge at Baker Beach* — Chris Brignola, CC0 (default); *Baker Beach rocks* — Christian Mehlführer, CC BY 3.0; *Golden Gate dusk* — Rodrigo Soares, CC0; *pink hills*, *Transamerica sunset*, *SF port*, *city dusk* — CC0 Unsplash photos via Wikimedia Commons; *Tahoe Light/Dusk*, *Aurora*, *Pacific* — generated SVG art for this project.
- **Photos** (assets/photos, widget): the widget photo (pink flowers) — Clem Onojeghuo, CC0; the other images in that folder are extras from Wikimedia Commons (free licences).
- **Dock icons** are downloaded from https://macosicons.com/ (see `assets/icons/CREDITS.md`; each belongs to its uploader). Menu bar and Settings glyphs are drawn in SVG.
- **Music metadata/previews**: Apple iTunes Search API and Apple Marketing Tools RSS (previews only — no full tracks are stored or shipped). **Spotify** content is served by Spotify (embed / Web Player), not stored here. Album art is hot-linked from Apple's CDN.
- PeerJS (MIT) from unpkg; jsmediatags (MIT) and html2canvas (MIT) from jsDelivr, loaded lazily. The backend uses Mercury Workshop's Scramjet, Wisp and libcurl-transport packages (AGPL-3.0 / see their repos). Gemini is a Google service used with your own key.
- "macOS", "Safari", "FaceTime", "Messages", "Siri", "Spotify" are trademarks of their owners; this project is an unaffiliated look-alike.

## Liquid Glass refraction & fallback
Each `.glass` surface (windows, dock, menu bar, menus, widgets) carries a `.glass-bg` wallpaper clone bent at its edges by an inline SVG
`feImage` lens map + `feDisplacementMap` (plain CSS `filter:url()`), under a tint layer. The Settings → Liquid Glass slider rewrites the
displacement scale, blur and tint alpha live. Firefox (and `?refraction=off`, or any browser that rejects `filter:url()`) gets the blur-only
fallback: backdrop blur + clone + tint, no edge bending (`html.no-refraction`; `Glass.refraction === false`).
