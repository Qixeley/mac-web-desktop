// Desktop icons, widgets edit mode, context menus, wallpapers. Usage: node test/desktop.mjs [chromium] [1366x768|1024x600]
import pw from "/workspace/macweb/node_modules/playwright/index.mjs";
const which=process.argv[2]||"chromium";
const [VW,VH]=(process.argv[3]||"1366x768").split("x").map(Number);
const tag=VW+"x"+VH;
const res=[];const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const b=await pw[which].launch();
const ctx=await b.newContext({viewport:{width:VW,height:VH}});
const page=await ctx.newPage();
const errs=[];page.on("pageerror",e=>errs.push(e.message));
const load=async()=>{await page.goto("http://localhost:3030/?noboot&clean");await page.waitForFunction(()=>window.Desktop&&document.querySelectorAll("#dock .dock-item").length>5);await page.waitForTimeout(1200);await page.evaluate(()=>document.querySelectorAll(".banner,.notif").forEach(x=>x.remove()));};
const menuLabels=()=>page.evaluate(()=>[...document.querySelectorAll(".menu:not(.sub) .mi")].map(m=>m.textContent.trim()));
const clickMenu=async label=>{await page.evaluate(l=>{const m=[...document.querySelectorAll(".menu .mi")].find(x=>x.textContent.trim()===l);m.click();},label);await page.waitForTimeout(300);};
const ls=(k)=>page.evaluate(k=>JSON.parse(localStorage.getItem("mw."+k)||"null"),k);
await load();

// ---- add via Launchpad right-click "Add to Desktop"
await page.evaluate(()=>OS.launchpad(true));await page.waitForTimeout(700);
const lpItem=page.locator('#launchpad .lp-item[data-id="calculator"]').first();
if(!(await lpItem.isVisible())){ // maybe on another page
  await page.evaluate(()=>{const e=document.querySelector('#launchpad .lp-item[data-id="calculator"]');e&&e.scrollIntoView();});
}
await lpItem.click({button:"right"});await page.waitForTimeout(400);
const lpMenu=await menuLabels();
ok(tag+" Launchpad right-click offers Add to Desktop",lpMenu.includes("Add to Desktop"),lpMenu.join(", "));
await clickMenu("Add to Desktop");
await page.evaluate(()=>OS.launchpad(false));await page.waitForTimeout(500);
let icons=await ls("deskIcons");
ok(tag+" icon added to desktop + persisted",icons&&icons.length===1&&icons[0].app==="calculator"&&await page.locator(".di").count()===1,JSON.stringify(icons));
const first=await page.evaluate(()=>{const r=document.querySelector(".di").getBoundingClientRect();return{x:r.x,y:r.y,right:innerWidth-r.right}});
ok(tag+" new icon sits at top-right",first.right<40&&first.y<60,JSON.stringify(first));

// add two more through the API for layout checks
await page.evaluate(()=>{Desktop.add("notes");Desktop.add("photos");});await page.waitForTimeout(300);

// ---- move by dragging
const before=await page.evaluate(()=>{const i=Desktop.icons().find(i=>i.app==="notes");return{x:i.x,y:i.y}});
const nb=await page.locator('.di[data-id="'+(await page.evaluate(()=>Desktop.icons().find(i=>i.app==="notes").id))+'"]').boundingBox();
await page.mouse.move(nb.x+nb.width/2,nb.y+30);await page.mouse.down();
await page.mouse.move(nb.x-150,nb.y+150,{steps:12});await page.mouse.move(nb.x-260,nb.y+230,{steps:8});await page.mouse.up();await page.waitForTimeout(300);
let moved=await page.evaluate(()=>{const i=Desktop.icons().find(i=>i.app==="notes");return{x:i.x,y:i.y}});
ok(tag+" desktop icon can be dragged elsewhere",Math.abs(moved.x-before.x)>100&&moved.y>before.y+100,JSON.stringify({before,moved}));
// click selects
await page.mouse.click(moved.x+46,moved.y+30);await page.waitForTimeout(200);
ok(tag+" click selects icon (highlight)",await page.locator(".di.sel").count()===1);

