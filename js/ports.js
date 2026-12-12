/* Browser ports from https://wasm.rip/#ports, embedded by URL (nothing is copied into this repo). Each one smoke-tested in Chromium. */
(function(){
const P=[["amongus","Among Us","files/amongus/index.html"],["peak","PEAK","files/peak/PEAK.html"],["cuphead","Cuphead","files/cuphead/index.html"],["stardew","Stardew Valley","files/stardewvalley/index.html"],
  ["papersplease","Papers, Please","files/papersplease/index.html"],["superflight","Superflight","files/superflight/index.html"],["gta3","GTA 3","files/gta3/index.html"],["bendy","Bendy and the Ink Machine","files/BATIM/index.html"],
  ["lethal","Lethal Company","files/lethal/index.html"],["rocketleague","Rocket League","files/rocketleague/index.html"]];
const EXT={vicecity:["GTA Vice City","https://mrvaporwave25.github.io/GTA-VC-WP/GTA_Vice_City.html"]};
window.WasmRip=P.map(([id,name,path])=>({id,name,url:"https://wasm.rip/"+path}));
WasmRip.forEach(g=>GameWin.register({id:g.id,name:g.name,url:g.url,alias:"wr"}));
Object.keys(EXT).forEach(id=>GameWin.register({id,name:EXT[id][0],url:EXT[id][1],alias:"wr"}));
})();
