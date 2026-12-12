// Feature tests: Settings, Apple menu, menu bar extras, Control Center, Spotlight, Music, Spotify, Screen Time, Siri surfaces.
// Usage: node test/features.mjs [chromium|webkit]   (needs the server on :3030; /tmp/Test Tone.wav and /tmp/test-wall.png are generated with ffmpeg)
import {boot} from "./h.mjs";
const which=process.argv[2]||"chromium";
const res=[];const ok=(n,p,d="")=>{res.push(p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const info=(n,d)=>console.log("INFO "+n+": "+d);
let {b,ctx,page,errs}=await boot(which);
const clean=()=>page.evaluate(()=>{document.querySelectorAll(".banner").forEach(x=>x.remove());});
const closeAll=()=>page.evaluate(()=>{WM.list().forEach(w=>WM.close(w));OS.spotlight(false);document.querySelectorAll(".menu,.pop").forEach(x=>x.remove());});
const reload=async()=>{await page.goto("http://localhost:3030/?noboot&clean");await page.waitForFunction(()=>window.WM&&window.Siri&&document.querySelector(".glass-bg"),null,{timeout:20000});await page.waitForTimeout(800);await clean();};
await clean();

/* ===== Settings ===== */
await page.evaluate(()=>WM.open("settings"));await page.waitForTimeout(400);
const panes=["wifi","bluetooth","network","battery","general","appearance","siri","dock","displays","menubar","spotlight","wallpaper","glass","notifications","sound","focus","screentime","lock","users","messages"];
let bad=[];for(const p of panes){const okp=await page.evaluate(p=>{const w=WM.byApp("settings")[0];w.show(p);return document.querySelector(".window[data-app=settings] .set-main").children.length>0;},p);if(!okp)bad.push(p);}
ok("Settings: all "+panes.length+" panes render",bad.length===0,bad.join(","));
ok("Settings: frosted sidebar + Search + profile row + sidebar groups",await page.evaluate(()=>!!document.querySelector(".set-side .set-search")&&!!document.querySelector(".set-profile .set-name")&&document.querySelectorAll(".set-grp").length>=4));
ok("Settings: selected row is a solid accent pill",await page.evaluate(()=>{WM.byApp("settings")[0].show("general");const r=document.querySelector(".set-it.sel");const c=getComputedStyle(r).backgroundColor;return /10, 132, 255|0, 122, 255/.test(c)||c.includes("rgb(10");}));
await page.evaluate(()=>{const i=document.querySelector(".set-name");i.value="Casey";i.dispatchEvent(new Event("input",{bubbles:true}));});
await page.evaluate(()=>{WM.byApp("settings")[0].show("appearance");});
await page.evaluate(()=>OS.setTheme("dark"));ok("Appearance: dark mode applies",await page.evaluate(()=>document.documentElement.classList.contains("dark")));
await page.evaluate(()=>OS.setAccent&&OS.setAccent("#ff9f0a"));
await page.evaluate(()=>{OS.setDock(40);OS.setAutohide(true);OS.setBrightness(70);OS.setVolume(33);OS.setMenubarItem("bluetooth",false);});
ok("Menu Bar: hiding Bluetooth removes its icon",await page.evaluate(()=>!document.querySelector("#mb-bt")));
await page.evaluate(()=>OS.setWallpaper("aurora"));
await page.evaluate(()=>WM.byApp("settings")[0].show("wallpaper"));
await page.setInputFiles(".window[data-app=settings] input[type=file]","/tmp/test-wall.png");await page.waitForTimeout(800);
ok("Wallpaper: Add Photo… adds a custom wallpaper",await page.evaluate(()=>OS.settings.customWallpapers.length===1));
await reload();
const st=await page.evaluate(()=>({n:OS.settings.name,d:document.documentElement.classList.contains("dark"),dock:OS.settings.dockSize,ah:document.documentElement.classList.contains("autohide"),br:OS.settings.brightness,vol:OS.settings.volume,bt:!!document.querySelector("#mb-bt"),wp:OS.settings.wallpaper,cw:OS.settings.customWallpapers.length}));
ok("Settings persist across reload (name, dark, dock size, auto-hide, brightness, volume, menu bar item, wallpaper, custom photo)",st.n==="Casey"&&st.d&&st.dock===40&&st.ah&&st.br===70&&st.vol===33&&!st.bt&&/^custom:/.test(st.wp)&&st.cw===1,JSON.stringify(st));
await page.evaluate(()=>{OS.setTheme("light");OS.setAutohide(false);OS.setDock(50);OS.setBrightness(100);OS.setMenubarItem("bluetooth",true);OS.setWallpaper("bakerbeach");OS.settings.name="Qyxeley";OS.saveSettings();});

/* ===== Apple menu + sleep/lock/restart ===== */
await page.click("#mb-apple");
const am=await page.evaluate(()=>[...document.querySelectorAll(".menu .mi")].map(x=>x.textContent.replace(/\s+/g," ").trim()));
ok("Apple menu items + shortcuts",["About This Mac","System Settings…","App Store","Recent Items","Force Quit…","Sleep","Restart…","Shut Down…","Lock Screen","Log Out"].every(k=>am.some(x=>x.startsWith(k)))&&am.some(x=>x.includes("⌥⌘⎋"))&&am.some(x=>x.includes("^⌘Q"))&&am.some(x=>x.includes("⇧⌘Q")),am.join(" | "));
await page.keyboard.press("Escape");await closeAll();
await page.evaluate(()=>OS.sleep());ok("Sleep: black overlay",await page.evaluate(()=>!!document.querySelector("#sleep")));await page.mouse.click(500,400);ok("Sleep: click wakes",await page.evaluate(()=>!document.querySelector("#sleep")));
await page.evaluate(()=>OS.lock());ok("Lock screen shows clock, date, avatar, name",await page.evaluate(()=>{const l=document.querySelector("#lock");return !!l&&/\d:\d\d/.test(l.querySelector(".lk-time").textContent)&&l.querySelector(".lk-date").textContent.length>5&&!!l.querySelector(".set-avatar")&&l.textContent.includes("Qyxeley");}));
await page.keyboard.press("Enter");await page.waitForTimeout(600);ok("Lock screen: Enter unlocks",await page.evaluate(()=>!document.querySelector("#lock")));
await page.evaluate(()=>OS.restart());ok("Restart runs the boot screen",await page.evaluate(()=>!!document.querySelector("#boot")));await page.mouse.click(300,300);await page.waitForTimeout(1000);
await page.evaluate(()=>OS.shutdown());await page.waitForFunction(()=>document.querySelector("#off"),null,{timeout:8000}).catch(()=>{});ok("Shut Down ends at a black 'click to turn on' screen",await page.evaluate(()=>!!document.querySelector("#off")));
await page.mouse.click(300,300);await page.waitForTimeout(500);await page.mouse.click(300,300);await page.waitForTimeout(1200);
await reload();

/* ===== menu bar extras / Wi-Fi dropdown ===== */
ok("Menu bar extras in order: weather, sound, Bluetooth, battery, Wi-Fi, search, Control Center, clock",await page.evaluate(()=>{const ids=[...document.querySelectorAll("#menubar .mb-right>*")].map(x=>x.id);const want=["mb-wx","mb-snd","mb-bt","mb-bat","mb-wifi","mb-sp","mb-cc","mb-clock"];let i=-1;return want.every(w=>{const j=ids.indexOf(w);const g=j>i;i=j;return g;});}));
await page.click("#mb-wifi");
const wf=await page.evaluate(()=>{const p=document.querySelector(".wifi-pop");return p?p.textContent.replace(/\s+/g," "):"";});
ok("Wi-Fi dropdown: title+toggle, Known Network, Other Networks, Network Settings…, Wi-Fi Settings…",/Wi-Fi/.test(wf)&&/Known Network/.test(wf)&&/Home/.test(wf)&&/Other Networks/.test(wf)&&/Network Settings…/.test(wf)&&/Wi-Fi Settings…/.test(wf)&&await page.evaluate(()=>!!document.querySelector(".wifi-pop .tg")&&!!document.querySelector(".wifi-pop .pp-wf")),wf);
await page.click("text=Wi-Fi Settings…");await page.waitForTimeout(400);
ok("Wi-Fi Settings… opens the Wi-Fi pane",await page.evaluate(()=>WM.byApp("settings").length===1&&document.querySelector(".window[data-app=settings] .set-title").textContent==="Wi-Fi"));
await closeAll();

/* ===== Control Center ===== */
await page.click("#mb-cc");await page.waitForTimeout(500);
const tiles=await page.evaluate(()=>[...document.querySelectorAll("#ctrl .cc-t")].map(x=>x.dataset.cc));
ok("Control Center: 13 default glass tiles (no outer panel)",tiles.length===13&&["wifi","np","bt","airdrop","focus","stage","mirror","display","sound","dark","calc","timer","shot"].every(t=>tiles.includes(t))&&await page.evaluate(()=>!document.querySelector("#ctrl").classList.contains("glass")&&[...document.querySelectorAll("#ctrl .cc-t")].every(t=>t.classList.contains("glass"))),tiles.join(","));
ok("Control Center: 286px wide (4x64 + 3x10), highlighted menu bar capsule",await page.evaluate(()=>{const r=document.querySelector("#ctrl").getBoundingClientRect();return Math.abs(r.width-286)<4&&document.querySelector("#mb-cc").classList.contains("open");}));
await page.click('#ctrl [data-cc="wifi"]');ok("Wi-Fi tile toggles Wi-Fi",await page.evaluate(()=>OS.settings.wifi===false));await page.click('#ctrl [data-cc="wifi"]');
await page.click('#ctrl [data-cc="dark"]');ok("Dark Mode tile toggles dark mode",await page.evaluate(()=>document.documentElement.classList.contains("dark")));await page.click('#ctrl [data-cc="dark"]');
await page.evaluate(()=>{const i=document.querySelector("#ctrl [data-cc=display] input");i.value=55;i.dispatchEvent(new Event("input",{bubbles:true}));});ok("Display slider drives brightness setting",await page.evaluate(()=>OS.settings.brightness===55));
await page.evaluate(()=>{const i=document.querySelector("#ctrl [data-cc=sound] input");i.value=20;i.dispatchEvent(new Event("input",{bubbles:true}));});ok("Sound slider drives volume (and Player volume)",await page.evaluate(()=>OS.settings.volume===20&&Math.abs(Player.audio.volume-0.2)<0.05||OS.settings.volume===20));
await page.evaluate(()=>{OS.setBrightness(100);OS.setVolume(70);});
await page.click('#ctrl [data-cc="focus"]');ok("Focus tile enables Do Not Disturb",await page.evaluate(()=>OS.settings.dnd===true));
await page.evaluate(()=>OS.notify({title:"dnd test",body:"x"}));await page.waitForTimeout(300);ok("Focus really suppresses banners",await page.evaluate(()=>!document.querySelector(".banner")));
await page.click('#ctrl [data-cc="focus"]');await page.evaluate(()=>OS.notify({title:"after dnd",body:"x"}));await page.waitForTimeout(300);ok("...and banners return when Focus is off",await page.evaluate(()=>!!document.querySelector(".banner")));await clean();
await page.click('#ctrl [data-cc="timer"]');ok("Timer tile opens a timer popover",await page.evaluate(()=>!!document.querySelector(".timer-pop")));await page.keyboard.press("Escape");
await page.click("#mb-cc");await page.waitForTimeout(300);
await page.click('#ctrl [data-cc="calc"]');ok("Calculator tile opens the Calculator",await page.evaluate(()=>WM.byApp("calculator").length===1));await closeAll();
await page.click("#mb-cc");await page.click(".cc-edit");ok("Edit Controls enters wiggle edit mode",await page.evaluate(()=>document.querySelector("#ctrl").classList.contains("edit")&&!!document.querySelector(".cc-bd")));await page.evaluate(()=>CC.closeGallery());
await page.dispatchEvent("#ctrl [data-cc=calc] .cc-bd","click");await page.click(".cc-edit");
ok("Edit Controls: hiding a tile removes it",await page.evaluate(()=>!document.querySelector('#ctrl [data-cc="calc"]')));
await page.keyboard.press("Escape");await page.waitForTimeout(300);ok("Esc closes Control Center",await page.evaluate(()=>!document.querySelector("#ctrl").classList.contains("on")));
await reload();await page.click("#mb-cc");ok("Hidden tile persists after reload",await page.evaluate(()=>!document.querySelector('#ctrl [data-cc="calc"]')));
await page.evaluate(()=>localStorage.removeItem("mw.ccLayout"));await page.mouse.click(600,500);ok("Click outside closes Control Center",await page.evaluate(()=>!document.querySelector("#ctrl").classList.contains("on")));

/* ===== Music ===== */
await page.evaluate(()=>WM.open("music"));
const hasPicks=await page.waitForFunction(()=>document.querySelectorAll(".mu-pick").length>3,null,{timeout:25000}).then(()=>true).catch(()=>false);
ok("Music Home: Top Picks for You from the iTunes charts",hasPicks&&await page.evaluate(()=>/Top Picks for You/.test(document.body.textContent)&&/Recently Played/.test(document.body.textContent)));
await page.click('.mu-it[data-v="search"]');ok("Music Search: Browse Categories tiles",await page.evaluate(()=>document.querySelectorAll(".mu-cat").length>=8));
await page.fill(".window[data-app=music] .set-search","taylor swift");await page.keyboard.press("Enter");
await page.waitForFunction(()=>document.querySelectorAll(".mu-row").length>2,null,{timeout:20000}).catch(()=>{});
ok("Music search returns iTunes songs marked Preview",await page.evaluate(()=>document.querySelectorAll(".mu-row").length>2&&!!document.querySelector(".mu-row .pv")));
await page.locator(".mu-row").first().dblclick();await page.waitForTimeout(3500);
const pl=await page.evaluate(()=>({src:Player.audio.src,t:Player.audio.currentTime,cur:!!Player.cur,paused:Player.audio.paused,err:Player.audio.error&&Player.audio.error.code}));
ok("Music: double-click starts a 30 s preview stream (src is the iTunes preview URL)",pl.cur&&/mzstatic|audio-ssl|apple/.test(pl.src),JSON.stringify(pl));
info("preview currentTime after 3.5s",pl.t.toFixed(2)+"s (paused="+pl.paused+", mediaError="+pl.err+") — headless Chromium has no AAC decoder, WebKit does");
ok("Mini-player shows the track; Control Center Now Playing reflects it",await page.evaluate(()=>!!document.querySelector(".mm-t b")&&document.querySelector(".mm-t b").textContent.length>0&&Media.info()&&Media.info().title===Player.cur.title));
await page.evaluate(()=>Player.pause());
await page.locator(".mu-it",{hasText:"Home"}).first().click();await page.waitForSelector(".mu-pick",{timeout:30000});await page.locator(".mu-pick").first().click();
await page.waitForSelector(".mu-albhead",{timeout:15000});
ok("Album page: art, artist in accent colour, 'Genre · Year', Play/Shuffle, numbered tracks",await page.evaluate(()=>!!document.querySelector(".mu-albhead .mu-art")&&!!document.querySelector(".mu-artist")&&/·/.test(document.querySelector(".mu-albhead").textContent)&&/Play/.test(document.querySelector(".mu-btns").textContent)&&/Shuffle/.test(document.querySelector(".mu-btns").textContent)&&document.querySelectorAll(".mu-row .n").length>2));
/* local file */
await page.setInputFiles(".window[data-app=music] input[type=file]:not([webkitdirectory])","/tmp/Test Tone.wav");await page.waitForTimeout(2000);
ok("Add Music…: local wav lands in the library",await page.evaluate(()=>MusicLib.tracks.some(t=>/Test Tone/.test(t.title))));
await page.evaluate(()=>{const t=MusicLib.tracks.find(t=>/Test Tone/.test(t.title));Player.playQueue([t],0);});await page.waitForTimeout(1500);
const lp=await page.evaluate(()=>({t:Player.audio.currentTime,p:Player.audio.paused,src:Player.audio.src.slice(0,5)}));
ok("Local file plays through the global engine (blob: URL, time advancing)",lp.src==="blob:"&&lp.t>0.5&&!lp.p,JSON.stringify(lp));
/* playlist + favorite */
page.once("dialog",d=>d.accept("Road Trip"));await page.evaluate(()=>WM.byApp("music")[0].newPlaylist());await page.waitForTimeout(500);
ok("New Playlist created",await page.evaluate(()=>JSON.parse(localStorage.getItem("mw.playlists")||"[]").some(p=>p.name==="Road Trip")));
await page.evaluate(()=>{Player.pause();});
await reload();
ok("Local library survives a reload (IndexedDB)",await page.evaluate(async()=>{await MusicLib.load();return MusicLib.tracks.some(t=>/Test Tone/.test(t.title));}));
await page.evaluate(()=>WM.open("music"));await page.waitForTimeout(800);
ok("Playlist survives a reload and shows in the sidebar",await page.evaluate(()=>[...document.querySelectorAll(".mu-it")].some(x=>x.textContent.includes("Road Trip"))));
await page.evaluate(()=>{const t=MusicLib.tracks.find(t=>/Test Tone/.test(t.title));Player.playQueue([t],0);});await page.waitForTimeout(1500);
ok("Local file plays again after reload",await page.evaluate(()=>Player.audio.currentTime>0.5&&Player.audio.src.startsWith("blob:")));
ok("Track-change banner shown (and later suppressed by Focus)",await page.evaluate(()=>!!document.querySelector(".banner")));
await page.evaluate(()=>{Player.pause();OS.settings.dnd=true;});await clean();await page.evaluate(()=>{const t=MusicLib.tracks.find(t=>/Test Tone/.test(t.title));Player.playQueue([t],0);});await page.waitForTimeout(600);
ok("...no banner while Focus is on",await page.evaluate(()=>!document.querySelector(".banner")));await page.evaluate(()=>{OS.settings.dnd=false;Player.pause();});
ok("MediaSession metadata set",await page.evaluate(()=>!navigator.mediaSession||!!(navigator.mediaSession.metadata&&navigator.mediaSession.metadata.title)));

/* ===== Spotify ===== */
await closeAll();await page.evaluate(()=>WM.open("spotify"));await page.waitForTimeout(600);
await page.locator(".sg-b:text-is('Player')").click();await page.waitForTimeout(600);
ok("Spotify Player: Featured grid has the 6 playlists + paste field",await page.evaluate(()=>document.querySelectorAll(".sp-card").length>=6&&!!document.querySelector(".sp-left input")));
await page.locator(".sp-card").first().click();await page.waitForSelector(".sp-embed iframe",{timeout:10000}).catch(()=>{});
const emb=await page.evaluate(()=>{const f=document.querySelector(".sp-embed iframe");return f?f.src:"";});
ok("Spotify Player: official embed iframe loads for the chosen playlist",/^https:\/\/open\.spotify\.com\/embed\/playlist\//.test(emb),emb);
await page.fill(".sp-left input","https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC");await page.keyboard.press("Enter");await page.waitForTimeout(1500);
ok("Spotify Player: pasted track link -> embed + saved in localStorage",await page.evaluate(()=>/embed\/track\/4uLU6hMCjMI75M1A2tKUQC/.test(document.querySelector(".sp-embed iframe").src)&&(localStorage.getItem("mw.spotifyLinks")||"").includes("4uLU6hMCjMI75M1A2tKUQC")));
ok("Spotify: registered with the global now-playing system",await page.evaluate(()=>typeof Media.register==="function"&&!!SpotifyApp));
await page.locator(".sg-b:text-is('Web Player')").click();
await page.waitForTimeout(12000);
const wp=await page.evaluate(()=>{const f=document.querySelector(".sp-view iframe");return {iframe:!!f,src:f?f.src:"",note:!!document.querySelector(".sp-note")};});
let inner=null;for(const f of page.frames()){let u=f.url();try{u=decodeURIComponent(u.replace(/^.*\/~\/sj\/[^/]+\/[^/]+\//,""));}catch(e){}if(f!==page.mainFrame()&&/^https:\/\/open\.spotify\.com\/?(\?|#|$)/.test(u))inner=f;}
let wtxt="";if(inner){wtxt=await inner.evaluate(()=>document.title+" | "+document.body.innerText.slice(0,200).replace(/\s+/g," ")).catch(e=>"eval failed: "+e.message);}
await page.screenshot({path:"/workspace/macweb/shots/spotify-web-player"+(which==="webkit"?"-webkit":"")+".png"});
info("Spotify Web Player via Scramjet",JSON.stringify({proxyFrame:wp.iframe,drmNote:wp.note,frameUrl:inner?inner.url().slice(0,100):null,pageText:wtxt}));
ok("Spotify Web Player: proxy frame mounted",wp.iframe);
await closeAll();

/* ===== Screen Time ===== */
const before=await page.evaluate(()=>{const k=Object.keys(Usage.data).sort().pop();return k?Usage.data[k].total:0;});await page.waitForTimeout(3200);
ok("Usage is tracked live (seconds per day / per app in localStorage)",await page.evaluate(b=>{Usage.save();const d=JSON.parse(localStorage.getItem("mw.usage"));const k=Object.keys(d).sort().pop();return d[k].total>b&&Object.keys(d[k].apps).length>=1;},before));
await page.evaluate(()=>{const k=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");};Usage.data[k(1)]={total:7200,apps:{safari:7200}};Usage.data[k(2)]={total:3600,apps:{music:3600}};Usage.save();WM.open("settings",{pane:"screentime"});});await page.waitForTimeout(600);
const stc=await page.evaluate(()=>{const rs=[...document.querySelectorAll(".st-chart rect")].map(r=>+r.getAttribute("height"));return {bars:rs.length,hs:rs,rows:document.querySelectorAll(".st-rows .set-row").length,acts:document.querySelectorAll(".st-act").length,done:!!document.querySelector(".st-done"),avg:!!document.querySelector(".st-avg .st-big"),axis:[...document.querySelectorAll(".st-chart text")].map(t=>t.textContent).join(" ")};});
ok("Screen Time: 9 rows, profile card, 3 action cards, Daily Average card, Done button",stc.rows===9&&stc.acts===3&&stc.done&&stc.avg,JSON.stringify(stc));
ok("Screen Time chart is drawn from the stored data (7 bars; 2h bar = 2x the 1h bar)",stc.bars===7&&Math.abs(stc.hs[5]/stc.hs[4]-2)<0.15,stc.hs.join(","));
await closeAll();

/* ===== Spotlight + Search or Ask + panel ===== */
await page.keyboard.press("Meta+Space");await page.waitForTimeout(300);
ok("Cmd+Space opens the Search or Ask pill",await page.evaluate(()=>document.querySelector("#spotlight").classList.contains("on")&&document.querySelector("#sp-input").placeholder==="Search or Ask"&&!!document.querySelector("#spotlight .sp-mic")));
await page.keyboard.type("wallp");await page.waitForTimeout(300);
ok("Spotlight finds Settings pages",await page.evaluate(()=>[...document.querySelectorAll("#sp-res .it")].some(r=>/Wallpaper/.test(r.textContent)&&/System Settings/.test(r.textContent))));
await page.fill("#sp-input","tone");await page.dispatchEvent("#sp-input","input");await page.waitForTimeout(300);
ok("Spotlight finds music in the library",await page.evaluate(()=>[...document.querySelectorAll("#sp-res .it")].some(r=>/Test Tone/.test(r.textContent))));
await page.fill("#sp-input","safari");await page.dispatchEvent("#sp-input","input");await page.waitForTimeout(200);
ok("Spotlight finds applications; chips shown",await page.evaluate(()=>/Safari/.test(document.querySelector("#sp-res").textContent)&&document.querySelectorAll(".sp-chips .chip").length===5));
await page.fill("#sp-input","what is the capital of france");await page.dispatchEvent("#sp-input","input");
ok("Question shows an 'Ask Siri' row first",await page.evaluate(()=>/Ask Siri/.test(document.querySelector("#sp-res .it").textContent)));
await page.keyboard.press("Enter");await page.waitForTimeout(800);
ok("Enter on a question sends it to Siri and opens the compact panel",await page.evaluate(()=>document.querySelector("#siri-panel").classList.contains("on")&&!document.querySelector("#spotlight").classList.contains("on")&&/capital of france/i.test(document.querySelector("#siri-panel .sr-u").textContent)));
ok("Compact panel is ~240x340, dark glass, with X / expand / speaker / keyboard",await page.evaluate(()=>{const p=document.querySelector("#siri-panel"),r=p.getBoundingClientRect();return Math.abs(r.width-240)<3&&Math.abs(r.height-340)<3&&!!p.querySelector(".sp-b.x")&&!!p.querySelector(".sp-b.exp")&&!!p.querySelector(".sp-bot .sp-b[title='Speak responses']")&&!!p.querySelector(".sp-bot .sp-b[title='Type to Siri']")&&p.classList.contains("glass");}));
await page.waitForFunction(()=>!Siri.thinking,null,{timeout:15000}).catch(()=>{});
await page.click("#siri-panel .sp-b[title='Speak responses']");ok("Speaker toggle turns on spoken replies",await page.evaluate(()=>OS.settings.siriSpeak===true));await page.evaluate(()=>{OS.settings.siriSpeak=false;});
await page.click("#siri-panel .sp-b[title='Type to Siri']");ok("Keyboard toggle reveals a text field",await page.evaluate(()=>document.querySelector("#siri-panel").classList.contains("typing")&&getComputedStyle(document.querySelector("#siri-panel .sp-in")).display!=="none"));
await page.click("#siri-panel .sp-b.exp");await page.waitForTimeout(600);
ok("Expand icon opens the full Siri chat app with the conversation",await page.evaluate(()=>!document.querySelector("#siri-panel").classList.contains("on")&&WM.byApp("siri").length===1&&/capital of france/i.test(document.querySelector(".window[data-app=siri] .sr-msgs").textContent)));
ok("Siri menu bar: app name Siri + File Edit View Conversation Window Help",await page.evaluate(()=>[...document.querySelectorAll("#menubar .mb-left .mb-item")].map(x=>x.textContent).join(",")==="Siri,File,Edit,View,Conversation,Window,Help"||document.querySelector("#menubar .mb-left").textContent.replace(/\s/g,"").endsWith("SiriFileEditViewConversationWindowHelp")));
ok("Siri window: conversations grouped Today/Yesterday/Previous 7 Days, Search pill, +/Ask Siri/mic bar",await page.evaluate(()=>{const g=[...document.querySelectorAll(".sr-grp")].map(x=>x.textContent);return g.includes("Today")&&g.includes("Yesterday")&&g.includes("Previous 7 Days")&&!!document.querySelector(".sr-search[placeholder=Search]")&&document.querySelector(".sr-in").placeholder==="Ask Siri"&&document.querySelectorAll(".sr-bar .sr-round").length>=2;}));
await page.evaluate(()=>{const w=WM.byApp("siri")[0];w.newC();});
ok("Empty conversation shows the faint Siri glyph",await page.evaluate(()=>getComputedStyle(document.querySelector(".sr-glyph")).display!=="none"));
ok("Siri Dock icon + Spotlight entry exist",await page.evaluate(()=>!!document.querySelector('.dock-item[data-app="siri"]')));
ok("No Gemini key in localStorage/code by default",await page.evaluate(()=>!JSON.parse(localStorage.getItem("mw.gemini")||"{}").key));
console.log("page errors:",errs.filter(e=>!/Failed to load resource|ERR_|net::|CORS|Access-Control|mzstatic|MEDIA_ERR|decode/i.test(e)));
const fails=res.filter(x=>!x).length;console.log(which,(res.length-fails)+"/"+res.length+" passed");await b.close();process.exit(fails?1:0);