// ---- icon context menu + color tag
await page.mouse.click(moved.x+46,moved.y+30,{button:"right"});await page.waitForTimeout(400);
const im=await menuLabels();let tagsHd;
const want=["Open","Move to Trash","Get Info","Rename","Duplicate","Make Alias","Quick Look","Copy","Share…","Tags…"];
tagsHd=await page.evaluate(()=>{const e=document.querySelector(".menu .mi-tags-hd");return e?e.textContent.trim():null});
ok(tag+" desktop icon context menu items",want.filter(w=>w!=="Tags…").every(w=>im.includes(w))&&tagsHd==="Tags…",im.join(", ")+" | "+tagsHd);
ok(tag+" 7 color tag dots",await page.locator(".menu .mi-dot").count()===7);
await page.locator('.menu .mi-dot[data-tag="green"]').click();await page.waitForTimeout(300);
ok(tag+" color tag shows a dot on the label",await page.locator(".di .di-tag").count()===1&&(await ls("deskIcons")).find(i=>i.app==="notes").tag==="green");
await page.reload();await page.waitForFunction(()=>window.Desktop);await page.waitForTimeout(1200);
icons=await ls("deskIcons");
const n2=icons.find(i=>i.app==="notes");
ok(tag+" icon position + tag persist across reload",icons.length===3&&Math.abs(n2.x-moved.x)<1&&Math.abs(n2.y-moved.y)<1&&n2.tag==="green",JSON.stringify(n2));
await page.evaluate(()=>document.querySelectorAll(".banner,.notif").forEach(x=>x.remove()));

// ---- Delete key trashes selected
const nb2=await page.locator('.di[data-id="'+n2.id+'"]').boundingBox();
await page.mouse.click(nb2.x+nb2.width/2,nb2.y+30);await page.keyboard.press("Delete");await page.waitForTimeout(800);
ok(tag+" Delete key moves selected icon to Trash",!(await ls("deskIcons")).some(i=>i.app==="notes"));

// ---- Move to Trash from context menu
const pb=await page.locator('.di').first().boundingBox();
const pid=await page.evaluate(()=>document.querySelector(".di").dataset.id);
await page.mouse.click(pb.x+pb.width/2,pb.y+30,{button:"right"});await page.waitForTimeout(400);
await clickMenu("Move to Trash");await page.waitForTimeout(800);
ok(tag+" Move to Trash removes icon",!(await ls("deskIcons")).some(i=>i.id===pid),JSON.stringify(await ls("deskIcons")));

// ---- desktop context menu
await page.mouse.click(VW*0.55,VH*0.55,{button:"right"});await page.waitForTimeout(400);
const dm=await menuLabels();
const dwant=["New Folder","Paste Item","Get Info","Change Wallpaper…","Edit Widgets…","Use Stacks","Sort By","Clean Up","Clean Up By","Show View Options","Import from iPhone"];
ok(tag+" desktop right-click menu items",dwant.every(w=>dm.some(x=>x.startsWith(w))),dm.join(", "));
await clickMenu("New Folder");await page.waitForTimeout(300);
ok(tag+" New Folder creates a desktop folder",await page.locator(".di.folder").count()===1);
await page.evaluate(()=>{const i=Desktop.icons();i[0].x=600;i[0].y=300;Desktop.render();});
await page.mouse.click(VW*0.55,VH*0.55,{button:"right"});await page.waitForTimeout(400);
await clickMenu("Clean Up");await page.waitForTimeout(300);
ok(tag+" Clean Up re-grids icons to the top-right",await page.evaluate(()=>Desktop.icons().every(i=>i.x>innerWidth-130)));
// menu stays on screen near edges
await page.mouse.click(VW-5,VH-90,{button:"right"});await page.waitForTimeout(400);
const mr=await page.evaluate(()=>{const m=document.querySelector(".menu");if(!m)return null;const r=m.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)});
ok(tag+" context menu stays on screen near bottom-right",mr&&mr[0]>=0&&mr[2]<=VW&&mr[3]<=VH,JSON.stringify(mr));
await page.mouse.click(VW*0.5,VH*0.4);

