/* Siri: chat app, compact panel, local intent parser, Gemini (streaming + function calling). No API key is ever stored in the repo. */
(function(){
const S=new Proxy({},{get:(_,k)=>OS.settings[k],set:(_,k,v)=>{OS.settings[k]=v;return true;}});
const MODELS=["gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite","gemini-3.1-flash-lite","gemini-2.5-flash","gemini-flash-latest"];
const GKEY="gemini";
const cfg={get(){return Object.assign({key:"",model:MODELS[0],useServer:false},Store.get(GKEY,{}));},set(o){Store.set(GKEY,Object.assign(cfg.get(),o));}};
let serverHas=null;
async function serverStatus(force){if(serverHas!==null&&!force)return serverHas;try{if(!/^https?:$/.test(location.protocol))return(serverHas=false);const r=await fetch("/api/gemini/status",{cache:"no-store"});serverHas=r.ok&&!!(await r.json()).hasKey;}catch(e){serverHas=false;}return serverHas;}
async function mode(){const c=cfg.get();if(c.key&&!c.useServer)return"client";if(await serverStatus())return"server";return c.key?"client":"none";}

/* ---------- markdown (escaped first, so it is safe) ---------- */
const esc2=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function md(src){
  const blocks=[];let s=esc2(String(src||"")).replace(/```(\w*)\n([\s\S]*?)```/g,(m,l,c)=>{blocks.push('<pre><code>'+c+'</code></pre>');return"\u0000"+(blocks.length-1)+"\u0000";});
  const inl=t=>t.replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*([^*\n]+)\*/g,"$1<i>$2</i>").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const out=[];let list=null;
  s.split("\n").forEach(line=>{
    let m;
    if((m=line.match(/^\s*[-*]\s+(.*)/))){if(list!=="ul"){if(list)out.push("</"+list+">");out.push("<ul>");list="ul";}out.push("<li>"+inl(m[1])+"</li>");return;}
    if((m=line.match(/^\s*\d+[.)]\s+(.*)/))){if(list!=="ol"){if(list)out.push("</"+list+">");out.push("<ol>");list="ol";}out.push("<li>"+inl(m[1])+"</li>");return;}
    if(list){out.push("</"+list+">");list=null;}
    if((m=line.match(/^#{1,4}\s+(.*)/)))out.push("<h4>"+inl(m[1])+"</h4>");
    else if(line.trim()==="")out.push("<br>");
    else out.push("<p>"+inl(line)+"</p>");
  });
  if(list)out.push("</"+list+">");
  return out.join("").replace(/\u0000(\d+)\u0000/g,(m,i)=>blocks[+i]);
}
window.SiriMD=md;

/* ---------- actions shared by the local parser and Gemini function calls ---------- */
const WXN={0:"Clear",1:"Mostly clear",2:"Partly cloudy",3:"Cloudy",45:"Fog",48:"Fog",51:"Drizzle",53:"Drizzle",55:"Drizzle",61:"Rain",63:"Rain",65:"Heavy rain",71:"Snow",73:"Snow",75:"Heavy snow",80:"Showers",81:"Showers",82:"Heavy showers",95:"Thunderstorms",96:"Thunderstorms",99:"Thunderstorms"};
const findApp=q=>{q=String(q||"").toLowerCase().replace(/\b(the|app|application|please)\b/g,"").trim();if(!q)return null;const A=Object.values(WM.apps);return A.find(a=>a.name.toLowerCase()===q||a.id===q)||A.find(a=>a.name.toLowerCase().includes(q)||(q.length>3&&q.includes(a.name.toLowerCase())));};
const act={
  open_app({name}){
    const a=findApp(name);if(a){a.id==="launchpad"?OS.launchpad(true):WM.open(a.id);return{text:"Opening "+a.name+".",card:{type:"app",id:a.id,name:a.name}};}
    const p=(window.SettingsPages||[]).find(p=>p.name.toLowerCase().includes(String(name).toLowerCase().replace(/ settings?/,"").trim()));
    if(p){WM.open("settings",{pane:p.id});return{text:"Opening "+p.name+" settings.",card:{type:"app",id:"settings",name:p.name}};}
    return{text:"I couldn’t find an app called “"+name+"”."};
  },
  async play_music({query}){
    let ts=[];try{ts=await ITunes.songs(query,12);}catch(e){}
    if(!ts.length)return{text:"I couldn’t find “"+query+"” in the iTunes catalog."};
    WM.open("music");Player.playQueue(ts,0);
    return{text:"Playing a preview of “"+ts[0].title+"” by "+ts[0].artist+".",card:{type:"music",track:ts[0],count:ts.length}};
  },
  set_timer({minutes}){
    const m=Math.max(.1,+minutes||1);OS.timer.end=Date.now()+m*60000;clearTimeout(OS.timer.tid);
    OS.timer.tid=setTimeout(()=>{OS.timer.end=0;OS.beep([880,988,1175],.18);OS.notify({title:"Timer",body:"Time’s up.",icon:"settings",force:true,sound:false,timeout:8000});},m*60000);
    const label=m>=1?(Math.round(m*10)/10)+" minute"+(m===1?"":"s"):Math.round(m*60)+" seconds";
    return{text:"Timer set for "+label+".",card:{type:"timer",label}};
  },
  toggle_setting({setting,state}){
    const on=!(String(state).toLowerCase()==="off"||state===false);const k=String(setting||"").toLowerCase().replace(/[^a-z]/g,"");
    if(/dark/.test(k)){OS.setTheme(on?"dark":"light");return{text:"Dark mode is "+(on?"on":"off")+"."};}
    if(/wifi/.test(k)){S.wifi=on;OS.saveSettings();OS.emit("wifi");return{text:"Wi-Fi is "+(on?"on":"off")+"."};}
    if(/bluetooth/.test(k)){S.bluetooth=on;OS.saveSettings();OS.emit("bluetooth");return{text:"Bluetooth is "+(on?"on":"off")+"."};}
    if(/disturb|focus/.test(k)){S.dnd=on;OS.saveSettings();OS.emit("focus");return{text:"Do Not Disturb is "+(on?"on":"off")+"."};}
    return{text:"I can’t change “"+setting+"” yet."};
  },
  set_level({what,value}){const v=Math.max(0,Math.min(100,Math.round(+value)));if(/bright/.test(what)){OS.setBrightness(Math.max(20,v));OS.emit("brightness");return{text:"Brightness set to "+Math.max(20,v)+"%."};}OS.setVolume(v);return{text:"Volume set to "+v+"%."};},
  web_search({query}){WM.open("safari",{go:query});return{text:"Searching the web for “"+query+"” in Safari.",card:{type:"search",q:query}};},
  async get_weather(){
    const loc={lat:32.5421,lon:-97.3208,name:(Store.get("wx",{}).name)||"Burleson"};
    try{const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+loc.lat+"&longitude="+loc.lon+"&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=1");const j=await r.json();
      const d={name:loc.name,temp:Math.round(j.current.temperature_2m),cond:WXN[j.current.weather_code]||"Fair",hi:Math.round(j.daily.temperature_2m_max[0]),lo:Math.round(j.daily.temperature_2m_min[0]),wind:Math.round(j.current.wind_speed_10m)};
      return{text:"It’s "+d.temp+"°F and "+d.cond.toLowerCase()+" in "+d.name+". High "+d.hi+"°, low "+d.lo+"°.",card:{type:"weather",d}};
    }catch(e){return{text:"I couldn’t get the weather right now. Check your connection."};}
  }
};
const TOOLS=[{functionDeclarations:[
  {name:"open_app",description:"Open an application or a System Settings page on this desktop.",parameters:{type:"OBJECT",properties:{name:{type:"STRING",description:"App name, e.g. Safari, Music, Notes, Wallpaper"}},required:["name"]}},
  {name:"play_music",description:"Search for a song, album or artist and play a 30-second preview.",parameters:{type:"OBJECT",properties:{query:{type:"STRING"}},required:["query"]}},
  {name:"set_timer",description:"Start a countdown timer.",parameters:{type:"OBJECT",properties:{minutes:{type:"NUMBER"}},required:["minutes"]}},
  {name:"toggle_setting",description:"Turn dark_mode, wifi, bluetooth or do_not_disturb on or off.",parameters:{type:"OBJECT",properties:{setting:{type:"STRING",enum:["dark_mode","wifi","bluetooth","do_not_disturb"]},state:{type:"STRING",enum:["on","off"]}},required:["setting","state"]}},
  {name:"set_level",description:"Set screen brightness or sound volume to a percentage.",parameters:{type:"OBJECT",properties:{what:{type:"STRING",enum:["brightness","volume"]},value:{type:"NUMBER"}},required:["what","value"]}},
  {name:"web_search",description:"Search the web; opens Safari through the Scramjet proxy.",parameters:{type:"OBJECT",properties:{query:{type:"STRING"}},required:["query"]}},
  {name:"get_weather",description:"Get the current weather and today's high/low for the user's location.",parameters:{type:"OBJECT",properties:{}}}]}];

/* ---------- local intent parser (runs first) ---------- */
async function local(text){
  const t=text.trim(),l=t.toLowerCase().replace(/[?!.]+$/,"");let m;
  if(/^(hi|hello|hey|good (morning|afternoon|evening))( siri)?$/.test(l)){const n=window.Account&&Account.first();return{text:(n?"Hi "+n+"! ":"Hi! ")+"How can I help?"};}
  if(/^(what('s| is) my name|who am i)$/.test(l)){const n=OS.userName();return{text:"You're "+n+(window.Account&&Account.user&&Account.user.email?" ("+Account.user.email+")":"")+"."};}
  if((m=l.match(/^(?:please )?(?:open|launch|start|show)\s+(.+)$/))&&(findApp(m[1])||(window.SettingsPages||[]).some(p=>m[1].includes(p.name.toLowerCase().split(" ")[0]))))return act.open_app({name:m[1]});
  if(/^(what('s| is) )?(the )?(current )?(time|date|day)( is it)?( now| today)?$|^what time is it|^what('s| is) today'?s? date|^what day is (it|today)/.test(l)){const d=new Date();return{text:"It’s "+d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})+" on "+d.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})+"."};}
  if(/^(what('s| is) )?(the )?(weather|temperature|forecast)\b.{0,30}$|^how('s| is) the weather/.test(l))return act.get_weather();
  if((m=l.match(/^(?:play|put on)\s+(.+)$/)))return act.play_music({query:m[1].replace(/^(some|the song|a song by|songs? by)\s+/,"")});
  if((m=l.match(/(?:timer|remind me|countdown).*?(\d+(?:\.\d+)?)\s*(second|sec|minute|min|hour|hr)/))||(m=l.match(/(\d+(?:\.\d+)?)\s*(second|sec|minute|min|hour|hr).*timer/))){const n=+m[1],u=m[2];return act.set_timer({minutes:/^h/.test(u)?n*60:/^s/.test(u)?n/60:n});}
  if((m=l.match(/\b(dark|light) mode\b.*?\b(on|off)\b/)||l.match(/\b(?:turn|switch|set)\b.*?\b(on|off)\b.*?\b(dark) mode\b/))){const dark=/dark/.test(l);const off=/\boff\b/.test(l);return act.toggle_setting({setting:"dark_mode",state:(dark?!off:off)?"on":"off"});}
  if((m=l.match(/^(?:switch to|turn on|enable|use)\s+(dark|light) mode$/)))return act.toggle_setting({setting:"dark_mode",state:m[1]==="dark"?"on":"off"});
  if((m=l.match(/(wi-?fi|bluetooth|do not disturb|focus)/))&&/\b(on|off)\b/.test(l)&&/(turn|switch|set|enable|disable)/.test(l)){const off=/\boff\b/.test(l)||/disable/.test(l);return act.toggle_setting({setting:m[1].replace(/ /g,"_"),state:off?"off":"on"});}
  if((m=l.match(/(brightness|volume).*?(\d{1,3})\s*(?:%|percent)?/)||l.match(/(?:set|turn).*?(\d{1,3})\s*(?:%|percent)?.*?(brightness|volume)/))){const a=isNaN(+m[1])?m[1]:m[2],v=isNaN(+m[1])?m[2]:m[1];return act.set_level({what:a,value:+v});}
  if((m=l.match(/^(?:search (?:the )?(?:web |internet )?for|google|look up|search)\s+(.+)$/)))return act.web_search({query:m[1]});
  if((m=l.match(/^(?:message|text|imessage)\s+([a-z0-9-]{3,})(?:\s+(.+))?$/i))&&window.Comms){const id=Comms.norm(m[1]);WM.open("messages",{convo:id});if(m[2]&&Comms.sendMessage)Comms.sendMessage(id,m[2]);return{text:"Opening Messages with "+id+(m[2]?" and sending your message.":"."),card:{type:"app",id:"messages",name:"Messages"}};}
  if((m=l.match(/^(?:facetime|video call)\s+([a-z0-9-]{3,})$/i))&&window.Comms){WM.open("facetime");Comms.startCall(Comms.norm(m[1]),"video");return{text:"Starting FaceTime with "+Comms.norm(m[1])+".",card:{type:"app",id:"facetime",name:"FaceTime"}};}
  if((m=l.match(/^(?:call|phone)\s+([a-z0-9-]{3,})$/i))&&window.Comms){WM.open("phone");Comms.startCall(Comms.norm(m[1]),"audio");return{text:"Calling "+Comms.norm(m[1])+".",card:{type:"app",id:"phone",name:"Phone"}};}
  if(/^(what can you do|help|what do you do|what can i ask)/.test(l))return{text:"Here’s what I can do:",card:{type:"help"}};
  return null;
}

/* ---------- Gemini (client or server) ---------- */
const SYSTEM0="You are Siri on macOS Web; be concise. Use the provided functions to act on the user's desktop (open apps, play music previews, timers, settings, web search, weather) instead of explaining how.";
const sysText=()=>SYSTEM0+(OS.accountName&&OS.accountName()?" The user's name is "+Account.first()+"; greet them by name when appropriate.":"");
async function gemStream(conv,a,ui,signal){
  const m=await mode();if(m==="none")throw new Error("nokey");
  const c=cfg.get();
  const hist=[];conv.msgs.forEach(x=>{if(x.r==="u")hist.push({role:"user",parts:[{text:x.t}]});else if(x.r==="a"&&x!==a&&x.t)hist.push({role:"model",parts:[{text:x.t}]});});
  let contents=hist.slice(-20);
  for(let round=0;round<4;round++){
    const body={systemInstruction:{parts:[{text:sysText()}]},contents,tools:TOOLS};
    let resp;
    if(m==="client")resp=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(c.model)+":streamGenerateContent?alt=sse",{method:"POST",signal,headers:{"content-type":"application/json","x-goog-api-key":c.key},body:JSON.stringify(body)});
    else resp=await fetch("/api/gemini",{method:"POST",signal,headers:{"content-type":"application/json"},body:JSON.stringify(Object.assign({model:c.model},body))});
    if(!resp.ok){let e="";try{e=(await resp.json()).error.message;}catch(x){}throw new Error("Gemini "+resp.status+(e?": "+e:""));}
    const rd=resp.body.getReader(),dec=new TextDecoder();let buf="",calls=[],modelParts=[];
    for(;;){
      const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});
      let i;while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);
        if(!line.startsWith("data:"))continue;const js=line.slice(5).trim();if(!js||js==="[DONE]")continue;
        let j;try{j=JSON.parse(js);}catch(e){continue;}
        const parts=(j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[];
        parts.forEach(p=>{if(p.text){a.t+=p.text;modelParts.push({text:p.text});ui();}if(p.functionCall){calls.push(p.functionCall);modelParts.push({functionCall:p.functionCall});}});}
    }
    if(!calls.length)return;
    const resp2=[];
    for(const fc of calls){let r;try{r=await (act[fc.name]?act[fc.name](fc.args||{}):{text:"Unknown action"});}catch(e){r={text:"Failed: "+e.message};}
      if(r.card){(a.cards=a.cards||[]).push(r.card);}
      resp2.push({functionResponse:{name:fc.name,response:{result:r.text}}});ui();}
    contents=contents.concat([{role:"model",parts:modelParts.length?modelParts:calls.map(f=>({functionCall:f}))},{role:"user",parts:resp2}]);
  }
}

/* ---------- conversations ---------- */
const store={get:()=>Store.get("siriConvs",null),set:v=>Store.set("siriConvs",v)};
let convs=store.get();
if(!convs){const d=864e5,n=Date.now();convs=[
  {id:"c1",ts:n-d-3600e3,title:"What can you do?",msgs:[{r:"u",t:"What can you do?"},{r:"a",t:"Here’s what I can do:",cards:[{type:"help"}]}]},
  {id:"c2",ts:n-3*d,title:"Set a timer for 10 minutes",msgs:[{r:"u",t:"Set a timer for 10 minutes"},{r:"a",t:"Timer set for 10 minutes.",cards:[{type:"timer",label:"10 minutes"}]}]},
  {id:"c3",ts:n-3*d-1000,title:"Open Notes",msgs:[{r:"u",t:"Open Notes"},{r:"a",t:"Opening Notes.",cards:[{type:"app",id:"notes",name:"Notes"}]}]}];store.set(convs);}
const subs=[];const emit=()=>subs.forEach(f=>{try{f();}catch(e){}});
const Siri={convs:()=>convs,cfg,MODELS,mode,serverStatus,md,subs,on:f=>subs.push(f),emit,thinking:false,abort:null,cur:null};
window.Siri=Siri;
function newConv(){convs=convs.filter(c=>c.msgs.length);const c={id:"c"+Date.now(),ts:Date.now(),title:"New Conversation",msgs:[]};convs.unshift(c);store.set(convs);return c;}
Siri.newConv=newConv;
const saveC=()=>store.set(convs);
function setThinking(on){Siri.thinking=on;document.documentElement.classList.toggle("siri-thinking",on);orb();emit();}
function orb(){const o=$("#siri-orb");if(!o)return;const active=Siri.thinking||$("#siri-panel")&&$("#siri-panel").classList.contains("on")||Siri.listening;o.classList.toggle("on",!!active);}
Siri.orb=orb;
async function ask(conv,text){
  text=text.trim();if(!text||Siri.thinking)return;
  if(!conv.msgs.length)conv.title=text.length>40?text.slice(0,38)+"…":text;
  conv.msgs.push({r:"u",t:text});conv.ts=Date.now();const a={r:"a",t:"",cards:null};conv.msgs.push(a);saveC();setThinking(true);emit();
  const ctl=new AbortController();Siri.abort=()=>ctl.abort();
  let raf=0;const ui=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;emit();});};
  try{
    const loc=await local(text);
    if(loc){a.t=loc.text;if(loc.card)a.cards=[loc.card];}
    else{
      try{await gemStream(conv,a,ui,ctl.signal);}
      catch(e){if(e.name==="AbortError"){a.t=(a.t||"")+(a.t?" ":"")+"(stopped)";}
        else if(e.message==="nokey"){a.t="I can answer that once Apple Intelligence is set up with a Gemini API key. Local commands like “open Music”, “set a timer for 5 minutes” or “play Taylor Swift” work without one.";a.cards=[{type:"setup",q:text}];}
        else{a.t=(a.t?a.t+"\n\n":"")+"Sorry, I couldn’t reach Gemini. "+e.message;a.cards=(a.cards||[]).concat([{type:"setup",q:text}]);}}
      if(!a.t&&!(a.cards&&a.cards.length))a.t="(no response)";
    }
  }catch(e){a.t="Something went wrong: "+e.message;}
  Siri.abort=null;saveC();setThinking(false);emit();
  if(S.siriSpeak&&a.t&&window.speechSynthesis){try{speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(a.t.replace(/[*_`#]/g,"")));}catch(e){}}
}
Siri.ask=ask;Siri.stop=()=>{if(Siri.abort)Siri.abort();};
/* speech recognition */
Siri.SR=window.SpeechRecognition||window.webkitSpeechRecognition;
Siri.listen=function(onText,onEnd){
  if(!Siri.SR){OS.notify({title:"Siri",body:"Speech recognition isn’t available in this browser.",icon:"siri",sound:false,timeout:3000});return;}
  const r=new Siri.SR();r.lang=navigator.language||"en-US";r.interimResults=true;Siri.listening=true;orb();
  r.onresult=e=>{let s="";for(const x of e.results)s+=x[0].transcript;onText(s,e.results[e.results.length-1].isFinal);};
  r.onend=()=>{Siri.listening=false;orb();onEnd&&onEnd();};r.onerror=()=>{};try{r.start();}catch(e){}return r;
};

/* ---------- cards ---------- */
function card(c){
  if(c.type==="weather"){const d=c.d;return h("div",{class:"sr-card wx"},h("div",null,h("b",null,d.name),h("small",null,d.cond+" · wind "+d.wind+" mph")),h("div",{class:"big"},d.temp+"°"),h("small",null,"H:"+d.hi+"°  L:"+d.lo+"°"));}
  if(c.type==="music"){const t=c.track;return h("div",{class:"sr-card mu"},h("div",{class:"art",style:t.art?"background-image:url("+t.art+")":""}),h("div",{style:"flex:1;min-width:0"},h("b",null,t.title),h("small",null,t.artist+(t.album?" — "+t.album:"")),h("em",{class:"pv"},"Preview")),h("button",{class:"btn",onclick:()=>Player.toggle(),html:OS.glyph("play",14)}));}
  if(c.type==="app"){return h("div",{class:"sr-card app",onclick:()=>c.id==="launchpad"?OS.launchpad(true):WM.open(c.id)},h("div",{class:"ic",html:Icons.app(c.id)}),h("b",null,c.name),h("small",null,"Open"));}
  if(c.type==="timer")return h("div",{class:"sr-card"},h("b",null,"Timer"),h("small",null,c.label+" · started"));
  if(c.type==="search")return h("div",{class:"sr-card",onclick:()=>WM.open("safari",{go:c.q})},h("b",null,"Search the web"),h("small",null,c.q));
  if(c.type==="help")return h("div",{class:"sr-card help"},["Open apps — “open Notes”","Time and date","Weather","Play music — “play Taylor Swift”","Timers — “set a timer for 5 minutes”","Dark mode, Wi-Fi, Bluetooth on/off","Brightness and volume — “volume 40%”","Search the web — “search for cats”","Message or FaceTime an ID","Ask me anything (with a Gemini key)"].map(x=>h("div",null,x)));
  if(c.type==="setup")return h("div",{class:"sr-card setup"},h("b",null,"Set up Apple Intelligence"),h("small",null,"Add a Gemini API key in Settings to chat with Siri."),h("div",{style:"display:flex;gap:8px;margin-top:8px"},h("button",{class:"btn primary",onclick:()=>WM.open("settings",{pane:"siri"})},"Open Settings"),h("button",{class:"btn",onclick:()=>WM.open("safari",{go:c.q})},"Search the web")));
  return h("div");
}
Siri.card=card;
function msgEls(conv,compact){
  const out=[];conv.msgs.forEach((m,i)=>{
    if(m.r==="u")out.push(h("div",{class:"sr-u"},m.t));
    else{const last=i===conv.msgs.length-1&&Siri.thinking;
      if(m.t||last)out.push(h("div",{class:"sr-a"+(last&&!m.t?" dots":""),html:m.t?md(m.t):"<span class='dot'></span><span class='dot'></span><span class='dot'></span>"}));
      (m.cards||[]).forEach(c=>out.push(card(c)));}
  });return out;
}
Siri.msgEls=msgEls;

/* ---------- full chat app ---------- */
const MENU_ORDER=["File","Edit","View","Conversation","Window","Help"];
WM.register({id:"siri",name:"Siri",w:940,h:640,toolbar:true,bare:true,
 menus:(w,base)=>{const m={
  File:[{label:"New Conversation",key:"⌘N",fn:()=>w&&w.newC&&w.newC()},"-",{label:"Close Window",fn:()=>w&&WM.close(w),key:"⌘W"}],
  Edit:base.Edit,View:[{label:"Show Sidebar",fn:()=>w&&w.toggleSide&&w.toggleSide()},"-",...base.View],
  Conversation:[{label:"Delete Conversation",fn:()=>w&&w.delC&&w.delC()},{label:"Stop Response",fn:()=>Siri.stop(),disabled:!Siri.thinking},"-",{label:"Speak Responses",fn:()=>{S.siriSpeak=!S.siriSpeak;OS.saveSettings();},key:S.siriSpeak?"✓":""},{label:"Apple Intelligence Settings…",fn:()=>WM.open("settings",{pane:"siri"})}],
  Window:base.Window,Help:base.Help};m.__order=MENU_ORDER;return m;},
 mount(w,opts){
  let sel=(opts&&opts.conv)||null;const list=h("div",{class:"sr-list"});
  const q=h("input",{class:"sr-search",placeholder:"Search",spellcheck:"false",oninput:()=>drawList()});
  const filt=h("button",{class:"ib",title:"Filter",html:Icons.sym("sliders",16,1.6),onclick:e=>OS.showMenu(e.currentTarget,[{label:"All Conversations",fn:()=>{q.value="";drawList();}},{label:"Today",fn:()=>{q.value="";filter="today";drawList();}}])});
  let filter="all";
  const comp=h("button",{class:"ib",title:"New Conversation",html:Icons.sym("compose",16,1.6),onclick:()=>w.newC()});
  w.custom.append(h("div",{class:"sr-tools"},filt,comp),h("div",{class:"sr-spacer"},q));w.custom.style.gap="0";
  const side=h("div",{class:"set-side sr-side"},list);
  const msgs=h("div",{class:"sr-msgs"}),glyph=h("div",{class:"sr-glyph",html:'<img src="assets/icons/siri.png" alt="" draggable="false">'}),hello=h("div",{class:"sr-hello"});
  const inp=h("input",{class:"sr-in",placeholder:"Ask Siri",spellcheck:"false",onkeydown:e=>{if(e.key==="Enter")send();}});
  const plus=h("button",{class:"sr-round",title:"More",html:OS.glyph?'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>':"+",onclick:e=>OS.showMenu(e.currentTarget,[{label:"New Conversation",fn:()=>w.newC()},{label:"Delete Conversation",fn:()=>w.delC()},"-",{label:"Apple Intelligence Settings…",fn:()=>WM.open("settings",{pane:"siri"})}])});
  const mic=h("button",{class:"sr-round",title:"Dictate",html:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 8a5 5 0 0 0 10 0M8 13v2"/></svg>',onclick:()=>{Siri.listen((t,fin)=>{inp.value=t;if(fin)send();});}});
  const stop=h("button",{class:"sr-round stop",title:"Stop",html:'<svg viewBox="0 0 16 16" width="14" height="14"><rect x="3" y="3" width="10" height="10" rx="2" fill="currentColor"/></svg>',onclick:()=>Siri.stop()});
  const bar=h("div",{class:"sr-bar"},plus,h("div",{class:"sr-cap"},inp),mic,stop);
  const glow=h("div",{class:"ai-glow"});w.el.append(glow);
  const main=h("div",{class:"sr-main"},msgs,glyph,hello,bar);
  w.body.append(side,main);
  const cur=()=>convs.find(c=>c.id===sel);
  function bucket(ts){const d=new Date(ts),n=new Date();const day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();const diff=(day(n)-day(d))/864e5;return diff<=0?"Today":diff<=1?"Yesterday":diff<=7?"Previous 7 Days":"Older";}
  function drawList(){
    list.innerHTML="";const qq=q.value.trim().toLowerCase();let any=false;
    ["Today","Yesterday","Previous 7 Days","Older"].forEach(b=>{
      const items=convs.filter(c=>c.msgs.length&&bucket(c.ts)===b&&(!qq||(c.title+c.msgs.map(m=>m.t).join(" ")).toLowerCase().includes(qq))&&(filter!=="today"||b==="Today")).sort((a,b2)=>b2.ts-a.ts);
      if(!items.length)return;any=true;list.append(h("h5",{class:"sr-grp"},b));
      items.forEach(c=>{const last=[...c.msgs].reverse().find(m=>m.r==="a"&&m.t);list.append(h("div",{class:"sr-conv"+(c.id===sel?" sel":""),onclick:()=>{sel=c.id;Siri.cur=sel;draw();}},h("b",null,c.title),h("small",null,last?last.t.replace(/[*_`#]/g,""):"")));});});
    if(!any)list.append(h("div",{class:"muted",style:"padding:14px"},"No conversations"));
  }
  function draw(){
    drawList();const c=cur();msgs.innerHTML="";
    glyph.style.display=c&&c.msgs.length?"none":"";hello.style.display=glyph.style.display;hello.textContent=(window.Account&&Account.user?"Hi, "+Account.first()+" — ":"")+"How can I help?";
    if(c)msgs.append(...msgEls(c));
    const th=Siri.thinking;bar.classList.toggle("busy",th);glow.classList.toggle("on",th);w.el.classList.toggle("thinking",th);
    msgs.scrollTop=msgs.scrollHeight;
  }
  function send(){const t=inp.value.trim();if(!t)return;let c=cur();if(!c||(c.msgs.length&&false)){c=newConv();sel=c.id;}inp.value="";ask(c,t);}
  w.newC=()=>{const c=newConv();sel=c.id;Siri.cur=sel;draw();inp.focus();};
  w.delC=()=>{if(!sel)return;convs=convs.filter(c=>c.id!==sel);saveC();sel=null;draw();};
  w.toggleSide=()=>side.classList.toggle("hide");
  w.onopen=o=>{if(o&&o.conv){sel=o.conv;draw();}if(o&&o.ask){const c=newConv();sel=c.id;draw();ask(c,o.ask);}};
  Siri.on(()=>{if(w.el.isConnected)draw();});
  if(opts&&opts.ask){const c=newConv();sel=c.id;ask(c,opts.ask);}
  draw();setTimeout(()=>inp.focus(),50);
 }});

/* ---------- compact floating panel (dark glass) ---------- */
let panelConv=null;
function panel(){
  let p=$("#siri-panel");if(p)return p;
  const msgs=h("div",{class:"sp-msgs"});
  const inp=h("input",{class:"sp-in",placeholder:"Ask Siri",spellcheck:"false",onkeydown:e=>{if(e.key==="Enter"&&inp.value.trim()){const t=inp.value;inp.value="";Siri.panelAsk(t);}}});
  const spk=h("button",{class:"sp-b",title:"Speak responses",html:OS.glyph("spkL",18),onclick:()=>{S.siriSpeak=!S.siriSpeak;OS.saveSettings();spk.classList.toggle("on",!!S.siriSpeak);if(!S.siriSpeak&&window.speechSynthesis)speechSynthesis.cancel();}});
  const kb=h("button",{class:"sp-b",title:"Type to Siri",html:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="M6 10h.01M9.500 10h.01M13 10h.01M16.500 10h.01M7 14h10"/></svg>',onclick:()=>{p.classList.toggle("typing");if(p.classList.contains("typing"))setTimeout(()=>inp.focus(),30);}});
  const mic=h("button",{class:"sp-orb",title:"Listen",onclick:()=>{Siri.listen((t,fin)=>{if(fin)Siri.panelAsk(t);});}});
  const close=h("button",{class:"sp-b x",title:"Close",html:'<svg viewBox="0 0 16 16" width="12" height="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg>',onclick:()=>Siri.closePanel()});
  const exp=h("button",{class:"sp-b exp",title:"Open in Siri",html:'<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.500 2.500h4v4M13.500 2.500L9 7M6.500 13.500h-4v-4M2.500 13.500L7 9"/></svg>',onclick:()=>{const id=panelConv&&panelConv.id;Siri.closePanel();WM.open("siri",{conv:id});}});
  p=h("div",{id:"siri-panel",class:"glass"},close,exp,msgs,h("div",{class:"sp-typing"},inp),h("div",{class:"sp-bot"},spk,mic,kb),h("div",{class:"ai-glow"}));
  spk.classList.toggle("on",!!S.siriSpeak);
  document.body.append(p);
  Siri.on(()=>{if(!p.isConnected)return;msgs.innerHTML="";if(panelConv){const c=convs.find(x=>x.id===panelConv.id);if(c){const els=msgEls(c,true);msgs.append(...els.slice(-6));}}p.classList.toggle("thinking",Siri.thinking);msgs.scrollTop=msgs.scrollHeight;});
  return p;
}
Siri.openPanel=function(){const p=panel();p.classList.add("on");Glass.syncAll();orb();return p;};
Siri.closePanel=function(){const p=$("#siri-panel");if(p)p.classList.remove("on","typing");orb();};
Siri.panelAsk=function(text){const p=Siri.openPanel();panelConv=newConv();emit();ask(panelConv,text);};
document.addEventListener("keydown",e=>{if(e.key==="Escape")Siri.closePanel();},true);
document.addEventListener("DOMContentLoaded",()=>{if(!$("#siri-orb"))document.body.append(h("div",{id:"siri-orb"}));});
if(document.readyState!=="loading"&&!$("#siri-orb"))document.body.append(h("div",{id:"siri-orb"}));
})();