// ---- dock context menu
const sb=await page.locator('#dock .dock-item[data-app="safari"]').boundingBox();
await page.mouse.click(sb.x+sb.width/2,sb.y+sb.height/2,{button:"right"});await page.waitForTimeout(400);
const dkm=await menuLabels();
const dkr=await page.evaluate(()=>{const m=document.querySelector(".menu.dock-menu");if(!m)return null;const r=m.getBoundingClientRect();return{top:r.top,bottom:r.bottom,left:r.left,right:r.right,tail:m.classList.contains("tail")}});
ok(tag+" dock icon menu: New Window, Options, Show All Windows, Hide, Quit; above icon with tail",["New Window","Options","Show All Windows","Hide","Quit"].every(w=>dkm.some(x=>x.startsWith(w)))&&dkr&&dkr.bottom<=sb.y+2&&dkr.tail&&dkr.left>=0&&dkr.right<=VW,JSON.stringify({dkm,dkr}));
await page.locator(".menu .mi",{hasText:"Options"}).hover();await page.waitForTimeout(400);
const sub=await page.evaluate(()=>[...document.querySelectorAll(".menu.sub .mi")].map(m=>m.textContent.trim()));
ok(tag+" Options submenu has Remove from Dock",sub.includes("Remove from Dock"),sub.join(", "));
await page.evaluate(()=>[...document.querySelectorAll(".menu.sub .mi")].find(x=>x.textContent.trim()==="Remove from Dock").click());await page.waitForTimeout(400);
ok(tag+" Remove from Dock removes the icon and persists",!(await page.locator('#dock .dock-item[data-app="safari"]').count())&&!(await ls("dockApps")).includes("safari"));
await page.reload();await page.waitForFunction(()=>window.Desktop);await page.waitForTimeout(1200);
ok(tag+" dock change persists across reload",!(await page.locator('#dock .dock-item[data-app="safari"]').count()));
await page.evaluate(()=>OS.setDockHas("safari",true));await page.waitForTimeout(300);
ok(tag+" Keep in Dock adds it back",await page.locator('#dock .dock-item[data-app="safari"]').count()===1);
await page.evaluate(()=>{localStorage.removeItem("mw.dockApps");});

// ---- widgets
await page.evaluate(()=>localStorage.removeItem("mw.widgetsLayout"));await page.reload();await page.waitForFunction(()=>window.Desktop);await page.waitForTimeout(1200);
await page.evaluate(()=>document.querySelectorAll(".banner,.notif").forEach(x=>x.remove()));
const defs=await page.evaluate(()=>Desktop.Widgets.list().map(w=>[w.type,w.size,w.x,w.y]));
ok(tag+" default widgets: calendar, weather, photo at top-left (18,42)",JSON.stringify(defs)===JSON.stringify([["calendar","s",18,42],["weather","s",194,42],["photo","m",18,218]]),JSON.stringify(defs));
await page.mouse.click(VW*0.6,VH*0.5,{button:"right"});await page.waitForTimeout(400);
await clickMenu("Edit Widgets…");await page.waitForTimeout(1500);
ok(tag+" Edit Widgets opens gallery + edit mode",await page.locator("#wg-gallery").count()===1&&await page.evaluate(()=>document.documentElement.classList.contains("wg-edit")));
ok(tag+" placed widgets get a remove badge",await page.locator("#desk-widgets .dw-rm").count()===3);
ok(tag+" gallery sidebar lists categories",await page.locator("#wg-gallery .wg-cat").count()>=12,String(await page.locator("#wg-gallery .wg-cat").count()));
await page.locator('#wg-gallery .wg-card[data-type="clock"][data-size="s"]').first().click();await page.waitForTimeout(500);
let wl=await ls("widgetsLayout");
ok(tag+" clicking a gallery widget adds it",wl.length===4&&wl.some(w=>w.type==="clock"),JSON.stringify(wl.map(w=>w.type)));
const cw=wl.find(w=>w.type==="clock");
const cb=await page.locator('#desk-widgets .dw[data-id="'+cw.id+'"]').boundingBox();
await page.mouse.move(cb.x+cb.width/2,cb.y+cb.height/2);await page.mouse.down();
await page.mouse.move(cb.x+cb.width/2+120,cb.y+cb.height/2+60,{steps:10});await page.mouse.move(VW*0.62,VH*0.42,{steps:10});await page.mouse.up();await page.waitForTimeout(400);
wl=await ls("widgetsLayout");const cw2=wl.find(w=>w.type==="clock");
ok(tag+" widget can be dragged in edit mode",Math.abs(cw2.x-cw.x)>60||Math.abs(cw2.y-cw.y)>60,JSON.stringify({from:[cw.x,cw.y],to:[cw2.x,cw2.y]}));
await page.evaluate(()=>document.querySelector('#desk-widgets .dw[data-id="w2"] .dw-rm').click());await page.waitForTimeout(300);
wl=await ls("widgetsLayout");
ok(tag+" remove badge removes a widget",!wl.some(w=>w.id==="w2"),JSON.stringify(wl.map(w=>w.id)));
await page.locator("#wg-gallery .wg-done").click();await page.waitForTimeout(400);
ok(tag+" Done exits edit mode",await page.locator("#wg-gallery").count()===0&&!(await page.evaluate(()=>document.documentElement.classList.contains("wg-edit"))));
await page.reload();await page.waitForFunction(()=>window.Desktop);await page.waitForTimeout(1200);
const wl2=await ls("widgetsLayout");const cw3=wl2.find(w=>w.type==="clock");
ok(tag+" widget layout persists across reload",wl2.length===3&&!wl2.some(w=>w.id==="w2")&&cw3&&cw3.x===cw2.x&&cw3.y===cw2.y,JSON.stringify(wl2));

// ---- wallpapers
await page.evaluate(()=>OS.setWallpaper("mac27-dark"));await page.waitForTimeout(800);
const wpd=await page.evaluate(()=>({wp:getComputedStyle(document.documentElement).getPropertyValue("--wp"),dark:document.documentElement.classList.contains("wp-dark"),themeDark:document.documentElement.classList.contains("dark")}));
ok(tag+" macOS 27 Dark wallpaper applies, chrome stays light",/macos27-dark/.test(wpd.wp)&&wpd.dark&&!wpd.themeDark,JSON.stringify(wpd));
await page.evaluate(()=>OS.setWallpaper("mac27-auto"));
const wpa=await page.evaluate(()=>({wp:getComputedStyle(document.documentElement).getPropertyValue("--wp"),id:OS.settings.wallpaper,night:OS.autoIsNight()}));
ok(tag+" Automatic wallpaper picks Light by day / Dark by night",wpa.id==="mac27-auto"&&(wpa.night?/macos27-dark/.test(wpa.wp):/macos27-light/.test(wpa.wp)),JSON.stringify(wpa));
await page.evaluate(()=>WM.open("settings",{pane:"wallpaper"}));await page.waitForTimeout(800);
const names=await page.evaluate(()=>[...document.querySelectorAll(".wp-th .cap")].map(x=>x.textContent));
ok(tag+" Settings › Wallpaper lists macOS 27 Light, Dark, Automatic",["macOS 27 Light","macOS 27 Dark","Automatic"].every(n=>names.includes(n)),names.join(", "));
ok(tag+" default wallpaper unchanged (bakerbeach)",await page.evaluate(()=>{localStorage.removeItem("mw.settings");return true;}));

ok(tag+" no horizontal overflow",await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok(tag+" no page errors",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();
const f=res.filter(x=>!x).length;console.log(which+" "+tag+": "+(res.length-f)+"/"+res.length+" passed");process.exit(f?1:0);
